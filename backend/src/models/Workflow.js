const mongoose = require('mongoose')

// Workflow Node Schema
const nodeSchema = new mongoose.Schema({
  id: {
    type: String,
    required: true
  },
  type: {
    type: String,
    enum: ['trigger', 'httpRequest', 'condition'],
    required: true
  },
  position: {
    x: {
      type: Number,
      required: true
    },
    y: {
      type: Number,
      required: true
    }
  },
  config: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  }
}, { _id: false })

// Workflow Edge Schema
const edgeSchema = new mongoose.Schema({
  id: {
    type: String,
    required: true
  },
  source: {
    type: String,
    required: true
  },
  target: {
    type: String,
    required: true
  },
  sourceHandle: {
    type: String,
    enum: ['default', 'true', 'false'],
    default: 'default'
  }
}, { _id: false })

// Main Workflow Schema
const workflowSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  description: {
    type: String,
    trim: true,
    maxlength: 500,
    default: ''
  },
  nodes: {
    type: [nodeSchema],
    default: []
  },
  edges: {
    type: [edgeSchema],
    default: []
  },
  isActive: {
    type: Boolean,
    default: false
  },
  webhookToken: {
    type: String,
    default: undefined,
    select: false
  }
}, {
  timestamps: true
})

// Index for retrieving a user's workflows
workflowSchema.index({ userId: 1, updatedAt: -1 })

workflowSchema.index(
  { webhookToken: 1 },
  {
    unique: true,
    partialFilterExpression: {
      webhookToken: { $type: 'string' }
    }
  }
)

const Workflow = mongoose.model('Workflow', workflowSchema)

module.exports = Workflow