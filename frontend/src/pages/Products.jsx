import { useEffect, useState } from 'react'
import api from '../api'
import { useAuth } from '../context/AuthContext'
import AppShell from '../components/AppShell'

const emptyForm = {
  name: '',
  description: '',
  sku: '',
  category: '',
  supplier: '',
  unit_price: '',
  low_stock_threshold: '10',
}

export default function Products() {
  const { user } = useAuth()
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [suppliers, setSuppliers] = useState([])
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState({ next: null, previous: null, count: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editingProduct, setEditingProduct] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [imageFile, setImageFile] = useState(null)

  const isAdmin = user?.role === 'ADMIN' || user?.is_superuser

  const loadProducts = async (requestedPage = page, requestedSearch = search) => {
    setLoading(true)
    setError('')
    try {
      const response = await api.get('/api/products/products/', {
        params: {
          page: requestedPage,
          search: requestedSearch || undefined,
          category: categoryFilter || undefined,
        },
      })
      setProducts(response.data.results || response.data)
      setPagination({
        next: response.data.next || null,
        previous: response.data.previous || null,
        count: response.data.count || (response.data.results?.length || response.data.length),
      })
    } catch {
      setError('Unable to load products.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setPage(1)
      loadProducts(1, search)
    }, 300)
    return () => window.clearTimeout(timer)
  }, [search, categoryFilter])

  useEffect(() => {
    Promise.all([
      api.get('/api/products/categories/'),
      api.get('/api/products/suppliers/'),
    ]).then(([categoryResponse, supplierResponse]) => {
      setCategories(categoryResponse.data.results || categoryResponse.data)
      setSuppliers(supplierResponse.data.results || supplierResponse.data)
    }).catch(() => setError('Unable to load product options.'))
  }, [])

  const openCreate = () => {
    setEditingProduct(null)
    setForm(emptyForm)
    setImageFile(null)
    setNotice('')
    setShowForm(true)
  }

  const openEdit = (product) => {
    setEditingProduct(product)
    setForm({
      name: product.name,
      description: product.description || '',
      sku: product.sku,
      category: product.category,
      supplier: product.supplier,
      unit_price: product.unit_price,
      low_stock_threshold: product.low_stock_threshold,
    })
    setImageFile(null)
    setNotice('')
    setShowForm(true)
  }

  const closeForm = () => {
    setShowForm(false)
    setEditingProduct(null)
    setForm(emptyForm)
    setImageFile(null)
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')

    const payload = new FormData()
    payload.append('name', form.name)
    payload.append('description', form.description)
    payload.append('sku', form.sku)
    payload.append('category', String(Number(form.category)))
    payload.append('supplier', String(Number(form.supplier)))
    payload.append('unit_price', form.unit_price)
    payload.append('low_stock_threshold', String(Number(form.low_stock_threshold)))
    if (imageFile) payload.append('image', imageFile)

    try {
      if (editingProduct) {
        await api.patch(`/api/products/products/${editingProduct.id}/`, payload)
        setNotice('Product updated successfully.')
      } else {
        await api.post('/api/products/products/', payload)
        setNotice('Product created successfully.')
      }
      closeForm()
      await loadProducts(page, search)
    } catch (requestError) {
      const details = requestError.response?.data
      setError(typeof details === 'string' ? details : 'Unable to save the product. Check the required fields.')
    }
  }

  const deleteProduct = async (product) => {
    if (!window.confirm(`Delete ${product.name}?`)) return

    try {
      await api.delete(`/api/products/products/${product.id}/`)
      setNotice('Product deleted successfully.')
      await loadProducts(page, search)
    } catch {
      setError('Unable to delete this product.')
    }
  }

  const changePage = (direction) => {
    const nextPage = direction === 'next' ? page + 1 : page - 1
    setPage(nextPage)
    loadProducts(nextPage, search)
  }

  const visibleProducts = products.filter((product) => {
    if (statusFilter === 'ALL') return true
    return product.stock_status === statusFilter
  })

  return (
    <AppShell>
      <section className="management-page">
        <div className="management-header">
          <div>
            <p className="eyebrow">Catalog</p>
            <h1>Products</h1>
            <p className="page-subtitle">{pagination.count} product{pagination.count === 1 ? '' : 's'} in inventory</p>
          </div>
          {isAdmin && (
            <button className="primary-button compact" type="button" onClick={openCreate}>Add product</button>
          )}
        </div>

        {notice && <div className="form-success">{notice}</div>}
        {error && <div className="form-error">{error}</div>}

        <div className="toolbar">
          <input
            className="search-input"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search product name or SKU"
          />
          <select
            className="filter-select"
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
            aria-label="Filter by category"
          >
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>{category.name}</option>
            ))}
          </select>
          <select
            className="filter-select"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Filter by stock status"
          >
            <option value="ALL">All stock levels</option>
            <option value="IN_STOCK">In stock</option>
            <option value="LOW_STOCK">Low stock</option>
            <option value="OUT_OF_STOCK">Out of stock</option>
          </select>
        </div>

        <div className="table-card">
          {loading ? (
            <div className="table-loading">Loading products…</div>
          ) : (
            <div className="product-table" role="table">
              <div className="product-table-head" role="row">
                <span>Product</span>
                <span>Category</span>
                <span>Price</span>
                <span>Stock</span>
                <span>Status</span>
                {isAdmin && <span>Actions</span>}
              </div>

              {visibleProducts.length === 0 ? (
                <div className="empty-table">No products match your filters.</div>
              ) : visibleProducts.map((product) => (
                <div className="product-table-row" role="row" key={product.id}>
                  <div className="product-name-cell">
                    {product.image ? (
                      <img className="product-thumbnail" src={product.image} alt={product.name} />
                    ) : (
                      <div className="product-avatar">{product.name.charAt(0)}</div>
                    )}
                    <div>
                      <strong>{product.name}</strong>
                      <span>{product.sku}</span>
                    </div>
                  </div>
                  <span>{product.category_name}</span>
                  <strong>${product.unit_price}</strong>
                  <span>{product.stock_quantity}</span>
                  <span>
                    <span className={`status-pill status-${product.stock_status.toLowerCase().replaceAll('_', '-')}`}>
                      {product.stock_status.replaceAll('_', ' ')}
                    </span>
                  </span>
                  {isAdmin && (
                    <div className="row-actions">
                      <button type="button" onClick={() => openEdit(product)}>Edit</button>
                      <button className="danger-link" type="button" onClick={() => deleteProduct(product)}>Delete</button>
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
            <section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="product-form-title">
              <div className="modal-heading">
                <div>
                  <p className="eyebrow">{editingProduct ? 'Update inventory item' : 'Create inventory item'}</p>
                  <h2 id="product-form-title">{editingProduct ? 'Edit product' : 'New product'}</h2>
                </div>
                <button className="modal-close" type="button" onClick={closeForm} aria-label="Close">×</button>
              </div>

              <form className="product-form" onSubmit={handleSubmit}>
                <label>Name<input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required /></label>
                <label>SKU<input value={form.sku} onChange={(event) => setForm({ ...form, sku: event.target.value })} required /></label>
                <label>Category
                  <select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} required>
                    <option value="">Select category</option>
                    {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
                  </select>
                </label>
                <label>Supplier
                  <select value={form.supplier} onChange={(event) => setForm({ ...form, supplier: event.target.value })} required>
                    <option value="">Select supplier</option>
                    {suppliers.map((supplier) => <option key={supplier.id} value={supplier.id}>{supplier.name}</option>)}
                  </select>
                </label>
                <label>Unit price<input type="number" step="0.01" min="0" value={form.unit_price} onChange={(event) => setForm({ ...form, unit_price: event.target.value })} required /></label>
                <label>Low-stock threshold<input type="number" min="0" value={form.low_stock_threshold} onChange={(event) => setForm({ ...form, low_stock_threshold: event.target.value })} required /></label>
                <label className="full-width">Description<textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label>
                <label className="full-width">Product image
                  <input type="file" accept="image/*" onChange={(event) => setImageFile(event.target.files?.[0] || null)} />
                </label>
                <div className="modal-actions full-width">
                  <button className="secondary-button" type="button" onClick={closeForm}>Cancel</button>
                  <button className="primary-button compact" type="submit">{editingProduct ? 'Save changes' : 'Create product'}</button>
                </div>
              </form>
            </section>
          </div>
        )}
      </section>
    </AppShell>
  )
}
