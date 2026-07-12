import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, CheckCircle, Eye, Loader2, TrendingDown, Package, Factory, Hash, Activity, Calendar, History } from 'lucide-react';
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis,
  CartesianGrid, Tooltip, Legend, ReferenceLine,
} from 'recharts';
import { useExceptionDetails, useUpdateExceptionStatus } from '../api/exceptions';
import { SeverityBadge, StatusBadge } from './SeverityBadge';

interface Props { exceptionId: number | null; onClose: () => void; }

// Custom Dark Recharts tooltip
const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  
  const planned = payload.find((p: any) => p.dataKey === 'planned_units')?.value ?? 0;
  const actual = payload.find((p: any) => p.dataKey === 'actual_units')?.value ?? 0;
  const diff = actual - planned;

  return (
    <div className="bg-[#1E293B] border border-white/10 rounded-xl px-4 py-3 shadow-2xl text-xs space-y-1.5">
      <p className="font-bold text-white mb-2">{label}</p>
      {payload.map((p: any) => (
        <div key={p.name} className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-1.5 text-slate-400">
            <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: p.color }} />
            <span>{p.name}:</span>
          </div>
          <span className="font-bold text-white">{p.value ?? '—'}</span>
        </div>
      ))}
      <div className="border-t border-slate-700/60 pt-1.5 mt-1.5 flex items-center justify-between gap-4 text-[10px]">
        <span className="text-slate-400 font-medium">Variance:</span>
        <span className={`font-black ${diff < 0 ? 'text-red-400' : 'text-emerald-400'}`}>
          {diff > 0 ? `+${diff}` : diff} units
        </span>
      </div>
    </div>
  );
};

