import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { UserPlus, Loader2 } from 'lucide-react'

export default function Register() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { signUp } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    
    if (password !== confirmPassword) {
      return setError('Password tidak cocok')
    }

    setLoading(true)

    try {
      const { error } = await signUp({ email, password })
      if (error) throw error
      // Supabase by default requires email confirmation, but we'll navigate to login or show success
      alert('Pendaftaran berhasil! Silakan periksa email Anda (jika konfirmasi aktif) atau langsung login.')
      navigate('/login')
    } catch (err) {
      setError(err.message || 'Gagal mendaftar akun.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h1 className="auth-title poppins">Buat Akun</h1>
        <p className="auth-subtitle">Mulai perjalanan finansial yang lebih baik</p>
        
        {error && <div className="error-message">{error}</div>}
        
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              className="form-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
              required
            />
          </div>
          
          <div className="form-group">
            <label className="form-label" htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              className="form-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Min. 6 karakter"
              required
              minLength={6}
            />
          </div>
          
          <div className="form-group">
            <label className="form-label" htmlFor="confirmPassword">Konfirmasi Password</label>
            <input
              id="confirmPassword"
              type="password"
              className="form-input"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Ulangi password"
              required
            />
          </div>
          
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? <Loader2 className="animate-spin" size={20} /> : <UserPlus size={20} />}
            {loading ? 'Memproses...' : 'Daftar'}
          </button>
        </form>
        
        <div className="auth-footer">
          Sudah punya akun? <Link to="/login" className="auth-link">Login di sini</Link>
        </div>
      </div>
    </div>
  )
}
