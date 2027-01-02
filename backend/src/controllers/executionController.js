const mongoose = require('mongoose')

const Workflow = require('../models/Workflow')
const Execution = require('../models/Execution')

const {
  validateWorkflowForExecution
} = require('../validators/workflowValidator')

// Create Workflow Execution
const createExecution = async (req, res) => {
  try {
    const { workflowId } = req.params

    // Validate Workflow ID
    if (!mongoose.isValidObjectId(workflowId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid workflow ID.'
      })
    }

    // Find Workflow Belonging to Authenticated User
    const workflow = await Workflow.findOne({
      _id: workflowId,
      userId: req.user.userId
    })

    if (!workflow) {
      return res.status(404).json({
        success: false,
        message: 'Workflow not found.'
      })
    }

    // Validate Workflow Before Execution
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

    // Create Immutable Workflow Snapshot
    const workflowSnapshot = {
      name: workflow.name,
      nodes: workflow.nodes.map((node) => node.toObject()),
      edges: workflow.edges.map((edge) => edge.toObject()),
      updatedAt: workflow.updatedAt
    }

    // Create Execution Record
    const execution = await Execution.create({
      workflowId: workflow._id,
      userId: req.user.userId,
      status: 'queued',
      workflowSnapshot
    })

    return res.status(202).json({
      success: true,
      message: 'Workflow execution queued successfully.',
      execution: {
        _id: execution._id,
        workflowId: execution.workflowId,
        status: execution.status,
        createdAt: execution.createdAt
      }
    })
  } catch (error) {
    console.error('Create execution error:', error.message)

    return res.status(500).json({
      success: false,
      message: 'Failed to start workflow execution.'
    })
  }
}

// Get Execution History
const getExecutions = async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1)
    const limit = 10
    const skip = (page - 1) * limit

    const [executions, total] = await Promise.all([
      Execution.find({
        userId: req.user.userId
      })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .select('-workflowSnapshot -triggerData -nodeResults'),

      Execution.countDocuments({
        userId: req.user.userId
      })
    ])

    return res.status(200).json({
      success: true,
      executions,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      }
    })
  } catch (error) {
    console.error('Get executions error:', error.message)

    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve execution history.'
    })
  }
}

// Get Workflow Execution Details
const getExecution = async (req, res) => {
  try {
    const { executionId } = req.params

    // Validate Execution ID
    if (!mongoose.isValidObjectId(executionId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid execution ID.'
      })
    }

    // Find Execution Belonging to Authenticated User
    const execution = await Execution.findOne({
      _id: executionId,
      userId: req.user.userId
    })

    if (!execution) {
      return res.status(404).json({
        success: false,
        message: 'Execution not found.'
      })
    }

    return res.status(200).json({
      success: true,
      execution
    })
  } catch (error) {
    console.error('Get execution error:', error.message)

    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve execution.'
    })
  }
}

module.exports = {
  createExecution,
  getExecutions,
  getExecution
}