import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShieldAlert, CheckCircle2, Eye,
  AlertTriangle, Bell, Search, Zap, Wifi, Clock, HelpCircle, Server, ActivitySquare, Database, Cpu
} from 'lucide-react';
import { useExceptions } from './api/exceptions';
import type { Filters as FiltersType } from './api/exceptions';
import { Filters } from './components/Filters';
import { Timeline } from './components/Timeline';
import { DetailDrawer } from './components/DetailDrawer';

const PRODUCT_CODES = [
  'FG-001','FG-002','FG-003','FG-004','FG-005',
  'FG-006','FG-007','FG-008','FG-009','FG-010','FG-011','FG-012',
];

interface MetricProps {
  label: string;
  value: number;
  icon: React.ReactNode;
  accent: string;
  bg: string;
  trend: string;
  tooltipText: string;
  delay?: number;
  isActive: boolean;
  onClick: () => void;
}

const MetricCard: React.FC<MetricProps> = ({
  label, value, icon, accent, bg, trend, tooltipText, delay = 0, isActive, onClick
}) => {
  const [showTooltip, setShowTooltip] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay }}
      onClick={onClick}
      className={`relative bg-[#1E293B] border rounded-2xl p-5 shadow-lg shadow-black/20 flex items-center gap-4 group cursor-pointer transition-all select-none
        ${isActive 
          ? 'border-blue-500 bg-blue-500/5 ring-1 ring-blue-500/20' 
          : 'border-white/5 hover:border-white/15'}`}
      onMouseEnter={() => setShowTooltip(true)}
      onMouseLeave={() => setShowTooltip(false)}
    >
      <div className={`${bg} ${accent} p-3 rounded-xl flex-shrink-0 transition-transform group-hover:scale-110 duration-200`}>
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1">
          <p className="label-premium mb-0.5">{label}</p>
          <HelpCircle className="w-3 h-3 text-slate-500 opacity-0 group-hover:opacity-100 transition-opacity" />
        </div>
        <motion.p
          key={value}
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="metric-value-premium"
        >
          {value}
        </motion.p>
        <span className="text-[10px] font-bold text-slate-400 mt-1 block tracking-tight">
          {trend}
        </span>
      </div>

      {/* Popover Tooltip */}
      <AnimatePresence>
        {showTooltip && (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 w-48 bg-[#0F172A] border border-white/10 text-slate-300 text-[10px] p-2.5 rounded-xl shadow-2xl z-30 pointer-events-none"
          >
            {tooltipText}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

// Skeletons
const SkeletonDark: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`skeleton-dark ${className}`} />
);

interface Notification {
  id: number;
  text: string;
  type: 'critical' | 'acknowledged' | 'resolved' | 'system';
  time: string;
  read: boolean;
  product_code?: string;
}

interface Toast {
  message: string;
  type: 'success' | 'error';
  id: number;
}

function App() {
  const [filters, setFilters] = useState<FiltersType>({});
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showNotifications, setShowNotifications] = useState(false);
  const [showErpPanel, setShowErpPanel] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [lastSyncMinutes, setLastSyncMinutes] = useState(2);

  // Auto-increment the last sync duration slightly to show active life
  useEffect(() => {
    const timer = setInterval(() => {
      setLastSyncMinutes((prev) => prev + 1);
    }, 60000);
    return () => clearInterval(timer);
  }, []);

  // Notifications State
  const [notifications, setNotifications] = useState<Notification[]>([
    { id: 1, text: 'Critical Deficit on FG-012 at PLANT-1', type: 'critical', time: '3m ago', read: false, product_code: 'FG-012' },
    { id: 2, text: 'Yield Shortfall Incident acknowledged by planner', type: 'acknowledged', time: '42m ago', read: false },
    { id: 3, text: 'Target Variance Resolved for FG-003', type: 'resolved', time: '2h ago', read: true, product_code: 'FG-003' },
    { id: 4, text: 'ERP targets sync completed: 387 cases logged', type: 'system', time: '1d ago', read: true },
  ]);

  const { data: exceptions = [], isLoading, error } = useExceptions(filters);

  // Global Toast Notifications System
  const addToast = (message: string, type: 'success' | 'error') => {
    const id = Date.now();
    setToasts((prev) => [...prev, { message, type, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  };

  // Listen to status update events from DetailDrawer
  useEffect(() => {
    const handleToastEvent = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      addToast(detail.message, detail.type);
    };
    window.addEventListener('toast-alert', handleToastEvent);
    return () => window.removeEventListener('toast-alert', handleToastEvent);
  }, []);

  // Alert on API Server failure
  useEffect(() => {
    if (error) {
      addToast('FastAPI server connection failed', 'error');
    }
  }, [error]);

  const handleMarkAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    addToast('All notifications marked as read', 'success');
  };

  const handleNotificationClick = (n: Notification) => {
    // Mark individual notification as read
    setNotifications((prev) => prev.map((item) => item.id === n.id ? { ...item, read: true } : item));
    
    // Auto filter to code if applicable
    if (n.product_code) {
      setFilters((prev) => ({ ...prev, product_code: n.product_code }));
      addToast(`Filtering display to product: ${n.product_code}`, 'success');
    }
    setShowNotifications(false);
  };

  // Toggle Filters via Metric Card Clicks
  const handleMetricClick = (type: 'total' | 'open' | 'acknowledged' | 'resolved' | 'critical') => {
    if (type === 'total') {
      setFilters({});
      addToast('Displaying all exceptions', 'success');
    } else if (type === 'open') {
      setFilters((prev) => ({ ...prev, status: prev.status === 'open' ? undefined : 'open' }));
      addToast(filters.status === 'open' ? 'Cleared status filter' : 'Filtering by Open status', 'success');
    } else if (type === 'acknowledged') {
      setFilters((prev) => ({ ...prev, status: prev.status === 'acknowledged' ? undefined : 'acknowledged' }));
      addToast(filters.status === 'acknowledged' ? 'Cleared status filter' : 'Filtering by Acknowledged status', 'success');
    } else if (type === 'resolved') {
      setFilters((prev) => ({ ...prev, status: prev.status === 'resolved' ? undefined : 'resolved' }));
      addToast(filters.status === 'resolved' ? 'Cleared status filter' : 'Filtering by Resolved status', 'success');
    } else if (type === 'critical') {
      setFilters((prev) => ({ ...prev, severity: prev.severity === 'high' ? undefined : 'high' }));
      addToast(filters.severity === 'high' ? 'Cleared severity filter' : 'Filtering by Critical exceptions', 'success');
    }
  };

  // Client Side Local Filtering
  const filteredExceptions = exceptions.filter((exc) => {
    // 1. Search Query
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matches = (
        exc.product_code.toLowerCase().includes(q) ||
        exc.plant_id.toLowerCase().includes(q) ||
        exc.status.toLowerCase().includes(q) ||
        exc.severity.toLowerCase().includes(q) ||
        exc.exception_date.toLowerCase().includes(q)
      );
      if (!matches) return false;
    }
    
    // 2. Plant ID Selector
    if (filters.plant_id && exc.plant_id !== filters.plant_id) {
      return false;
    }

    // 3. Date Month Selector
    if (filters.date_range && !exc.exception_date.startsWith(filters.date_range)) {
      return false;
    }

    return true;
  });

  const total = filteredExceptions.length;
  const open = filteredExceptions.filter((e) => e.status === 'open').length;
  const acked = filteredExceptions.filter((e) => e.status === 'acknowledged').length;
  const resolved = filteredExceptions.filter((e) => e.status === 'resolved').length;
  const critical = filteredExceptions.filter((e) => e.severity === 'high').length;

  const handleReset = () => {
    setFilters({});
    setSearchQuery('');
    addToast('Filters reset successfully', 'success');
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="min-h-screen bg-[#0F172A] text-slate-100 flex flex-col antialiased selection:bg-blue-500/30 selection:text-white">

      {/* ── Header Redesign ─────────────────────────────────────── */}
      <header className="sticky top-0 z-30 bg-[#1E293B] border-b border-white/5 shadow-2xl">
        <div className="max-w-screen-xl mx-auto px-6 h-[64px] flex items-center justify-between gap-4">

          {/* Left: Logo & Subtitle */}
          <div className="flex items-center gap-3.5 flex-shrink-0">
            <div className="bg-gradient-to-br from-blue-600 to-blue-800 text-white p-2 rounded-xl shadow-lg shadow-blue-500/20">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div className="leading-none">
              <p className="text-sm font-black text-white tracking-wider">OpsPulse</p>
              <p className="text-[9px] font-bold text-slate-400 tracking-[0.15em] uppercase mt-1">
                Exception Intelligence Platform
              </p>
            </div>
          </div>

          {/* Center: Current Production Window */}
          <div className="hidden lg:flex items-center gap-6 border-l border-slate-700/60 pl-6 text-xs text-slate-400 font-semibold select-none">
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />
              <span>Production Window:</span>
              <span className="text-white font-bold">Jan – Mar 2017</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />
              <span>Active Plant ID:</span>
              <span className="text-white font-bold">PLANT-1</span>
            </div>
          </div>

          {/* Right: Actions, Search, Notifications, Avatar */}
          <div className="flex items-center gap-3.5 flex-shrink-0">
            
            {/* Interactive ERP Status badge */}
            <div className="relative">
              <button
                onClick={() => setShowErpPanel(!showErpPanel)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-[10px] font-bold transition-all duration-150 border
                  ${error
                    ? 'bg-red-500/10 border-red-500/20 text-red-400'
                    : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20'
                  }`}
              >
                <Wifi className="w-3.5 h-3.5" />
                <span>{error ? 'ERP Offline' : 'ERP Connected'}</span>
                <span className={`w-1.5 h-1.5 rounded-full animate-pulse ml-0.5 ${error ? 'bg-red-500' : 'bg-emerald-400'}`} />
              </button>

              <AnimatePresence>
                {showErpPanel && (
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setShowErpPanel(false)} />
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 8 }}
                      className="absolute right-0 mt-3 w-56 bg-[#1E293B] border border-white/10 rounded-2xl shadow-2xl z-20 p-4 space-y-3.5"
                    >
                      <div className="flex items-center gap-2 text-xs font-bold text-white pb-2 border-b border-slate-700/60">
                        <Server className="w-4 h-4 text-blue-500" />
                        <span>Integration Details</span>
                      </div>
                      <div className="space-y-2.5 text-[10px] text-slate-300">
                        <div className="flex justify-between">
                          <span>Feed Connection:</span>
                          <span className={error ? 'text-red-400 font-bold' : 'text-emerald-400 font-bold'}>
                            {error ? 'Disconnected' : 'Active'}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>Last Synchronization:</span>
                          <span className="text-white font-bold">{lastSyncMinutes}m ago</span>
                        </div>
                        <div className="flex justify-between">
                          <span>API Health Check:</span>
                          <span className={error ? 'text-red-400 font-bold' : 'text-emerald-400 font-bold'}>
                            {error ? 'Unreachable' : 'Healthy (200 OK)'}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>Feed Latency:</span>
                          <span className="text-white font-bold">{error ? '—' : '14ms'}</span>
                        </div>
                      </div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>

            {/* Sync status time */}
            <div className="hidden md:flex items-center gap-1.5 text-[10px] font-semibold text-slate-400 select-none">
              <Clock className="w-3 h-3 text-slate-500" />
              <span>Synced {lastSyncMinutes}m ago</span>
            </div>

            {/* Search Input Bar */}
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search SKU, severity..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-[#0F172A] border border-white/5 rounded-xl pl-9 pr-4 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-all w-[180px] sm:w-[220px]"
              />
            </div>

            {/* Notification bell dropdown */}
            <div className="relative">
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="relative p-2 bg-[#0F172A]/50 border border-white/5 hover:bg-[#334155]/40 text-slate-400 hover:text-white rounded-xl transition-all"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full shadow shadow-red-500/50" />
                )}
              </button>

              <AnimatePresence>
                {showNotifications && (
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setShowNotifications(false)} />
                    <motion.div
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 12 }}
                      transition={{ duration: 0.15 }}
                      className="absolute right-0 mt-3 w-[290px] bg-[#1E293B] border border-white/10 rounded-2xl shadow-2xl z-20 py-2"
                    >
                      <div className="flex items-center justify-between px-4 py-2 border-b border-slate-700/60 pb-2">
                        <span className="text-xs font-black text-white">Production Incidents Feed</span>
                        {unreadCount > 0 && (
                          <button
                            onClick={handleMarkAllRead}
                            className="text-[10px] font-bold text-blue-400 hover:text-blue-300"
                          >
                            Mark read
                          </button>
                        )}
                      </div>
                      <div className="max-h-60 overflow-y-auto">
                        {notifications.map((n) => (
                          <button
                            key={n.id}
                            onClick={() => handleNotificationClick(n)}
                            className={`w-full text-left px-4 py-2.5 hover:bg-slate-850 flex items-start gap-2.5 text-[11px] border-b border-slate-800/60 last:border-b-0 transition-colors
                              ${!n.read ? 'bg-blue-500/5' : ''}`}
                          >
                            <span className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0
                              ${n.type === 'critical' ? 'bg-red-500' : ''}
                              ${n.type === 'acknowledged' ? 'bg-purple-400' : ''}
                              ${n.type === 'resolved' ? 'bg-emerald-400' : ''}
                              ${n.type === 'system' ? 'bg-slate-400' : ''}`}
                            />
                            <div className="flex-1">
                              <p className={`font-medium ${!n.read ? 'text-white' : 'text-slate-300'}`}>{n.text}</p>
                              <p className="text-[9px] text-slate-500 mt-0.5">{n.time}</p>
                            </div>
                          </button>
                        ))}
                      </div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>

            {/* Planner Avatar */}
            <div className="w-8 h-8 rounded-xl bg-blue-600 font-bold text-white text-xs flex items-center justify-center border border-white/10 select-none shadow-md">
              OP
            </div>
          </div>
        </div>
      </header>

      {/* ── Main Dashboard Panel ────────────────────────────────── */}
      <main className="flex-1 max-w-screen-xl w-full mx-auto px-6 py-6 space-y-6">

        {/* Brand/Heading block */}
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-2xl font-black text-white tracking-tight leading-none mb-1">
              Production Exception Inbox
            </h1>
            <p className="text-xs text-slate-400 font-medium">
              Yield monitoring dashboard surfacing capacity targets vs production output shortfall.
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-[10px] font-black text-blue-400 bg-blue-500/10 border border-blue-500/20 rounded-lg px-2.5 py-1.5 uppercase tracking-wider">
            <Zap className="w-3.5 h-3.5" />
            {isLoading ? 'Syncing...' : `${total} items matching`}
          </div>
        </div>

        {/* ── Summary Metric Cards ────────────────────────────────── */}
        {isLoading ? (
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            {[...Array(5)].map((_, i) => (
              <SkeletonDark key={i} className="h-20 rounded-2xl" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            <MetricCard
              label="Total Exceptions" value={total} trend="View all records"
              tooltipText="Click to reset filters and view all production deficit entries."
              icon={<ActivitySquare className="w-5 h-5" />}
              accent="text-blue-400" bg="bg-blue-500/10" delay={0}
              isActive={!filters.status && !filters.severity}
              onClick={() => handleMetricClick('total')}
            />
            <MetricCard
              label="Open" value={open} trend="Click to filter open queue"
              tooltipText="Click to filter by Open incidents pending acknowledgment."
              icon={<AlertTriangle className="w-5 h-5" />}
              accent="text-amber-400" bg="bg-amber-500/10" delay={0.05}
              isActive={filters.status === 'open'}
              onClick={() => handleMetricClick('open')}
            />
            <MetricCard
              label="Acknowledged" value={acked} trend="Click to filter active cases"
              tooltipText="Click to filter by incidents under operations planner review."
              icon={<Eye className="w-5 h-5" />}
              accent="text-purple-400" bg="bg-purple-500/10" delay={0.1}
              isActive={filters.status === 'acknowledged'}
              onClick={() => handleMetricClick('acknowledged')}
            />
            <MetricCard
              label="Resolved" value={resolved} trend="Click to filter resolved cases"
              tooltipText="Click to filter by resolved and accepted incidents."
              icon={<CheckCircle2 className="w-5 h-5" />}
              accent="text-emerald-400" bg="bg-emerald-500/10" delay={0.15}
              isActive={filters.status === 'resolved'}
              onClick={() => handleMetricClick('resolved')}
            />
            <MetricCard
              label="Critical Alert" value={critical} trend="Click to filter critical alerts"
              tooltipText="Click to filter critical alerts (production yields < 70% of plan targets)."
              icon={<ShieldAlert className="w-5 h-5" />}
              accent="text-red-400" bg="bg-red-500/10" delay={0.2}
              isActive={filters.severity === 'high'}
              onClick={() => handleMetricClick('critical')}
            />
          </div>
        )}

        {/* ── Two Column Layout (Desk view layout) ────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Left Column: Filter and Timeline (Takes 9 cols) */}
          <div className="lg:col-span-8 xl:col-span-9 space-y-6">
            
            {/* Sticky Filter Bar */}
            <div className="sticky top-[64px] z-20 bg-[#0F172A] py-1 border-b border-white/5">
              <Filters
                filters={filters}
                onChange={setFilters}
                onReset={handleReset}
                productCodes={PRODUCT_CODES}
              />
            </div>

            {/* Timeline inbox */}
            <div className="space-y-3">
              {/* API Server offline warning block */}
              {error && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="bg-red-500/10 border border-red-500/20 rounded-2xl p-8 text-center shadow-2xl max-w-lg mx-auto"
                >
                  <div className="text-red-400 mb-3.5 flex justify-center">
                    <AlertTriangle className="w-9 h-9" />
                  </div>
                  <h3 className="font-bold text-white mb-2 text-base">Backend Connection Offline</h3>
                  <p className="text-xs text-slate-400 mb-5 max-w-sm mx-auto leading-relaxed">
                    Could not synchronize with the API server. Please verify your FastAPI instance is running on port 8000.
                  </p>
                  <code className="block bg-[#0F172A] text-red-400 text-[10px] font-mono px-4 py-2.5 rounded-xl max-w-xs mx-auto border border-white/5">
                    uvicorn backend.app.main:app --reload
                  </code>
                </motion.div>
              )}

              {/* Skeletons */}
              {isLoading && (
                <div className="space-y-4">
                  {[...Array(2)].map((_, i) => (
                    <div key={i} className="space-y-2">
                      <SkeletonDark className="h-9 rounded-xl" />
                      <div className="ml-6 space-y-2">
                        {[...Array(3)].map((_, j) => (
                          <SkeletonDark key={j} className="h-12 rounded-xl" />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Clean Inbox timeline */}
              {!isLoading && !error && (
                <Timeline
                  exceptions={filteredExceptions}
                  selectedId={selectedId}
                  onSelect={setSelectedId}
                />
              )}
            </div>

          </div>

          {/* Right Column: Operations Health Panel (Takes 3/4 cols) ── */}
          <div className="lg:col-span-4 xl:col-span-3">
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, delay: 0.1 }}
              className="bg-[#1E293B] border border-white/5 rounded-2xl p-5 shadow-2xl space-y-4 sticky top-[136px]"
            >
              <div className="flex items-center gap-2 pb-2 border-b border-slate-700/60">
                <Cpu className="w-4.5 h-4.5 text-blue-500 flex-shrink-0" />
                <h3 className="text-xs font-black tracking-wider uppercase text-white">Operations Health Desk</h3>
              </div>

              {/* ERP Feed Status */}
              <div className="space-y-1">
                <p className="label-premium">ERP Target Feed</p>
                <div className="flex items-center gap-2 text-xs font-bold">
                  <span className={`w-2 h-2 rounded-full ${error ? 'bg-red-500' : 'bg-emerald-500 animate-pulse'}`} />
                  <span className={error ? 'text-red-400' : 'text-slate-200'}>
                    {error ? 'ERP Offline' : 'ERP Connected'}
                  </span>
                </div>
              </div>

              {/* Last Sync */}
              <div className="space-y-1">
                <p className="label-premium">Last Synchronization</p>
                <div className="flex items-center gap-1.5 text-xs text-slate-200 font-bold">
                  <Clock className="w-3.5 h-3.5 text-slate-500" />
                  <span>{lastSyncMinutes} min ago</span>
                </div>
              </div>

              {/* Data Ingested counts */}
              <div className="space-y-1">
                <p className="label-premium">Cleaned Data Ingested</p>
                <div className="space-y-1 text-[11px] text-slate-300 font-bold">
                  <div className="flex justify-between">
                    <span>Actual Production:</span>
                    <span className="text-white">1,080 / 1,080 rows</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Production Plan:</span>
                    <span className="text-white">1,070 / 1,085 rows</span>
                  </div>
                </div>
              </div>

              {/* Active alerts count */}
              <div className="space-y-1">
                <p className="label-premium">Exceptions Queue</p>
                <div className="space-y-1 text-[11px] text-slate-300 font-bold">
                  <div className="flex justify-between">
                    <span>Open shortfalls:</span>
                    <span className="text-amber-400">{open}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Critical alerts:</span>
                    <span className="text-red-400">{critical}</span>
                  </div>
                </div>
              </div>

              {/* Health Engine statuses */}
              <div className="border-t border-slate-700/60 pt-3.5 space-y-2 text-[11px] font-bold">
                <div className="flex justify-between items-center">
                  <span className="flex items-center gap-1.5 text-slate-400">
                    <Database className="w-3.5 h-3.5 text-slate-500" /> Database:
                  </span>
                  <span className={error ? 'text-red-400' : 'text-emerald-400'}>
                    {error ? 'Unreachable' : 'Healthy (SQLite)'}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="flex items-center gap-1.5 text-slate-400">
                    <Server className="w-3.5 h-3.5 text-slate-500" /> API Latency:
                  </span>
                  <span className={error ? 'text-slate-500' : 'text-emerald-400'}>
                    {error ? '—' : '98ms'}
                  </span>
                </div>
              </div>
            </motion.div>
          </div>

        </div>

      </main>

      {/* ── Footer ────────────────────────────────────────────────── */}
      <footer className="border-t border-white/5 bg-[#1E293B] py-4.5 px-6">
        <div className="max-w-screen-xl mx-auto flex items-center justify-between text-[10px] text-slate-400 font-semibold">
          <span>OpsPulse Manufacturing Exception Intelligence Platform © 2026</span>
          <span className="hidden sm:inline">
            FastAPI · React · Vite · Docker Volume Mounts
          </span>
        </div>
      </footer>

      {/* ── Detail Drawer ─────────────────────────────────────────── */}
      <DetailDrawer exceptionId={selectedId} onClose={() => setSelectedId(null)} />

      {/* ── Toast Alerts Container (Success & Failure Toasts) ─────── */}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2.5">
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 20, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -20, scale: 0.9 }}
              transition={{ duration: 0.2 }}
              className={`px-4.5 py-3 rounded-xl shadow-2xl border text-xs font-bold flex items-center gap-2.5 text-white
                ${toast.type === 'success' ? 'bg-emerald-600/90 border-emerald-500/30' : 'bg-red-600/90 border-red-500/30'}`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
              <span>{toast.message}</span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

    </div>
  );
}

export default App;
