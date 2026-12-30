import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { getWorkflows, deleteWorkflow } from '../../services/workflowApi'

import './Workflows.css'

const Workflows = () => {
  const navigate = useNavigate()

  const [workflows, setWorkflows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
  const loadWorkflows = async () => {
    try {
      setError('')

      const data = await getWorkflows()
      setWorkflows(data)
    } catch (error) {
      setError(error.message)
    } finally {
      setLoading(false)
    }
  }

  loadWorkflows()
}, [])

  // Delete workflow
  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      'Are you sure you want to delete this workflow?'
    )

    if (!confirmed) return

    try {
      await deleteWorkflow(id)

      setWorkflows((current) =>
        current.filter((workflow) => workflow._id !== id)
      )
    } catch (error) {
      setError(error.message)
    }
  }

  return (
    <div className="workflows-page">

      <div className="workflows-header">
        <div>
          <h1>My Workflows</h1>
          <p>Manage and organize your automated workflows.</p>
        </div>

        <button
          onClick={() => navigate('/editor')}
          className="create-workflow-btn"
        >
          + Create Workflow
        </button>
      </div>

      {loading && <p>Loading workflows...</p>}

      {error && <p className="workflow-error">{error}</p>}

      {!loading && !error && workflows.length === 0 && (
        <div className="empty-workflows">
          <h3>No workflows yet</h3>
          <p>Create your first workflow to get started.</p>

          <button onClick={() => navigate('/editor')}>
            Create Your First Workflow
          </button>
        </div>
      )}

      {!loading && workflows.length > 0 && (
        <div className="workflows-grid">

          {workflows.map((workflow) => (
            <div className="workflow-card" key={workflow._id}>

              <div className="workflow-card-header">
                <h3>{workflow.name}</h3>

                <span className={workflow.isActive ? 'active' : 'inactive'}>
                  {workflow.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>

              <p className="workflow-description">
                {workflow.description || 'No description provided'}
              </p>

              <div className="workflow-details">
                <span>{workflow.nodes.length} Nodes</span>

                <span>
                  Updated: {new Date(workflow.updatedAt).toLocaleDateString()}
                </span>
              </div>

              <div className="workflow-card-actions">

                <button
                  onClick={() => navigate(`/editor/${workflow._id}`)}
                  className="open-workflow-btn"
                >
                  Open
                </button>

                <button
                  onClick={() => handleDelete(workflow._id)}
                  className="delete-workflow-btn"
                >
                  Delete
                </button>

              </div>

            </div>
          ))}

        </div>
      )}

    </div>
  )
}

export default Workflows