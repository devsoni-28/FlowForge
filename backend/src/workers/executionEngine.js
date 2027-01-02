const {
  executeHttpRequest
} = require('./httpRequestExecutor')

// Find the next node in the workflow
const getNextNode = (currentNode, edges, nodes, branch = 'default') => {
  const outgoingEdges = edges.filter((edge) => {
    return (
      edge.source === currentNode.id &&
      (edge.sourceHandle || 'default') === branch
    )
  })

  if (outgoingEdges.length === 0) {
    return null
  }

  if (outgoingEdges.length > 1) {
    throw new Error(
      `Node ${currentNode.id} has multiple outgoing connections for branch "${branch}".`
    )
  }

  const nextNodeId = outgoingEdges[0].target

  return nodes.find((node) => node.id === nextNodeId) || null
}

// Resolve expressions from previous node results
const resolveExpression = (value, nodeResults) => {
  const resolvePath = (expression) => {
    const parts = expression.trim().split('.')
    const nodeId = parts.shift()

    if (
      !nodeId ||
      parts.some((part) =>
        ['__proto__', 'prototype', 'constructor'].includes(part)
      )
    ) {
      throw new Error(`Invalid expression: {{${expression}}}`)
    }

    const nodeResult = nodeResults.find(
      (result) => result.nodeId === nodeId
    )

    if (!nodeResult || nodeResult.status !== 'success') {
      throw new Error(`Cannot resolve expression: {{${expression}}}`)
    }

    let result = nodeResult.output

    for (const part of parts) {
      if (
        result === null ||
        result === undefined ||
        !Object.prototype.hasOwnProperty.call(Object(result), part)
      ) {
        throw new Error(`Invalid expression path: {{${expression}}}`)
      }

      result = result[part]
    }

    if (result === undefined) {
      throw new Error(`Expression returned undefined: {{${expression}}}`)
    }

    return result
  }

  if (typeof value === 'string') {
    const exactMatch = value.match(/^\{\{([^}]+)\}\}$/)

    // Preserve the original data type
    if (exactMatch) {
      return resolvePath(exactMatch[1])
    }

    // Resolve expressions inside regular text
    return value.replace(
      /\{\{([^}]+)\}\}/g,
      (match, expression) => {
        const result = resolvePath(expression)

        if (result === null) return 'null'

        if (typeof result === 'object') {
          return JSON.stringify(result)
        }

        return String(result)
      }
    )
  }

  // Resolve arrays recursively
  if (Array.isArray(value)) {
    return value.map((item) =>
      resolveExpression(item, nodeResults)
    )
  }

  // Resolve nested objects recursively
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [
        key,
        resolveExpression(item, nodeResults)
      ])
    )
  }

  return value
}

// Evaluate a Condition node
const evaluateCondition = (config, nodeResults) => {
  const leftValue = resolveExpression(
    config.leftValue,
    nodeResults
  )

  const rightValue = resolveExpression(
    config.rightValue,
    nodeResults
  )

  const normalize = (value) => {
    if (typeof value !== 'string') return value

    const trimmed = value.trim()

    if (trimmed !== '' && !Number.isNaN(Number(trimmed))) {
      return Number(trimmed)
    }

    if (trimmed === 'true') return true
    if (trimmed === 'false') return false

    return value
  }

  const left = normalize(leftValue)
  const right = normalize(rightValue)

  switch (config.operator) {
    case 'equals':
      return JSON.stringify(left) === JSON.stringify(right)

    case 'notEquals':
      return JSON.stringify(left) !== JSON.stringify(right)

    case 'greaterThan':
      if (typeof left !== 'number' || typeof right !== 'number') {
        throw new Error('greaterThan requires numeric values.')
      }
      return left > right

    case 'lessThan':
      if (typeof left !== 'number' || typeof right !== 'number') {
        throw new Error('lessThan requires numeric values.')
      }
      return left < right

    case 'contains':
      if (typeof left === 'string') {
        return left.includes(String(right))
      }

      if (Array.isArray(left)) {
        return left.includes(right)
      }

      throw new Error('contains requires a string or array.')

    case 'notContains':
      if (typeof left === 'string') {
        return !left.includes(String(right))
      }

      if (Array.isArray(left)) {
        return !left.includes(right)
      }

      throw new Error('notContains requires a string or array.')

    default:
      throw new Error(
        `Unsupported condition operator: ${config.operator}`
      )
  }
}

