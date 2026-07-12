import React from 'react';
import { motion } from 'framer-motion';
import type { Exception } from '../api/exceptions';
import { SeverityBadge, StatusBadge } from './SeverityBadge';
import { ArrowRight } from 'lucide-react';

interface ExceptionCardProps {
  exception: Exception;
  onClick: () => void;
  isSelected: boolean;
  index: number;
}

export const ExceptionCard: React.FC<ExceptionCardProps> = ({
  exception,
  onClick,
  isSelected,
  index,
}) => {
  const { product_code, plant_id, planned_units, actual_units, deficit_percentage, severity, status } = exception;
  const deficitPct = (deficit_percentage * 100).toFixed(1);
  const actualVsPlan = Math.round((actual_units / planned_units) * 100);

  const severityAccent = severity === 'high' ? 'bg-red-500' : 'bg-amber-500';
  const isCritical = severity === 'high';
  const isResolved = status === 'resolved';

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: isResolved ? 0.65 : 1, y: 0 }}
      transition={{ duration: 0.2, delay: index * 0.03 }}
      whileHover={{ scale: 1.005, transition: { duration: 0.1 } }}
      onClick={onClick}
      className={`group relative bg-[#1E293B] border rounded-xl transition-all duration-200 cursor-pointer overflow-hidden
        ${isCritical && status !== 'resolved' ? 'glow-red' : ''}
        ${isSelected
          ? 'border-blue-500 shadow-lg shadow-blue-500/10 ring-2 ring-blue-500/25'
          : 'border-white/5 hover:border-white/15'
        }`}
    >
      {/* Severity indicator stripe */}
      <div className={`absolute left-0 top-0 bottom-0 w-1 ${severityAccent}`} />

      {/* Gmail-inbox list structure (high information density) */}
      <div className="pl-4 pr-3.5 py-3 flex items-center justify-between gap-4">
        
        {/* Product & Plant */}
        <div className="flex items-center gap-3 min-w-[130px]">
          <div>
            <p className="text-xs font-black text-white group-hover:text-blue-400 transition-colors">
              {product_code}
            </p>
            <p className="text-[10px] text-slate-400 font-bold tracking-wider mt-0.5">{plant_id}</p>
          </div>
        </div>

        {/* Quantities (Compact row formatting) */}
        <div className="hidden sm:flex items-center gap-4 text-xs">
          <div>
            <span className="text-slate-400 font-medium">Plan:</span>{' '}
            <span className="font-bold text-slate-200">{planned_units}</span>
          </div>
          <div>
            <span className="text-slate-400 font-medium">Actual:</span>{' '}
            <span className={`font-bold ${isCritical ? 'text-red-400' : 'text-slate-200'}`}>
              {actual_units}
            </span>
          </div>
          
          {/* Production Progress Indicator */}
          <div className="w-16 h-1.5 bg-[#334155] rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full ${isCritical ? 'bg-red-500' : 'bg-amber-500'}`}
              style={{ width: `${Math.min(actualVsPlan, 100)}%` }}
            />
          </div>
        </div>

        {/* Deficit Percentage Tag */}
        <div className="min-w-[80px]">
          <span className="text-[10px] text-slate-400 font-medium mr-1.5">Deficit:</span>
          <span className={`text-sm font-black ${isCritical ? 'text-red-400' : 'text-amber-400'}`}>
            -{deficitPct}%
          </span>
        </div>

        {/* Action Badges */}
        <div className="flex items-center gap-2">
          <SeverityBadge value={severity} />
          <StatusBadge value={status} />
        </div>

        {/* Trigger Arrow icon */}
        <div className="text-slate-500 group-hover:text-blue-400 group-hover:translate-x-0.5 transition-all">
          <ArrowRight className="w-4 h-4" />
        </div>
      </div>
    </motion.div>
  );
};
