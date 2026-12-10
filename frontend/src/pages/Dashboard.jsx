import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api'
import { useAuth } from '../context/AuthContext'

export default function Dashboard() {
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const [summary, setSummary] = useState(null)
  const [topProducts, setTopProducts] = useState([])
  const [lowStock, setLowStock] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([
      api.get('/api/analytics/sales-summary/'),
      api.get('/api/analytics/top-products/'),
      api.get('/api/products/products/low_stock/'),
    ]).then(([summaryResponse, productsResponse, stockResponse]) => {
      setSummary(summaryResponse.data)
      setTopProducts(productsResponse.data.slice(0, 5))
      setLowStock(stockResponse.data.results || stockResponse.data)
    }).catch(() => setError('Unable to load dashboard data.'))
  }, [])

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="brand-mark small">N</div>
          <span>Northstar</span>
        </div>

        <nav>
          <button className="nav-item active" onClick={() => navigate('/')}>Dashboard</button>
          <button className="nav-item" onClick={() => navigate('/products')}>Products</button>
          <button className="nav-item" onClick={() => navigate('/sales')}>Sales</button>
          <button className="nav-item" onClick={() => navigate('/reports')}>Reports</button>
        </nav>

        <button className="logout-button" onClick={logout}>Sign out</button>
      </aside>

      <section className="dashboard">
        <header className="dashboard-header">
          <div>
            <p className="eyebrow">Overview</p>
            <h1>Good to see you, {user?.full_name?.split(' ')[0] || 'there'}</h1>
          </div>
          <div className="user-badge">
            <div className="avatar">{user?.full_name?.charAt(0) || 'U'}</div>
            <div>
              <strong>{user?.full_name}</strong>
              <span>{user?.role}</span>
            </div>
          </div>
        </header>

        {error && <div className="form-error">{error}</div>}

        <section className="metrics-grid">
          <article className="metric-card">
            <p>Total sales</p>
            <strong>{summary?.total_sales ?? '—'}</strong>
            <span>Completed orders</span>
          </article>
          <article className="metric-card">
            <p>Total revenue</p>
            <strong>${summary?.total_revenue ?? '—'}</strong>
            <span>All-time revenue</span>
          </article>
          <article className="metric-card">
            <p>Average order</p>
            <strong>${summary?.average_order_value ?? '—'}</strong>
            <span>Per completed sale</span>
          </article>
          <article className="metric-card warning-card">
            <p>Low stock</p>
            <strong>{lowStock.length}</strong>
            <span>Products needing attention</span>
          </article>
        </section>

        <section className="quick-actions" aria-label="Quick actions">
          <button type="button" onClick={() => navigate('/products')}>
            <span>Browse catalog</span>
            <strong>View products →</strong>
          </button>
          <button type="button" onClick={() => navigate('/sales')}>
            <span>Record revenue</span>
            <strong>Create a sale →</strong>
          </button>
          <button type="button" onClick={() => navigate('/reports')}>
            <span>Review performance</span>
            <strong>Open reports →</strong>
          </button>
        </section>

        <section className="dashboard-grid">
          <article className="panel">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">Performance</p>
                <h2>Top products</h2>
              </div>
            </div>

            {topProducts.length === 0 ? (
              <p className="empty-state">No sales have been recorded yet.</p>
            ) : (
              <div className="table-list">
                {topProducts.map((product) => (
                  <div className="table-row" key={product.product_id}>
                    <div>
                      <strong>{product.product_name}</strong>
                      <span>{product.total_quantity_sold} units sold</span>
                    </div>
                    <strong>${product.total_revenue}</strong>
                  </div>
                ))}
              </div>
            )}
          </article>

          <article className="panel">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">Inventory</p>
                <h2>Low stock</h2>
              </div>
            </div>

            {lowStock.length === 0 ? (
              <p className="empty-state">Everything is sufficiently stocked.</p>
            ) : (
              <div className="table-list">
                {lowStock.slice(0, 5).map((product) => (
                  <div className="table-row" key={product.id}>
                    <div>
                      <strong>{product.name}</strong>
                      <span>{product.sku}</span>
                    </div>
                    <span className="stock-pill">{product.stock_quantity} left</span>
                  </div>
                ))}
              </div>
            )}
          </article>
        </section>
      </section>
    </main>
  )
}
