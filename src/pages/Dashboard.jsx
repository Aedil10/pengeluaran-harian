import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useTheme } from '../contexts/ThemeContext'
import { supabase } from '../config/supabase'
import { 
  LogOut, Plus, Edit2, Trash2, LayoutDashboard, User, 
  Bell, Wallet, TrendingDown, Coffee, ShoppingBag, 
  Car, Zap, Activity, BookOpen, CircleDollarSign,
  Sun, Moon, TrendingUp, Minus,
  Menu, X, ChevronLeft, ChevronRight, PieChart, Target, Settings, AlertTriangle, Loader2
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import ExpenseForm from '../components/ExpenseForm'
import ExpenseAnalytics from '../components/ExpenseAnalytics'

// Komponen Counter Animasi
function AnimatedCounter({ value }) {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    let start = 0;
    const end = parseInt(value, 10);
    if (start === end) {
      setDisplayValue(end);
      return;
    }
    
    let totalDuration = 1000; // 1 detik
    let incrementTime = 30;
    let step = Math.max(Math.floor((end - start) / (totalDuration / incrementTime)), 1);

    const timer = setInterval(() => {
      start += step;
      if (start >= end) {
        setDisplayValue(end);
        clearInterval(timer);
      } else {
        setDisplayValue(start);
      }
    }, incrementTime);
    
    return () => clearInterval(timer);
  }, [value]);

  return <>{new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(displayValue)}</>;
}

