import { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function AppShell({ children }) {
  const { user, logout } = useAuth()
  const [profileOpen, setProfileOpen] = useState(false)
  const navigate = useNavigate()
  const isAdmin = user?.role === 'ADMIN' || user?.is_superuser

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <NavLink to="/" className="sidebar-brand" title="Northstar dashboard" aria-label="Northstar dashboard">
          <div className="brand-mark small">N</div>
          <span>Northstar</span>
        </NavLink>

        <nav>
          <NavLink to="/" end className="nav-item" title="Dashboard" aria-label="Dashboard">Dashboard</NavLink>
          <NavLink to="/products" className="nav-item" title="Products" aria-label="Products">Products</NavLink>
          <NavLink to="/sales" className="nav-item" title="Sales" aria-label="Sales">Sales</NavLink>
          <NavLink to="/reports" className="nav-item" title="Reports" aria-label="Reports">Reports</NavLink>
          {isAdmin && <NavLink to="/users" className="nav-item" title="Users" aria-label="Users">Users</NavLink>}
        </nav>

        <div className="profile-container">
          <button
            className="profile-trigger"
            type="button"
            onClick={() => setProfileOpen((open) => !open)}
            aria-expanded={profileOpen}
          >
            <div className="avatar">{user?.full_name?.charAt(0) || 'U'}</div>
            <div className="profile-copy">
              <strong>{user?.full_name}</strong>
              <span>{user?.role}</span>
            </div>
            <span className="profile-chevron">⌄</span>
          </button>

          {profileOpen && (
            <div className="profile-menu">
              <button type="button" onClick={() => { setProfileOpen(false); navigate('/profile') }}>Profile settings</button>
              {isAdmin && <button type="button" onClick={() => { setProfileOpen(false); navigate('/users') }}>Manage users</button>}
              <button type="button" className="profile-signout" onClick={handleLogout}>Sign out</button>
            </div>
          )}
        </div>
      </aside>

      <section className="dashboard">
        {children}
      </section>
    </main>
  )
}
