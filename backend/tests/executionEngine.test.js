const test = require('node:test')
const assert = require('node:assert/strict')

const httpExecutor = require('../src/workers/httpRequestExecutor')

test('workflow fails when an HTTP request returns 500', async (t) => {
  t.mock.method(httpExecutor, 'executeHttpRequest', async () => ({
    status: 500,
    headers: {},
    data: { message: 'Internal server error' }
  }))

  const { executeWorkflow } = require('../src/workers/executionEngine')

  const workflow = {
    nodes: [
      {
        id: 'trigger-1',
        type: 'trigger',
        config: { mode: 'manual' }
      },
      {
        id: 'http-1',
        type: 'httpRequest',
        config: {}
      }
    ],
    edges: [
      {
        source: 'trigger-1',
        target: 'http-1'
      }
    ]
  }

  const result = await executeWorkflow(workflow)

  assert.equal(result.status, 'failed')
  assert.equal(result.error, 'HTTP request failed with status 500.')
  assert.equal(result.nodeResults.length, 2)

  const httpResult = result.nodeResults[1]

  assert.equal(httpResult.status, 'failed')
  assert.equal(httpResult.output.status, 500)
  assert.equal(httpResult.output.data.message, 'Internal server error')
})