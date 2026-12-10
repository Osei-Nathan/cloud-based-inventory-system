import { useEffect, useState } from 'react'
import api from '../api'
import { useAuth } from '../context/AuthContext'
import AppShell from '../components/AppShell'

export default function Profile() {
  const { user, refreshUser } = useAuth()
  const [fullName, setFullName] = useState(user?.full_name || '')
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  useEffect(() => setFullName(user?.full_name || ''), [user])

  const saveProfile = async (event) => {
    event.preventDefault()
    setError('')
    setNotice('')

    try {
      await api.patch('/api/auth/users/me/', { full_name: fullName })
      await refreshUser()
      setNotice('Profile updated successfully.')
    } catch (requestError) {
      setError(requestError.response?.data?.full_name || 'Unable to update profile.')
    }
  }

  return (
    <AppShell>
      <section className="management-page">
        <div className="management-header">
          <div>
            <p className="eyebrow">Account</p>
            <h1>Profile settings</h1>
            <p className="page-subtitle">Manage your personal account details</p>
          </div>
        </div>

        {notice && <div className="form-success">{notice}</div>}
        {error && <div className="form-error">{error}</div>}

        <section className="profile-card panel">
          <div className="profile-card-header">
            <div className="profile-avatar">{user?.full_name?.charAt(0) || 'U'}</div>
            <div>
              <h2>{user?.full_name}</h2>
              <p>{user?.email}</p>
              <span className="status-pill status-in-stock">{user?.role}</span>
            </div>
          </div>

          <form className="profile-form" onSubmit={saveProfile}>
            <label>Full name
              <input value={fullName} onChange={(event) => setFullName(event.target.value)} required />
            </label>
            <label>Email address
              <input value={user?.email || ''} disabled />
            </label>
            <button className="primary-button compact" type="submit">Save profile</button>
          </form>
        </section>
      </section>
    </AppShell>
  )
}
