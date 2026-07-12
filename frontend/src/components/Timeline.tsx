import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, ChevronRight, Calendar, PackageOpen } from 'lucide-react';
import type { Exception } from '../api/exceptions';
import { ExceptionCard } from './ExceptionCard';

interface TimelineProps {
  exceptions: Exception[];
  selectedId: number | null;
  onSelect: (id: number) => void;
}

export const Timeline: React.FC<TimelineProps> = ({ exceptions, selectedId, onSelect }) => {
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  // Group by date (API already sorted newest first)
  const grouped: Record<string, Exception[]> = {};
  exceptions.forEach((exc) => {
    if (!grouped[exc.exception_date]) grouped[exc.exception_date] = [];
    grouped[exc.exception_date].push(exc);
  });
  const dates = Object.keys(grouped);

  // Default all to expanded
  useEffect(() => {
    setCollapsed((prev) => {
      const next = { ...prev };
      dates.forEach((d) => { if (next[d] === undefined) next[d] = false; });
      return next;
    });
  }, [exceptions]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = (dateStr: string) => {
    setCollapsed((prev) => ({ ...prev, [dateStr]: !prev[dateStr] }));
  };

  const formatDate = (s: string) => {
    const [y, m, day] = s.split('-').map(Number);
    return new Date(y, m - 1, day).toLocaleDateString('en-US', {
      weekday: 'long', month: 'long', day: 'numeric', year: 'numeric',
    });
  };

  if (exceptions.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        className="flex flex-col items-center justify-center py-20 bg-[#1E293B] border border-white/5 rounded-2xl shadow-2xl text-center"
      >
        <div className="bg-[#334155]/40 border border-white/5 p-4.5 rounded-2xl mb-4 text-blue-400">
          <PackageOpen className="w-8 h-8" />
        </div>
        <h3 className="text-base font-bold text-white mb-1.5">No exceptions identified</h3>
        <p className="text-sm text-slate-400 max-w-sm px-6">
          All records match your filters, or production lines are operating within threshold limits.
        </p>
      </motion.div>
    );
  }

  return (
    <div className="space-y-4">
      {dates.map((date) => {
        const items = grouped[date];
        const isCollapsed = collapsed[date] ?? false;
        const highCount = items.filter((e) => e.severity === 'high').length;

        return (
          <div key={date} className="space-y-2">
            {/* Collapsible Header row */}
            <motion.button
              onClick={() => toggle(date)}
              whileTap={{ scale: 0.995 }}
              className="w-full flex items-center justify-between px-4 py-2.5 bg-[#1E293B]/70 hover:bg-[#1E293B] active:bg-[#1E293B] border border-white/5 rounded-xl transition-all duration-150 group"
            >
              <div className="flex items-center gap-3">
                <div className="bg-[#334155]/50 border border-white/5 rounded-lg p-1.5 text-blue-400">
                  <Calendar className="w-3.5 h-3.5" />
                </div>
                <span className="text-xs font-black text-slate-200 group-hover:text-white transition-colors">
                  {formatDate(date)}
                </span>
                {highCount > 0 && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[9px] font-black bg-red-500/10 text-red-400 border border-red-500/25 rounded-full">
                    <span className="w-1 h-1 bg-red-500 rounded-full" />
                    {highCount} critical
                  </span>
                )}
              </div>
              <div className="flex items-center gap-3">
                <span className="text-[10px] font-bold text-slate-400 bg-[#334155]/30 border border-white/5 px-2.5 py-0.5 rounded-full">
                  {items.length} {items.length === 1 ? 'exception' : 'exceptions'}
                </span>
                <span className="text-slate-500 group-hover:text-slate-300 transition-colors">
                  {isCollapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </span>
              </div>
            </motion.button>

            {/* Contiguous Gmail/Linear style stack of cards */}
            <AnimatePresence>
              {!isCollapsed && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2, ease: 'easeInOut' }}
                  className="overflow-hidden"
                >
                  <div className="space-y-1.5 ml-3 pl-3 border-l-2 border-slate-700/60">
                    {items.map((exc, i) => (
                      <ExceptionCard
                        key={exc.id}
                        exception={exc}
                        onClick={() => onSelect(exc.id)}
                        isSelected={selectedId === exc.id}
                        index={i}
                      />
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
};
