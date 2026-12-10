import { useEffect, useState } from 'react'
import api from '../api'
import AppShell from '../components/AppShell'

export default function Users() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ email: '', full_name: '', password: '', password2: '', role: 'STAFF' })

  const loadUsers = async () => {
    setLoading(true)
    try {
      const response = await api.get('/api/auth/users/manage/')
      setUsers(response.data)
    } catch {
      setError('Unable to load users.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadUsers() }, [])

  const updateRole = async (id, role) => {
    setError('')
    try {
      const response = await api.patch('/api/auth/users/role/', { id, role })
      setUsers((current) => current.map((user) => user.id === id ? response.data : user))
      setNotice('User role updated.')
    } catch {
      setError('Unable to update user role.')
    }
  }

  const createUser = async (event) => {
    event.preventDefault()
    setError('')
    setNotice('')

    if (form.password !== form.password2) {
      setError('Password fields do not match.')
      return
    }

    try {
      await api.post('/api/auth/users/register/', form)
      setNotice('User account created successfully.')
      setForm({ email: '', full_name: '', password: '', password2: '', role: 'STAFF' })
      setShowForm(false)
      await loadUsers()
    } catch (requestError) {
      setError(typeof requestError.response?.data === 'object'
        ? JSON.stringify(requestError.response.data)
        : 'Unable to create user.')
    }
  }

  return (
    <AppShell>
      <section className="management-page">
        <div className="management-header">
          <div>
            <p className="eyebrow">Administration</p>
            <h1>Users</h1>
            <p className="page-subtitle">{users.length} account{users.length === 1 ? '' : 's'} in the system</p>
          </div>
          <button className="primary-button compact" type="button" onClick={() => setShowForm(true)}>Add user</button>
        </div>

        {notice && <div className="form-success">{notice}</div>}
        {error && <div className="form-error">{error}</div>}

        <div className="table-card">
          {loading ? (
            <div className="table-loading">Loading users…</div>
          ) : (
            <div className="users-table">
              <div className="users-table-head">
                <span>User</span>
                <span>Email</span>
                <span>Role</span>
              </div>
              {users.map((user) => (
                <div className="users-table-row" key={user.id}>
                  <div className="product-name-cell">
                    <div className="product-avatar">{user.full_name?.charAt(0) || 'U'}</div>
                    <strong>{user.full_name}</strong>
                  </div>
                  <span>{user.email}</span>
                  <select value={user.role} onChange={(event) => updateRole(user.id, event.target.value)}>
                    <option value="ADMIN">Administrator</option>
                    <option value="STAFF">Staff</option>
                    <option value="VIEWER">Viewer</option>
                  </select>
                </div>
              ))}
            </div>
          )}
        </div>

        {showForm && (
          <div className="modal-backdrop">
            <section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="new-user-title">
              <div className="modal-heading">
                <div>
                  <p className="eyebrow">Create account</p>
                  <h2 id="new-user-title">New user</h2>
                </div>
                <button className="modal-close" type="button" onClick={() => setShowForm(false)} aria-label="Close">×</button>
              </div>

              <form className="product-form" onSubmit={createUser}>
                <label>Full name
                  <input value={form.full_name} onChange={(event) => setForm({ ...form, full_name: event.target.value })} required />
                </label>
                <label>Email
                  <input type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required />
                </label>
                <label>Password
                  <input type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} required />
                </label>
                <label>Confirm password
                  <input type="password" value={form.password2} onChange={(event) => setForm({ ...form, password2: event.target.value })} required />
                </label>
                <label className="full-width">Role
                  <select value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value })}>
                    <option value="ADMIN">Administrator</option>
                    <option value="STAFF">Staff</option>
                    <option value="VIEWER">Viewer</option>
                  </select>
                </label>
                <div className="modal-actions full-width">
                  <button className="secondary-button" type="button" onClick={() => setShowForm(false)}>Cancel</button>
                  <button className="primary-button compact" type="submit">Create user</button>
                </div>
              </form>
            </section>
          </div>
        )}
      </section>
    </AppShell>
  )
}
