const { randomUUID } = require('node:crypto')
const Execution = require('../models/Execution')
const { executeWorkflow } = require('./executionEngine')
const connectDB = require('../../config/db')

const workerId = randomUUID()

// Claim the oldest queued execution.
const claimNextExecution = async () => {
  return Execution.findOneAndUpdate(
    { status: 'queued' },
    {
      $set: {
        status: 'running',
        lockedAt: new Date(),
        startedAt: new Date(),
        workerId
      }
    },
    {
      sort: { createdAt: 1 },
      returnDocument: 'after'
    }
  )
}

// Process one execution and save its results.
const processExecution = async (execution) => {
  let result

  try {
    result = await executeWorkflow(
      execution.workflowSnapshot,
      execution.triggerData
    )
  } catch (error) {
    console.error('Execution engine error:', error)

    result = {
      status: 'failed',
      error: error.message || 'Workflow execution failed.',
      nodeResults: []
    }
  }

  const update = await Execution.updateOne(
    {
      _id: execution._id,
      status: 'running',
      workerId
    },
    {
      $set: {
        status: result.status,
        error: result.error,
        nodeResults: result.nodeResults,
        finishedAt: new Date(),
        lockedAt: null,
        workerId: null
      }
    }
  )

  if (update.matchedCount !== 1) {
    throw new Error('Execution result was not saved.')
  }
}

module.exports = {
  claimNextExecution,
  processExecution
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const startWorker = async () => {
  require('dotenv').config()
  await connectDB()

  console.log(`Execution worker started: ${workerId}`)

  while (true) {
    try {
      const execution = await claimNextExecution()

      if (execution) {
        await processExecution(execution)
        console.log(`Execution finished: ${execution._id}`)
      } else {
        await sleep(2000)
      }
    } catch (error) {
      console.error('Worker error:', error.message)
      await sleep(2000)
    }
  }
}

if (require.main === module) {
  startWorker().catch((error) => {
    console.error('Worker startup failed:', error.message)
    process.exit(1)
  })
}