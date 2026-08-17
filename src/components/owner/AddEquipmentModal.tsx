import React, { useState, useRef, useEffect } from 'react';
import { Category, EquipmentCondition } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { equipmentApi } from '../../services/api';
import {
  MACHINERY_PRESET_LIBRARY,
  MachineryImagePreset,
  getMatchingMachineryImage
} from '../../services/machineryImages';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  Image as ImageIcon,
  Plus,
  Sparkles,
  Tractor,
  Trash2,
  Upload,
  UploadCloud,
  X
} from 'lucide-react';

interface AddEquipmentModalProps {
  categories: Category[];
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const AddEquipmentModal: React.FC<AddEquipmentModalProps> = ({
  categories,
  isOpen,
  onClose,
  onSuccess
}) => {
  const { user } = useAuth();
  const { t, translateCategory } = useLanguage();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form state
  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState(categories[0]?.id || 'cat-tractors');
  const [brand, setBrand] = useState('John Deere');
  const [model, setModel] = useState('');
  const [manufacturingYear, setManufacturingYear] = useState<number>(2024);
  const [horsepower, setHorsepower] = useState<number>(50);
  const [fuelType, setFuelType] = useState<'DIESEL' | 'ELECTRIC' | 'PETROL' | 'MANUAL'>('DIESEL');
  const [condition, setCondition] = useState<EquipmentCondition>('EXCELLENT');
  const [pricePerHour, setPricePerHour] = useState<number>(350);
  const [pricePerDay, setPricePerDay] = useState<number>(2200);
  const [pricePerWeek, setPricePerWeek] = useState<number>(13500);
  const [securityDeposit, setSecurityDeposit] = useState<number>(2000);
  const [operatorAvailable, setOperatorAvailable] = useState(true);
  const [operatorCostPerDay, setOperatorCostPerDay] = useState<number>(450);
  const [location, setLocation] = useState(user?.village ? `${user.village}, ${user.district}` : 'Katol Road, Nagpur');
  const [district, setDistrict] = useState(user?.district || 'Nagpur');
  const [state, setState] = useState(user?.state || 'Maharashtra');
  const [pincode, setPincode] = useState('440013');
  const [description, setDescription] = useState('');

  // Image Management State
  const [images, setImages] = useState<string[]>([
    'https://images.unsplash.com/photo-1592982537447-7440770cbfc9?auto=format&fit=crop&w=1200&q=80'
  ]);
  const [selectedPresetId, setSelectedPresetId] = useState<string>('preset-jd-5310');
  const [customImageUrl, setCustomImageUrl] = useState('');
  const [imageUploadMethod, setImageUploadMethod] = useState<'preset' | 'device' | 'url'>('preset');
  const [isDragging, setIsDragging] = useState(false);

  // Spec presets
  const [spec1Key, setSpec1Key] = useState('Engine Power');
  const [spec1Val, setSpec1Val] = useState('50 HP @ 2100 RPM');
  const [spec2Key, setSpec2Key] = useState('Lifting Capacity');
  const [spec2Val, setSpec2Val] = useState('1800 kg');

  // Auto-suggest preset image when category changes
  const handleCategoryChange = (newCatId: string) => {
    setCategoryId(newCatId);
    const matchingPreset = MACHINERY_PRESET_LIBRARY.find(p => p.categoryId === newCatId);
    if (matchingPreset) {
      setSelectedPresetId(matchingPreset.id);
      setImages(prev => [matchingPreset.url, ...prev.filter(img => img !== matchingPreset.url)]);
    } else {
      const fallbackUrl = getMatchingMachineryImage(newCatId);
      setImages(prev => [fallbackUrl, ...prev.filter(img => img !== fallbackUrl)]);
    }
  };

  // Handle Preset dropdown selection
  const handlePresetSelect = (presetId: string) => {
    setSelectedPresetId(presetId);
    const preset = MACHINERY_PRESET_LIBRARY.find(p => p.id === presetId);
    if (preset) {
      // Set as primary image
      setImages(prev => [preset.url, ...prev.filter(img => img !== preset.url)]);
    }
  };

  // Handle Device File Upload
  const handleFileUpload = (files: FileList | null) => {
    if (!files || files.length === 0) return;

    Array.from(files).forEach(file => {
      if (!file.type.startsWith('image/')) {
        setError('Please upload valid image files (JPG, PNG, WebP).');
        return;
      }
      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result as string;
        if (result) {
          setImages(prev => [result, ...prev]);
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const handleAddCustomUrl = () => {
    if (!customImageUrl.trim()) return;
    setImages(prev => [customImageUrl.trim(), ...prev]);
    setCustomImageUrl('');
  };

  const handleRemoveImage = (indexToRemove: number) => {
    if (images.length <= 1) {
      setError('Please keep at least one machinery image.');
      return;
    }
    setImages(prev => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const handleSetPrimaryImage = (indexToPrimary: number) => {
    setImages(prev => {
      const item = prev[indexToPrimary];
      const rest = prev.filter((_, idx) => idx !== indexToPrimary);
      return [item, ...rest];
    });
  };

  if (!isOpen || !user) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !description.trim()) {
      setError('Please provide machinery title and detailed description.');
      return;
    }

    if (images.length === 0) {
      setError('Please select or upload at least one authentic machinery photograph.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    const selectedCat = categories.find(c => c.id === categoryId);

    try {
      await equipmentApi.createEquipment(user, {
        name: name.trim(),
        categoryId,
        categoryName: selectedCat ? selectedCat.name : 'Tractors',
        brand,
        model: model.trim() || name.trim(),
        manufacturingYear: Number(manufacturingYear),
        horsepower: horsepower ? Number(horsepower) : undefined,
        fuelType,
        condition,
        description: description.trim(),
        specifications: {
          [spec1Key]: spec1Val,
          [spec2Key]: spec2Val
        },
        images,
        pricePerHour: Number(pricePerHour),
        pricePerDay: Number(pricePerDay),
        pricePerWeek: Number(pricePerWeek),
        securityDeposit: Number(securityDeposit),
        operatorAvailable,
        operatorCostPerDay: operatorAvailable ? Number(operatorCostPerDay) : 0,
        location,
        district,
        state,
        pincode,
        status: 'AVAILABLE'
      });

      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to submit equipment listing.');
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white rounded-3xl max-w-3xl w-full p-5 sm:p-8 shadow-2xl space-y-6 border border-stone-200 animate-in fade-in zoom-in-95 my-6 max-h-[92vh] overflow-y-auto">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-stone-200 pb-4 sticky top-0 bg-white z-10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
              <Tractor className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display font-bold text-lg text-stone-900">
                {t('addMachinery.title', 'List New Farm Machinery for Rent')}
              </h2>
              <p className="text-xs text-stone-500">
                {t('addMachinery.subtitle', 'Submissions are reviewed by State Ag Extension Moderators within 2-4 hours.')}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-stone-400 hover:text-stone-700 p-1.5 rounded-lg hover:bg-stone-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="p-3.5 bg-red-50 text-red-700 border border-red-200 rounded-xl text-xs flex items-center justify-between">
            <span>{error}</span>
            <button onClick={() => setError(null)} className="text-red-500 hover:text-red-800 font-bold ml-2">✕</button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5 text-xs">
          
          {/* Row 1: Title & Category */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-stone-700 uppercase tracking-wider mb-1">
                {t('addMachinery.titleLabel', 'Equipment Title / Name *')}
              </label>
              <input
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="e.g. Mahindra 575 DI Sarpanch 47 HP"
                required
                className="w-full px-3 py-2 border border-stone-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none text-xs sm:text-sm font-medium"
              />
            </div>

            <div>
              <label className="block font-bold text-stone-700 uppercase tracking-wider mb-1">
                {t('common.category', 'Category *')}
              </label>
              <select
                value={categoryId}
                onChange={e => handleCategoryChange(e.target.value)}
                className="w-full px-3 py-2 border border-stone-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none text-xs sm:text-sm font-medium"
              >
                {categories.map(c => (
                  <option key={c.id} value={c.id}>
                    {translateCategory(c.id) || c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Row 2: Brand, Model, Year, HP */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block font-semibold text-stone-700 mb-1">{t('common.brand', 'Brand')}</label>
              <input
                type="text"
                value={brand}
                onChange={e => setBrand(e.target.value)}
                placeholder="John Deere, Mahindra..."
                required
                className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block font-semibold text-stone-700 mb-1">{t('common.model', 'Model / Series')}</label>
              <input
                type="text"
                value={model}
                onChange={e => setModel(e.target.value)}
                placeholder="5310 PowerPro"
                required
                className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block font-semibold text-stone-700 mb-1">{t('common.manufacturingYear', 'Mfg Year')}</label>
              <input
                type="number"
                value={manufacturingYear}
                min={2010}
                max={2026}
                onChange={e => setManufacturingYear(Number(e.target.value))}
                className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block font-semibold text-stone-700 mb-1">{t('common.horsepower', 'Horsepower (HP)')}</label>
              <input
                type="number"
                value={horsepower}
                onChange={e => setHorsepower(Number(e.target.value))}
                className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs"
              />
            </div>
          </div>

          {/* MACHINERY IMAGES SECTION (DROPDOWN + SELECT FROM DEVICE + URL) */}
          <div className="p-4 bg-emerald-50/40 rounded-2xl border border-emerald-200 space-y-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h4 className="font-bold text-stone-900 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                  <ImageIcon className="w-4 h-4 text-emerald-700" />
                  <span>{t('addMachinery.photosTitle', 'Machinery Photographic Images *')}</span>
                </h4>
                <p className="text-[11px] text-stone-500 mt-0.5">
                  {t('addMachinery.photosSubtitle', 'Select from real machinery presets, upload from your device, or add image URLs.')}
                </p>
              </div>

              {/* Method Switcher Tabs */}
              <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-stone-200 shadow-2xs self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setImageUploadMethod('preset')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition flex items-center gap-1 ${
                    imageUploadMethod === 'preset'
                      ? 'bg-emerald-700 text-white'
                      : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
                  }`}
                >
                  <Sparkles className="w-3 h-3" />
                  <span>{t('addMachinery.presetDropdown', 'Preset Library')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setImageUploadMethod('device')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition flex items-center gap-1 ${
                    imageUploadMethod === 'device'
                      ? 'bg-emerald-700 text-white'
                      : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
                  }`}
                >
                  <Upload className="w-3 h-3" />
                  <span>{t('addMachinery.selectFromDevice', 'From Device')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setImageUploadMethod('url')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition flex items-center gap-1 ${
                    imageUploadMethod === 'url'
                      ? 'bg-emerald-700 text-white'
                      : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
                  }`}
                >
                  <span>URL</span>
                </button>
              </div>
            </div>

            {/* Option 1: Dropdown Option for Preset Real Images */}
            {imageUploadMethod === 'preset' && (
              <div className="space-y-2 bg-white p-3 rounded-xl border border-stone-200">
                <label className="block font-bold text-stone-700 text-[11px]">
                  {t('addMachinery.choosePresetLabel', 'Choose Specific Real Machinery Photograph (Grouped by Category):')}
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div className="relative">
                    <select
                      value={selectedPresetId}
                      onChange={e => handlePresetSelect(e.target.value)}
                      className="w-full px-3 py-2 border border-stone-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none text-xs font-semibold bg-white pr-8"
                    >
                      <optgroup label="🚜 Tractors (Mahindra, John Deere, Swaraj, Kubota)">
                        {MACHINERY_PRESET_LIBRARY.filter(p => p.categoryId === 'cat-tractors').map(p => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="🌾 Harvesters & Combines">
                        {MACHINERY_PRESET_LIBRARY.filter(p => p.categoryId === 'cat-harvesters').map(p => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="🌱 Rotavators & Tillers">
                        {MACHINERY_PRESET_LIBRARY.filter(p => p.categoryId === 'cat-rotavators').map(p => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="🚜 Ploughs & Cultivators (Disc Plough, Tyne, MB)">
                        {MACHINERY_PRESET_LIBRARY.filter(p => p.categoryId === 'cat-ploughs').map(p => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="🌾 Seeders & Drills (Super Seeder)">
                        {MACHINERY_PRESET_LIBRARY.filter(p => p.categoryId === 'cat-seeders').map(p => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="💦 Sprayers & Power Tillers">
                        {MACHINERY_PRESET_LIBRARY.filter(p => p.categoryId === 'cat-sprayers' || p.categoryId === 'cat-powertillers').map(p => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="🚛 Levelers, Balers & Trolleys">
                        {MACHINERY_PRESET_LIBRARY.filter(p => p.categoryId === 'cat-balers' || p.categoryId === 'cat-trailers' || p.categoryId === 'cat-threshers').map(p => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </optgroup>
                    </select>
                  </div>

                  {/* Selected Preset Details card */}
                  {(() => {
                    const preset = MACHINERY_PRESET_LIBRARY.find(p => p.id === selectedPresetId);
                    if (!preset) return null;
                    return (
                      <div className="flex items-center gap-2 p-1.5 bg-stone-50 rounded-xl border border-stone-200">
                        <img
                          src={preset.url}
                          alt={preset.name}
                          className="w-12 h-10 object-cover rounded-lg shrink-0 border border-stone-300"
                        />
                        <div className="min-w-0">
                          <p className="text-[11px] font-bold text-stone-900 truncate">{preset.name}</p>
                          <p className="text-[10px] text-stone-500 truncate">{preset.specs}</p>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>
            )}

            {/* Option 2: Select from Device (File Upload) */}
            {imageUploadMethod === 'device' && (
              <div className="bg-white p-3 rounded-xl border border-stone-200 space-y-2">
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={e => handleFileUpload(e.target.files)}
                  accept="image/*"
                  multiple
                  className="hidden"
                />
                
                <div
                  onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    handleFileUpload(e.dataTransfer.files);
                  }}
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition flex flex-col items-center justify-center gap-1.5 ${
                    isDragging
                      ? 'border-emerald-500 bg-emerald-50'
                      : 'border-stone-300 hover:border-emerald-500 hover:bg-stone-50'
                  }`}
                >
                  <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center">
                    <UploadCloud className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-bold text-stone-800 text-xs">
                      {t('addMachinery.clickToBrowse', 'Click to Select Images from Device or Drag & Drop')}
                    </p>
                    <p className="text-[10px] text-stone-500 mt-0.5">
                      Supports JPG, PNG, WEBP from Mobile phone gallery or PC (multiple files allowed)
                    </p>
                  </div>
                  <button
                    type="button"
                    className="mt-1 px-3 py-1.5 bg-emerald-700 text-white rounded-lg font-bold text-[11px] hover:bg-emerald-800 shadow-2xs"
                  >
                    {t('addMachinery.browseDeviceBtn', 'Browse Device Photos')}
                  </button>
                </div>
              </div>
            )}

            {/* Option 3: Custom URL Input */}
            {imageUploadMethod === 'url' && (
              <div className="bg-white p-3 rounded-xl border border-stone-200 flex gap-2">
                <input
                  type="url"
                  value={customImageUrl}
                  onChange={e => setCustomImageUrl(e.target.value)}
                  placeholder="https://images.unsplash.com/... or cloud image link"
                  className="flex-1 px-3 py-2 border border-stone-300 rounded-xl text-xs"
                />
                <button
                  type="button"
                  onClick={handleAddCustomUrl}
                  disabled={!customImageUrl.trim()}
                  className="px-3 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl font-bold text-xs disabled:opacity-50"
                >
                  {t('common.add', 'Add URL')}
                </button>
              </div>
            )}

            {/* Image Gallery Preview Grid with remove & primary options */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-bold text-stone-700">
                  {t('addMachinery.attachedPhotos', 'Attached Photos')} ({images.length})
                </span>
                <span className="text-[10px] text-stone-500">
                  {t('addMachinery.firstIsPrimary', 'First photo is used as main listing cover')}
                </span>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {images.map((imgUrl, idx) => (
                  <div key={idx} className="relative group rounded-xl overflow-hidden border border-stone-300 aspect-4/3 bg-stone-100">
                    <img
                      src={imgUrl}
                      alt={`Machinery Photo ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                    {idx === 0 && (
                      <span className="absolute top-1 left-1 bg-emerald-700 text-white text-[9px] font-extrabold px-1.5 py-0.5 rounded shadow-xs">
                        Cover
                      </span>
                    )}
                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition flex items-center justify-center gap-1 p-1">
                      {idx !== 0 && (
                        <button
                          type="button"
                          onClick={() => handleSetPrimaryImage(idx)}
                          title="Set as Cover"
                          className="p-1 bg-white text-stone-800 rounded text-[10px] font-bold hover:bg-emerald-100"
                        >
                          ★
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleRemoveImage(idx)}
                        title="Remove Photo"
                        className="p-1 bg-red-600 text-white rounded hover:bg-red-700"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Pricing Tariff */}
          <div className="p-4 bg-stone-50 rounded-2xl border border-stone-200 space-y-3">
            <h4 className="font-bold text-stone-800 uppercase tracking-wider text-[11px]">
              {t('addMachinery.pricingTitle', 'Authoritative Rental Rates (INR ₹)')}
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-stone-600 mb-1">{t('common.pricePerDay', 'Price Per Day *')}</label>
                <input
                  type="number"
                  value={pricePerDay}
                  onChange={e => setPricePerDay(Number(e.target.value))}
                  required
                  className="w-full px-3 py-2 border border-stone-300 rounded-xl bg-white font-bold text-stone-900 text-xs"
                />
              </div>
              <div>
                <label className="block text-stone-600 mb-1">{t('common.pricePerHour', 'Price Per Hour')}</label>
                <input
                  type="number"
                  value={pricePerHour}
                  onChange={e => setPricePerHour(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-stone-300 rounded-xl bg-white text-xs"
                />
              </div>
              <div>
                <label className="block text-stone-600 mb-1">{t('common.pricePerWeek', 'Price Per Week')}</label>
                <input
                  type="number"
                  value={pricePerWeek}
                  onChange={e => setPricePerWeek(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-stone-300 rounded-xl bg-white text-xs"
                />
              </div>
              <div>
                <label className="block text-stone-600 mb-1">{t('common.deposit', 'Security Deposit')}</label>
                <input
                  type="number"
                  value={securityDeposit}
                  onChange={e => setSecurityDeposit(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-stone-300 rounded-xl bg-white text-xs"
                />
              </div>
            </div>
          </div>

          {/* Operator & Condition */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-3.5 bg-stone-50 rounded-2xl border border-stone-200">
              <label className="flex items-center gap-2 cursor-pointer font-bold text-stone-900 mb-2">
                <input
                  type="checkbox"
                  checked={operatorAvailable}
                  onChange={e => setOperatorAvailable(e.target.checked)}
                  className="accent-emerald-700 w-4 h-4 rounded"
                />
                <span>{t('addMachinery.operatorOption', 'Can provide skilled certified driver/operator')}</span>
              </label>
              {operatorAvailable && (
                <div>
                  <label className="block text-stone-600 mb-1">{t('addMachinery.operatorFeeLabel', 'Operator Cost Per Day (₹)')}</label>
                  <input
                    type="number"
                    value={operatorCostPerDay}
                    onChange={e => setOperatorCostPerDay(Number(e.target.value))}
                    className="w-full px-3 py-1.5 border border-stone-300 rounded-lg bg-white text-xs"
                  />
                </div>
              )}
            </div>

            <div>
              <label className="block font-bold text-stone-700 uppercase tracking-wider mb-1">
                {t('common.condition', 'Machinery Working Condition')}
              </label>
              <select
                value={condition}
                onChange={e => setCondition(e.target.value as any)}
                className="w-full px-3 py-2.5 border border-stone-300 rounded-xl text-xs font-semibold"
              >
                <option value="EXCELLENT">{t('marketplace.excellent', 'EXCELLENT (New or recently serviced)')}</option>
                <option value="GOOD">{t('marketplace.good', 'GOOD (Well-maintained, reliable)')}</option>
                <option value="FAIR">{t('marketplace.fair', 'FAIR (Functional standard wear)')}</option>
              </select>
            </div>
          </div>

          {/* Location & Pincode */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-stone-700 mb-1">{t('addMachinery.yardAddress', 'Yard Address / Tehsil')}</label>
              <input
                type="text"
                value={location}
                onChange={e => setLocation(e.target.value)}
                required
                className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block font-semibold text-stone-700 mb-1">{t('addMachinery.districtState', 'District & State')}</label>
              <input
                type="text"
                value={`${district}, ${state}`}
                onChange={e => {
                  const parts = e.target.value.split(',');
                  setDistrict(parts[0]?.trim() || district);
                  if (parts[1]) setState(parts[1]?.trim());
                }}
                required
                className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block font-semibold text-stone-700 mb-1">{t('addMachinery.pincode', 'Pincode')}</label>
              <input
                type="text"
                value={pincode}
                onChange={e => setPincode(e.target.value)}
                required
                className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs"
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block font-bold text-stone-700 uppercase tracking-wider mb-1">
              {t('addMachinery.descriptionLabel', 'Description & Implements Supported *')}
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Detail engine condition, clutch type, hydraulic capacity, compatible implements, and maintenance schedule..."
              required
              className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs"
            />
          </div>

          {/* Submit Actions */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-stone-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-xs font-bold text-stone-600 hover:bg-stone-100 rounded-xl transition"
            >
              {t('common.cancel', 'Cancel')}
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl shadow-md transition disabled:opacity-60 flex items-center gap-1.5"
            >
              {isSubmitting ? (
                <span>{t('addMachinery.submitting', 'Submitting for Approval...')}</span>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  <span>{t('addMachinery.submitBtn', 'Submit Machinery for Review')}</span>
                </>
              )}
            </button>
          </div>

        </form>
      </div>
    </div>
  );
};
