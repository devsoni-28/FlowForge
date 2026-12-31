import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'

import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  Handle,
  Position,
  addEdge,
  useNodesState,
  useEdgesState
} from '@xyflow/react'

import {
  createWorkflow,
  getWorkflow,
  updateWorkflow
} from '../../services/workflowApi'

import './WorkflowEditor.css'

const nodeItems = [
  { label: 'Manual Trigger', type: 'trigger', config: { mode: 'manual' } },
  { label: 'Webhook Trigger', type: 'trigger', config: { mode: 'webhook' } },
  { label: 'HTTP Request', type: 'httpRequest', config: {} },
  { label: 'Condition', type: 'condition', config: {} }
]

const WorkflowNode = ({ data }) => (
  <div className="workflow-node">
    {data.kind !== 'trigger' && (
      <Handle type="target" position={Position.Left} />
    )}

    <strong>{data.label}</strong>

    {data.kind === 'condition' ? (
      <>
        <span className="branch-label branch-true">True</span>
        <Handle
          id="true"
          type="source"
          position={Position.Right}
          style={{ top: '35%' }}
        />

        <span className="branch-label branch-false">False</span>
        <Handle
          id="false"
          type="source"
          position={Position.Right}
          style={{ top: '75%' }}
        />
      </>
    ) : (
      <Handle type="source" position={Position.Right} />
    )}
  </div>
)

const nodeTypes = {
  workflowNode: WorkflowNode
}

const createNode = (item, position) => ({
  id: crypto.randomUUID(),
  type: 'workflowNode',
  position,
  data: {
    label: item.label,
    kind: item.type,
    config: { ...item.config }
  }
})

