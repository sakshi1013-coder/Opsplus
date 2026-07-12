import React from 'react';
import { motion } from 'framer-motion';

type SeverityType = 'high' | 'medium';
type StatusType = 'open' | 'acknowledged' | 'resolved';

interface SeverityBadgeProps {
  value: SeverityType;
  size?: 'sm' | 'md';
}

interface StatusBadgeProps {
  value: StatusType;
  size?: 'sm' | 'md';
}

export const SeverityBadge: React.FC<SeverityBadgeProps> = ({ value, size = 'sm' }) => {
  const config = {
    high: {
      label: 'Critical',
      bg: 'bg-red-500/10',
      text: 'text-red-400',
      border: 'border-red-500/20',
      dot: 'bg-red-500',
    },
    medium: {
      label: 'Medium',
      bg: 'bg-amber-500/10',
      text: 'text-amber-400',
      border: 'border-amber-500/20',
      dot: 'bg-amber-500',
    },
  }[value];

  const padding = size === 'md' ? 'px-2.5 py-1' : 'px-2 py-0.5';
  const textSize = size === 'md' ? 'text-xs' : 'text-[10px]';

  return (
    <span className={`inline-flex items-center gap-1.5 ${padding} ${textSize} font-bold rounded-md border ${config.bg} ${config.text} ${config.border}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${config.dot} flex-shrink-0`} />
      {config.label}
    </span>
  );
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({ value, size = 'sm' }) => {
  const config = {
    open: {
      label: 'Open',
      bg: 'bg-blue-500/10',
      text: 'text-blue-400',
      border: 'border-blue-500/20',
      dot: 'bg-blue-500',
    },
    acknowledged: {
      label: 'Acknowledging',
      bg: 'bg-purple-500/10',
      text: 'text-purple-400',
      border: 'border-purple-500/20',
      dot: 'bg-purple-400',
    },
    resolved: {
      label: 'Resolved',
      bg: 'bg-emerald-500/10',
      text: 'text-emerald-400',
      border: 'border-emerald-500/20',
      dot: 'bg-emerald-500',
    },
  }[value];

  const padding = size === 'md' ? 'px-2.5 py-1' : 'px-2 py-0.5';
  const textSize = size === 'md' ? 'text-xs' : 'text-[10px]';

  return (
    <motion.span
      key={value}
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className={`inline-flex items-center gap-1.5 ${padding} ${textSize} font-bold rounded-md border ${config.bg} ${config.text} ${config.border}`}
    >
      <span className={`w-1 h-1 rounded-full ${config.dot} flex-shrink-0`} />
      {config.label}
    </motion.span>
  );
};
