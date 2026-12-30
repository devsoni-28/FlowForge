const mongoose = require('mongoose')
const Workflow = require('../models/Workflow')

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

    const workflow = await Workflow.create({
      userId: req.user.userId,
      name: name.trim(),
      description: description || '',
      nodes: nodes || [],
      edges: edges || []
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

    const updates = {}

    if (name !== undefined) {
      if (typeof name !== 'string' || !name.trim()) {
        return res.status(400).json({
          success: false,
          message: 'Workflow name cannot be empty'
        })
      }

      updates.name = name.trim()
    }

    if (description !== undefined) updates.description = description
    if (nodes !== undefined) updates.nodes = nodes
    if (edges !== undefined) updates.edges = edges
    if (isActive !== undefined) updates.isActive = isActive

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No valid fields provided for update'
      })
    }

    const workflow = await Workflow.findOneAndUpdate(
      {
        _id: id,
        userId: req.user.userId
      },
      updates,
      {
        new: true,
        runValidators: true
      }
    )

    if (!workflow) {
      return res.status(404).json({
        success: false,
        message: 'Workflow not found'
      })
    }

    res.status(200).json({
      success: true,
      message: 'Workflow updated successfully',
      workflow
    })
  } catch (error) {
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

module.exports = {
  createWorkflow,
  getWorkflows,
  getWorkflow,
  updateWorkflow,
  deleteWorkflow
}