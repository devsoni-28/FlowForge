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
    config: item.config
  }
})

const WorkflowEditor = () => {
  const { id } = useParams()
  const navigate = useNavigate()

  const [nodes, setNodes, onNodesChange] = useNodesState([])
  const [edges, setEdges, onEdgesChange] = useEdgesState([])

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
            onInit={setFlow}
          >
            <Background />
            <Controls />
            <MiniMap />
          </ReactFlow>
        </div>

      </main>
    </div>
  )
}

export default WorkflowEditor