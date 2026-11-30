const { Worker } = require('bullmq');
const Redis = require('ioredis');
const axios = require('axios');
require('dotenv').config();

const prisma = require('../api-server/config/db')
const redisUrl = process.env.REDIS_URL || 'redis://127.0.0.1:6379';

const connection = new Redis(redisUrl, {
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
});

console.log('🚀 FlowScale Worker Engine initializing...');

// Process Workflow Action Execution
const processWorkflow = async (job) => {
  const { executionLogId, workflowId, actions, payload } = job.data;
  const startTime = Date.now();

  console.log(`[Worker] Processing Job #${job.id} for Execution Log: ${executionLogId}`);

  // Mark status as RUNNING
  await prisma.executionLog.update({
    where: { id: executionLogId },
    data: { status: 'RUNNING' },
  });

  const actionResults = [];
  let executionFailed = false;
  let lastErrorMessage = null;

  // Execute Action Nodes Sequentially
  for (const action of actions || []) {
    const stepStart = Date.now();
    try {
      if (action.type === 'HTTP_REQUEST') {
        const response = await axios({
          method: action.method || 'POST',
          url: action.url,
          headers: action.headers || { 'Content-Type': 'application/json' },
          data: {
            triggerPayload: payload,
            actionConfig: action.data || {},
          },
          timeout: 10000, // 10 second timeout
        });

        actionResults.push({
          actionId: action.id || 'step_1',
          status: 'SUCCESS',
          httpStatus: response.status,
          responseMs: Date.now() - stepStart,
          responseData: response.data,
        });
      }
    } catch (err) {
      executionFailed = true;
      lastErrorMessage = err.message || 'HTTP request failed';

      actionResults.push({
        actionId: action.id || 'step_1',
        status: 'FAILED',
        error: lastErrorMessage,
        responseMs: Date.now() - stepStart,
      });

      break; // Stop execution on first failed step
    }
  }

  const executionTimeMs = Date.now() - startTime;

  if (executionFailed) {
    await prisma.executionLog.update({
      where: { id: executionLogId },
      data: {
        status: 'FAILED',
        actionResults,
        errorMessage: lastErrorMessage,
        executionMs: executionTimeMs,
        retryCount: job.attemptsMade,
        finishedAt: new Date(),
      },
    });

    throw new Error(`Execution ${executionLogId} failed: ${lastErrorMessage}`);
  }

  // Mark as SUCCESS in PostgreSQL
  await prisma.executionLog.update({
    where: { id: executionLogId },
    data: {
      status: 'SUCCESS',
      actionResults,
      executionMs: executionTimeMs,
      retryCount: job.attemptsMade,
      finishedAt: new Date(),
    },
  });

  console.log(`✅ Job #${job.id} COMPLETED successfully in ${executionTimeMs}ms`);
};

// Initialize BullMQ Worker
const worker = new Worker('workflow-execution-queue', processWorkflow, {
  connection,
  concurrency: 5, // Process 5 workflows concurrently
});

worker.on('completed', (job) => {
  console.log(`[Queue] Job #${job.id} has completed.`);
});

worker.on('failed', (job, err) => {
  console.error(`[Queue] Job #${job?.id} failed with error: ${err.message}`);
});