const validateWorkflowNodes = (nodes) => {
  const allowedMethods = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']

  for (const node of nodes) {
    if (!node?.data || typeof node.data !== 'object') {
      return 'Invalid workflow node.'
    }

    if (node.data.kind === 'condition') {
      const config = node.data.config || {}

      const allowedOperators = [
        'equals',
        'notEquals',
        'greaterThan',
        'lessThan',
        'contains',
        'notContains'
      ]

      if (typeof config !== 'object' || Array.isArray(config)) {
        return 'Invalid Condition configuration.'
      }

      if (
        typeof config.leftValue !== 'string' ||
        !config.leftValue.trim()
      ) {
        return 'Condition value to check is required.'
      }

      const operator = config.operator || 'equals'

      if (!allowedOperators.includes(operator)) {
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

    if (node.data.kind !== 'httpRequest') continue

    const config = node.data.config || {}

    if (typeof config !== 'object' || Array.isArray(config)) {
      return 'Invalid HTTP Request configuration.'
    }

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

const WorkflowEditor = () => {
  const { id } = useParams()
  const navigate = useNavigate()

  const [nodes, setNodes, onNodesChange] = useNodesState([])
  const [edges, setEdges, onEdgesChange] = useEdgesState([])
  const [selectedNode, setSelectedNode] = useState(null)

  const [flow, setFlow] = useState(null)
  const [workflowName, setWorkflowName] = useState('My Workflow')

  const [saveMessage, setSaveMessage] = useState('')
  const [loadError, setLoadError] = useState('')
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(Boolean(id))

  // Load existing workflow
  useEffect(() => {
    if (!id) return

    const loadWorkflow = async () => {
      try {
        setLoading(true)
        setLoadError('')
        setSaveMessage('')

        const workflow = await getWorkflow(id)

        setWorkflowName(workflow.name)

        const formattedNodes = workflow.nodes.map((node) => {
          const config = node.config || {}

          return {
            id: node.id,
            type: 'workflowNode',
            position: node.position,
            data: {
              label: config.label || (
                node.type === 'trigger'
                  ? config.mode === 'webhook'
                    ? 'Webhook Trigger'
                    : 'Manual Trigger'
                  : node.type === 'httpRequest'
                    ? 'HTTP Request'
                    : 'Condition'
              ),
              kind: node.type,
              config
            }
          }
        })

        const formattedEdges = workflow.edges.map((edge) => ({
          id: edge.id,
          source: edge.source,
          target: edge.target,
          sourceHandle:
            edge.sourceHandle === 'default' ? null : edge.sourceHandle,
          targetHandle: null,
          type: 'default',
          animated: false
        }))

        setNodes(formattedNodes)
        setEdges(formattedEdges)

      } catch (error) {
        setLoadError(error.message || 'Failed to load workflow.')
      } finally {
        setLoading(false)
      }
    }

    loadWorkflow()
  }, [id, setNodes, setEdges])

  // Handle node selection
  const onNodeClick = useCallback((event, node) => {
    setSelectedNode(node)
  }, [])

  // Update selected node configuration
  const updateSelectedNodeConfig = (key, value) => {
    if (!selectedNode) return

    setNodes((currentNodes) =>
      currentNodes.map((node) =>
        node.id === selectedNode.id
          ? {
            ...node,
            data: {
              ...node.data,
              config: {
                ...node.data.config,
                [key]: value
              }
            }
          }
          : node
      )
    )

    setSelectedNode((currentNode) => ({
      ...currentNode,
      data: {
        ...currentNode.data,
        config: {
          ...currentNode.data.config,
          [key]: value
        }
      }
    }))
  }

  // Connect nodes
  const onConnect = useCallback((connection) => {
    setEdges((current) => addEdge(connection, current))
  }, [setEdges])

  // Add node using sidebar button
  const addNode = (item) => {
    const node = createNode(item, {
      x: 100 + nodes.length * 40,
      y: 100 + nodes.length * 40
    })

    setNodes((current) => [...current, node])
  }

  // Drag and drop nodes
  const onDrop = useCallback((event) => {
    event.preventDefault()

    const type = event.dataTransfer.getData('application/flowforge-node')
    const item = nodeItems.find((entry) => entry.label === type)

    if (!item || !flow) return

    const position = flow.screenToFlowPosition({
      x: event.clientX,
      y: event.clientY
    })

    setNodes((current) => [...current, createNode(item, position)])
  }, [flow, setNodes])

  // Save or update workflow
  const handleSave = async () => {
    if (saving || loading || loadError || !workflowName.trim()) return

    const validationError = validateWorkflowNodes(nodes)

    if (validationError) {
      setSaveMessage(validationError)
      return
    }

    setSaving(true)
    setSaveMessage('')

    try {
      if (id) {
        await updateWorkflow(id, workflowName, nodes, edges)
        setSaveMessage('Workflow updated successfully!')
      } else {
        const workflow = await createWorkflow(
          workflowName,
          nodes,
          edges
        )

        setSaveMessage('Workflow saved successfully!')

        navigate(`/editor/${workflow._id}`, { replace: true })
      }

    } catch (error) {
      setSaveMessage(error.message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <p>Loading workflow...</p>
  }

  // Prevent editing if an existing workflow failed to load
  if (loadError) {
    return (
      <div className="workflow-load-error">
        <h2>Unable to Load Workflow</h2>
        <p>{loadError}</p>

        <button onClick={() => navigate('/workflows')}>
          Back to Workflows
        </button>
      </div>
    )
  }

  return (
    <div className="workflow-editor">

      <aside className="node-sidebar">
        <h3>Nodes</h3>
        <p>Drag a node onto the canvas</p>

        {nodeItems.map((item) => (
          <button
            key={item.label}
            draggable
            onDragStart={(event) => {
              event.dataTransfer.setData(
                'application/flowforge-node',
                item.label
              )
              event.dataTransfer.effectAllowed = 'move'
            }}
            onClick={() => addNode(item)}
          >
            + {item.label}
          </button>
        ))}
      </aside>

      <main className="editor-canvas">

        <div className="editor-toolbar">
          <div>
            <input
              aria-label="Workflow name"
              value={workflowName}
              onChange={(event) => setWorkflowName(event.target.value)}
              maxLength={100}
            />

            <span role="status">{saveMessage}</span>
          </div>

          <button
            className="save-workflow-btn"
            onClick={handleSave}
            disabled={saving || loading || Boolean(loadError) || !workflowName.trim()}
          >
            {saving
              ? 'Saving...'
              : id
                ? 'Update Workflow'
                : 'Save Workflow'}
          </button>
        </div>

        <div
          className="react-flow-wrapper"
          onDrop={onDrop}
          onDragOver={(event) => {
            event.preventDefault()
            event.dataTransfer.dropEffect = 'move'
          }}
        >
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onNodeClick={onNodeClick}
            onInit={setFlow}
          >
            <Background />
            <Controls />
            <MiniMap />
          </ReactFlow>
        </div>

      </main>

      {/* HTTP Request Configuration Panel */}
      {selectedNode?.data.kind === 'httpRequest' && (
        <aside className="node-config-panel">
          <div className="config-panel-header">
            <h3>HTTP Request</h3>

            <button onClick={() => setSelectedNode(null)}>
              ✕
            </button>
          </div>

          <div className="config-field">
            <label>HTTP Method</label>

            <select
              value={selectedNode.data.config.method || 'GET'}
              onChange={(event) =>
                updateSelectedNodeConfig('method', event.target.value)
              }
            >
              <option value="GET">GET</option>
              <option value="POST">POST</option>
              <option value="PUT">PUT</option>
              <option value="PATCH">PATCH</option>
              <option value="DELETE">DELETE</option>
            </select>
          </div>

          <div className="config-field">
            <label>Request URL</label>

            <input
              type="url"
              placeholder="https://api.example.com/users"
              value={selectedNode.data.config.url || ''}
              onChange={(event) =>
                updateSelectedNodeConfig('url', event.target.value)
              }
            />
          </div>

          <div className="config-section">
            <div className="config-section-header">
              <h4>Headers</h4>

              <button
                type="button"
                onClick={() =>
                  updateSelectedNodeConfig('headers', [
                    ...(selectedNode.data.config.headers || []),
                    { key: '', value: '' }
                  ])
                }
              >
                + Add Header
              </button>
            </div>

            {(selectedNode.data.config.headers || []).map((header, index) => (
              <div className="config-row" key={index}>
                <input
                  placeholder="Header name"
                  value={header.key}
                  onChange={(event) => {
                    const headers = [...selectedNode.data.config.headers]
                    headers[index] = { ...header, key: event.target.value }
                    updateSelectedNodeConfig('headers', headers)
                  }}
                />

                <input
                  placeholder="Header value"
                  value={header.value}
                  onChange={(event) => {
                    const headers = [...selectedNode.data.config.headers]
                    headers[index] = { ...header, value: event.target.value }
                    updateSelectedNodeConfig('headers', headers)
                  }}
                />

                <button
                  type="button"
                  onClick={() =>
                    updateSelectedNodeConfig(
                      'headers',
                      selectedNode.data.config.headers.filter(
                        (_, headerIndex) => headerIndex !== index
                      )
                    )
                  }
                >
                  ✕
                </button>
              </div>
            ))}

          </div>

          <div className="config-section">
            <div className="config-section-header">
              <h4>Query Parameters</h4>

              <button
                type="button"
                onClick={() =>
                  updateSelectedNodeConfig('queryParams', [
                    ...(selectedNode.data.config.queryParams || []),
                    { key: '', value: '' }
                  ])
                }
              >
                + Add Parameter
              </button>
            </div>

            {(selectedNode.data.config.queryParams || []).map((param, index) => (
              <div className="config-row" key={index}>
                <input
                  placeholder="Parameter name"
                  value={param.key}
                  onChange={(event) => {
                    const params = [...selectedNode.data.config.queryParams]
                    params[index] = { ...param, key: event.target.value }
                    updateSelectedNodeConfig('queryParams', params)
                  }}
                />

                <input
                  placeholder="Parameter value"
                  value={param.value}
                  onChange={(event) => {
                    const params = [...selectedNode.data.config.queryParams]
                    params[index] = { ...param, value: event.target.value }
                    updateSelectedNodeConfig('queryParams', params)
                  }}
                />

                <button
                  type="button"
                  onClick={() =>
                    updateSelectedNodeConfig(
                      'queryParams',
                      selectedNode.data.config.queryParams.filter(
                        (_, paramIndex) => paramIndex !== index
                      )
                    )
                  }
                >
                  ✕
                </button>
              </div>
            ))}
          </div>

          {/* JSON Request Body */}
          {['POST', 'PUT', 'PATCH'].includes(
            selectedNode.data.config.method || 'GET'
          ) && (
              <div className="config-field">
                <label>JSON Request Body</label>

                <textarea
                  rows={8}
                  placeholder='{"name": "John", "email": "john@example.com"}'
                  value={selectedNode.data.config.body || ''}
                  onChange={(event) =>
                    updateSelectedNodeConfig('body', event.target.value)
                  }
                />
              </div>
            )}

          {/* Request Timeout */}
          <div className="config-field">
            <label>Request Timeout (milliseconds)</label>

            <input
              type="number"
              min="1000"
              max="120000"
              value={selectedNode.data.config.timeout ?? 10000}
              onChange={(event) =>
                updateSelectedNodeConfig(
                  'timeout',
                  event.target.value === '' ? '' : Number(event.target.value)
                )
              }
            />

            <small>Minimum: 1,000 ms | Maximum: 120,000 ms</small>
          </div>

        </aside>
      )}

      {selectedNode?.data.kind === 'condition' && (
        <aside className="node-config-panel">
          <div className="config-panel-header">
            <h3>Condition</h3>
            <button onClick={() => setSelectedNode(null)}>✕</button>
          </div>

          <div className="config-field">
            <label>Value to Check</label>
            <input
              type="text"
              placeholder="{{nodeId.response.status}}"
              value={selectedNode.data.config.leftValue || ''}
              onChange={(event) =>
                updateSelectedNodeConfig('leftValue', event.target.value)
              }
            />
            <small>Enter a value from a previous node's output.</small>
          </div>

          <div className="config-field">
            <label>Operator</label>
            <select
              value={selectedNode.data.config.operator || 'equals'}
              onChange={(event) =>
                updateSelectedNodeConfig('operator', event.target.value)
              }
            >
              <option value="equals">Equals</option>
              <option value="notEquals">Not Equals</option>
              <option value="greaterThan">Greater Than</option>
              <option value="lessThan">Less Than</option>
              <option value="contains">Contains</option>
              <option value="notContains">Does Not Contain</option>
            </select>
          </div>

          <div className="config-field">
            <label>Compare With</label>
            <input
              type="text"
              placeholder="200"
              value={selectedNode.data.config.rightValue || ''}
              onChange={(event) =>
                updateSelectedNodeConfig('rightValue', event.target.value)
              }
            />
          </div>
        </aside>
      )}

    </div>
  )
}

export default WorkflowEditor
