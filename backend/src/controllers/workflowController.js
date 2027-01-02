const mongoose = require('mongoose')
const Workflow = require('../models/Workflow')

const {
  validateWorkflowForExecution
} = require('../validators/workflowValidator')

// Validate HTTP Request Node Configuration
const validateHttpRequestNodes = (nodes) => {
  const allowedMethods = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']

  const allowedOperators = [
    'equals',
    'notEquals',
    'greaterThan',
    'lessThan',
    'contains',
    'notContains'
  ]

  for (const node of nodes) {
    if (!node || typeof node !== 'object' || Array.isArray(node)) {
      return 'Invalid workflow node.'
    }

    const config = node.config || {}

    if (typeof config !== 'object' || Array.isArray(config)) {
      return 'Invalid node configuration.'
    }

    // Validate Condition Node
    if (node.type === 'condition') {
      if (
        typeof config.leftValue !== 'string' ||
        !config.leftValue.trim()
      ) {
        return 'Condition value to check is required.'
      }

      if (!allowedOperators.includes(config.operator)) {
        return 'Please select a valid condition operator.'
      }

      if (
        typeof config.rightValue !== 'string' ||
        !config.rightValue.trim()
      ) {
        return 'Condition comparison value is required.'
      }

      continue
    }

    // Validate HTTP Request Node
    if (node.type !== 'httpRequest') continue

    const method = config.method || 'GET'

    if (!allowedMethods.includes(method)) {
      return 'Invalid HTTP method.'
    }

    if (typeof config.url !== 'string' || !config.url.trim()) {
      return 'Request URL is required.'
    }

    try {
      const url = new URL(config.url)

      if (!['http:', 'https:'].includes(url.protocol)) {
        return 'Request URL must use HTTP or HTTPS.'
      }
    } catch {
      return 'Please enter a valid Request URL.'
    }

    // Validate Headers
    if (config.headers !== undefined) {
      if (!Array.isArray(config.headers)) {
        return 'Headers must be an array.'
      }

      for (const header of config.headers) {
        if (
          !header ||
          typeof header.key !== 'string' ||
          !header.key.trim() ||
          typeof header.value !== 'string' ||
          !header.value.trim()
        ) {
          return 'Please complete or remove empty header fields.'
        }
      }
    }

    // Validate Query Parameters
    if (config.queryParams !== undefined) {
      if (!Array.isArray(config.queryParams)) {
        return 'Query parameters must be an array.'
      }

      for (const param of config.queryParams) {
        if (
          !param ||
          typeof param.key !== 'string' ||
          !param.key.trim() ||
          typeof param.value !== 'string' ||
          !param.value.trim()
        ) {
          return 'Please complete or remove empty query parameter fields.'
        }
      }
    }

    // Validate JSON Body
    if (['POST', 'PUT', 'PATCH'].includes(method)) {
      if (config.body !== undefined && config.body !== '') {
        if (typeof config.body !== 'string') {
          return 'Request Body must be a JSON string.'
        }

        try {
          JSON.parse(config.body)
        } catch {
          return 'Request Body must contain valid JSON.'
        }
      }
    }

    // Validate Timeout
    const timeout = config.timeout ?? 10000

    if (
      !Number.isInteger(timeout) ||
      timeout < 1000 ||
      timeout > 120000
    ) {
      return 'Timeout must be between 1000 and 120000 milliseconds.'
    }
  }

  return null
}

// Create Workflow
const createWorkflow = async (req, res) => {
  try {
    const { name, description, nodes, edges } = req.body

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Workflow name is required'
      })
    }

    if (
      (nodes !== undefined && !Array.isArray(nodes)) ||
      (edges !== undefined && !Array.isArray(edges))
    ) {
      return res.status(400).json({
        success: false,
        message: 'Nodes and edges must be arrays'
      })
    }

    const validationError = validateHttpRequestNodes(nodes || [])

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError
      })
    }

    const triggerNode = (nodes || []).find(
      (node) => node.type === 'trigger'
    )

    const webhookToken =
      triggerNode?.config?.mode === 'webhook'
        ? require('node:crypto').randomBytes(32).toString('hex')
        : undefined

    const workflow = await Workflow.create({
      userId: req.user.userId,
      name: name.trim(),
      description: description || '',
      nodes: nodes || [],
      edges: edges || [],
      webhookToken
    })

    res.status(201).json({
      success: true,
      message: 'Workflow created successfully',
      workflow
    })
  } catch (error) {
    console.error('Create workflow error:', error.message)

    res.status(500).json({
      success: false,
      message: 'Failed to create workflow'
    })
  }
}

// Get All Workflows
const getWorkflows = async (req, res) => {
  try {
    const workflows = await Workflow.find({
      userId: req.user.userId
    }).sort({ updatedAt: -1 })

    res.status(200).json({
      success: true,
      count: workflows.length,
      workflows
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve workflows'
    })
  }
}

