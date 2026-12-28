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
    enum: ['running', 'success', 'failed'],
    default: 'running'
  },
  workflowSnapshot: {
    type: mongoose.Schema.Types.Mixed,
    required: true
  },
  nodeResults: {
    type: [nodeResultSchema],
    default: []
  },
  startedAt: {
    type: Date,
    default: Date.now
  },
  finishedAt: {
    type: Date,
    default: null
  }
}, {
  timestamps: true
})

// Indexes for execution history
executionSchema.index({ workflowId: 1, startedAt: -1 })
executionSchema.index({ userId: 1, startedAt: -1 })

const Execution = mongoose.model('Execution', executionSchema)

module.exports = Execution