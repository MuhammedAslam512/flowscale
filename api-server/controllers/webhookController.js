const prisma = require('../config/db');
const { workflowQueue } = require('../queues/workflowQueue');

// High-Throughput Webhook Ingestion Endpoint
const ingestWebhook = async (req, res) => {
  const startTime = Date.now();
  try {
    const { workflowId } = req.params;
    const triggerPayload = req.body || {};

    // 1. Validate Workflow Existence & Active Status
    const workflow = await prisma.workflow.findUnique({
      where: { id: workflowId },
      select: { id: true, status: true, workspaceId: true, name: true, actions: true },
    });

    if (!workflow) {
      return res.status(404).json({ error: `Workflow not found: ${workflowId}` });
    }

    if (workflow.status !== 'ACTIVE') {
      return res.status(400).json({
        error: `Workflow '${workflow.name}' is currently ${workflow.status}. Activate it to process webhooks.`,
      });
    }

    // 2. Create Initial ExecutionLog Record in PostgreSQL
    const executionLog = await prisma.executionLog.create({
      data: {
        workflowId: workflow.id,
        status: 'PENDING',
        triggerData: triggerPayload,
        retryCount: 0,
      },
    });

    // 3. Enqueue Job into BullMQ Queue
    const job = await workflowQueue.add(
      'process-workflow-execution',
      {
        executionLogId: executionLog.id,
        workflowId: workflow.id,
        actions: workflow.actions,
        payload: triggerPayload,
      },
      { jobId: executionLog.id }
    );

    const latency = Date.now() - startTime;

    // 4. Return Instant 202 Accepted Response
    return res.status(202).json({
      message: 'Webhook payload accepted and enqueued for execution.',
      executionId: executionLog.id,
      jobId: job.id,
      status: 'PENDING',
      ingestionLatencyMs: latency,
    });
  } catch (error) {
    console.error('Webhook Ingestion Error:', error);
    return res.status(500).json({ error: 'Internal server error during webhook ingestion.' });
  }
};

module.exports = { ingestWebhook };