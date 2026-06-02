import { useState, useEffect, forwardRef, useRef } from 'react'
import { createPortal } from 'react-dom'
import { 
  X, Loader2, Calendar, DollarSign, Tag, FileText, Type,
  Coffee, Car, ShoppingBag, Zap, Activity, BookOpen, 
  CircleDollarSign, ChevronDown, Search, ChevronLeft, ChevronRight, AlignLeft
} from 'lucide-react'
import DatePicker from 'react-datepicker'
import 'react-datepicker/dist/react-datepicker.css'
import { supabase } from '../config/supabase'
import { useAuth } from '../contexts/AuthContext'
import { motion, AnimatePresence } from 'framer-motion'

// Helper functions for Date parsing and formatting in local timezone
const parseDateString = (dateStr) => {
  if (!dateStr) return new Date();
  const [year, month, day] = dateStr.split('-');
  return new Date(year, month - 1, day);
};

const formatDateLocal = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const CustomDateInput = forwardRef(({ value, onClick, onChange, className, ...props }, ref) => (
  <div className="floating-group" style={{ marginBottom: 0 }} onClick={onClick}>
    <input
      type="text"
      className={`${className || ''} floating-input ${value ? 'has-value' : ''}`}
      value={value}
      onChange={onChange}
      ref={ref}
      placeholder=" "
      readOnly
      {...props}
    />
    <label className="floating-label" style={{ zIndex: 1 }}>Tanggal Transaksi</label>
    <Calendar className="input-icon" size={20} style={{ zIndex: 1 }} />
  </div>
));

const CATEGORIES = [
  { name: 'Makanan & Minuman', icon: Coffee, color: '#F472B6' },
  { name: 'Transportasi', icon: Car, color: '#60A5FA' },
  { name: 'Belanja', icon: ShoppingBag, color: '#A78BFA' },
  { name: 'Tagihan & Utilitas', icon: Zap, color: '#FBBF24' },
  { name: 'Hiburan', icon: Activity, color: '#34D399' },
  { name: 'Kesehatan', icon: Activity, color: '#22D3EE' },
  { name: 'Pendidikan', icon: BookOpen, color: '#A78BFA' },
  { name: 'Lainnya', icon: CircleDollarSign, color: '#94A3B8' }
];

