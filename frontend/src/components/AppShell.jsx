import { NavLink } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function AppShell({ children }) {
  const { user, logout } = useAuth()

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="brand-mark small">N</div>
          <span>Northstar</span>
        </div>

        <nav>
          <NavLink to="/" end className="nav-item">Dashboard</NavLink>
          <NavLink to="/products" className="nav-item">Products</NavLink>
          <NavLink to="/sales" className="nav-item">Sales</NavLink>
          <NavLink to="/reports" className="nav-item">Reports</NavLink>
        </nav>

        <button className="logout-button" onClick={logout}>Sign out</button>
      </aside>

      <section className="dashboard">
        <header className="dashboard-header">
          <div>
            <p className="eyebrow">Inventory system</p>
          </div>
          <div className="user-badge">
            <div className="avatar">{user?.full_name?.charAt(0) || 'U'}</div>
            <div>
              <strong>{user?.full_name}</strong>
              <span>{user?.role}</span>
            </div>
          </div>
        </header>
        {children}
      </section>
    </main>
  )
}
