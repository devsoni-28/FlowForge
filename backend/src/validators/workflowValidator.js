// Allowed workflow node types
const allowedNodeTypes = [
  'trigger',
  'httpRequest',
  'condition'
]

// Allowed HTTP methods
const allowedMethods = [
  'GET',
  'POST',
  'PUT',
  'PATCH',
  'DELETE'
]

// Allowed Condition operators
const allowedOperators = [
  'equals',
  'notEquals',
  'greaterThan',
  'lessThan',
  'contains',
  'notContains'
]

// Validate individual node configurations
const validateWorkflowNodes = (nodes) => {
  const errors = []

  if (!Array.isArray(nodes)) {
    return ['Workflow nodes must be an array.']
  }

  nodes.forEach((node, index) => {
    const label = `Node ${index + 1}`

    if (!node || typeof node !== 'object' || Array.isArray(node)) {
      errors.push(`${label}: Invalid workflow node.`)
      return
    }

    if (!node.id || typeof node.id !== 'string') {
      errors.push(`${label}: Node ID is required.`)
    }

    if (!allowedNodeTypes.includes(node.type)) {
      errors.push(`${label}: Invalid node type.`)
      return
    }

    const config = node.config

    if (
      !config ||
      typeof config !== 'object' ||
      Array.isArray(config)
    ) {
      errors.push(`${label}: Invalid node configuration.`)
      return
    }

    // Trigger Node
    if (node.type === 'trigger') {
      const allowedModes = ['manual', 'webhook']

      if (!allowedModes.includes(config.mode)) {
        errors.push(`${label}: Invalid trigger mode.`)
      }

      return
    }

    // Condition Node
    if (node.type === 'condition') {
      if (
        typeof config.leftValue !== 'string' ||
        !config.leftValue.trim()
      ) {
        errors.push(`${label}: Condition value to check is required.`)
      }

      if (!allowedOperators.includes(config.operator)) {
        errors.push(`${label}: Please select a valid condition operator.`)
      }

      if (
        typeof config.rightValue !== 'string' ||
        !config.rightValue.trim()
      ) {
        errors.push(`${label}: Condition comparison value is required.`)
      }

      return
    }

    // HTTP Request Node
    const method = config.method || 'GET'

    if (!allowedMethods.includes(method)) {
      errors.push(`${label}: Invalid HTTP method.`)
    }

    if (typeof config.url !== 'string' || !config.url.trim()) {
      errors.push(`${label}: Request URL is required.`)
    } else {
      try {
        const url = new URL(config.url)

        if (!['http:', 'https:'].includes(url.protocol)) {
          errors.push(`${label}: Request URL must use HTTP or HTTPS.`)
        }
      } catch {
        errors.push(`${label}: Please enter a valid Request URL.`)
      }
    }

    // Headers
    if (config.headers !== undefined) {
      if (!Array.isArray(config.headers)) {
        errors.push(`${label}: Headers must be an array.`)
      } else {
        config.headers.forEach((header) => {
          if (
            !header ||
            typeof header.key !== 'string' ||
            !header.key.trim() ||
            typeof header.value !== 'string' ||
            !header.value.trim()
          ) {
            errors.push(`${label}: Please complete or remove empty header fields.`)
          }
        })
      }
    }

    // Query Parameters
    if (config.queryParams !== undefined) {
      if (!Array.isArray(config.queryParams)) {
        errors.push(`${label}: Query parameters must be an array.`)
      } else {
        config.queryParams.forEach((param) => {
          if (
            !param ||
            typeof param.key !== 'string' ||
            !param.key.trim() ||
            typeof param.value !== 'string' ||
            !param.value.trim()
          ) {
            errors.push(`${label}: Please complete or remove empty query parameter fields.`)
          }
        })
      }
    }

    // JSON Body
    if (['POST', 'PUT', 'PATCH'].includes(method)) {
      if (config.body !== undefined && config.body !== '') {
        if (typeof config.body !== 'string') {
          errors.push(`${label}: Request Body must be a JSON string.`)
        } else {
          try {
            JSON.parse(config.body)
          } catch {
            errors.push(`${label}: Request Body must contain valid JSON.`)
          }
        }
      }
    }

    // Timeout
    const timeout = config.timeout ?? 10000

    if (
      !Number.isInteger(timeout) ||
      timeout < 1000 ||
      timeout > 120000
    ) {
      errors.push(`${label}: Timeout must be between 1000 and 120000 milliseconds.`)
    }
  })

  return errors
}

