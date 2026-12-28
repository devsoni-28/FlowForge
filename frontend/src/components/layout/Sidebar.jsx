import { NavLink } from 'react-router-dom'
import './Sidebar.css'

const Sidebar = () => {
  return (
    <aside className="sidebar">
      <h2 className="sidebar-brand">FlowForge</h2>

      <nav aria-label="Main navigation">
        <ul className="sidebar-menu">
          <li>
            <NavLink to="/dashboard">Dashboard</NavLink>
          </li>

          <li>
            <NavLink to="/workflows">Workflows</NavLink>
          </li>

          <li>
            <NavLink to="/executions">Executions</NavLink>
          </li>

          <li>
            <NavLink to="/settings">Settings</NavLink>
          </li>
        </ul>
      </nav>
    </aside>
  )
}

export default Sidebar