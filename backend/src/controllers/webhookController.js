const Workflow = require('../models/Workflow')
const Execution = require('../models/Execution')
const {
  validateWorkflowForExecution
} = require('../validators/workflowValidator')

// Receive an external webhook and queue workflow execution
const triggerWebhook = async (req, res) => {
  try {
    const { token } = req.params

    if (!token || !/^[a-f0-9]{64}$/i.test(token)) {
      return res.status(404).json({
        success: false,
        message: 'Webhook endpoint not found.'
      })
    }

    const workflow = await Workflow.findOne({
      webhookToken: token
    }).select('+webhookToken')

    if (!workflow) {
      return res.status(404).json({
        success: false,
        message: 'Webhook endpoint not found.'
      })
    }

    const triggerNode = workflow.nodes.find(
      (node) => node.type === 'trigger'
    )

    if (triggerNode?.config?.mode !== 'webhook') {
      return res.status(400).json({
        success: false,
        message: 'Workflow does not have a Webhook Trigger.'
      })
    }

    if (!workflow.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Workflow is not active.'
      })
    }

    const validation = validateWorkflowForExecution(
      workflow.nodes,
      workflow.edges
    )

    if (!validation.isValid) {
      return res.status(400).json({
        success: false,
        message: 'Workflow validation failed.',
        errors: validation.errors
      })
    }

    const safeHeaders = {
      'content-type': req.headers['content-type'],
      'user-agent': req.headers['user-agent'],
      'x-request-id': req.headers['x-request-id']
    }

    Object.keys(safeHeaders).forEach((key) => {
      if (safeHeaders[key] === undefined) {
        delete safeHeaders[key]
      }
    })

    const workflowSnapshot = {
      name: workflow.name,
      nodes: workflow.nodes.map((node) => node.toObject()),
      edges: workflow.edges.map((edge) => edge.toObject()),
      updatedAt: workflow.updatedAt
    }

    const execution = await Execution.create({
      workflowId: workflow._id,
      userId: workflow.userId,
      status: 'queued',
      workflowSnapshot,
      triggerData: {
        body: req.body || {},
        query: req.query || {},
        headers: safeHeaders
      }
    })

    return res.status(202).json({
      success: true,
      message: 'Webhook received. Workflow execution queued.',
      executionId: execution._id,
      status: execution.status
    })
  } catch (error) {
    console.error('Webhook trigger error:', error.message)

    return res.status(500).json({
      success: false,
      message: 'Failed to trigger workflow.'
    })
  }
}

module.exports = {
  triggerWebhook
}