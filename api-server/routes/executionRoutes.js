const express = require('express');
const { requireAuth } = require('../middleware/authMiddleware');
const {
  getExecutionLogs,
  streamExecutionLogs,
  getWorkflowAnalytics,
} = require('../controllers/executionController');

const router = express.Router();

router.get('/:workflowId/logs', requireAuth, getExecutionLogs);
router.get('/:workflowId/stream', streamExecutionLogs); // SSE Endpoint
router.get('/:workflowId/analytics', requireAuth, getWorkflowAnalytics);

module.exports = router;