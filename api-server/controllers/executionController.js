const prisma = require('../config/db');

// Get Paginated Execution History
const getExecutionLogs = async (req, res) => {
  try {
    const { workflowId } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const [logs, total] = await Promise.all([
      prisma.executionLog.findMany({
        where: { workflowId },
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip,
      }),
      prisma.executionLog.count({ where: { workflowId } }),
    ]);

    return res.json({
      logs,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Fetch Logs Error:', error);
    return res.status(500).json({ error: 'Failed to retrieve execution logs.' });
  }
};

// Server-Sent Events (SSE) Real-Time Stream Endpoint
const streamExecutionLogs = async (req, res) => {
  const { workflowId } = req.params;

  // Set HTTP headers for SSE streaming connection
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no'); // Disable proxy buffering (Nginx)

  // Send initial connection establish event
  res.write(`data: ${JSON.stringify({ type: 'CONNECTED', message: 'SSE Execution Log Stream active', workflowId })}\n\n`);

  let lastCheck = new Date();

  // Poll database every 1.5 seconds for new execution log state changes
  const intervalId = setInterval(async () => {
    try {
      const newLogs = await prisma.executionLog.findMany({
        where: {
          workflowId,
          createdAt: { gt: lastCheck },
        },
        orderBy: { createdAt: 'asc' },
      });

      if (newLogs.length > 0) {
        lastCheck = new Date();
        newLogs.forEach((log) => {
          res.write(`data: ${JSON.stringify({ type: 'LOG_UPDATE', log })}\n\n`);
        });
      }
    } catch (err) {
      console.error('SSE Stream Error:', err.message);
    }
  }, 1500);

  // Clean up client connection disconnect
  req.on('close', () => {
    clearInterval(intervalId);
    res.end();
  });
};

// Aggregated Analytics Controller
const getWorkflowAnalytics = async (req, res) => {
  try {
    const { workflowId } = req.params;

    const [total, successCount, failedCount, metrics] = await Promise.all([
      prisma.executionLog.count({ where: { workflowId } }),
      prisma.executionLog.count({ where: { workflowId, status: 'SUCCESS' } }),
      prisma.executionLog.count({ where: { workflowId, status: 'FAILED' } }),
      prisma.executionLog.aggregate({
        where: { workflowId, status: 'SUCCESS' },
        _avg: { executionMs: true },
      }),
    ]);

    const successRate = total > 0 ? ((successCount / total) * 100).toFixed(1) : 0;
    const avgLatencyMs = Math.round(metrics._avg.executionMs || 0);

    return res.json({
      workflowId,
      totalExecutions: total,
      successCount,
      failedCount,
      successRatePercentage: parseFloat(successRate),
      averageLatencyMs: avgLatencyMs,
    });
  } catch (error) {
    console.error('Analytics Error:', error);
    return res.status(500).json({ error: 'Failed to compute workflow analytics.' });
  }
};

module.exports = {
  getExecutionLogs,
  streamExecutionLogs,
  getWorkflowAnalytics,
};