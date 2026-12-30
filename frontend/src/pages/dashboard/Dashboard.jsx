import { useEffect } from 'react'
import { checkBackendHealth } from '../../services/api'
import './Dashboard.css'

const Dashboard = () => {
  useEffect(() => {
    const testBackend = async () => {
      try {
        const data = await checkBackendHealth()
        console.log('Backend Response:', data)
      } catch {
        console.error('Backend connection failed')
      }
    }

    testBackend()
  }, [])

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <div>
          <h1>Dashboard</h1>
          <p>Manage and monitor your API workflows.</p>
        </div>

        <button className="create-workflow-btn">
          + Create Workflow
        </button>
      </div>

      <div className="dashboard-stats">
        <div className="stat-card">
          <h3>Total Workflows</h3>
          <p>0</p>
        </div>

        <div className="stat-card">
          <h3>Total Executions</h3>
          <p>0</p>
        </div>

        <div className="stat-card">
          <h3>Successful Executions</h3>
          <p>0</p>
        </div>

        <div className="stat-card">
          <h3>Failed Executions</h3>
          <p>0</p>
        </div>
      </div>
    </div>
  )
}

export default Dashboard