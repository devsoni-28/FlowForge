const mongoose = require('mongoose')

// Node Execution Result Schema
const nodeResultSchema = new mongoose.Schema({
  nodeId: {
    type: String,
    required: true
  },
  nodeType: {
    type: String,
    enum: ['trigger', 'httpRequest', 'condition'],
    required: true
  },
  status: {
    type: String,
    enum: ['success', 'failed', 'skipped'],
    required: true
  },
  input: {
    type: mongoose.Schema.Types.Mixed
  },
  output: {
    type: mongoose.Schema.Types.Mixed
  },
  error: {
    type: String,
    default: null
  },
  startedAt: Date,
  finishedAt: Date
}, { _id: false })

// Main Execution Schema
const executionSchema = new mongoose.Schema({
  workflowId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Workflow',
    required: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  status: {
    type: String,
    enum: ['queued', 'running', 'success', 'failed'],
    default: 'queued'
  },
  workflowSnapshot: {
    type: mongoose.Schema.Types.Mixed,
    required: true
  },
  triggerData: {
    type: mongoose.Schema.Types.Mixed,
    default: null
  },
  nodeResults: {
    type: [nodeResultSchema],
    default: []
  },
  error: {
    type: String,
    default: null
  },
  startedAt: {
    type: Date,
    default: null
  },
  finishedAt: {
    type: Date,
    default: null
  },
  lockedAt: {
    type: Date,
    default: null
  },
  workerId: {
    type: String,
    default: null
  }
}, {
  timestamps: true
})

// Indexes for execution history and worker queue
executionSchema.index({ workflowId: 1, startedAt: -1 })
executionSchema.index({ userId: 1, startedAt: -1 })
executionSchema.index({ status: 1, createdAt: 1 })

const Execution = mongoose.model('Execution', executionSchema)

module.exports = Execution