// Execute an HTTP Request workflow node
const executeHttpNode = async (node, nodeResults) => {
  const resolvedConfig = resolveExpression(
    node.config,
    nodeResults
  )

  const response = await executeHttpRequest(resolvedConfig)

  const output = {
    status: response.status,
    headers: response.headers,
    data: response.data
  }

  if (response.status >= 400) {
    const error = new Error(
      `HTTP request failed with status ${response.status}.`
    )

    error.output = output

    throw error
  }

  return output
}

// Execute a workflow node based on its type
const executeNode = async (node, nodeResults, triggerData = null) => {
  switch (node.type) {
    case 'trigger':
      return {
        output: {
          triggered: true,
          mode: node.config.mode,
          ...(node.config.mode === 'webhook' && triggerData
            ? {
              body: triggerData.body,
              query: triggerData.query,
              headers: triggerData.headers
            }
            : {})
        },
        branch: 'default'
      }

    case 'httpRequest': {
      const output = await executeHttpNode(node, nodeResults)

      return {
        output,
        branch: 'default'
      }
    }

    case 'condition': {
      const result = evaluateCondition(
        node.config,
        nodeResults
      )

      return {
        output: {
          result
        },
        branch: result ? 'true' : 'false'
      }
    }

    default:
      throw new Error(`Unsupported node type: ${node.type}`)
  }
}

// Execute a complete workflow from its trigger node
const executeWorkflow = async (workflowSnapshot, triggerData = null) => {
  const { nodes, edges } = workflowSnapshot

  const nodeResults = []
  const visitedNodes = new Set()

  const triggerNode = nodes.find(
    (node) => node.type === 'trigger'
  )

  if (!triggerNode) {
    throw new Error('Workflow does not contain a trigger node.')
  }

  let currentNode = triggerNode

  while (currentNode) {
    if (visitedNodes.has(currentNode.id)) {
      return {
        status: 'failed',
        error: 'Workflow contains a cycle.',
        nodeResults
      }
    }

    if (visitedNodes.size >= 100) {
      return {
        status: 'failed',
        error: 'Workflow exceeded the maximum execution limit.',
        nodeResults
      }
    }

    visitedNodes.add(currentNode.id)

    const startedAt = new Date()

    try {
      const result = await executeNode(
        currentNode,
        nodeResults,
        currentNode.type === 'trigger' ? triggerData : null
      )

      nodeResults.push({
        nodeId: currentNode.id,
        nodeType: currentNode.type,
        status: 'success',
        input: currentNode.type === 'trigger'
          ? triggerData
          : currentNode.config,
        output: result.output,
        startedAt,
        finishedAt: new Date()
      })

      currentNode = getNextNode(
        currentNode,
        edges,
        nodes,
        result.branch
      )
    } catch (error) {
      nodeResults.push({
        nodeId: currentNode.id,
        nodeType: currentNode.type,
        status: 'failed',
        input: currentNode.config,
        output: error.output || null,
        error: error.message,
        startedAt,
        finishedAt: new Date()
      })

      return {
        status: 'failed',
        error: error.message,
        nodeResults
      }
    }
  }

  return {
    status: 'success',
    error: null,
    nodeResults
  }
}

module.exports = {
  getNextNode,
  resolveExpression,
  evaluateCondition,
  executeHttpNode,
  executeNode,
  executeWorkflow
}