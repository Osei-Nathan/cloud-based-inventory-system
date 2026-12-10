import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Products from './pages/Products'
import PlaceholderPage from './pages/PlaceholderPage'
import './App.css'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/products" element={<Products />} />
            <Route path="/sales" element={<PlaceholderPage title="Sales" description="Sales creation and transaction history will be built here next." />} />
            <Route path="/reports" element={<PlaceholderPage title="Reports" description="Detailed inventory and revenue reports will be available here." />} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
