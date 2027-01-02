import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { getExecution } from '../../services/executionApi'

const ExecutionDetails = () => {
    const { executionId } = useParams()

    const [execution, setExecution] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    useEffect(() => {
        let isMounted = true

        const fetchExecution = async () => {
            try {
                const result = await getExecution(executionId)

                if (isMounted) {
                    setExecution(result)
                    setError('')
                }
            } catch (err) {
                if (isMounted) {
                    setError(err.message || 'Failed to load execution details')
                }
            } finally {
                if (isMounted) {
                    setLoading(false)
                }
            }
        }

        fetchExecution()

        const interval = setInterval(() => {
            fetchExecution()
        }, 5000)

        return () => {
            isMounted = false
            clearInterval(interval)
        }
    }, [executionId])

    const formatDate = (date) => {
        return date ? new Date(date).toLocaleString() : '—'
    }

    if (loading) return <p>Loading execution details...</p>

    if (error) {
        return <div>
            <p className="error-message">{error}</p>
            <Link to="/executions">Back to executions</Link>
        </div>
    }

    if (!execution) return <p>Execution not found.</p>

    return (
        <div className="execution-details-page">
            <Link to="/executions">← Back to executions</Link>

            <h1>Execution Details</h1>

            <div className="execution-card">
                <h3>Execution Overview</h3>

                <p><strong>Execution ID:</strong> {execution._id}</p>
                <p><strong>Workflow ID:</strong> {execution.workflowId}</p>
                <p><strong>Status:</strong> {execution.status}</p>
                <p><strong>Created:</strong> {formatDate(execution.createdAt)}</p>
                <p><strong>Started:</strong> {formatDate(execution.startedAt)}</p>
                <p><strong>Finished:</strong> {formatDate(execution.finishedAt)}</p>

                {execution.error && (
                    <p className="error-message">
                        <strong>Error:</strong> {execution.error}
                    </p>
                )}
            </div>

            <h2>Node Execution Results</h2>

            {execution.nodeResults?.length ? (
                execution.nodeResults.map((node, index) => (
                    <div className="execution-card" key={`${node.nodeId}-${index}`}>
                        <h3>Node {index + 1}: {node.nodeType}</h3>

                        <p><strong>Node ID:</strong> {node.nodeId}</p>
                        <p><strong>Status:</strong> {node.status}</p>
                        <p><strong>Started:</strong> {formatDate(node.startedAt)}</p>
                        <p><strong>Finished:</strong> {formatDate(node.finishedAt)}</p>

                        {node.error && (
                            <p className="error-message">
                                <strong>Error:</strong> {node.error}
                            </p>
                        )}

                        <h4>Input</h4>
                        <pre>{JSON.stringify(node.input, null, 2) || 'No input'}</pre>

                        <h4>Output</h4>
                        <pre>{JSON.stringify(node.output, null, 2) || 'No output'}</pre>
                    </div>
                ))
            ) : (
                <p>No node execution results available yet.</p>
            )}
        </div>
    )
}

export default ExecutionDetails