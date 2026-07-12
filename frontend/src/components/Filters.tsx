import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, SlidersHorizontal, RotateCcw, Check } from 'lucide-react';
import type { Filters as FilterType } from '../api/exceptions';

interface FiltersProps {
  filters: FilterType;
  onChange: (f: FilterType) => void;
  onReset: () => void;
  productCodes: string[];
}

export const Filters: React.FC<FiltersProps> = ({ filters, onChange, onReset, productCodes }) => {
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);

  const hasActive = !!(
    filters.product_code ||
    filters.severity ||
    filters.status ||
    filters.plant_id ||
    filters.date_range
  );

  const toggleDropdown = (key: string) => {
    setActiveDropdown((prev) => (prev === key ? null : key));
  };

  const handleSelect = (key: keyof FilterType, value: string | undefined) => {
    onChange({ ...filters, [key]: value });
    setActiveDropdown(null);
  };

  const productLabel = filters.product_code ? `Product: ${filters.product_code}` : 'All Products';
  const severityLabel = filters.severity
    ? `Severity: ${filters.severity === 'high' ? 'Critical' : 'Medium'}`
    : 'All Severities';
  const statusLabel = filters.status
    ? `Status: ${filters.status.charAt(0).toUpperCase() + filters.status.slice(1)}`
    : 'All Statuses';
  const plantLabel = filters.plant_id ? `Plant: ${filters.plant_id}` : 'All Plants';
  
  let dateLabel = 'All Dates';
  if (filters.date_range === '2017-01') dateLabel = 'Date: Jan 2017';
  else if (filters.date_range === '2017-02') dateLabel = 'Date: Feb 2017';
  else if (filters.date_range === '2017-03') dateLabel = 'Date: Mar 2017';

  return (
    <div className="bg-[#1E293B] border border-white/5 rounded-2xl shadow-xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-4 select-none">
      
      {/* Left side: Icon and list of filter chips */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 text-slate-400 text-xs font-bold uppercase tracking-wider pr-2 border-r border-slate-700">
          <SlidersHorizontal className="w-3.5 h-3.5 text-blue-500" />
          <span>Filter By</span>
        </div>

        {/* 1. Product Code Chip */}
        <div className="relative">
          <button
            onClick={() => toggleDropdown('product')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all duration-150
              ${filters.product_code 
                ? 'bg-blue-500/10 border-blue-500 text-blue-300' 
                : 'bg-[#334155]/50 border-slate-700 hover:border-slate-600 text-slate-300'}`}
          >
            <span>{productLabel}</span>
            <ChevronDown className="w-3 h-3 text-slate-400" />
          </button>
          <AnimatePresence>
            {activeDropdown === 'product' && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setActiveDropdown(null)} />
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  transition={{ duration: 0.15 }}
                  className="absolute left-0 mt-2 w-52 max-h-60 overflow-y-auto bg-[#1E293B] border border-white/10 rounded-xl shadow-2xl z-20 py-1"
                >
                  <button
                    onClick={() => handleSelect('product_code', undefined)}
                    className="w-full text-left px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-700 hover:text-white flex items-center justify-between"
                  >
                    <span>All Products</span>
                    {!filters.product_code && <Check className="w-3 h-3 text-blue-500" />}
                  </button>
                  {productCodes.map((code) => (
                    <button
                      key={code}
                      onClick={() => handleSelect('product_code', code)}
                      className="w-full text-left px-4 py-2 text-xs text-slate-300 hover:bg-slate-700 hover:text-white flex items-center justify-between"
                    >
                      <span>{code}</span>
                      {filters.product_code === code && <Check className="w-3 h-3 text-blue-500" />}
                    </button>
                  ))}
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>

        {/* 2. Severity Chip */}
        <div className="relative">
          <button
            onClick={() => toggleDropdown('severity')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all duration-150
              ${filters.severity 
                ? 'bg-blue-500/10 border-blue-500 text-blue-300' 
                : 'bg-[#334155]/50 border-slate-700 hover:border-slate-600 text-slate-300'}`}
          >
            <span>{severityLabel}</span>
            <ChevronDown className="w-3 h-3 text-slate-400" />
          </button>
          <AnimatePresence>
            {activeDropdown === 'severity' && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setActiveDropdown(null)} />
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  transition={{ duration: 0.15 }}
                  className="absolute left-0 mt-2 w-48 bg-[#1E293B] border border-white/10 rounded-xl shadow-2xl z-20 py-1"
                >
                  <button
                    onClick={() => handleSelect('severity', undefined)}
                    className="w-full text-left px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-700 hover:text-white flex items-center justify-between"
                  >
                    <span>All Severities</span>
                    {!filters.severity && <Check className="w-3 h-3 text-blue-500" />}
                  </button>
                  <button
                    onClick={() => handleSelect('severity', 'high')}
                    className="w-full text-left px-4 py-2 text-xs text-slate-300 hover:bg-slate-700 hover:text-white flex items-center justify-between"
                  >
                    <span>Critical</span>
                    {filters.severity === 'high' && <Check className="w-3 h-3 text-blue-500" />}
                  </button>
                  <button
                    onClick={() => handleSelect('severity', 'medium')}
                    className="w-full text-left px-4 py-2 text-xs text-slate-300 hover:bg-slate-700 hover:text-white flex items-center justify-between"
                  >
                    <span>Medium</span>
                    {filters.severity === 'medium' && <Check className="w-3 h-3 text-blue-500" />}
                  </button>
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>

        {/* 3. Status Chip */}
        <div className="relative">
          <button
            onClick={() => toggleDropdown('status')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all duration-150
              ${filters.status 
                ? 'bg-blue-500/10 border-blue-500 text-blue-300' 
                : 'bg-[#334155]/50 border-slate-700 hover:border-slate-600 text-slate-300'}`}
          >
            <span>{statusLabel}</span>
            <ChevronDown className="w-3 h-3 text-slate-400" />
          </button>
          <AnimatePresence>
            {activeDropdown === 'status' && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setActiveDropdown(null)} />
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  transition={{ duration: 0.15 }}
                  className="absolute left-0 mt-2 w-48 bg-[#1E293B] border border-white/10 rounded-xl shadow-2xl z-20 py-1"
                >
                  <button
                    onClick={() => handleSelect('status', undefined)}
                    className="w-full text-left px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-700 hover:text-white flex items-center justify-between"
                  >
                    <span>All Statuses</span>
                    {!filters.status && <Check className="w-3 h-3 text-blue-500" />}
                  </button>
                  <button
                    onClick={() => handleSelect('status', 'open')}
                    className="w-full text-left px-4 py-2 text-xs text-slate-300 hover:bg-slate-700 hover:text-white flex items-center justify-between"
                  >
                    <span>Open</span>
                    {filters.status === 'open' && <Check className="w-3 h-3 text-blue-500" />}
                  </button>
                  <button
                    onClick={() => handleSelect('status', 'acknowledged')}
                    className="w-full text-left px-4 py-2 text-xs text-slate-300 hover:bg-slate-700 hover:text-white flex items-center justify-between"
                  >
                    <span>Acknowledged</span>
                    {filters.status === 'acknowledged' && <Check className="w-3 h-3 text-blue-500" />}
                  </button>
                  <button
                    onClick={() => handleSelect('status', 'resolved')}
                    className="w-full text-left px-4 py-2 text-xs text-slate-300 hover:bg-slate-700 hover:text-white flex items-center justify-between"
                  >
                    <span>Resolved</span>
                    {filters.status === 'resolved' && <Check className="w-3 h-3 text-blue-500" />}
                  </button>
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>

        {/* 4. Plant Chip (Fully functional now!) */}
        <div className="relative">
          <button
            onClick={() => toggleDropdown('plant')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all duration-150
              ${filters.plant_id 
                ? 'bg-blue-500/10 border-blue-500 text-blue-300' 
                : 'bg-[#334155]/50 border-slate-700 hover:border-slate-600 text-slate-300'}`}
          >
            <span>{plantLabel}</span>
            <ChevronDown className="w-3 h-3 text-slate-400" />
          </button>
          <AnimatePresence>
            {activeDropdown === 'plant' && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setActiveDropdown(null)} />
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  transition={{ duration: 0.15 }}
                  className="absolute left-0 mt-2 w-48 bg-[#1E293B] border border-white/10 rounded-xl shadow-2xl z-20 py-1"
                >
                  <button
                    onClick={() => handleSelect('plant_id', undefined)}
                    className="w-full text-left px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-700 hover:text-white flex items-center justify-between"
                  >
                    <span>All Plants</span>
                    {!filters.plant_id && <Check className="w-3 h-3 text-blue-500" />}
                  </button>
                  <button
                    onClick={() => handleSelect('plant_id', 'PLANT-1')}
                    className="w-full text-left px-4 py-2 text-xs text-slate-300 hover:bg-slate-700 hover:text-white flex items-center justify-between"
                  >
                    <span>PLANT-1</span>
                    {filters.plant_id === 'PLANT-1' && <Check className="w-3 h-3 text-blue-500" />}
                  </button>
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>

        {/* 5. Date Range Chip (Fully functional now!) */}
        <div className="relative">
          <button
            onClick={() => toggleDropdown('date')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all duration-150
              ${filters.date_range 
                ? 'bg-blue-500/10 border-blue-500 text-blue-300' 
                : 'bg-[#334155]/50 border-slate-700 hover:border-slate-600 text-slate-300'}`}
          >
            <span>{dateLabel}</span>
            <ChevronDown className="w-3 h-3 text-slate-400" />
          </button>
          <AnimatePresence>
            {activeDropdown === 'date' && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setActiveDropdown(null)} />
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  transition={{ duration: 0.15 }}
                  className="absolute left-0 mt-2 w-48 bg-[#1E293B] border border-white/10 rounded-xl shadow-2xl z-20 py-1"
                >
                  <button
                    onClick={() => handleSelect('date_range', undefined)}
                    className="w-full text-left px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-700 hover:text-white flex items-center justify-between"
                  >
                    <span>All Dates</span>
                    {!filters.date_range && <Check className="w-3 h-3 text-blue-500" />}
                  </button>
                  <button
                    onClick={() => handleSelect('date_range', '2017-01')}
                    className="w-full text-left px-4 py-2 text-xs text-slate-300 hover:bg-slate-700 hover:text-white flex items-center justify-between"
                  >
                    <span>January 2017</span>
                    {filters.date_range === '2017-01' && <Check className="w-3 h-3 text-blue-500" />}
                  </button>
                  <button
                    onClick={() => handleSelect('date_range', '2017-02')}
                    className="w-full text-left px-4 py-2 text-xs text-slate-300 hover:bg-slate-700 hover:text-white flex items-center justify-between"
                  >
                    <span>February 2017</span>
                    {filters.date_range === '2017-02' && <Check className="w-3 h-3 text-blue-500" />}
                  </button>
                  <button
                    onClick={() => handleSelect('date_range', '2017-03')}
                    className="w-full text-left px-4 py-2 text-xs text-slate-300 hover:bg-slate-700 hover:text-white flex items-center justify-between"
                  >
                    <span>March 2017</span>
                    {filters.date_range === '2017-03' && <Check className="w-3 h-3 text-blue-500" />}
                  </button>
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Right side: Reset action */}
      {hasActive && (
        <motion.button
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.9 }}
          onClick={onReset}
          className="flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-red-500/10 border border-red-500/30 text-red-400 hover:bg-red-500/20 active:scale-95 transition-all shadow-sm"
        >
          <RotateCcw className="w-3 h-3" />
          <span>Reset Filters</span>
        </motion.button>
      )}
    </div>
  );
};
