import React from 'react';
import { Category, EquipmentCondition, EquipmentFilterParams } from '../../types';
import { useLanguage } from '../../context/LanguageContext';
import { Filter, RotateCcw, Search } from 'lucide-react';

interface EquipmentFilterProps {
  categories: Category[];
  filters: EquipmentFilterParams;
  onFilterChange: (filters: EquipmentFilterParams) => void;
  onReset: () => void;
}

export const EquipmentFilter: React.FC<EquipmentFilterProps> = ({
  categories,
  filters,
  onFilterChange,
  onReset
}) => {
  const { t, translateCategory } = useLanguage();

  const locations = [
    'Nagpur',
    'Ludhiana',
    'Pune',
    'Amravati',
    'Karnal',
    'Indore',
    'Nashik',
    'Jaipur',
    'Coimbatore'
  ];

  return (
    <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-6">
      <div className="flex items-center justify-between border-b border-stone-100 pb-3">
        <div className="flex items-center gap-2 font-bold text-stone-900 text-sm font-display">
          <Filter className="w-4 h-4 text-emerald-700" />
          <span>{t('filter.title', 'Filters & Search')}</span>
        </div>
        <button
          onClick={onReset}
          className="text-xs text-stone-500 hover:text-emerald-700 font-semibold flex items-center gap-1 transition cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" />
          <span>{t('filter.reset', 'Reset')}</span>
        </button>
      </div>

      {/* Keyword Search */}
      <div>
        <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-2">
          {t('filter.searchLabel', 'Search Machinery')}
        </label>
        <div className="relative">
          <input
            type="text"
            value={filters.search || ''}
            onChange={e => onFilterChange({ ...filters, search: e.target.value })}
            placeholder={t('search.placeholder', 'e.g. John Deere, 55 HP, Rotavator...')}
            className="w-full pl-9 pr-3 py-2 text-xs border border-stone-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none"
          />
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
        </div>
      </div>

      {/* Category Pills */}
      <div>
        <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-2">
          {t('filter.categoryLabel', 'Machinery Category')}
        </label>
        <div className="flex flex-wrap gap-1.5">
          <button
            onClick={() => onFilterChange({ ...filters, category: 'all' })}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              !filters.category || filters.category === 'all'
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
            }`}
          >
            {t('filter.allCategories', 'All Categories')}
          </button>
          {categories.map(cat => {
            const isSelected = filters.category === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => onFilterChange({ ...filters, category: cat.id })}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  isSelected
                    ? 'bg-emerald-700 text-white shadow-xs'
                    : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                }`}
              >
                {translateCategory(cat.id)}
              </button>
            );
          })}
        </div>
      </div>

      {/* Location / District */}
      <div>
        <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-2">
          {t('filter.locationLabel', 'District / Region')}
        </label>
        <select
          value={filters.location || 'all'}
          onChange={e => onFilterChange({ ...filters, location: e.target.value })}
          className="w-full px-3 py-2 text-xs border border-stone-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none"
        >
          <option value="all">{t('search.allLocations', 'All Districts Across India')}</option>
          {locations.map(loc => (
            <option key={loc} value={loc}>
              {loc}
            </option>
          ))}
        </select>
      </div>

      {/* Date Availability Filter */}
      <div>
        <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-2">
          {t('filter.datesLabel', 'Required Rental Dates')}
        </label>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <span className="text-[10px] text-stone-400 block mb-0.5">{t('filter.startDate', 'Start Date')}</span>
            <input
              type="date"
              value={filters.startDate || ''}
              min={new Date().toISOString().split('T')[0]}
              onChange={e => onFilterChange({ ...filters, startDate: e.target.value })}
              className="w-full px-2.5 py-1.5 text-xs border border-stone-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
          </div>
          <div>
            <span className="text-[10px] text-stone-400 block mb-0.5">{t('filter.endDate', 'End Date')}</span>
            <input
              type="date"
              value={filters.endDate || ''}
              min={filters.startDate || new Date().toISOString().split('T')[0]}
              onChange={e => onFilterChange({ ...filters, endDate: e.target.value })}
              className="w-full px-2.5 py-1.5 text-xs border border-stone-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
          </div>
        </div>
      </div>

      {/* Daily Price Range */}
      <div>
        <div className="flex justify-between items-center mb-2">
          <label className="text-xs font-bold text-stone-700 uppercase tracking-wider">
            {t('filter.maxPriceLabel', 'Max Daily Rate (₹)')}
          </label>
          <span className="text-xs font-bold text-emerald-800 font-mono">
            ₹{(filters.maxPrice || 10000).toLocaleString('en-IN')}/{t('common.day', 'day')}
          </span>
        </div>
        <input
          type="range"
          min="500"
          max="12000"
          step="250"
          value={filters.maxPrice || 12000}
          onChange={e => onFilterChange({ ...filters, minPrice: 0, maxPrice: Number(e.target.value) })}
          className="w-full accent-emerald-600 cursor-pointer"
        />
        <div className="flex justify-between text-[10px] text-stone-400 mt-1">
          <span>₹500</span>
          <span>₹12,000+</span>
        </div>
      </div>

      {/* Machine Condition Filter */}
      <div>
        <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-2">
          {t('filter.conditionLabel', 'Condition Grade')}
        </label>
        <div className="grid grid-cols-3 gap-1.5">
          {(['ALL', 'EXCELLENT', 'GOOD'] as (EquipmentCondition | 'ALL')[]).map(cond => {
            const isSelected = (filters.condition || 'ALL') === cond;
            return (
              <button
                key={cond}
                onClick={() => onFilterChange({ ...filters, condition: cond })}
                className={`py-1.5 text-[11px] font-semibold rounded-lg border transition cursor-pointer ${
                  isSelected
                    ? 'bg-emerald-50 border-emerald-600 text-emerald-800 font-bold'
                    : 'bg-white border-stone-200 text-stone-600 hover:bg-stone-50'
                }`}
              >
                {cond === 'ALL'
                  ? t('filter.all', 'All')
                  : cond === 'EXCELLENT'
                  ? t('filter.excellent', 'Like New')
                  : t('filter.good', 'Good')}
              </button>
            );
          })}
        </div>
      </div>

      {/* Operator Requirement Toggle */}
      <div className="pt-2 border-t border-stone-100">
        <label className="flex items-center gap-2.5 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={!!filters.operatorRequired}
            onChange={e => onFilterChange({ ...filters, operatorRequired: e.target.checked })}
            className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 border-stone-300"
          />
          <span className="text-xs font-semibold text-stone-700">
            {t('filter.driverAvailableOnly', 'Show Only with Driver / Operator Option')}
          </span>
        </label>
      </div>
    </div>
  );
};
