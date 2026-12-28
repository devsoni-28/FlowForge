import './Topbar.css'

const Topbar = () => {
  return (
    <header className="topbar">
      <div>
        <h3 className="topbar-title">Dashboard</h3>
      </div>

      <div className="topbar-user">
        <div className="user-avatar">U</div>
        <span>Welcome, User</span>
      </div>
    </header>
  )
}

export default Topbar