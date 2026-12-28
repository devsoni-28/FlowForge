import Sidebar from './Sidebar'
import Topbar from './Topbar'
import './AppLayout.css'

const AppLayout = ({ children }) => {
  return (
    <div className="app-layout">
      <Sidebar />

      <div className="app-content">
        <Topbar />

        <main>{children}</main>
      </div>
    </div>
  )
}

export default AppLayout