// Validate workflow connections and structure
const validateWorkflowStructure = (nodes, edges) => {
  const errors = []

  if (!Array.isArray(nodes) || !Array.isArray(edges)) {
    return ['Workflow nodes and edges must be arrays.']
  }

  const nodeMap = new Map()

  // Check node IDs and duplicates
  nodes.forEach((node, index) => {
    if (!node || typeof node !== 'object' || Array.isArray(node)) {
      return
    }

    if (!node.id || typeof node.id !== 'string') {
      return
    }

    if (nodeMap.has(node.id)) {
      errors.push(`Duplicate node ID: ${node.id}.`)
    } else {
      nodeMap.set(node.id, node)
    }
  })

  // Check trigger count
  const triggers = nodes.filter(
    (node) => node?.type === 'trigger'
  )

  if (triggers.length !== 1) {
    errors.push('A workflow must contain exactly one Trigger node.')
  }

  const trigger = triggers[0]

  const adjacencyList = new Map()

  nodeMap.forEach((node, id) => {
    adjacencyList.set(id, [])
  })

  const connectionSet = new Set()
  const edgeIdSet = new Set()
  const conditionBranches = new Map()

  // Validate edges
  edges.forEach((edge, index) => {
    if (!edge || typeof edge !== 'object' || Array.isArray(edge)) {
      errors.push(`Connection ${index + 1}: Invalid connection.`)
      return
    }

    const { id, source, target, sourceHandle } = edge

    if (!id || typeof id !== 'string') {
      errors.push(`Connection ${index + 1}: Connection ID is required.`)
    } else if (edgeIdSet.has(id)) {
      errors.push(`Duplicate connection ID: ${id}.`)
    } else {
      edgeIdSet.add(id)
    }

    if (!nodeMap.has(source) || !nodeMap.has(target)) {
      errors.push(`Connection ${index + 1}: Source or target node does not exist.`)
      return
    }

    if (source === target) {
      errors.push(`Connection ${index + 1}: Self-connections are not allowed.`)
      return
    }

    const connectionKey = JSON.stringify([
      source,
      sourceHandle || 'default',
      target
    ])

    if (connectionSet.has(connectionKey)) {
      errors.push(`Connection ${index + 1}: Duplicate connection is not allowed.`)
      return
    }

    connectionSet.add(connectionKey)

    const sourceNode = nodeMap.get(source)
    const targetNode = nodeMap.get(target)

    const handle = sourceHandle || 'default'

    // Validate source handles
    if (sourceNode.type === 'condition') {
      if (!['true', 'false'].includes(handle)) {
        errors.push(`Connection ${index + 1}: Condition connections must use True or False handles.`)
        return
      }
    } else if (handle !== 'default') {
      errors.push(`Connection ${index + 1}: Invalid output handle.`)
      return
    }

    // Trigger cannot have incoming connections
    if (targetNode.type === 'trigger') {
      errors.push('Trigger nodes cannot have incoming connections.')
    }

    adjacencyList.get(source).push(target)

    // Track Condition branches
    if (sourceNode.type === 'condition') {
      if (!conditionBranches.has(source)) {
        conditionBranches.set(source, {
          true: 0,
          false: 0
        })
      }

      conditionBranches.get(source)[handle] += 1
    }
  })

  // Every Condition must have one True and one False connection
  nodes.forEach((node) => {
    if (node?.type !== 'condition' || !node.id) return

    const branches = conditionBranches.get(node.id) || {
      true: 0,
      false: 0
    }

    if (branches.true !== 1) {
      errors.push(`Condition "${node.id}" must have exactly one True connection.`)
    }

    if (branches.false !== 1) {
      errors.push(`Condition "${node.id}" must have exactly one False connection.`)
    }
  })

  // Check reachability from Trigger
  if (trigger && nodeMap.has(trigger.id)) {
    const visited = new Set()
    const queue = [trigger.id]

    while (queue.length > 0) {
      const current = queue.shift()

      if (visited.has(current)) continue

      visited.add(current)

      const neighbours = adjacencyList.get(current) || []

      neighbours.forEach((next) => {
        if (!visited.has(next)) {
          queue.push(next)
        }
      })
    }

    nodes.forEach((node) => {
      if (node?.id && !visited.has(node.id)) {
        errors.push(`Node "${node.id}" is not connected to the Trigger node.`)
      }
    })
  }

  // Detect cycles using DFS
  const visited = new Set()
  const recursionStack = new Set()

  const hasCycle = (nodeId) => {
    visited.add(nodeId)
    recursionStack.add(nodeId)

    const neighbours = adjacencyList.get(nodeId) || []

    for (const neighbour of neighbours) {
      if (!visited.has(neighbour)) {
        if (hasCycle(neighbour)) return true
      } else if (recursionStack.has(neighbour)) {
        return true
      }
    }

    recursionStack.delete(nodeId)

    return false
  }

  for (const nodeId of nodeMap.keys()) {
    if (!visited.has(nodeId) && hasCycle(nodeId)) {
      errors.push('Workflow contains a cycle. Cyclic connections are not allowed.')
      break
    }
  }

  return errors
}

// Validate workflow before execution
const validateWorkflowForExecution = (nodes, edges) => {
  const nodeErrors = validateWorkflowNodes(nodes)
  const structureErrors = validateWorkflowStructure(nodes, edges)

  return {
    isValid: nodeErrors.length === 0 && structureErrors.length === 0,
    errors: [...nodeErrors, ...structureErrors]
  }
}

module.exports = {
  validateWorkflowNodes,
  validateWorkflowStructure,
  validateWorkflowForExecution
}