import { useEffect, useState } from 'react'
import api from '../api'
import AppShell from '../components/AppShell'

export default function Reports() {
  const [summary, setSummary] = useState(null)
  const [topProducts, setTopProducts] = useState([])
  const [lowStock, setLowStock] = useState([])
  const [sales, setSales] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([
      api.get('/api/analytics/sales-summary/'),
      api.get('/api/analytics/top-products/'),
      api.get('/api/products/products/low_stock/'),
      api.get('/api/sales/sales/', { params: { page: 1 } }),
    ]).then(([summaryResponse, productsResponse, stockResponse, salesResponse]) => {
      setSummary(summaryResponse.data)
      setTopProducts(productsResponse.data)
      setLowStock(stockResponse.data.results || stockResponse.data)
      setSales(salesResponse.data.results || salesResponse.data)
    }).catch(() => setError('Unable to load report data.'))
    .finally(() => setLoading(false))
  }, [])

  const exportTopProducts = () => {
    const rows = [
      ['Product', 'Quantity Sold', 'Revenue'],
      ...topProducts.map((product) => [
        product.product_name,
        product.total_quantity_sold,
        product.total_revenue,
      ]),
    ]

    const csv = rows.map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(',')).join('\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'top-products.csv'
    link.click()
    URL.revokeObjectURL(url)
  }

  const formatDate = (date) => new Intl.DateTimeFormat('en', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(date))

  return (
    <AppShell>
      <section className="management-page reports-page">
        <div className="management-header">
          <div>
            <p className="eyebrow">Analytics</p>
            <h1>Reports</h1>
            <p className="page-subtitle">Business performance and inventory overview</p>
          </div>
          <button className="secondary-button report-export" type="button" onClick={exportTopProducts} disabled={topProducts.length === 0}>
            Export top products
          </button>
        </div>

        {error && <div className="form-error">{error}</div>}

        {loading ? (
          <div className="table-card table-loading">Loading reports…</div>
        ) : (
          <>
            <section className="metrics-grid report-metrics">
              <article className="metric-card">
                <p>Total revenue</p>
                <strong>${summary?.total_revenue ?? '0.00'}</strong>
                <span>Across all completed sales</span>
              </article>
              <article className="metric-card">
                <p>Completed sales</p>
                <strong>{summary?.total_sales ?? 0}</strong>
                <span>Recorded transactions</span>
              </article>
              <article className="metric-card">
                <p>Average order</p>
                <strong>${summary?.average_order_value ?? '0.00'}</strong>
                <span>Revenue per sale</span>
              </article>
              <article className="metric-card">
                <p>Low-stock products</p>
                <strong>{lowStock.length}</strong>
                <span>At or below threshold</span>
              </article>
            </section>

            <section className="dashboard-grid report-grid">
              <article className="panel report-panel">
                <div className="panel-heading">
                  <div>
                    <p className="eyebrow">Ranking</p>
                    <h2>Top products</h2>
                  </div>
                </div>

                {topProducts.length === 0 ? (
                  <p className="empty-state">No product sales have been recorded.</p>
                ) : (
                  <div className="ranking-list">
                    {topProducts.map((product, index) => (
                      <div className="ranking-row" key={product.product_id}>
                        <div className="ranking-position">{index + 1}</div>
                        <div className="ranking-product">
                          <strong>{product.product_name}</strong>
                          <span>{product.total_quantity_sold} units sold</span>
                        </div>
                        <strong>${product.total_revenue}</strong>
                      </div>
                    ))}
                  </div>
                )}
              </article>

              <article className="panel report-panel">
                <div className="panel-heading">
                  <div>
                    <p className="eyebrow">Stock health</p>
                    <h2>Low-stock watch</h2>
                  </div>
                </div>

                {lowStock.length === 0 ? (
                  <p className="empty-state">Inventory levels are healthy.</p>
                ) : (
                  <div className="ranking-list">
                    {lowStock.slice(0, 8).map((product) => (
                      <div className="ranking-row" key={product.id}>
                        <div className="stock-ring" data-status={product.stock_status.toLowerCase()}>
                          {product.stock_quantity}
                        </div>
                        <div className="ranking-product">
                          <strong>{product.name}</strong>
                          <span>{product.sku}</span>
                        </div>
                        <span className="status-pill status-low-stock">{product.stock_status.replaceAll('_', ' ')}</span>
                      </div>
                    ))}
                  </div>
                )}
              </article>

              <article className="panel recent-sales-panel">
                <div className="panel-heading">
                  <div>
                    <p className="eyebrow">Activity</p>
                    <h2>Recent sales</h2>
                  </div>
                </div>

                {sales.length === 0 ? (
                  <p className="empty-state">No recent sales are available.</p>
                ) : (
                  <div className="recent-sales-list">
                    {sales.slice(0, 6).map((sale) => (
                      <div className="recent-sale-row" key={sale.id}>
                        <div>
                          <strong>{sale.customer_name}</strong>
                          <span>Sale #{String(sale.id).padStart(5, '0')} · {formatDate(sale.created_at)}</span>
                        </div>
                        <strong>${sale.total_amount}</strong>
                      </div>
                    ))}
                  </div>
                )}
              </article>
            </section>
          </>
        )}
      </section>
    </AppShell>
  )
}