export const DetailDrawer: React.FC<Props> = ({ exceptionId, onClose }) => {
  const { data: detail, isLoading, error } = useExceptionDetails(exceptionId);
  const mutation = useUpdateExceptionStatus();

  const handleStatus = (status: 'acknowledged' | 'resolved') => {
    mutation.mutate(
      { id: exceptionId!, status },
      {
        onSuccess: (data) => {
          window.dispatchEvent(
            new CustomEvent('toast-alert', {
              detail: {
                message: `Incident #${data.id} marked ${status} successfully.`,
                type: 'success',
              },
            })
          );
        },
        onError: () => {
          window.dispatchEvent(
            new CustomEvent('toast-alert', {
              detail: {
                message: `Failed to update status for incident #${exceptionId}.`,
                type: 'error',
              },
            })
          );
        },
      }
    );
  };

  const chartData = detail?.trend.map((pt) => {
    const [y, m, d] = pt.date.split('-').map(Number);
    const label = new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    return { ...pt, label };
  }) ?? [];

  const deficitPct = detail ? (detail.deficit_percentage * 100).toFixed(1) : '—';
  const utilPct = detail ? Math.round((detail.actual_units / detail.planned_units) * 100) : 0;

  return (
    <AnimatePresence>
      {exceptionId !== null && (
        <>
          {/* Backdrop */}
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-[#090D16]/50 backdrop-blur-[2px] z-40"
            onClick={onClose}
          />

          {/* Drawer Panel */}
          <motion.aside
            key="drawer"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 36 }}
            className="fixed right-0 top-0 bottom-0 w-full max-w-[520px] bg-[#1E293B] border-l border-white/5 z-50 flex flex-col shadow-2xl text-white"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4.5 border-b border-white/5 bg-[#182232]">
              <div>
                <h2 className="text-sm font-black tracking-wider text-slate-300 uppercase">Exception Incident</h2>
                <p className="text-lg font-black text-white mt-0.5 tracking-tight">
                  ID #{exceptionId} · Resolution Desk
                </p>
              </div>
              <button
                onClick={onClose}
                className="p-2 hover:bg-[#334155]/40 text-slate-400 hover:text-white rounded-xl transition-all"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto">
              {isLoading && (
                <div className="flex flex-col items-center justify-center h-64 gap-3 text-slate-400">
                  <Loader2 className="w-7 h-7 animate-spin text-blue-500" />
                  <span className="text-xs font-semibold">Syncing incident ledger…</span>
                </div>
              )}

              {error && (
                <div className="m-6 p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-xs">
                  Error retrieving deficit payload. Verify API online status.
                </div>
              )}

              {detail && (
                <div className="p-6 space-y-6">
                  
                  {/* Identification block */}
                  <div className="bg-[#0F172A]/70 border border-white/5 rounded-2xl p-5 space-y-4">
                    <div className="grid grid-cols-2 gap-x-6 gap-y-4">
                      <div>
                        <p className="label-premium mb-1">Product Code</p>
                        <div className="flex items-center gap-2">
                          <Package className="w-4 h-4 text-blue-400 flex-shrink-0" />
                          <span className="text-base font-black text-white">{detail.product_code}</span>
                        </div>
                      </div>
                      <div>
                        <p className="label-premium mb-1">Plant Location</p>
                        <div className="flex items-center gap-2">
                          <Factory className="w-4 h-4 text-slate-400 flex-shrink-0" />
                          <span className="text-sm font-bold text-slate-200">{detail.plant_id}</span>
                        </div>
                      </div>
                      <div>
                        <p className="label-premium mb-1">Severity Rating</p>
                        <SeverityBadge value={detail.severity} size="md" />
                      </div>
                      <div>
                        <p className="label-premium mb-1">Current Lifecycle Status</p>
                        <StatusBadge value={detail.status} size="md" />
                      </div>
                    </div>
                    
                    <div className="border-t border-white/5 pt-3 flex items-center justify-between text-xs text-slate-400">
                      <span className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-slate-500" /> Incident Date:
                      </span>
                      <span className="font-bold text-slate-200">{detail.exception_date}</span>
                    </div>
                  </div>

                  {/* Plan vs Actual Target Metrics */}
                  <div>
                    <h3 className="text-xs font-bold text-slate-400 tracking-wider mb-3 uppercase flex items-center gap-2">
                      <Hash className="w-3.5 h-3.5 text-blue-400" /> Quantity Discrepancy Overview
                    </h3>
                    <div className="grid grid-cols-3 gap-3">
                      <div className="bg-[#0F172A] border border-white/5 rounded-xl p-4 text-center">
                        <p className="label-premium mb-1.5 text-blue-400">Planned Target</p>
                        <p className="text-2xl font-black text-white">{detail.planned_units}</p>
                        <p className="text-[9px] text-slate-500 font-semibold mt-0.5">units</p>
                      </div>
                      <div className="bg-[#0F172A] border border-white/5 rounded-xl p-4 text-center">
                        <p className="label-premium mb-1.5 text-emerald-400">Actual Output</p>
                        <p className="text-2xl font-black text-white">{detail.actual_units}</p>
                        <p className="text-[9px] text-slate-500 font-semibold mt-0.5">units</p>
                      </div>
                      <div className="bg-[#EF4444]/10 border border-red-500/10 rounded-xl p-4 text-center">
                        <p className="label-premium mb-1.5 text-red-400">Yield Deficit</p>
                        <div className="flex items-center justify-center gap-0.5">
                          <TrendingDown className="w-3.5 h-3.5 text-red-500 flex-shrink-0" />
                          <p className="text-2xl font-black text-red-400">{deficitPct}%</p>
                        </div>
                        <p className="text-[9px] text-slate-500 font-semibold mt-0.5">shortfall</p>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="mt-3 bg-[#0F172A]/40 border border-white/5 rounded-xl p-3.5">
                      <div className="flex justify-between text-[10px] font-bold tracking-wider uppercase text-slate-400 mb-2">
                        <span>Production Yield Achieved</span>
                        <span className={utilPct < 70 ? 'text-red-400' : utilPct < 90 ? 'text-amber-400' : 'text-emerald-400'}>
                          {utilPct}% Yield
                        </span>
                      </div>
                      <div className="h-2 bg-[#0F172A] rounded-full overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${Math.min(utilPct, 100)}%` }}
                          transition={{ duration: 0.6, ease: 'easeOut' }}
                          className={`h-full rounded-full ${utilPct < 70 ? 'bg-red-500' : utilPct < 90 ? 'bg-amber-400' : 'bg-emerald-500'}`}
                        />
                      </div>
                    </div>
                  </div>

                  {/* 7-Day Trend Chart */}
                  <div>
                    <h3 className="text-xs font-bold text-slate-400 tracking-wider mb-3 uppercase flex items-center gap-2">
                      <Activity className="w-3.5 h-3.5 text-blue-400" /> Historic 7-Day Run Analysis
                    </h3>
                    <div className="bg-[#0F172A]/50 border border-white/5 rounded-2xl p-4">
                      <div className="h-[200px]">
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={chartData} margin={{ top: 5, right: 5, left: -28, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
                            <XAxis
                              dataKey="label"
                              tick={{ fill: '#94a3b8', fontSize: 9, fontWeight: 500 }}
                              stroke="rgba(255,255,255,0.06)"
                              tickLine={false}
                            />
                            <YAxis
                              tick={{ fill: '#94a3b8', fontSize: 9 }}
                              stroke="rgba(255,255,255,0.06)"
                              tickLine={false}
                              axisLine={false}
                            />
                            <Tooltip content={<CustomTooltip />} />
                            <Legend
                              verticalAlign="top"
                              height={32}
                              iconType="circle"
                              iconSize={6}
                              wrapperStyle={{ fontSize: 10, fontWeight: 600, color: '#f8fafc' }}
                            />
                            <ReferenceLine
                              y={detail.planned_units * 0.9}
                              stroke="#ef4444"
                              strokeDasharray="4 4"
                              strokeWidth={1}
                              label={{ value: '90% threshold', fill: '#ef4444', fontSize: 8, position: 'insideTopRight' }}
                            />
                            <Line
                              name="Planned Units"
                              type="monotone"
                              dataKey="planned_units"
                              stroke="#3B82F6"
                              strokeWidth={1.5}
                              strokeDasharray="4 3"
                              dot={false}
                              activeDot={{ r: 4, fill: '#3B82F6' }}
                            />
                            <Line
                              name="Actual Production"
                              type="monotone"
                              dataKey="actual_units"
                              stroke="#22C55E"
                              strokeWidth={2}
                              dot={{ r: 3, fill: '#22C55E', strokeWidth: 0 }}
                              activeDot={{ r: 5, fill: '#22C55E' }}
                            />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </div>

                  {/* Lifecycle History Status Log */}
                  <div>
                    <h3 className="text-xs font-bold text-slate-400 tracking-wider mb-3 uppercase flex items-center gap-2">
                      <History className="w-3.5 h-3.5 text-blue-400" /> Lifecycle Status Logs
                    </h3>
                    <div className="bg-[#0F172A]/40 border border-white/5 rounded-xl p-4 space-y-3.5 text-xs text-slate-300">
                      
                      {/* Log 1: Detection */}
                      <div className="flex items-start gap-3">
                        <div className="w-1.5 h-1.5 rounded-full bg-red-400 mt-1.5" />
                        <div className="flex-1">
                          <p className="font-semibold text-white">Yield Deficit Exception Logged</p>
                          <p className="text-[10px] text-slate-500 mt-0.5">Yield hit shortfall limit. Severity flagged as {detail.severity === 'high' ? 'Critical' : 'Medium'}.</p>
                        </div>
                        <span className="text-[10px] text-slate-500">00:00 UTC</span>
                      </div>

                      {/* Log 2: Acknowledged */}
                      {detail.status !== 'open' && (
                        <div className="flex items-start gap-3">
                          <div className="w-1.5 h-1.5 rounded-full bg-purple-400 mt-1.5" />
                          <div className="flex-1">
                            <p className="font-semibold text-white">Operations Review Acknowledged</p>
                            <p className="text-[10px] text-slate-500 mt-0.5">Exceptions marked active inside workspace timeline.</p>
                          </div>
                          <span className="text-[10px] text-slate-500">04:12 UTC</span>
                        </div>
                      )}

                      {/* Log 3: Resolved */}
                      {detail.status === 'resolved' && (
                        <div className="flex items-start gap-3">
                          <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-1.5" />
                          <div className="flex-1">
                            <p className="font-semibold text-white">Shortfall Resolved</p>
                            <p className="text-[10px] text-slate-500 mt-0.5">Target variance accepted. Entry archived.</p>
                          </div>
                          <span className="text-[10px] text-slate-500">14:05 UTC</span>
                        </div>
                      )}

                    </div>
                  </div>

                  {/* Actions */}
                  {detail.status !== 'resolved' && (
                    <div className="border-t border-white/5 pt-5">
                      <h3 className="text-xs font-bold text-slate-400 tracking-wider mb-3 uppercase">Trigger Ledger Action</h3>
                      <div className="flex gap-3">
                        {detail.status === 'open' && (
                          <motion.button
                            whileTap={{ scale: 0.98 }}
                            onClick={() => handleStatus('acknowledged')}
                            disabled={mutation.isPending}
                            className="flex-1 flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-bold text-purple-300 bg-purple-500/10 hover:bg-purple-500/20 active:scale-95 disabled:opacity-50 border border-purple-500/25 rounded-xl transition-all"
                          >
                            {mutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Eye className="w-4 h-4" />}
                            <span>Acknowledge</span>
                          </motion.button>
                        )}
                        <motion.button
                          whileTap={{ scale: 0.98 }}
                          onClick={() => handleStatus('resolved')}
                          disabled={mutation.isPending}
                          className="flex-1 flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-bold text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 active:scale-95 disabled:opacity-50 border border-emerald-500/25 rounded-xl transition-all"
                        >
                          {mutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
                          <span>Resolve Case</span>
                        </motion.button>
                      </div>
                    </div>
                  )}

                </div>
              )}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
};