// Get Single Workflow
const getWorkflow = async (req, res) => {
  try {
    const { id } = req.params

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid workflow ID'
      })
    }

    const workflow = await Workflow.findOne({
      _id: id,
      userId: req.user.userId
    })

    if (!workflow) {
      return res.status(404).json({
        success: false,
        message: 'Workflow not found'
      })
    }

    res.status(200).json({
      success: true,
      workflow
    })
  } catch (error) {
    console.error('Get workflow error:', error)

    res.status(500).json({
      success: false,
      message: 'Failed to retrieve workflow'
    })
  }
}

// Update Workflow
const updateWorkflow = async (req, res) => {
  try {
    const { id } = req.params
    const { name, description, nodes, edges, isActive } = req.body

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid workflow ID'
      })
    }

    if (
      (nodes !== undefined && !Array.isArray(nodes)) ||
      (edges !== undefined && !Array.isArray(edges))
    ) {
      return res.status(400).json({
        success: false,
        message: 'Nodes and edges must be arrays'
      })
    }

    if (nodes !== undefined) {
      const validationError = validateHttpRequestNodes(nodes)

      if (validationError) {
        return res.status(400).json({
          success: false,
          message: validationError
        })
      }
    }

    const workflow = await Workflow.findOne({
      _id: id,
      userId: req.user.userId
    }).select('+webhookToken')

    if (!workflow) {
      return res.status(404).json({
        success: false,
        message: 'Workflow not found'
      })
    }

    if (name !== undefined) {
      if (typeof name !== 'string' || !name.trim()) {
        return res.status(400).json({
          success: false,
          message: 'Workflow name cannot be empty'
        })
      }

      workflow.name = name.trim()
    }

    if (description !== undefined) {
      workflow.description = description
    }

    if (nodes !== undefined) {
      workflow.nodes = nodes

      const triggerNode = nodes.find(
        (node) => node.type === 'trigger'
      )

      if (triggerNode?.config?.mode === 'webhook') {
        if (!workflow.webhookToken) {
          workflow.webhookToken =
            require('node:crypto').randomBytes(32).toString('hex')
        }
      } else {
        workflow.webhookToken = undefined
      }
    }

    if (edges !== undefined) {
      workflow.edges = edges
    }

    if (isActive !== undefined) {
      workflow.isActive = isActive
    }

    await workflow.save()

    res.status(200).json({
      success: true,
      message: 'Workflow updated successfully',
      workflow
    })
  } catch (error) {
    console.error('Update workflow error:', error.message)

    res.status(500).json({
      success: false,
      message: 'Failed to update workflow'
    })
  }
}

// Delete Workflow
const deleteWorkflow = async (req, res) => {
  try {
    const { id } = req.params

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid workflow ID'
      })
    }

    const workflow = await Workflow.findOneAndDelete({
      _id: id,
      userId: req.user.userId
    })

    if (!workflow) {
      return res.status(404).json({
        success: false,
        message: 'Workflow not found'
      })
    }

    res.status(200).json({
      success: true,
      message: 'Workflow deleted successfully'
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to delete workflow'
    })
  }
}

// Validate Workflow Before Execution
const validateWorkflow = async (req, res) => {
  try {
    const { id } = req.params

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid workflow ID'
      })
    }

    const workflow = await Workflow.findOne({
      _id: id,
      userId: req.user.userId
    })

    if (!workflow) {
      return res.status(404).json({
        success: false,
        message: 'Workflow not found'
      })
    }

    const validation = validateWorkflowForExecution(
      workflow.nodes,
      workflow.edges
    )

    return res.status(200).json({
      success: true,
      message: validation.isValid
        ? 'Workflow validation successful.'
        : 'Workflow validation failed.',
      isValid: validation.isValid,
      errors: validation.errors
    })
  } catch (error) {
    console.error('Workflow validation error:', error.message)

    return res.status(500).json({
      success: false,
      message: 'Failed to validate workflow.'
    })
  }
}

// Get Webhook Details
const getWebhookDetails = async (req, res) => {
  try {
    const { id } = req.params

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid workflow ID'
      })
    }

    const workflow = await Workflow.findOne({
      _id: id,
      userId: req.user.userId
    }).select('+webhookToken')

    if (!workflow) {
      return res.status(404).json({
        success: false,
        message: 'Workflow not found'
      })
    }

    if (!workflow.webhookToken) {
      return res.status(400).json({
        success: false,
        message: 'This workflow does not have a Webhook Trigger.'
      })
    }

    const webhookUrl =
      `${req.protocol}://${req.get('host')}/api/webhooks/${workflow.webhookToken}`

    return res.status(200).json({
      success: true,
      webhookUrl,
      isActive: workflow.isActive
    })
  } catch (error) {
    console.error('Get webhook details error:', error.message)

    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve webhook details.'
    })
  }
}

module.exports = {
  createWorkflow,
  getWorkflows,
  getWorkflow,
  updateWorkflow,
  deleteWorkflow,
  validateWorkflow,
  getWebhookDetails
}