function CustomCategoryDropdown({ value, onChange }) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const dropdownRef = useRef(null);

  const selectedCategory = CATEGORIES.find(c => c.name === value) || CATEGORIES[0];
  const Icon = selectedCategory.icon;

  const filteredCategories = CATEGORIES.filter(c => 
    c.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="floating-group custom-dropdown-container" ref={dropdownRef}>
      <div 
        className={`floating-input custom-dropdown-trigger ${isOpen ? 'active' : ''} has-value`}
        onClick={() => setIsOpen(!isOpen)}
        style={{ paddingTop: '1.5rem', paddingBottom: '0.5rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
      >
        <div className="custom-dropdown-value" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{ color: selectedCategory.color, display: 'flex', alignItems: 'center' }}>
            <Icon size={18} />
          </div>
          <span style={{ color: 'var(--text-main)', fontSize: '0.95rem' }}>{selectedCategory.name}</span>
        </div>
        <ChevronDown size={18} className={`dropdown-chevron ${isOpen ? 'open' : ''}`} style={{ color: 'var(--text-muted)' }} />
      </div>
      <label className="floating-label" style={{ zIndex: 1 }}>Kategori</label>
      <Tag className="input-icon" size={20} style={{ zIndex: 1 }} />

      {isOpen && (
        <div className="custom-dropdown-menu animate-fade-in">
          <div className="custom-dropdown-search">
            <Search size={16} className="search-icon" />
            <input 
              type="text" 
              placeholder="Cari kategori..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onClick={(e) => e.stopPropagation()}
              autoFocus
            />
          </div>
          <div className="custom-dropdown-list">
            {filteredCategories.length > 0 ? (
              filteredCategories.map(cat => {
                const CatIcon = cat.icon;
                return (
                  <div 
                    key={cat.name} 
                    className={`custom-dropdown-item ${value === cat.name ? 'selected' : ''}`}
                    onClick={() => {
                      onChange(cat.name);
                      setIsOpen(false);
                      setSearchQuery('');
                    }}
                  >
                    <div className="item-icon-wrapper" style={{ color: cat.color, backgroundColor: `${cat.color}15` }}>
                      <CatIcon size={16} />
                    </div>
                    <span>{cat.name}</span>
                  </div>
                )
              })
            ) : (
              <div className="custom-dropdown-empty">Kategori tidak ditemukan</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function ExpenseForm({ isOpen, onClose, onSuccess, initialData }) {
  const { user } = useAuth()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [closing, setClosing] = useState(false)
  
  const [formData, setFormData] = useState({
    amount: '',
    category: 'Makanan & Minuman',
    description: '',
    transaction_date: formatDateLocal(new Date()),
    notes: ''
  })

  const [formErrors, setFormErrors] = useState({
    amount: '',
    description: ''
  })

  useEffect(() => {
    if (isOpen) {
      if (initialData) {
        setFormData({
          amount: initialData.amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'),
          category: initialData.category,
          description: initialData.title || initialData.description || '',
          transaction_date: initialData.transaction_date,
          notes: initialData.notes || ''
        })
      } else {
        setFormData({
          amount: '',
          category: 'Makanan & Minuman',
          description: '',
          transaction_date: formatDateLocal(new Date()),
          notes: ''
        })
      }
      setError('')
      setFormErrors({ amount: '', description: '' })
      setClosing(false)
    }
  }, [initialData, isOpen])

  const handleClose = () => {
    onClose()
  }

  const handleAmountChange = (e) => {
    const value = e.target.value.replace(/\D/g, '')
    const formattedValue = value.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
    setFormData({...formData, amount: formattedValue})
    
    if (formErrors.amount && value.length > 0) {
      setFormErrors({...formErrors, amount: ''})
    }
  }

  const handleDescriptionChange = (e) => {
    setFormData({...formData, description: e.target.value})
    if (formErrors.description && e.target.value.trim().length > 0) {
      setFormErrors({...formErrors, description: ''})
    }
  }

  const handleNotesChange = (e) => {
    setFormData({...formData, notes: e.target.value})
  }

  const validate = () => {
    let isValid = true
    const errors = { amount: '', description: '' }

    if (!formData.amount || formData.amount === '0') {
      errors.amount = 'Nominal pengeluaran tidak boleh kosong'
      isValid = false
    }
    if (!formData.description.trim()) {
      errors.description = 'Nama pengeluaran wajib diisi'
      isValid = false
    }

    setFormErrors(errors)
    return isValid
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validate()) return

    setLoading(true)
    setError('')

    try {
      const rawAmount = formData.amount.toString().replace(/\./g, '')
      const payload = {
        user_id: user.id,
        amount: parseFloat(rawAmount),
        category: formData.category,
        title: formData.description.trim(),
        transaction_date: formData.transaction_date,
        notes: formData.notes.trim()
      }

      if (initialData) {
        const { error: dbError } = await supabase
          .from('expenses')
          .update(payload)
          .eq('id', initialData.id)

        if (dbError) throw dbError
      } else {
        const { error: dbError } = await supabase
          .from('expenses')
          .insert([payload])

        if (dbError) throw dbError
      }

      onSuccess()
      handleClose()
    } catch (err) {
      setError(err.message || 'Terjadi kesalahan saat menyimpan data.')
    } finally {
      setLoading(false)
    }
  }

  const renderCustomHeader = ({
    date,
    changeYear,
    changeMonth,
    decreaseMonth,
    increaseMonth,
    prevMonthButtonDisabled,
    nextMonthButtonDisabled,
  }) => {
    const months = [
      "Januari", "Februari", "Maret", "April", "Mei", "Juni",
      "Juli", "Agustus", "September", "Oktober", "November", "Desember"
    ];
    
    const currentYear = new Date().getFullYear();
    const years = Array.from({length: 21}, (_, i) => currentYear - 10 + i);

    return (
      <div className="custom-datepicker-header">
        <button
          type="button"
          onClick={decreaseMonth}
          disabled={prevMonthButtonDisabled}
          className="header-btn"
        >
          <ChevronLeft size={18} />
        </button>
        
        <div className="header-selectors">
          <div className="header-select-wrapper">
            <select
              value={months[date.getMonth()]}
              onChange={({ target: { value } }) =>
                changeMonth(months.indexOf(value))
              }
              className="glass-select"
            >
              {months.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
            <ChevronDown size={14} className="select-chevron" />
          </div>

          <div className="header-select-wrapper">
            <select
              value={date.getFullYear()}
              onChange={({ target: { value } }) => changeYear(parseInt(value))}
              className="glass-select"
            >
              {years.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
            <ChevronDown size={14} className="select-chevron" />
          </div>
        </div>

        <button
          type="button"
          onClick={increaseMonth}
          disabled={nextMonthButtonDisabled}
          className="header-btn"
        >
          <ChevronRight size={18} />
        </button>
      </div>
    );
  };

  const modalContent = (
    <AnimatePresence>
      {isOpen && (
        <motion.div 
          className="modal-overlay fixed inset-0 flex items-center justify-center z-[10000]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
        >
          <motion.div 
            className="modal-content glass-modal"
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
          >
        <div className="modal-header">
          <h2 className="modal-title gradient-text">{initialData ? 'Edit Pengeluaran' : 'Catat Pengeluaran'}</h2>
          <button className="btn-close glass-btn-icon" onClick={handleClose} type="button">
            <X size={20} />
          </button>
        </div>

        {error && <div className="error-message animate-shake">{error}</div>}

        <form onSubmit={handleSubmit}>
          {/* Nominal Input */}
          <div className="floating-group">
            <input
              id="amount"
              type="text"
              className={`floating-input ${formErrors.amount ? 'error animate-shake' : ''}`}
              value={formData.amount}
              onChange={handleAmountChange}
              placeholder=" "
            />
            <label className="floating-label" htmlFor="amount">Nominal (Rp)</label>
            <DollarSign className="input-icon" size={20} />
            {formErrors.amount && <span className="input-error-text">{formErrors.amount}</span>}
          </div>

          {/* Nama Pengeluaran Input */}
          <div className="floating-group">
            <input
              id="description"
              type="text"
              className={`floating-input ${formErrors.description ? 'error animate-shake' : ''}`}
              value={formData.description}
              onChange={handleDescriptionChange}
              placeholder=" "
            />
            <label className="floating-label" htmlFor="description">Nama Pengeluaran</label>
            <Type className="input-icon" size={20} />
            {formErrors.description && <span className="input-error-text">{formErrors.description}</span>}
          </div>

          {/* Custom Kategori Select */}
          <CustomCategoryDropdown 
            value={formData.category}
            onChange={(val) => setFormData({...formData, category: val})}
          />

          {/* Date Picker */}
          <div className="floating-group">
              <DatePicker
                selected={parseDateString(formData.transaction_date)}
                onChange={(date) => {
                  if (date) {
                    setFormData({...formData, transaction_date: formatDateLocal(date)})
                  }
                }}
                dateFormat="dd/MM/yyyy"
                customInput={<CustomDateInput />}
                wrapperClassName="date-wrapper"
                portalId="root-portal"
                renderCustomHeader={renderCustomHeader}
                todayButton="Hari Ini"
              />
          </div>

          {/* Catatan Opsional Input */}
          <div className="floating-group">
            <textarea
              id="notes"
              className="floating-input"
              value={formData.notes}
              onChange={handleNotesChange}
              placeholder=" "
              rows={2}
              style={{ resize: 'none' }}
            />
            <label className="floating-label" htmlFor="notes">Catatan (Opsional)</label>
            <AlignLeft className="input-icon" size={20} style={{ top: '1.5rem', transform: 'none' }} />
          </div>

          {/* Modal Footer Actions */}
          <div className="modal-footer">
            <button type="button" className="btn-secondary" onClick={handleClose} disabled={loading}>
              Batal
            </button>
            <button type="submit" className="btn-submit" disabled={loading}>
              {loading ? <Loader2 className="animate-spin" size={20} /> : 'Simpan Data'}
            </button>
          </div>
        </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return createPortal(modalContent, document.getElementById('root-portal') || document.body);
}
