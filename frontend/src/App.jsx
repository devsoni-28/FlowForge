import { Routes, Route, Navigate, Outlet } from 'react-router-dom'

import Dashboard from './pages/dashboard/Dashboard'
import Workflows from './pages/workflows/Workflows'
import Executions from './pages/executions/Executions'
import Settings from './pages/settings/Settings'
import AppLayout from './components/layout/AppLayout'
import WorkflowEditor from './pages/workflows/WorkflowEditor'
import Login from './pages/auth/Login'
import ExecutionDetails from './pages/executions/ExecutionDetails'

const App = () => {
  return (
    <Routes>
      {/* Standalone Login Page */}
      <Route path="/login" element={<Login />} />

      {/* Application Layout */}
      <Route
        element={
          <AppLayout>
            <Outlet />
          </AppLayout>
        }
      >
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/workflows" element={<Workflows />} />
        <Route path="/executions" element={<Executions />} />
        <Route path="/executions/:executionId" element={<ExecutionDetails />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/editor" element={<WorkflowEditor />} />
        <Route path="/editor/:id" element={<WorkflowEditor />} />
      </Route>
    </Routes>
  )
}

export default App