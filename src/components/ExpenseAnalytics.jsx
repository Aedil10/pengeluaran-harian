import React, { useState, useMemo } from 'react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer,
  PieChart, Pie, Cell
} from 'recharts';
import { subDays, subMonths, format } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import { Wallet, TrendingUp, Star } from 'lucide-react';
import { motion } from 'framer-motion';

const CATEGORY_COLORS = {
  'Makanan & Minuman': '#F472B6',
  'Transportasi': '#60A5FA',
  'Belanja': '#A78BFA',
  'Tagihan & Utilitas': '#FBBF24',
  'Hiburan': '#34D399',
  'Kesehatan': '#22D3EE',
  'Pendidikan': '#A78BFA',
  'Lainnya': '#94A3B8'
};

const formatCurrency = (amount) => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(amount);
};

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="premium-tooltip">
        <div className="tooltip-header">{label}</div>
        <div className="tooltip-body">
          {payload.map((entry, index) => (
            <div key={index} className="tooltip-item">
              <div className="tooltip-color-indicator" style={{ backgroundColor: entry.color || 'var(--primary)', boxShadow: `0 0 8px ${entry.color || 'var(--primary)'}` }}></div>
              <span className="tooltip-name">{entry.name === 'amount' ? 'Total' : entry.name}</span>
              <span className="tooltip-value">{formatCurrency(entry.value)}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }
  return null;
};

export default function ExpenseAnalytics({ expenses }) {
  const [timeFilter, setTimeFilter] = useState('minggu'); // 'minggu', 'bulan', 'tahun'

  const { lineData, pieData, totalAmount, averageAmount, highestCategory } = useMemo(() => {
    const today = new Date();
    let startDate;
    let periodDivisor = 1;
    
    if (timeFilter === 'minggu') {
      startDate = subDays(today, 6);
      periodDivisor = 7;
    } else if (timeFilter === 'bulan') {
      startDate = subDays(today, 29);
      periodDivisor = 30;
    } else {
      startDate = subMonths(today, 11);
      periodDivisor = 12;
    }

    const relevantExpenses = expenses.filter(exp => {
      const expDate = new Date(exp.transaction_date);
      return expDate >= startDate;
    });

    let lineDataMap = new Map();
    let total = 0;

    if (timeFilter === 'minggu') {
      for (let i = 0; i <= 6; i++) {
        const d = subDays(today, 6 - i);
        const dateStr = format(d, 'yyyy-MM-dd');
        const displayStr = format(d, 'EEE', { locale: idLocale });
        lineDataMap.set(dateStr, { label: displayStr, amount: 0, fullDate: d });
      }
      relevantExpenses.forEach(exp => {
        const dStr = exp.transaction_date;
        if (lineDataMap.has(dStr)) {
          lineDataMap.get(dStr).amount += Number(exp.amount);
          total += Number(exp.amount);
        }
      });
    } else if (timeFilter === 'bulan') {
      for (let i = 0; i <= 29; i++) {
        const d = subDays(today, 29 - i);
        const dateStr = format(d, 'yyyy-MM-dd');
        const displayStr = format(d, 'd MMM', { locale: idLocale });
        lineDataMap.set(dateStr, { label: displayStr, amount: 0, fullDate: d });
      }
      relevantExpenses.forEach(exp => {
        const dStr = exp.transaction_date;
        if (lineDataMap.has(dStr)) {
          lineDataMap.get(dStr).amount += Number(exp.amount);
          total += Number(exp.amount);
        }
      });
    } else if (timeFilter === 'tahun') {
      for (let i = 0; i <= 11; i++) {
        const d = subMonths(today, 11 - i);
        const monthKey = format(d, 'yyyy-MM');
        const displayStr = format(d, 'MMM yyyy', { locale: idLocale });
        lineDataMap.set(monthKey, { label: displayStr, amount: 0 });
      }
      relevantExpenses.forEach(exp => {
        const expDate = new Date(exp.transaction_date);
        const monthKey = format(expDate, 'yyyy-MM');
        if (lineDataMap.has(monthKey)) {
          lineDataMap.get(monthKey).amount += Number(exp.amount);
          total += Number(exp.amount);
        }
      });
    }

    const lineData = Array.from(lineDataMap.values());

    const pieDataMap = new Map();
    relevantExpenses.forEach(exp => {
      const cat = exp.category;
      if (!pieDataMap.has(cat)) pieDataMap.set(cat, 0);
      pieDataMap.set(cat, pieDataMap.get(cat) + Number(exp.amount));
    });

    const pieData = Array.from(pieDataMap.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);

    const highestCat = pieData.length > 0 ? pieData[0] : null;

    return { 
      lineData, 
      pieData,
      totalAmount: total,
      averageAmount: total / periodDivisor,
      highestCategory: highestCat
    };
  }, [expenses, timeFilter]);

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="analytics-section mt-8"
    >
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
        <h2 className="text-xl font-bold text-white poppins">Analitik & Laporan</h2>
        <div className="flex bg-[#0b0f19]/60 backdrop-blur-xl border border-white/10 rounded-full p-1 shadow-lg">
          <button 
            className={`px-5 py-2 rounded-full text-sm font-medium transition-all ${timeFilter === 'minggu' ? 'bg-gradient-to-r from-purple-500 to-blue-500 text-white shadow-[0_0_15px_rgba(139,92,246,0.4)]' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}
            onClick={() => setTimeFilter('minggu')}
          >
            7 Hari
          </button>
          <button 
            className={`px-5 py-2 rounded-full text-sm font-medium transition-all ${timeFilter === 'bulan' ? 'bg-gradient-to-r from-purple-500 to-blue-500 text-white shadow-[0_0_15px_rgba(139,92,246,0.4)]' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}
            onClick={() => setTimeFilter('bulan')}
          >
            30 Hari
          </button>
          <button 
            className={`px-5 py-2 rounded-full text-sm font-medium transition-all ${timeFilter === 'tahun' ? 'bg-gradient-to-r from-purple-500 to-blue-500 text-white shadow-[0_0_15px_rgba(139,92,246,0.4)]' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}
            onClick={() => setTimeFilter('tahun')}
          >
            12 Bulan
          </button>
        </div>
      </div>

      <motion.div 
        className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full mb-8"
        initial="hidden"
        animate="visible"
        variants={{
          hidden: { opacity: 0 },
          visible: {
            opacity: 1,
            transition: { staggerChildren: 0.1 }
          }
        }}
      >
        <motion.div 
          variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }}
          whileHover={{ y: -5, scale: 1.02, boxShadow: '0 20px 40px -10px rgba(139, 92, 246, 0.4)' }}
          className="bg-[rgba(17,24,39,0.6)] backdrop-blur-xl border border-white/5 hover:border-purple-500/30 rounded-3xl p-6 flex items-center gap-5 shadow-lg transition-colors"
        >
          <div className="bg-purple-500/10 p-4 rounded-2xl text-purple-400 border border-purple-500/20 shadow-[0_0_15px_rgba(139,92,246,0.2)]">
            <Wallet size={24} />
          </div>
          <div className="flex flex-col">
            <span className="text-sm text-gray-400 font-medium mb-1">Total Pengeluaran</span>
            <span className="text-2xl font-bold text-white poppins tracking-tight">{formatCurrency(totalAmount)}</span>
          </div>
        </motion.div>

        <motion.div 
          variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }}
          whileHover={{ y: -5, scale: 1.02, boxShadow: '0 20px 40px -10px rgba(59, 130, 246, 0.4)' }}
          className="bg-[rgba(17,24,39,0.6)] backdrop-blur-xl border border-white/5 hover:border-blue-500/30 rounded-3xl p-6 flex items-center gap-5 shadow-lg transition-colors"
        >
          <div className="bg-blue-500/10 p-4 rounded-2xl text-blue-400 border border-blue-500/20 shadow-[0_0_15px_rgba(59,130,246,0.2)]">
            <TrendingUp size={24} />
          </div>
          <div className="flex flex-col">
            <span className="text-sm text-gray-400 font-medium mb-1">Rata-rata {timeFilter === 'tahun' ? 'Per Bulan' : 'Per Hari'}</span>
            <span className="text-2xl font-bold text-white poppins tracking-tight">{formatCurrency(averageAmount)}</span>
          </div>
        </motion.div>

        <motion.div 
          variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }}
          whileHover={{ y: -5, scale: 1.02, boxShadow: '0 20px 40px -10px rgba(16, 185, 129, 0.4)' }}
          className="bg-[rgba(17,24,39,0.6)] backdrop-blur-xl border border-white/5 hover:border-emerald-500/30 rounded-3xl p-6 flex items-center gap-5 shadow-lg transition-colors"
        >
          <div className="bg-emerald-500/10 p-4 rounded-2xl text-emerald-400 border border-emerald-500/20 shadow-[0_0_15px_rgba(16,185,129,0.2)]">
            <Star size={24} />
          </div>
          <div className="flex flex-col overflow-hidden">
            <span className="text-sm text-gray-400 font-medium mb-1">Kategori Terbesar</span>
            <span className="text-xl font-bold text-white poppins tracking-tight truncate">
              {highestCategory ? highestCategory.name : '-'}
            </span>
          </div>
        </motion.div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 mt-8">
        <motion.div 
          whileHover={{ y: -5, boxShadow: '0 20px 40px -10px rgba(139, 92, 246, 0.4)', borderColor: 'rgba(139, 92, 246, 0.5)' }}
          transition={{ duration: 0.3 }}
          className="lg:col-span-8 bg-[rgba(17,24,39,0.6)] backdrop-blur-[16px] border border-[rgba(255,255,255,0.08)] rounded-[24px] p-6 flex flex-col min-h-[400px]"
        >
          <h3 className="text-lg font-semibold text-gray-300 mb-6">Tren Pengeluaran</h3>
          <div className="flex-1 w-full min-h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={lineData} margin={{ top: 20, right: 20, left: -20, bottom: 5 }}>
                <defs>
                  <linearGradient id="neonGlow" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.6}/>
                    <stop offset="95%" stopColor="var(--primary)" stopOpacity={0.05}/>
                  </linearGradient>
                  <filter id="shadow" height="200%">
                    <feDropShadow dx="0" dy="4" stdDeviation="6" floodColor="var(--primary)" floodOpacity="0.4" />
                  </filter>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255, 255, 255, 0.05)" />
                <XAxis 
                  dataKey="label" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: 'var(--text-muted)', fontSize: 11, fontWeight: 500 }} 
                  dy={15}
                  minTickGap={20}
                  interval="preserveStartEnd"
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                  tickFormatter={(value) => `Rp${value >= 1000000 ? (value/1000000).toFixed(1) + 'M' : value >= 1000 ? (value/1000).toFixed(0) + 'k' : value}`}
                  dx={-10}
                />
                <RechartsTooltip content={<CustomTooltip />} cursor={{ stroke: 'rgba(255,255,255,0.1)', strokeWidth: 2, strokeDasharray: '4 4' }} />
                <Area 
                  type="monotone" 
                  dataKey="amount" 
                  stroke="var(--primary)" 
                  strokeWidth={4}
                  fillOpacity={1} 
                  fill="url(#neonGlow)" 
                  activeDot={{ r: 6, fill: "#fff", stroke: "var(--primary)", strokeWidth: 3, style: { filter: "drop-shadow(0 0 8px var(--primary))" } }}
                  style={{ filter: "url(#shadow)" }}
                  animationDuration={1500}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        <motion.div 
          whileHover={{ y: -5, boxShadow: '0 20px 40px -10px rgba(139, 92, 246, 0.4)', borderColor: 'rgba(139, 92, 246, 0.5)' }}
          transition={{ duration: 0.3 }}
          className="lg:col-span-4 bg-[rgba(17,24,39,0.6)] backdrop-blur-[16px] border border-[rgba(255,255,255,0.08)] rounded-[24px] p-6 flex flex-col min-h-[400px]"
        >
          <h3 className="text-lg font-semibold text-gray-300 mb-6">Distribusi Kategori</h3>
          <div className="flex-1 flex flex-col items-center justify-center relative min-h-[300px]">
            {pieData.length > 0 ? (
              <>
                <div className="w-full h-[220px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <defs>
                        <filter id="pieShadow" height="150%">
                          <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#000" floodOpacity="0.3" />
                        </filter>
                      </defs>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        innerRadius="65%"
                        outerRadius="85%"
                        paddingAngle={4}
                        dataKey="value"
                        stroke="none"
                        animationDuration={1500}
                        style={{ filter: "url(#pieShadow)" }}
                      >
                        {pieData.map((entry, index) => (
                          <Cell 
                            key={`cell-${index}`} 
                            fill={CATEGORY_COLORS[entry.name] || CATEGORY_COLORS['Lainnya']} 
                            style={{ outline: 'none' }}
                          />
                        ))}
                      </Pie>
                      <RechartsTooltip content={<CustomTooltip />} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                
                <div className="w-full mt-6 flex flex-col gap-3">
                  {pieData.slice(0, 4).map((entry, index) => (
                    <div key={index} className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: CATEGORY_COLORS[entry.name] || CATEGORY_COLORS['Lainnya'], boxShadow: `0 0 8px ${CATEGORY_COLORS[entry.name] || CATEGORY_COLORS['Lainnya']}` }}></div>
                        <span className="text-sm text-gray-300 font-medium">{entry.name}</span>
                      </div>
                      <span className="text-sm font-bold text-white bg-white/10 px-2 py-1 rounded-md">{Math.round((entry.value / totalAmount) * 100)}%</span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-center p-8 border border-dashed border-white/10 rounded-2xl bg-white/[0.02]">
                <div className="bg-white/5 p-4 rounded-full mb-4 ring-1 ring-white/10">
                  <Star size={32} className="text-gray-500" />
                </div>
                <h4 className="text-white font-medium mb-1">Data Kosong</h4>
                <p className="text-sm text-gray-500">Tidak ada pengeluaran pada periode ini</p>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}
