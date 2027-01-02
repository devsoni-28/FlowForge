import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getExecutions } from '../../services/executionApi'
import './Executions.css'

const Executions = () => {
  const [executions, setExecutions] = useState([])
  const [pagination, setPagination] = useState({
    page: 1,
    totalPages: 1,
    total: 0
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchExecutions = useCallback(async (page = 1) => {
    try {
      setError('')

      const result = await getExecutions(page)

      setExecutions(result.executions)
      setPagination(result.pagination)
    } catch (err) {
      setError(err.message || 'Failed to load executions')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchExecutions(pagination.page)

    const interval = setInterval(() => {
      fetchExecutions(pagination.page)
    }, 5000)

    return () => clearInterval(interval)
  }, [fetchExecutions, pagination.page])

  const handlePageChange = (page) => {
    setLoading(true)
    fetchExecutions(page)
  }

  const formatDate = (date) => {
    if (!date) return '—'

    return new Date(date).toLocaleString()
  }

  const getStatusClass = (status) => {
    return `execution-status execution-status-${status}`
  }

  if (loading && executions.length === 0) {
    return <p>Loading executions...</p>
  }

  return (
    <div className="executions-page">
      <div className="executions-header">
        <div>
          <h1>Execution History</h1>
          <p>Monitor and review your workflow executions.</p>
        </div>

        <button onClick={() => fetchExecutions(pagination.page)}>
          Refresh
        </button>
      </div>

      {error && <p className="error-message">{error}</p>}

      <div className="executions-summary">
        <p>Total executions: {pagination.total}</p>
      </div>

      {executions.length === 0 ? (
        <p>No executions found. Run a workflow to see its execution history.</p>
      ) : (
        <div className="executions-list">
          {executions.map((execution) => (
            <Link
              to={`/executions/${execution._id}`}
              className="execution-card"
              key={execution._id}
            >
              <div>
                <h3>Workflow Execution</h3>
                <p>ID: {execution._id}</p>
                <p>Workflow ID: {execution.workflowId}</p>
              </div>

              <div>
                <span className={getStatusClass(execution.status)}>
                  {execution.status}
                </span>
              </div>

              <div>
                <p>Started: {formatDate(execution.startedAt)}</p>
                <p>Created: {formatDate(execution.createdAt)}</p>
                <p>Finished: {formatDate(execution.finishedAt)}</p>
              </div>

              {execution.error && (
                <p className="error-message">
                  {execution.error}
                </p>
              )}
            </Link>
          ))}
        </div>
      )}

      {pagination.totalPages > 1 && (
        <div className="pagination">
          <button
            disabled={pagination.page <= 1}
            onClick={() => handlePageChange(pagination.page - 1)}
          >
            Previous
          </button>

          <span>
            Page {pagination.page} of {pagination.totalPages}
          </span>

          <button
            disabled={pagination.page >= pagination.totalPages}
            onClick={() => handlePageChange(pagination.page + 1)}
          >
            Next
          </button>
        </div>
      )}
    </div>
  )
}

export default Executions