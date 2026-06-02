import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Camera, Loader2, Save } from 'lucide-react'
import { supabase } from '../config/supabase'
import { useAuth } from '../contexts/AuthContext'

export default function Profile() {
  const { user } = useAuth()
  const [loading, setLoading] = useState(false)
  const [fetching, setFetching] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [message, setMessage] = useState({ type: '', text: '' })
  
  const [profile, setProfile] = useState({
    full_name: '',
    avatar_url: ''
  })

  useEffect(() => {
    if (user) {
      getProfile()
    }
  }, [user])

  const getProfile = async () => {
    try {
      setFetching(true)
      const { data, error } = await supabase
        .from('profiles')
        .select('full_name, avatar_url')
        .eq('id', user.id)
        .single()

      if (error && error.code !== 'PGRST116') {
        throw error
      }

      if (data) {
        setProfile({
          full_name: data.full_name || '',
          avatar_url: data.avatar_url || ''
        })
      }
    } catch (error) {
      console.error('Error fetching profile:', error.message)
    } finally {
      setFetching(false)
    }
  }

  const updateProfile = async (e) => {
    e.preventDefault()
    setLoading(true)
    setMessage({ type: '', text: '' })

    try {
      const updates = {
        id: user.id,
        full_name: profile.full_name,
        avatar_url: profile.avatar_url,
        updated_at: new Date()
      }

      const { error } = await supabase.from('profiles').upsert(updates)

      if (error) throw error

      setMessage({ type: 'success', text: 'Profil berhasil diperbarui!' })
    } catch (error) {
      setMessage({ type: 'error', text: 'Gagal memperbarui profil: ' + error.message })
    } finally {
      setLoading(false)
    }
  }

  const uploadAvatar = async (event) => {
    try {
      setUploading(true)
      setMessage({ type: '', text: '' })

      if (!event.target.files || event.target.files.length === 0) {
        throw new Error('Anda harus memilih gambar untuk diunggah.')
      }

      const file = event.target.files[0]
      const fileExt = file.name.split('.').pop()
      const fileName = `${user.id}-${Math.random()}.${fileExt}`
      const filePath = `${fileName}`

      // Upload ke bucket 'avatars'
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file)

      if (uploadError) throw uploadError

      // Dapatkan public URL
      const { data } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath)

      const avatarUrl = data.publicUrl
      setProfile(prev => ({ ...prev, avatar_url: avatarUrl }))

      // Langsung simpan ke database
      const updates = {
        id: user.id,
        avatar_url: avatarUrl,
        updated_at: new Date()
      }
      
      const { error: updateError } = await supabase.from('profiles').upsert(updates)
      if (updateError) throw updateError

      setMessage({ type: 'success', text: 'Foto profil berhasil diunggah!' })
    } catch (error) {
      setMessage({ type: 'error', text: 'Gagal mengunggah foto: ' + error.message })
    } finally {
      setUploading(false)
    }
  }

  const getInitials = (email) => {
    return email ? email.substring(0, 2).toUpperCase() : 'U'
  }

  if (fetching) {
    return (
      <div className="profile-container animate-fade-in" style={{ display: 'flex', justifyContent: 'center', marginTop: '5rem' }}>
        <Loader2 className="animate-spin" size={40} color="var(--primary)" />
      </div>
    )
  }

  return (
    <div className="app-layout">
      <main className="main-content" style={{ marginLeft: 0, alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
        <div className="profile-container">
          <div style={{ marginBottom: '2rem' }}>
            <Link to="/" className="btn-back">
              <ArrowLeft size={20} /> Kembali ke Dashboard
            </Link>
          </div>

          <div className="card" style={{ position: 'relative', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '4px', background: 'linear-gradient(90deg, var(--primary), var(--secondary), var(--accent))' }}></div>
            <h2 className="poppins" style={{ fontSize: '1.75rem', marginBottom: '2.5rem', textAlign: 'center' }}>Profil Pengguna</h2>

            {message.text && (
              <div className="error-message" style={{ 
                backgroundColor: message.type === 'success' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                color: message.type === 'success' ? 'var(--success)' : 'var(--danger)',
                borderColor: message.type === 'success' ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.2)',
                justifyContent: 'center'
              }}>
                {message.text}
              </div>
            )}

            <div className="avatar-upload-container" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '2.5rem' }}>
              <div style={{ position: 'relative' }}>
                {profile.avatar_url ? (
                  <img src={profile.avatar_url} alt="Avatar" className="avatar-preview" style={{ width: '120px', height: '120px', borderRadius: '50%', objectFit: 'cover', border: '3px solid var(--primary)', padding: '3px', background: 'rgba(255,255,255,0.05)' }} />
                ) : (
                  <div className="avatar-placeholder" style={{ width: '120px', height: '120px', borderRadius: '50%', background: 'linear-gradient(135deg, var(--primary), var(--secondary))', display: 'flex', justifyContent: 'center', alignItems: 'center', fontSize: '3rem', fontWeight: 'bold', color: 'white', border: '3px solid var(--primary)', padding: '3px' }}>
                    {getInitials(user?.email)}
                  </div>
                )}
                <label htmlFor="avatar-upload" style={{ position: 'absolute', bottom: 0, right: 0, background: 'var(--primary)', color: 'white', padding: '0.5rem', borderRadius: '50%', cursor: 'pointer', boxShadow: '0 4px 10px rgba(0,0,0,0.3)', transition: 'all 0.2s' }}>
                  {uploading ? <Loader2 className="animate-spin" size={18} /> : <Camera size={18} />}
                </label>
              </div>
              <input
                id="avatar-upload"
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={uploadAvatar}
                disabled={uploading}
              />
              <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '1rem' }}>Klik ikon kamera untuk ganti foto</span>
            </div>

            <form onSubmit={updateProfile}>
              <div className="form-group">
                <label className="form-label">Email (Akun terdaftar)</label>
                <input
                  type="text"
                  className="form-input"
                  value={user?.email || ''}
                  disabled
                  style={{ opacity: 0.6, cursor: 'not-allowed', background: 'rgba(0,0,0,0.2)' }}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="full_name">Nama Lengkap</label>
                <input
                  id="full_name"
                  type="text"
                  className="form-input"
                  value={profile.full_name}
                  onChange={(e) => setProfile({...profile, full_name: e.target.value})}
                  placeholder="Masukkan nama lengkap Anda"
                />
              </div>

              <button type="submit" className="btn-primary" disabled={loading} style={{ width: '100%', marginTop: '2rem' }}>
                {loading ? <Loader2 className="animate-spin" size={20} /> : <Save size={20} />}
                {loading ? 'Menyimpan...' : 'Simpan Perubahan'}
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  )
}
