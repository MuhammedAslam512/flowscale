const express = require('express')
const prisma = require('../config/db')
const { requireAuth } = require('../middleware/authMiddleware')

const router = express.Router();

router.post('/', requireAuth, async (req, res) => {
    try {
        const { name, description, workspaceId, triggerType, triggerConfig, actions } = req.body;

        if (!name || !workspaceId) {
            return res.status(400).json({ error: 'Workflow name and workspaceId are required' })
        }

        const workflow = await prisma.workflow.create({
            data: {
                name,
                description: description || '',
                workspaceId,
                triggerType: triggerType || 'WEBHOOK',
                triggerConfig: triggerConfig || {},
                actions: actions || [],
                status: 'ACTIVE',
            }
        });

        return res.status(201).json({ message: 'Workflow created successfully ', workflow })
    } catch (error) {
        console.error('Workflow Creation Error', error);
        return res.status(500).json({ error: 'Failed to create workflow' })
    }
})


module.exports = router;