export default function Dashboard() {
  const { user, signOut } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const [expenses, setExpenses] = useState([])
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingExpense, setEditingExpense] = useState(null)
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [isDesktop, setIsDesktop] = useState(window.innerWidth >= 1024)
  const [expenseToDelete, setExpenseToDelete] = useState(null)
  const [isDeleting, setIsDeleting] = useState(false)

  useEffect(() => {
    const handleResize = () => setIsDesktop(window.innerWidth >= 1024)
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = 'unset'
    }
    return () => { document.body.style.overflow = 'unset' }
  }, [isMobileMenuOpen])

  const location = useLocation()

  const navItems = [
    { name: 'Dashboard', path: '/', icon: <LayoutDashboard size={20} /> },
    { name: 'Profil', path: '/profile', icon: <User size={20} /> },
  ]

  const fetchProfile = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('full_name, avatar_url')
        .eq('id', user.id)
        .single()
      
      if (data) setProfile(data)
    } catch (error) {
      console.error('Error fetching profile:', error.message)
    }
  }

  const fetchExpenses = async () => {
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('expenses')
        .select('*')
        .order('transaction_date', { ascending: false })
        .order('created_at', { ascending: false })

      if (error) throw error
      setExpenses(data || [])
    } catch (error) {
      console.error('Error fetching expenses:', error.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (user) {
      fetchExpenses()
      fetchProfile()
    }
  }, [user])

  const confirmDelete = async () => {
    if (!expenseToDelete) return
    setIsDeleting(true)

    try {
      const { error } = await supabase
        .from('expenses')
        .delete()
        .eq('id', expenseToDelete.id)

      if (error) throw error
      fetchExpenses()
      setExpenseToDelete(null)
    } catch (error) {
      alert('Gagal menghapus data: ' + error.message)
    } finally {
      setIsDeleting(false)
    }
  }

  const handleEdit = (expense) => {
    setEditingExpense(expense)
    setIsFormOpen(true)
  }

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0
    }).format(amount)
  }

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('id-ID', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  // Hitung total dan trend menggunakan local time (zona waktu pengguna)
  const getLocalDataString = (date) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  const todayDate = new Date();
  const todayStr = getLocalDataString(todayDate);
  const currentMonthStr = todayStr.substring(0, 7);
  
  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterdayStr = getLocalDataString(yesterdayDate);

  const lastMonthDate = new Date();
  lastMonthDate.setMonth(lastMonthDate.getMonth() - 1);
  const lastMonthStr = getLocalDataString(lastMonthDate).substring(0, 7);

  const todayTotal = expenses.filter(e => e.transaction_date === todayStr).reduce((sum, e) => sum + Number(e.amount), 0);
  const yesterdayTotal = expenses.filter(e => e.transaction_date === yesterdayStr).reduce((sum, e) => sum + Number(e.amount), 0);
  const monthTotal = expenses.filter(e => e.transaction_date.startsWith(currentMonthStr)).reduce((sum, e) => sum + Number(e.amount), 0);
  const lastMonthTotal = expenses.filter(e => e.transaction_date.startsWith(lastMonthStr)).reduce((sum, e) => sum + Number(e.amount), 0);

  // Helper untuk mendapatkan komponen trend
  const getTrendIndicator = (current, previous) => {
    if (previous === 0) {
      if (current === 0) return { icon: <Minus size={14} />, class: 'neutral', text: '0% dibanding kemarin' };
      return { icon: <TrendingUp size={14} />, class: 'up', text: '+100% dibanding kemarin' };
    }
    
    const percentage = Math.round(((current - previous) / previous) * 100);
    
    if (percentage > 0) {
      return { icon: <TrendingUp size={14} />, class: 'up', text: `+${percentage}% dibanding sebelumnya` };
    } else if (percentage < 0) {
      return { icon: <TrendingDown size={14} />, class: 'down', text: `${percentage}% dibanding sebelumnya` };
    } else {
      return { icon: <Minus size={14} />, class: 'neutral', text: `0% dibanding sebelumnya` };
    }
  };

  const todayTrend = getTrendIndicator(todayTotal, yesterdayTotal);
  const monthTrend = getTrendIndicator(monthTotal, lastMonthTotal);

  const getCategoryDetails = (category) => {
    const categories = {
      'Makanan & Minuman': { icon: <Coffee size={24} />, badgeClass: 'badge-makanan', iconColor: '#F472B6' },
      'Transportasi': { icon: <Car size={24} />, badgeClass: 'badge-transportasi', iconColor: '#60A5FA' },
      'Belanja': { icon: <ShoppingBag size={24} />, badgeClass: 'badge-belanja', iconColor: '#A78BFA' },
      'Tagihan & Utilitas': { icon: <Zap size={24} />, badgeClass: 'badge-tagihan', iconColor: '#FBBF24' },
      'Hiburan': { icon: <Activity size={24} />, badgeClass: 'badge-hiburan', iconColor: '#34D399' },
      'Kesehatan': { icon: <Activity size={24} />, badgeClass: 'badge-kesehatan', iconColor: '#22D3EE' },
      'Pendidikan': { icon: <BookOpen size={24} />, badgeClass: 'badge-pendidikan', iconColor: '#A78BFA' },
      'Lainnya': { icon: <CircleDollarSign size={24} />, badgeClass: 'badge-lainnya', iconColor: '#94A3B8' }
    }
    return categories[category] || categories['Lainnya']
  }

  const SidebarContent = ({ collapsed, setCollapsed, isMobile, closeMobile }) => (
    <div className="flex flex-col h-full py-6 overflow-y-auto no-scrollbar">
      {/* Header */}
      <div className={`flex items-center ${collapsed ? 'justify-center' : 'justify-between px-6'} mb-8`}>
        {!collapsed && (
          <div className="flex items-center gap-3">
            <motion.div 
              className="relative p-2 rounded-full bg-[#050811]/80 backdrop-blur-md border border-purple-500/30 shadow-[0_0_15px_rgba(139,92,246,0.3)] flex justify-center items-center cursor-pointer"
              whileHover={{ scale: 1.1, boxShadow: "0 0 25px rgba(139,92,246,0.7)" }}
              whileTap={{ scale: 0.9, rotate: -10 }}
            >
              <Wallet size={20} className="text-purple-400 relative z-10" />
            </motion.div>
            <span className="font-poppins text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-purple-200">FinTrack</span>
          </div>
        )}
        
        {collapsed && (
          <motion.div 
            className="relative p-2.5 rounded-full bg-[#050811]/80 backdrop-blur-md border border-purple-500/30 flex justify-center items-center mb-4 cursor-pointer"
            whileHover={{ scale: 1.1 }}
          >
            <Wallet size={24} className="text-purple-400 relative z-10" />
          </motion.div>
        )}

        {/* Toggle / Close Button */}
        {!isMobile ? (
          <button 
            onClick={() => setCollapsed(!collapsed)}
            className={`p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors ${collapsed ? '' : ''}`}
          >
            {collapsed ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
          </button>
        ) : (
          <button 
            onClick={closeMobile}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X size={24} />
          </button>
        )}
      </div>

      {/* Profile Section */}
      <div className={`mb-8 px-6 flex flex-col ${collapsed ? 'items-center px-0' : ''}`}>
        <div className={`flex items-center gap-3 p-3 rounded-2xl bg-white/5 border border-white/10 transition-all ${collapsed ? 'justify-center p-2 bg-transparent border-transparent' : ''}`}>
          <img src={profile?.avatar_url || `https://ui-avatars.com/api/?name=${profile?.full_name || 'User'}&background=8b5cf6&color=fff`} alt="Profile" className="w-10 h-10 rounded-full object-cover border-2 border-purple-500/50 shadow-[0_0_10px_rgba(139,92,246,0.2)]" />
          {!collapsed && (
            <div className="flex flex-col overflow-hidden">
              <span className="text-sm font-semibold text-white truncate">{profile?.full_name || 'Pengguna'}</span>
              <span className="text-xs text-purple-400 truncate">Premium Member</span>
            </div>
          )}
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex flex-col gap-2 flex-1 px-4">
        {navItems.map((item, idx) => {
          const isActive = location.pathname === item.path || (item.path === '/' && location.pathname === '/');
          return (
            <Link 
              key={idx}
              to={item.path} 
              className={`flex items-center gap-3 px-4 py-3.5 rounded-xl font-medium transition-all group relative overflow-hidden ${isActive ? 'text-purple-400 bg-purple-500/10 border border-purple-500/20 shadow-[0_0_15px_rgba(139,92,246,0.1)]' : 'text-gray-400 hover:text-white hover:bg-white/5 border border-transparent'} ${collapsed ? 'justify-center px-0 py-3' : ''}`}
              title={collapsed ? item.name : ''}
              onClick={isMobile ? closeMobile : undefined}
            >
              {isActive && !collapsed && (
                <motion.div 
                  layoutId="activeIndicator"
                  className="absolute left-0 top-0 bottom-0 w-1 bg-purple-500 shadow-[0_0_10px_rgba(139,92,246,0.8)]"
                />
              )}
              <div className={`flex justify-center transition-transform group-hover:scale-110 ${isActive ? 'drop-shadow-[0_0_8px_rgba(168,85,247,0.5)]' : ''}`}>
                {item.icon}
              </div>
              {!collapsed && <span>{item.name}</span>}
            </Link>
          )
        })}
      </nav>

      {/* Footer / Logout */}
      <div className={`mt-auto pt-4 border-t border-white/10 ${collapsed ? 'px-2' : 'px-4'}`}>
        <button 
          onClick={signOut} 
          className={`flex items-center gap-3 px-4 py-3.5 rounded-xl text-red-400 hover:text-red-300 hover:bg-red-500/10 font-medium transition-all w-full group ${collapsed ? 'justify-center px-0' : 'text-left'}`}
          title={collapsed ? "Logout" : ""}
        >
          <LogOut size={20} className="group-hover:scale-110 transition-transform" />
          {!collapsed && <span>Logout</span>}
        </button>
      </div>
    </div>
  )

  return (
    <div className="flex min-h-screen w-full relative overflow-x-hidden font-inter bg-transparent">
      
      {/* Desktop Sidebar */}
      <motion.aside 
        initial={false}
        animate={{ width: isSidebarCollapsed ? 88 : 280 }}
        className="hidden lg:flex bg-[#050811]/60 backdrop-blur-2xl border-r border-white/[0.08] flex-col fixed top-0 bottom-0 left-0 h-full z-50 shadow-2xl overflow-hidden"
      >
        <SidebarContent collapsed={isSidebarCollapsed} setCollapsed={setIsSidebarCollapsed} isMobile={false} />
      </motion.aside>

      {/* Mobile Sidebar overlay & drawer */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMobileMenuOpen(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden"
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", bounce: 0, duration: 0.4 }}
              className="flex lg:hidden w-[280px] bg-[#050811]/90 backdrop-blur-3xl border-r border-white/[0.08] flex-col fixed top-0 bottom-0 left-0 h-full z-50 shadow-2xl overflow-hidden"
            >
              <SidebarContent collapsed={false} setCollapsed={() => {}} isMobile={true} closeMobile={() => setIsMobileMenuOpen(false)} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <motion.main 
        initial={false}
        animate={{ marginLeft: isDesktop ? (isSidebarCollapsed ? 88 : 280) : 0 }}
        transition={{ duration: 0.3 }}
        className="flex-1 flex flex-col min-h-screen max-w-[1400px]"
      >
        {/* Top Navbar */}
        <header className="h-[90px] px-6 lg:px-8 flex justify-between items-center bg-[#0b0f19]/40 backdrop-blur-xl border-b border-white/[0.08] sticky top-0 z-30">
          <div className="flex items-center gap-4">
            <button 
              className="lg:hidden p-2 rounded-xl text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
              onClick={() => setIsMobileMenuOpen(true)}
            >
              <Menu size={24} />
            </button>
            <div className="flex flex-col">
              <h2 className="text-xl lg:text-2xl font-bold text-white poppins tracking-tight">Halo, {profile?.full_name?.split(' ')[0] || 'Pengguna'} 👋</h2>
              <p className="text-xs lg:text-sm text-gray-400 mt-0.5">{new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
            </div>
          </div>
          
          <div className="flex items-center gap-6">
            <button className="relative p-2.5 rounded-full bg-white/5 border border-white/10 text-gray-400 hover:text-white hover:bg-white/10 transition-all shadow-sm">
              <Bell size={20} />
              <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-pink-500 rounded-full shadow-[0_0_10px_rgba(236,72,153,0.8)] border-2 border-[#0b0f19]"></span>
            </button>
            <Link to="/profile" className="flex items-center gap-3 hover:bg-white/5 p-1.5 pr-4 rounded-full transition-all border border-transparent hover:border-white/10 cursor-pointer">
              {profile?.avatar_url ? (
                <img src={profile.avatar_url} alt="Avatar" className="w-10 h-10 rounded-full object-cover border-2 border-purple-500 p-0.5" />
              ) : (
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex justify-center items-center font-bold text-white border-2 border-purple-500/50 p-0.5 text-sm shadow-[0_0_15px_rgba(139,92,246,0.4)]">
                  {user?.email?.substring(0, 2).toUpperCase() || 'U'}
                </div>
              )}
              <div className="flex flex-col text-right hidden sm:flex">
                <span className="text-sm font-semibold text-white">{profile?.full_name || 'Pengguna'}</span>
                <span className="text-xs text-purple-400 font-medium">Member</span>
              </div>
            </Link>
          </div>
        </header>

        {/* Dashboard Content */}
        <div className="p-8 animate-fade-in flex flex-col gap-8 w-full overflow-x-hidden">
          {/* Summary Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 w-full">
            <motion.div 
              whileHover={{ y: -5, scale: 1.01 }}
              transition={{ duration: 0.2 }}
              className="relative overflow-hidden bg-gradient-to-br from-purple-500/10 to-[#111827]/60 backdrop-blur-2xl border border-purple-500/30 rounded-3xl p-8 shadow-[0_10px_30px_-10px_rgba(139,92,246,0.3)] hover:shadow-[0_20px_40px_-10px_rgba(139,92,246,0.5)] hover:border-purple-500/50 transition-all flex flex-col justify-between min-h-[180px] group"
            >
              <TrendingDown className="absolute -right-6 -bottom-6 w-40 h-40 text-purple-500/10 -rotate-12 transition-transform duration-500 group-hover:rotate-0" />
              <div className="flex justify-between items-start relative z-10">
                <span className="text-gray-400 font-medium text-sm tracking-wide uppercase">Pengeluaran Hari Ini</span>
                <div className="bg-purple-500/20 p-3 rounded-2xl text-purple-400 border border-purple-500/20 shadow-[0_0_15px_rgba(139,92,246,0.2)]">
                  <TrendingDown size={24} />
                </div>
              </div>
              <div className="relative z-10 mt-6">
                <div className="text-4xl font-bold font-poppins text-white tracking-tight drop-shadow-md">
                  <AnimatedCounter value={todayTotal} />
                </div>
                <div className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full mt-4 backdrop-blur-md shadow-sm ${todayTrend.class === 'up' ? 'bg-red-500/10 text-red-400 border border-red-500/20' : todayTrend.class === 'down' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-gray-500/10 text-gray-400 border border-gray-500/20'}`}>
                  {todayTrend.icon} {todayTrend.text}
                </div>
              </div>
            </motion.div>
            
            <motion.div 
              whileHover={{ y: -5, scale: 1.01 }}
              transition={{ duration: 0.2 }}
              className="relative overflow-hidden bg-gradient-to-br from-blue-500/10 to-[#111827]/60 backdrop-blur-2xl border border-blue-500/30 rounded-3xl p-8 shadow-[0_10px_30px_-10px_rgba(59,130,246,0.3)] hover:shadow-[0_20px_40px_-10px_rgba(59,130,246,0.5)] hover:border-blue-500/50 transition-all flex flex-col justify-between min-h-[180px] group"
            >
              <Wallet className="absolute -right-6 -bottom-6 w-40 h-40 text-blue-500/10 -rotate-12 transition-transform duration-500 group-hover:rotate-0" />
              <div className="flex justify-between items-start relative z-10">
                <span className="text-gray-400 font-medium text-sm tracking-wide uppercase">Pengeluaran Bulan Ini</span>
                <div className="bg-blue-500/20 p-3 rounded-2xl text-blue-400 border border-blue-500/20 shadow-[0_0_15px_rgba(59,130,246,0.2)]">
                  <Wallet size={24} />
                </div>
              </div>
              <div className="relative z-10 mt-6">
                <div className="text-4xl font-bold font-poppins text-white tracking-tight drop-shadow-md">
                  <AnimatedCounter value={monthTotal} />
                </div>
                <div className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full mt-4 backdrop-blur-md shadow-sm ${monthTrend.class === 'up' ? 'bg-red-500/10 text-red-400 border border-red-500/20' : monthTrend.class === 'down' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-gray-500/10 text-gray-400 border border-gray-500/20'}`}>
                  {monthTrend.icon} {monthTrend.text}
                </div>
              </div>
            </motion.div>
          </div>

          {/* Premium Analytics Section */}
          <ExpenseAnalytics expenses={expenses} />

          {/* Expenses List / Table */}
          <div className="bg-[rgba(17,24,39,0.6)] backdrop-blur-[16px] border border-[rgba(255,255,255,0.08)] rounded-[24px] p-6 shadow-xl flex flex-col w-full">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
              <h2 className="text-xl font-bold text-white poppins">Riwayat Transaksi</h2>
              <button 
                className="bg-gradient-to-r from-purple-600 to-blue-600 text-white font-medium px-5 py-2.5 rounded-xl shadow-[0_0_20px_rgba(139,92,246,0.4)] hover:shadow-[0_0_30px_rgba(139,92,246,0.6)] transform hover:-translate-y-1 transition-all flex items-center gap-2"
                onClick={() => {
                  setEditingExpense(null)
                  setIsFormOpen(true)
                }}
              >
                <Plus size={18} /> Transaksi Baru
              </button>
            </div>

            {loading ? (
              <div className="p-4 flex flex-col gap-4">
                {[1, 2, 3].map(i => (
                  <div key={i} className="flex justify-between w-full">
                    <div className="flex gap-4 w-1/2">
                      <div className="skeleton skeleton-avatar"></div>
                      <div className="w-full">
                        <div className="skeleton skeleton-text"></div>
                        <div className="skeleton skeleton-text short"></div>
                      </div>
                    </div>
                    <div className="skeleton skeleton-text !w-24"></div>
                  </div>
                ))}
              </div>
            ) : expenses.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-16 text-center border border-dashed border-white/10 rounded-2xl bg-white/[0.02]">
                <motion.div 
                  className="relative p-5 rounded-full bg-[#050811]/60 backdrop-blur-md border border-purple-500/30 shadow-[0_0_30px_rgba(139,92,246,0.2)] mb-6 cursor-pointer group"
                  whileHover={{ scale: 1.15, boxShadow: "0 0 40px rgba(139,92,246,0.5)", borderColor: "rgba(139,92,246,0.5)" }}
                  whileTap={{ scale: 0.9, rotate: -10 }}
                  animate={{ y: [0, -8, 0] }}
                  transition={{ 
                    y: { duration: 4, repeat: Infinity, ease: "easeInOut" },
                    scale: { duration: 0.3, type: "spring", stiffness: 300 },
                    rotate: { duration: 0.2, type: "spring", stiffness: 300 }
                  }}
                  onClick={() => setIsFormOpen(true)}
                >
                  {/* Animated Gradient Glow Background */}
                  <motion.div 
                    className="absolute inset-0 rounded-full opacity-40 bg-gradient-to-br from-purple-600 via-blue-500 to-pink-500 blur-[4px]"
                    animate={{ rotate: 360 }}
                    transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
                  />
                  <div className="absolute inset-[2px] bg-[#0b0f19]/90 rounded-full z-0 backdrop-blur-xl"></div>
                  
                  <Wallet size={48} className="text-purple-400 relative z-10 group-hover:text-purple-200 transition-colors duration-300 drop-shadow-[0_0_12px_rgba(168,85,247,0.6)]" />
                  
                  {/* Hover Ripple Ring */}
                  <motion.div
                    className="absolute inset-0 rounded-full border-2 border-purple-400 z-0 opacity-0"
                    whileHover={{ scale: 1.5, opacity: [0.6, 0] }}
                    transition={{ duration: 1, repeat: Infinity, ease: "easeOut" }}
                  />
                </motion.div>
                <h3 className="text-xl font-bold text-white mb-3">Belum ada transaksi</h3>
                <p className="text-gray-400 max-w-md mx-auto mb-8 leading-relaxed">Catatan keuanganmu masih kosong. Mulai catat pengeluaran pertamamu untuk melacak arus kas dengan lebih cerdas.</p>
                <button className="bg-white/10 hover:bg-white/20 text-white border border-white/10 font-medium px-6 py-3 rounded-xl transition-all flex items-center gap-2" onClick={() => setIsFormOpen(true)}>
                  <Plus size={18} /> Catat Pengeluaran
                </button>
              </div>
            ) : (
              <div className="w-full overflow-x-auto rounded-xl">
                <table className="w-full text-left border-collapse min-w-[700px]">
                  <thead>
                    <tr className="border-b border-white/10 text-gray-400 text-xs font-semibold uppercase tracking-wider bg-white/[0.02]">
                      <th className="py-4 pl-6 font-medium rounded-tl-xl">Kategori</th>
                      <th className="py-4 font-medium">Deskripsi</th>
                      <th className="py-4 font-medium">Tanggal</th>
                      <th className="py-4 font-medium text-right">Jumlah</th>
                      <th className="py-4 pr-6 font-medium text-right rounded-tr-xl">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    <AnimatePresence>
                    {expenses.map((expense, index) => {
                      const { icon, badgeClass, iconColor } = getCategoryDetails(expense.category);
                      
                      return (
                        <motion.tr 
                          key={expense.id}
                          initial={{ opacity: 0, y: 15 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, x: -20, backgroundColor: 'rgba(239, 68, 68, 0.1)' }}
                          transition={{ duration: 0.3, delay: index * 0.05 }}
                          className="border-b border-white/5 hover:bg-white/[0.04] transition-colors group"
                        >
                          <td className="py-4 pl-6">
                            <div className="flex items-center gap-4">
                              <motion.div 
                                whileHover={{ rotate: 5, scale: 1.1 }}
                                className="p-2.5 rounded-xl bg-white/5 border border-white/10 shadow-sm transition-transform" 
                                style={{ color: iconColor }}
                              >
                                {icon}
                              </motion.div>
                              <span className="font-semibold text-gray-200">{expense.category}</span>
                            </div>
                          </td>
                          <td className="py-4">
                            <span className="text-gray-300 font-medium">{expense.title || expense.description || '-'}</span>
                          </td>
                          <td className="py-4">
                            <span className="text-gray-400 text-sm">{formatDate(expense.transaction_date)}</span>
                          </td>
                          <td className="py-4 text-right">
                            <span className="font-bold text-white poppins tracking-wide text-lg">{formatCurrency(expense.amount)}</span>
                          </td>
                          <td className="py-4 pr-6 text-right">
                            <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button className="p-2 text-gray-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors border border-transparent hover:border-white/10" onClick={() => handleEdit(expense)} title="Edit">
                                <Edit2 size={16} />
                              </button>
                              <button className="p-2 text-red-400 hover:text-white hover:bg-red-500/80 rounded-lg transition-colors border border-transparent hover:border-red-500/50" onClick={() => setExpenseToDelete(expense)} title="Hapus">
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </td>
                        </motion.tr>
                      )
                    })}
                    </AnimatePresence>
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </motion.main>

      <ExpenseForm
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        onSuccess={fetchExpenses}
        initialData={editingExpense}
      />

      {/* Delete Confirmation Modal */}
      {createPortal(
        <AnimatePresence>
          {expenseToDelete && (
            <motion.div 
              className="fixed inset-0 flex items-center justify-center z-[10000] p-4 bg-black/50 backdrop-blur-sm"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <motion.div 
                className="bg-[#0b0f19] border border-white/10 rounded-2xl p-6 max-w-sm w-full shadow-2xl relative overflow-hidden"
                initial={{ opacity: 0, scale: 0.95, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 10 }}
                transition={{ type: "spring", damping: 25, stiffness: 300 }}
              >
                {/* Accent line */}
                <div className="absolute top-0 left-0 right-0 bg-gradient-to-r from-red-500 to-orange-500 h-1"></div>
                
                <div className="flex items-center gap-4 mb-4">
                  <div className="w-12 h-12 rounded-full bg-red-500/10 flex justify-center items-center flex-shrink-0 border border-red-500/20">
                    <AlertTriangle className="text-red-400" size={24} />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-white poppins">Hapus Catatan?</h3>
                    <p className="text-sm text-gray-400 mt-1">
                      Tindakan ini tidak dapat dibatalkan.
                    </p>
                  </div>
                </div>
                
                <div className="bg-white/5 rounded-xl p-3 mb-6 border border-white/5">
                  <p className="text-sm text-gray-300 truncate font-medium">
                    {expenseToDelete.title || expenseToDelete.description || '-'}
                  </p>
                  <p className="text-lg font-bold text-red-400 mt-1">
                    {formatCurrency(expenseToDelete.amount)}
                  </p>
                </div>

                <div className="flex justify-end gap-3">
                  <button 
                    className="px-4 py-2 rounded-xl text-sm font-medium text-gray-300 hover:text-white hover:bg-white/10 transition-colors"
                    onClick={() => setExpenseToDelete(null)}
                    disabled={isDeleting}
                  >
                    Batal
                  </button>
                  <button 
                    className="px-4 py-2 rounded-xl text-sm font-medium text-white bg-red-500 hover:bg-red-600 transition-colors shadow-[0_0_15px_rgba(239,68,68,0.4)] flex items-center justify-center min-w-[100px]"
                    onClick={confirmDelete}
                    disabled={isDeleting}
                  >
                    {isDeleting ? <Loader2 size={18} className="animate-spin" /> : 'Ya, Hapus'}
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.getElementById('root-portal') || document.body
      )}
    </div>
  )
}
