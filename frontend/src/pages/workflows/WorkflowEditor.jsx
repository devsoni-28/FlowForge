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
  updateWorkflow,
  validateWorkflow,
  getWebhookDetails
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

  const [validationMessage, setValidationMessage] = useState('')
  const [validationErrors, setValidationErrors] = useState({})
  const [validating, setValidating] = useState(false)

  // Webhook state
  const [workflowIsActive, setWorkflowIsActive] = useState(false)
  const [webhookUrl, setWebhookUrl] = useState('')
  const [webhookLoading, setWebhookLoading] = useState(false)
  const [webhookMessage, setWebhookMessage] = useState('')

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
        setWorkflowIsActive(Boolean(workflow.isActive))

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

        const hasWebhookTrigger = workflow.nodes.some(
          (node) =>
            node.type === 'trigger' &&
            node.config?.mode === 'webhook'
        )

        if (hasWebhookTrigger) {
          try {
            setWebhookLoading(true)

            const details = await getWebhookDetails(id)

            setWebhookUrl(details.webhookUrl)
            setWorkflowIsActive(Boolean(details.isActive))
            setWebhookMessage('')
          } catch (error) {
            setWebhookUrl('')
            setWebhookMessage(error.message)
          } finally {
            setWebhookLoading(false)
          }
        } else {
          setWebhookUrl('')
          setWebhookMessage('')
        }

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

    setValidationMessage('')
    setValidationErrors({})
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
    setValidationMessage('')
    setValidationErrors({})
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
    setValidationMessage('')
    setValidationErrors({})
  }, [flow, setNodes])

  // Save or update workflow
  const handleSave = async () => {
    if (saving || validating || loading || loadError || !workflowName.trim()) {
      return
    }

    const validationError = validateWorkflowNodes(nodes)

    if (validationError) {
      setSaveMessage(validationError)
      return
    }

    setSaving(true)
    setSaveMessage('')

    try {
      if (id) {
        await updateWorkflow(
          id,
          workflowName,
          nodes,
          edges,
          workflowIsActive
        )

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

  // Save and validate workflow
  const handleValidate = async () => {
    if (
      validating ||
      saving ||
      loading ||
      loadError ||
      !workflowName.trim()
    ) {
      return
    }

    setValidating(true)
    setValidationMessage('')
    setValidationErrors({})

    try {
      const validationError = validateWorkflowNodes(nodes)

      if (validationError) {
        setValidationMessage(validationError)
        return
      }

      let workflowId = id

      if (workflowId) {
        await updateWorkflow(
          workflowId,
          workflowName,
          nodes,
          edges,
          workflowIsActive
        )
      } else {
        const workflow = await createWorkflow(
          workflowName,
          nodes,
          edges
        )

        workflowId = workflow._id

        navigate(`/editor/${workflowId}`, { replace: true })
      }

      const result = await validateWorkflow(workflowId)

      setValidationErrors(result.errors || {})

      if (result.isValid) {
        setValidationMessage(
          '✓ Workflow is valid and ready to execute!'
        )
      } else {
        setValidationMessage(
          'Workflow validation failed. Please check the errors.'
        )
      }

    } catch (error) {
      setValidationMessage(
        error.message || 'Workflow validation failed.'
      )
    } finally {
      setValidating(false)
    }
  }

  // Activate or deactivate webhook
  const handleToggleWebhook = async () => {
    if (!id || webhookLoading || saving || validating) {
      return
    }

    const hasWebhookTrigger = nodes.some(
      (node) =>
        node.data.kind === 'trigger' &&
        node.data.config?.mode === 'webhook'
    )

    if (!hasWebhookTrigger) {
      setWebhookMessage('Add a Webhook Trigger to this workflow first.')
      return
    }

    setWebhookLoading(true)
    setWebhookMessage('')

    try {
      const nextStatus = !workflowIsActive

      // Validate before activation
      if (nextStatus) {
        const frontendError = validateWorkflowNodes(nodes)

        if (frontendError) {
          throw new Error(frontendError)
        }

        // Save latest workflow configuration
        await updateWorkflow(
          id,
          workflowName,
          nodes,
          edges,
          false
        )

        const validation = await validateWorkflow(id)

        if (!validation.isValid) {
          setValidationErrors(validation.errors || {})
          throw new Error(
            'Workflow validation failed. Fix the errors before activation.'
          )
        }
      }

      // Update activation status
      await updateWorkflow(
        id,
        workflowName,
        nodes,
        edges,
        nextStatus
      )

      setWorkflowIsActive(nextStatus)

      // Retrieve webhook URL
      const details = await getWebhookDetails(id)

      setWebhookUrl(details.webhookUrl)

      setWebhookMessage(
        nextStatus
          ? 'Webhook activated successfully!'
          : 'Webhook deactivated successfully!'
      )

    } catch (error) {
      setWebhookMessage(
        error.message || 'Could not update webhook status.'
      )
    } finally {
      setWebhookLoading(false)
    }
  }

  // Copy webhook URL
  const handleCopyWebhookUrl = async () => {
    if (!webhookUrl) return

    try {
      await navigator.clipboard.writeText(webhookUrl)
      setWebhookMessage('Webhook URL copied successfully!')
    } catch {
      setWebhookMessage('Could not copy webhook URL.')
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

        {/* Editor Toolbar */}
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

          <div className="editor-toolbar-actions">

            <button
              type="button"
              className="validate-workflow-btn"
              onClick={handleValidate}
              disabled={
                validating ||
                saving ||
                loading ||
                Boolean(loadError) ||
                !workflowName.trim()
              }
            >
              {validating ? 'Validating...' : 'Validate Workflow'}
            </button>

            <button
              type="button"
              className="save-workflow-btn"
              onClick={handleSave}
              disabled={
                saving ||
                validating ||
                loading ||
                Boolean(loadError) ||
                !workflowName.trim()
              }
            >
              {saving
                ? 'Saving...'
                : id
                  ? 'Update Workflow'
                  : 'Save Workflow'}
            </button>

          </div>
        </div>

        {/* Validation Feedback */}
        {validationMessage && (
          <div
            className={`workflow-validation-message ${
              validationMessage.startsWith('✓')
                ? 'validation-success'
                : 'validation-error'
            }`}
            role="status"
          >
            {validationMessage}
          </div>
        )}

        {Object.keys(validationErrors).length > 0 && (
          <div className="workflow-validation-errors">
            {Object.entries(validationErrors).map(([key, value]) => (
              <p key={key}>
                <strong>{key}:</strong>{' '}
                {Array.isArray(value) ? value.join(', ') : String(value)}
              </p>
            ))}
          </div>
        )}

        {/* React Flow Canvas */}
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

      {/* Manual Trigger Configuration */}
      {selectedNode?.data.kind === 'trigger' &&
        selectedNode.data.config.mode === 'manual' && (
          <aside className="node-config-panel">

            <div className="config-panel-header">
              <h3>Manual Trigger</h3>

              <button onClick={() => setSelectedNode(null)}>
                ✕
              </button>
            </div>

            <div className="config-field">
              <label>Trigger Type</label>

              <input
                type="text"
                value="Manual"
                disabled
              />

              <small>
                This workflow starts when you manually execute it.
              </small>
            </div>

            <div className="config-field">
              <label>Execution Mode</label>

              <input
                type="text"
                value="On Demand"
                disabled
              />
            </div>

          </aside>
        )}

      {/* Webhook Trigger Configuration */}
      {selectedNode?.data.kind === 'trigger' &&
        selectedNode.data.config.mode === 'webhook' && (
          <aside className="node-config-panel">

            <div className="config-panel-header">
              <h3>Webhook Trigger</h3>

              <button onClick={() => setSelectedNode(null)}>
                ✕
              </button>
            </div>

            <div className="config-field">
              <label>Trigger Type</label>

              <input
                type="text"
                value="Webhook"
                disabled
              />

              <small>
                This workflow starts when an external service sends
                a webhook request.
              </small>
            </div>

            <div className="config-field">
              <label>Workflow Status</label>

              <input
                type="text"
                value={workflowIsActive ? 'Active' : 'Inactive'}
                disabled
              />
            </div>

            {!id ? (
              <div className="config-field">
                <small>
                  Save this workflow first to generate its webhook URL.
                </small>
              </div>
            ) : (
              <>
                <div className="config-field">
                  <label>Webhook URL</label>

                  <input
                    type="text"
                    value={
                      webhookLoading
                        ? 'Loading webhook URL...'
                        : webhookUrl
                    }
                    readOnly
                    placeholder="Webhook URL will appear here"
                  />

                  <button
                    type="button"
                    onClick={handleCopyWebhookUrl}
                    disabled={!webhookUrl || webhookLoading}
                  >
                    Copy URL
                  </button>
                </div>

                <div className="config-field">
                  <button
                    type="button"
                    onClick={handleToggleWebhook}
                    disabled={
                      webhookLoading ||
                      saving ||
                      validating
                    }
                  >
                    {webhookLoading
                      ? 'Please wait...'
                      : workflowIsActive
                        ? 'Deactivate Webhook'
                        : 'Activate Webhook'}
                  </button>
                </div>
              </>
            )}

            {webhookMessage && (
              <div role="status" className="webhook-message">
                {webhookMessage}
              </div>
            )}

          </aside>
        )}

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

                    headers[index] = {
                      ...header,
                      key: event.target.value
                    }

                    updateSelectedNodeConfig('headers', headers)
                  }}
                />

                <input
                  placeholder="Header value"
                  value={header.value}
                  onChange={(event) => {
                    const headers = [...selectedNode.data.config.headers]

                    headers[index] = {
                      ...header,
                      value: event.target.value
                    }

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

                    params[index] = {
                      ...param,
                      key: event.target.value
                    }

                    updateSelectedNodeConfig('queryParams', params)
                  }}
                />

                <input
                  placeholder="Parameter value"
                  value={param.value}
                  onChange={(event) => {
                    const params = [...selectedNode.data.config.queryParams]

                    params[index] = {
                      ...param,
                      value: event.target.value
                    }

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
                  event.target.value === ''
                    ? ''
                    : Number(event.target.value)
                )
              }
            />

            <small>
              Minimum: 1,000 ms | Maximum: 120,000 ms
            </small>
          </div>

        </aside>
      )}

      {/* Condition Configuration Panel */}
      {selectedNode?.data.kind === 'condition' && (
        <aside className="node-config-panel">

          <div className="config-panel-header">
            <h3>Condition</h3>

            <button onClick={() => setSelectedNode(null)}>
              ✕
            </button>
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

            <small>
              Enter a value from a previous node's output.
            </small>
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