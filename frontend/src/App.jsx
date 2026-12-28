import { Routes, Route, Navigate, Outlet } from 'react-router-dom'

import Dashboard from './pages/dashboard/Dashboard'
import Workflows from './pages/workflows/Workflows'
import Executions from './pages/executions/Executions'
import Settings from './pages/settings/Settings'
import AppLayout from './components/layout/AppLayout'

const App = () => {
  return (
    <Routes>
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
        <Route path="/settings" element={<Settings />} />
      </Route>
    </Routes>
  )
}

export default App