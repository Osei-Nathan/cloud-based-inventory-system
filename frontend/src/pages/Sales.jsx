import { useEffect, useState } from 'react'
import api from '../api'
import { useAuth } from '../context/AuthContext'
import AppShell from '../components/AppShell'

const newItem = (productId = '', unitPrice = '') => ({
  product: productId,
  quantity: 1,
  unit_price: unitPrice,
})

export default function Sales() {
  const { user } = useAuth()
  const [sales, setSales] = useState([])
  const [products, setProducts] = useState([])
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState({ next: null, previous: null, count: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [expandedSale, setExpandedSale] = useState(null)
  const [customerName, setCustomerName] = useState('')
  const [items, setItems] = useState([newItem()])

  const canCreate = user?.role === 'ADMIN' || user?.role === 'STAFF' || user?.is_staff

  const loadSales = async (requestedPage = page) => {
    setLoading(true)
    setError('')
    try {
      const response = await api.get('/api/sales/sales/', { params: { page: requestedPage } })
      setSales(response.data.results || response.data)
      setPagination({
        next: response.data.next || null,
        previous: response.data.previous || null,
        count: response.data.count || (response.data.results?.length || response.data.length),
      })
    } catch {
      setError('Unable to load sales.')
    } finally {
      setLoading(false)
    }
  }

  const loadProducts = async () => {
    const response = await api.get('/api/products/products/')
    setProducts(response.data.results || response.data)
  }

  useEffect(() => {
    loadSales(page)
  }, [])

  useEffect(() => {
    if (canCreate) loadProducts().catch(() => setError('Unable to load products for checkout.'))
  }, [canCreate])

  const openCreate = () => {
    setCustomerName('')
    setItems([newItem()])
    setNotice('')
    setError('')
    setShowForm(true)
  }

  const closeForm = () => {
    setShowForm(false)
    setCustomerName('')
    setItems([newItem()])
  }

  const updateItem = (index, field, value) => {
    setItems((current) => current.map((item, itemIndex) => {
      if (itemIndex !== index) return item

      if (field === 'product') {
        const product = products.find((entry) => entry.id === Number(value))
        return {
          ...item,
          product: value,
          unit_price: product ? product.unit_price : '',
        }
      }

      return { ...item, [field]: value }
    }))
  }

  const addItem = () => setItems((current) => [...current, newItem()])

  const removeItem = (index) => {
    setItems((current) => current.filter((_, itemIndex) => itemIndex !== index))
  }

  const total = items.reduce((sum, item) => {
    const quantity = Number(item.quantity) || 0
    const price = Number(item.unit_price) || 0
    return sum + quantity * price
  }, 0)

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')

    if (!customerName.trim()) {
      setError('Customer name is required.')
      return
    }

    if (items.length === 0) {
      setError('Add at least one product.')
      return
    }

    const payload = {
      customer_name: customerName.trim(),
      items: items.map((item) => ({
        product: Number(item.product),
        quantity: Number(item.quantity),
        unit_price: item.unit_price,
      })),
    }

    try {
      await api.post('/api/sales/sales/', payload)
      setNotice('Sale created successfully. Stock has been updated.')
      closeForm()
      await loadSales(page)
    } catch (requestError) {
      const details = requestError.response?.data
      if (details && typeof details !== 'string') {
        setError(JSON.stringify(details))
      } else {
        setError(details || 'Unable to create the sale. Check stock quantities and fields.')
      }
    }
  }

  const changePage = (direction) => {
    const nextPage = direction === 'next' ? page + 1 : page - 1
    setPage(nextPage)
    loadSales(nextPage)
  }

  const formatDate = (date) => new Intl.DateTimeFormat('en', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(date))

  return (
    <AppShell>
      <section className="management-page">
        <div className="management-header">
          <div>
            <p className="eyebrow">Transactions</p>
            <h1>Sales</h1>
            <p className="page-subtitle">{pagination.count} sale{pagination.count === 1 ? '' : 's'} recorded</p>
          </div>
          {canCreate && (
            <button className="primary-button compact" type="button" onClick={openCreate}>New sale</button>
          )}
        </div>

        {notice && <div className="form-success">{notice}</div>}
        {error && <div className="form-error">{error}</div>}

        <div className="table-card">
          {loading ? (
            <div className="table-loading">Loading sales…</div>
          ) : (
            <div className="sales-table" role="table">
              <div className="sales-table-head" role="row">
                <span>Sale</span>
                <span>Customer</span>
                <span>Items</span>
                <span>Total</span>
                <span>Recorded</span>
              </div>

              {sales.length === 0 ? (
                <div className="empty-table">No sales have been recorded yet.</div>
              ) : sales.map((sale) => (
                <div key={sale.id}>
                  <button
                    className={`sales-table-row sale-row-button ${expandedSale === sale.id ? 'expanded' : ''}`}
                    type="button"
                    onClick={() => setExpandedSale(expandedSale === sale.id ? null : sale.id)}
                  >
                    <strong className="sale-number">#{String(sale.id).padStart(5, '0')}</strong>
                    <span className="sale-customer">{sale.customer_name}</span>
                    <span>{sale.items?.length || 0} item{sale.items?.length === 1 ? '' : 's'}</span>
                    <strong>${sale.total_amount}</strong>
                    <span>{formatDate(sale.created_at)}</span>
                  </button>

                  {expandedSale === sale.id && (
                    <div className="sale-details">
                      {sale.items?.map((item) => (
                        <div className="sale-detail-row" key={item.id}>
                          <div>
                            <strong>{item.product_name || `Product #${item.product}`}</strong>
                            <span>{item.quantity} × ${item.unit_price}</span>
                          </div>
                          <strong>${item.line_total}</strong>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="pagination">
            <button type="button" disabled={!pagination.previous} onClick={() => changePage('previous')}>Previous</button>
            <span>Page {page}</span>
            <button type="button" disabled={!pagination.next} onClick={() => changePage('next')}>Next</button>
          </div>
        </div>

        {showForm && (
          <div className="modal-backdrop" role="presentation">
            <section className="modal-card sale-modal" role="dialog" aria-modal="true" aria-labelledby="sale-form-title">
              <div className="modal-heading">
                <div>
                  <p className="eyebrow">Create transaction</p>
                  <h2 id="sale-form-title">New sale</h2>
                </div>
                <button className="modal-close" type="button" onClick={closeForm} aria-label="Close">×</button>
              </div>

              <form onSubmit={handleSubmit}>
                <label className="sale-field">Customer name
                  <input value={customerName} onChange={(event) => setCustomerName(event.target.value)} placeholder="Customer or business name" required />
                </label>

                <div className="sale-items-heading">
                  <h3>Products</h3>
                  <button className="secondary-button" type="button" onClick={addItem}>Add line</button>
                </div>

                <div className="sale-items-list">
                  {items.map((item, index) => {
                    const selectedProduct = products.find((product) => product.id === Number(item.product))
                    const lineTotal = (Number(item.quantity) || 0) * (Number(item.unit_price) || 0)

                    return (
                      <div className="sale-item-row" key={index}>
                        <label>Product
                          <select value={item.product} onChange={(event) => updateItem(index, 'product', event.target.value)} required>
                            <option value="">Select product</option>
                            {products.map((product) => (
                              <option key={product.id} value={product.id} disabled={product.stock_quantity <= 0}>
                                {product.name} — {product.stock_quantity} left
                              </option>
                            ))}
                          </select>
                        </label>
                        <label>Quantity
                          <input type="number" min="1" max={selectedProduct?.stock_quantity || undefined} value={item.quantity} onChange={(event) => updateItem(index, 'quantity', event.target.value)} required />
                        </label>
                        <label>Unit price
                          <input type="number" step="0.01" min="0" value={item.unit_price} onChange={(event) => updateItem(index, 'unit_price', event.target.value)} required />
                        </label>
                        <div className="line-total">
                          <span>Line total</span>
                          <strong>${lineTotal.toFixed(2)}</strong>
                        </div>
                        <button className="remove-line" type="button" onClick={() => removeItem(index)} disabled={items.length === 1} aria-label="Remove line">×</button>
                      </div>
                    )
                  })}
                </div>

                <div className="checkout-summary">
                  <div>
                    <span>Sale total</span>
                    <strong>${total.toFixed(2)}</strong>
                  </div>
                  <div className="modal-actions">
                    <button className="secondary-button" type="button" onClick={closeForm}>Cancel</button>
                    <button className="primary-button compact" type="submit">Complete sale</button>
                  </div>
                </div>
              </form>
            </section>
          </div>
        )}
      </section>
    </AppShell>
  )
}
