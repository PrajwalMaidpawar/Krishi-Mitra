import React, { useState } from 'react';
import { UserRole } from '../types';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { INITIAL_USERS } from '../services/mockData';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Globe,
  KeyRound,
  Lock,
  Mail,
  MapPin,
  Phone,
  Shield,
  Sparkles,
  Tractor,
  User,
  Users
} from 'lucide-react';

interface AuthPagesProps {
  initialMode?: 'login' | 'register';
  initialRole?: UserRole;
  redirectMessage?: string;
  onSuccess: (role: UserRole) => void;
  onNavigate: (path: string) => void;
}

export const AuthPages: React.FC<AuthPagesProps> = ({
  initialMode = 'login',
  initialRole = 'FARMER',
  redirectMessage,
  onSuccess,
  onNavigate
}) => {
  const { login, register, switchUser, user: currentUser } = useAuth();
  const { t, currentLanguage, setLanguage, languages } = useLanguage();
  
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [selectedRole, setSelectedRole] = useState<UserRole>(initialRole);
  const [authMethod, setAuthMethod] = useState<'password' | 'otp'>('password');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoNotice, setInfoNotice] = useState<string | null>(null);
  const [otpSent, setOtpSent] = useState(false);
  const [otpValue, setOtpValue] = useState('');
  const [demoOtpHint, setDemoOtpHint] = useState<string | null>(null);

  // Login credentials
  const [loginIdentifier, setLoginIdentifier] = useState(() => {
    if (initialRole === 'OWNER') return 'rajesh.patil@agri.com';
    if (initialRole === 'ADMIN') return 'admin@krishimitra.gov.in';
    return 'amit.farmer@agri.com';
  });
  const [loginPassword, setLoginPassword] = useState('password123');

  // Register credentials
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regState, setRegState] = useState('Maharashtra');
  const [regDistrict, setRegDistrict] = useState('Nagpur');
  const [regVillage, setRegVillage] = useState('');
  const [regLandAcreage, setRegLandAcreage] = useState('');
  const [regFleetType, setRegFleetType] = useState('');

  // Synchronize default login credentials when selectedRole changes
  const handleRoleSelect = (role: UserRole) => {
    setSelectedRole(role);
    setError(null);
    setOtpSent(false);
    setDemoOtpHint(null);
    if (role === 'FARMER') {
      setLoginIdentifier('amit.farmer@agri.com');
      setLoginPassword('password123');
    } else if (role === 'OWNER') {
      setLoginIdentifier('rajesh.patil@agri.com');
      setLoginPassword('password123');
    } else if (role === 'ADMIN') {
      setLoginIdentifier('admin@krishimitra.gov.in');
      setLoginPassword('password123');
    }
  };

  const handleSendOtp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginIdentifier) {
      setError(t('auth.enterPhoneEmail', 'Please enter your registered mobile number or email'));
      return;
    }
    setError(null);
    const mockGeneratedOtp = '582910';
    setDemoOtpHint(mockGeneratedOtp);
    setOtpSent(true);
    setOtpValue(mockGeneratedOtp);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      if (authMethod === 'otp') {
        if (!otpValue || otpValue.length < 4) {
          throw new Error('Please enter a valid 6-digit OTP.');
        }
      }

      // Find matching user from mock data or log in
      const u = await login(loginIdentifier, loginPassword);
      onSuccess(u.role);
    } catch (err: any) {
      setError(err.message || 'Authentication failed. Please verify credentials.');
      setIsSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      const bioInfo = selectedRole === 'FARMER'
        ? `Farmer cultivating ${regLandAcreage ? regLandAcreage + ' acres' : 'field crops'} in ${regDistrict}.`
        : `Machinery fleet owner specializing in ${regFleetType || 'Tractors & Implements'} in ${regDistrict}.`;

      const u = await register({
        name: regName,
        email: regEmail,
        phone: regPhone,
        role: selectedRole,
        state: regState,
        district: regDistrict,
        village: regVillage,
        bio: bioInfo
      });
      onSuccess(u.role);
    } catch (err: any) {
      setError(err.message || 'Registration failed. Please try again.');
      setIsSubmitting(false);
    }
  };

  const roleMeta = {
    FARMER: {
      title: t('auth.roleFarmerTitle', 'Farmer / Renter'),
      subtitle: t('auth.roleFarmerSub', 'Rent verified tractors & machinery on-demand with escrow security'),
      badge: t('nav.farmerPortal', 'Farmer Portal'),
      icon: User,
      color: 'emerald',
      bgActive: 'bg-emerald-800 text-white shadow-md border-emerald-900',
      tagColor: 'bg-emerald-100 text-emerald-900',
      benefits: [
        t('auth.benefitFarmer1', 'Access 100+ vetted tractors, rotavators & combines locally'),
        t('auth.benefitFarmer2', 'Transparent hourly & daily rates with zero hidden charges'),
        t('auth.benefitFarmer3', 'Escrow protection: Funds released only after work completion'),
        t('auth.benefitFarmer4', 'Optional verified drivers & operators on demand')
      ],
      demoUsers: INITIAL_USERS.filter(u => u.role === 'FARMER')
    },
    OWNER: {
      title: t('auth.roleOwnerTitle', 'Equipment Owner'),
      subtitle: t('auth.roleOwnerSub', 'List idle machinery, manage farm bookings & receive daily payouts'),
      badge: t('nav.ownerPortal', 'Owner Portal'),
      icon: Tractor,
      color: 'amber',
      bgActive: 'bg-amber-600 text-white shadow-md border-amber-700',
      tagColor: 'bg-amber-100 text-amber-900',
      benefits: [
        t('auth.benefitOwner1', 'Monetize idle machinery during off-peak seasons'),
        t('auth.benefitOwner2', 'Guaranteed advance payments secured through platform escrow'),
        t('auth.benefitOwner3', 'Automated rental contracts, invoices & GPS tracking ready'),
        t('auth.benefitOwner4', 'Zero listing fees with 95% revenue payout direct to bank')
      ],
      demoUsers: INITIAL_USERS.filter(u => u.role === 'OWNER')
    },
    ADMIN: {
      title: t('auth.roleAdminTitle', 'Platform Admin / Officer'),
      subtitle: t('auth.roleAdminSub', 'Verify machinery KYC, arbitrate disputes & oversee regional rentals'),
      badge: t('nav.adminPortal', 'Admin Hub'),
      icon: Shield,
      color: 'blue',
      bgActive: 'bg-slate-900 text-white shadow-md border-slate-950',
      tagColor: 'bg-blue-100 text-blue-900',
      benefits: [
        t('auth.benefitAdmin1', 'Inspect and approve new machinery listings & safety tests'),
        t('auth.benefitAdmin2', 'Real-time regional rental pricing & fleet utilization telemetry'),
        t('auth.benefitAdmin3', 'Escrow payout releases & dispute settlement arbitration'),
        t('auth.benefitAdmin4', 'Agriculture extension scheme & subsidy integration')
      ],
      demoUsers: INITIAL_USERS.filter(u => u.role === 'ADMIN')
    }
  };

  const activeRoleData = roleMeta[selectedRole];

  return (
    <div className="min-h-[85vh] py-8 sm:py-12 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto space-y-8">
      
      {/* Header with Title & Language Switch */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-stone-200 pb-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 bg-emerald-800 text-white rounded-xl shadow-xs">
              <Tractor className="w-5 h-5 text-amber-300" />
            </span>
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-900 font-display tracking-tight">
                {t('auth.welcomeTitle', 'Welcome to Krishi Mitra')}
              </h1>
              <p className="text-xs sm:text-sm text-stone-600 mt-0.5">
                {t('auth.welcomeSubtitle', 'India’s Unified Agricultural Machinery Sharing & Custom Hiring Platform')}
              </p>
            </div>
          </div>
        </div>

        {/* Quick Language Switcher */}
        <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-2xl border border-stone-200 shadow-2xs">
          <Globe className="w-4 h-4 text-stone-400 shrink-0" />
          <select
            value={currentLanguage}
            onChange={(e) => setLanguage(e.target.value as any)}
            className="bg-transparent text-xs font-semibold text-stone-800 focus:outline-none cursor-pointer"
          >
            {languages.map(l => (
              <option key={l.code} value={l.code}>
                {l.nativeName} ({l.name})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Optional Redirect Notice Banner */}
      {redirectMessage && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-center gap-3 text-amber-900 text-sm font-medium">
          <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
          <span>{redirectMessage}</span>
        </div>
      )}

      {/* Role Selection Tabs: Farmer vs Owner vs Admin */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <label className="text-xs font-extrabold text-stone-900 uppercase tracking-wider flex items-center gap-1.5">
            <Users className="w-4 h-4 text-emerald-800" />
            <span>{t('auth.selectPortal', 'Select Your Portal & Role')}</span>
          </label>
          <span className="text-[11px] text-stone-500 font-medium">
            {t('auth.roleSwitchNotice', 'Switch anytime to experience different dashboards')}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* Farmer Role Button */}
          <button
            type="button"
            onClick={() => handleRoleSelect('FARMER')}
            className={`p-4 rounded-2xl border-2 transition-all duration-200 text-left flex flex-col justify-between cursor-pointer ${
              selectedRole === 'FARMER'
                ? 'border-emerald-800 bg-emerald-50/70 shadow-sm ring-1 ring-emerald-700/20'
                : 'border-stone-200 bg-white hover:border-emerald-300 hover:bg-stone-50'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <div className="w-9 h-9 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-900 font-bold">
                <User className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-950 uppercase tracking-wider">
                {t('auth.renterPill', 'Renter / Farmer')}
              </span>
            </div>
            <div>
              <h3 className="font-bold text-sm text-stone-900 font-display">
                {t('auth.roleFarmerTitle', 'Farmer / Renter')}
              </h3>
              <p className="text-xs text-stone-600 mt-1 line-clamp-2">
                {t('auth.roleFarmerSub', 'Rent tractors & machinery at fixed daily rates.')}
              </p>
            </div>
            {selectedRole === 'FARMER' && (
              <div className="mt-3 pt-2 border-t border-emerald-200 flex items-center gap-1 text-[11px] font-bold text-emerald-900">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                <span>{t('auth.activeSelected', 'Active Selected Role')}</span>
              </div>
            )}
          </button>

          {/* Owner Role Button */}
          <button
            type="button"
            onClick={() => handleRoleSelect('OWNER')}
            className={`p-4 rounded-2xl border-2 transition-all duration-200 text-left flex flex-col justify-between cursor-pointer ${
              selectedRole === 'OWNER'
                ? 'border-amber-600 bg-amber-50/70 shadow-sm ring-1 ring-amber-600/20'
                : 'border-stone-200 bg-white hover:border-amber-300 hover:bg-stone-50'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <div className="w-9 h-9 rounded-xl bg-amber-100 flex items-center justify-center text-amber-900 font-bold">
                <Tractor className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-950 uppercase tracking-wider">
                {t('auth.ownerPill', 'Machinery Owner')}
              </span>
            </div>
            <div>
              <h3 className="font-bold text-sm text-stone-900 font-display">
                {t('auth.roleOwnerTitle', 'Equipment Owner')}
              </h3>
              <p className="text-xs text-stone-600 mt-1 line-clamp-2">
                {t('auth.roleOwnerSub', 'List farm fleet, manage bookings & get paid directly.')}
              </p>
            </div>
            {selectedRole === 'OWNER' && (
              <div className="mt-3 pt-2 border-t border-amber-200 flex items-center gap-1 text-[11px] font-bold text-amber-900">
                <CheckCircle2 className="w-3.5 h-3.5 text-amber-700" />
                <span>{t('auth.activeSelected', 'Active Selected Role')}</span>
              </div>
            )}
          </button>

          {/* Admin Role Button */}
          <button
            type="button"
            onClick={() => handleRoleSelect('ADMIN')}
            className={`p-4 rounded-2xl border-2 transition-all duration-200 text-left flex flex-col justify-between cursor-pointer ${
              selectedRole === 'ADMIN'
                ? 'border-slate-800 bg-slate-50 shadow-sm ring-1 ring-slate-800/20'
                : 'border-stone-200 bg-white hover:border-slate-300 hover:bg-stone-50'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <div className="w-9 h-9 rounded-xl bg-slate-200 flex items-center justify-center text-slate-800 font-bold">
                <Shield className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-slate-200 text-slate-900 uppercase tracking-wider">
                {t('auth.adminPill', 'Moderator')}
              </span>
            </div>
            <div>
              <h3 className="font-bold text-sm text-stone-900 font-display">
                {t('auth.roleAdminTitle', 'Platform Admin / Officer')}
              </h3>
              <p className="text-xs text-stone-600 mt-1 line-clamp-2">
                {t('auth.roleAdminSub', 'Verify machinery KYC, review audits & arbitrate disputes.')}
              </p>
            </div>
            {selectedRole === 'ADMIN' && (
              <div className="mt-3 pt-2 border-t border-slate-200 flex items-center gap-1 text-[11px] font-bold text-slate-900">
                <CheckCircle2 className="w-3.5 h-3.5 text-slate-700" />
                <span>{t('auth.activeSelected', 'Active Selected Role')}</span>
              </div>
            )}
          </button>
        </div>
      </div>

      {/* 1-Click Fast Demo Profile Access Box */}
      <div className="bg-gradient-to-r from-emerald-50 via-stone-50 to-amber-50 p-4 sm:p-5 rounded-2xl border border-stone-200 shadow-2xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-600" />
            <span className="text-xs font-bold text-stone-900 uppercase tracking-wider">
              {t('auth.instantDemoTitle', '1-Click Instant Demo Login for Evaluators')}
            </span>
          </div>
          <span className="text-[11px] text-stone-500 font-medium">
            {t('auth.instantDemoSub', 'Click any pre-configured persona below for instant session access')}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {INITIAL_USERS.map((demo) => {
            const isCurrentActive = currentUser?.id === demo.id;
            const isMatchingRole = demo.role === selectedRole;
            return (
              <button
                key={demo.id}
                type="button"
                onClick={async () => {
                  handleRoleSelect(demo.role);
                  await switchUser(demo.id);
                  onSuccess(demo.role);
                }}
                className={`p-3 rounded-xl border text-left transition flex items-center gap-3 cursor-pointer ${
                  isMatchingRole
                    ? 'border-emerald-600 bg-white shadow-sm ring-2 ring-emerald-500/20'
                    : 'border-stone-200 bg-white/80 hover:bg-white hover:border-stone-300'
                }`}
              >
                <img
                  src={demo.avatarUrl}
                  alt={demo.name}
                  className="w-10 h-10 rounded-full object-cover border border-stone-200 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1">
                    <span className="font-bold text-xs text-stone-900 truncate">
                      {demo.name}
                    </span>
                  </div>
                  <div className="text-[10px] text-stone-500 truncate">
                    {demo.role === 'FARMER' ? '🌾 Renter (Nagpur)' : demo.role === 'OWNER' ? '🚜 Owner (' + demo.district + ')' : '🛡️ Agri Officer'}
                  </div>
                  <span className="text-[9px] font-bold text-emerald-800 bg-emerald-50 px-1.5 py-0.5 rounded inline-block mt-0.5">
                    {t('auth.loginAs', 'Login')} →
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Form & Benefits Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left / Main Card: Login & Register Forms */}
        <div className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-8 border border-stone-200 shadow-xl space-y-6">
          
          {/* Sign-In vs Register Tabs */}
          <div className="flex rounded-2xl bg-stone-100 p-1.5 text-xs font-bold">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`flex-1 py-3 rounded-xl transition cursor-pointer flex items-center justify-center gap-1.5 ${
                mode === 'login'
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-500 hover:text-stone-900'
              }`}
            >
              <KeyRound className="w-4 h-4" />
              <span>{t('auth.signIn', 'Sign In')} ({activeRoleData.badge})</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`flex-1 py-3 rounded-xl transition cursor-pointer flex items-center justify-center gap-1.5 ${
                mode === 'register'
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-500 hover:text-stone-900'
              }`}
            >
              <User className="w-4 h-4" />
              <span>{t('auth.createAccount', 'Create Account')}</span>
            </button>
          </div>

          {error && (
            <div className="p-3.5 bg-rose-50 text-rose-800 border border-rose-200 rounded-2xl text-xs flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          {infoNotice && (
            <div className="p-3.5 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-2xl text-xs flex items-center gap-2.5 font-medium">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              <span>{infoNotice}</span>
            </div>
          )}

          {/* ================= LOGIN FORM ================= */}
          {mode === 'login' ? (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              
              {/* Method Switch: Password vs Instant SMS OTP */}
              <div className="flex items-center justify-between text-xs border-b border-stone-100 pb-2">
                <span className="font-bold text-stone-700 uppercase tracking-wider">
                  {t('auth.loginMethod', 'Authentication Method')}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMethod('password');
                      setOtpSent(false);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                      authMethod === 'password'
                        ? 'bg-emerald-800 text-white'
                        : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                    }`}
                  >
                    {t('auth.password', 'Password')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAuthMethod('otp')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                      authMethod === 'otp'
                        ? 'bg-emerald-800 text-white'
                        : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                    }`}
                  >
                    {t('auth.mobileOtp', 'Mobile OTP')}
                  </button>
                </div>
              </div>

              {/* Identifier Input */}
              <div>
                <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1.5">
                  {authMethod === 'otp'
                    ? t('auth.mobileNumber', 'Mobile Number (for OTP)')
                    : t('auth.phoneOrEmail', 'Registered Mobile Number or Email')}
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={loginIdentifier}
                    onChange={(e) => setLoginIdentifier(e.target.value)}
                    placeholder={
                      authMethod === 'otp'
                        ? '+91 98231 44556'
                        : 'amit.farmer@agri.com or 9823144556'
                    }
                    required
                    className="w-full pl-10 pr-4 py-3 text-xs sm:text-sm border border-stone-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-stone-50/30"
                  />
                  {authMethod === 'otp' ? (
                    <Phone className="w-4 h-4 text-stone-400 absolute left-3.5 top-3.5" />
                  ) : (
                    <Mail className="w-4 h-4 text-stone-400 absolute left-3.5 top-3.5" />
                  )}
                </div>
              </div>

              {/* Password or OTP inputs */}
              {authMethod === 'password' ? (
                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider">
                      {t('auth.password', 'Password')}
                    </label>
                    <button
                      type="button"
                      onClick={() => setInfoNotice(t('auth.resetAlert', 'A password reset SMS link was dispatched to your mobile number.'))}
                      className="text-[11px] text-emerald-800 font-semibold hover:underline"
                    >
                      {t('auth.forgotPassword', 'Forgot Password?')}
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="••••••••"
                      required
                      className="w-full pl-10 pr-10 py-3 text-xs sm:text-sm border border-stone-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-stone-50/30"
                    />
                    <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-3.5" />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-3.5 text-stone-400 hover:text-stone-600"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              ) : (
                /* OTP FLOW */
                <div className="space-y-3">
                  {!otpSent ? (
                    <button
                      type="button"
                      onClick={handleSendOtp}
                      className="w-full py-2.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-300 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Phone className="w-4 h-4" />
                      <span>{t('auth.requestOtpBtn', 'Send 6-Digit OTP via SMS')}</span>
                    </button>
                  ) : (
                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider">
                          {t('auth.enterOtp', 'Enter 6-Digit OTP')}
                        </label>
                        {demoOtpHint && (
                          <span className="text-[10px] text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded">
                            Demo OTP: {demoOtpHint}
                          </span>
                        )}
                      </div>
                      <div className="relative">
                        <input
                          type="text"
                          maxLength={6}
                          value={otpValue}
                          onChange={(e) => setOtpValue(e.target.value)}
                          placeholder="582910"
                          className="w-full pl-10 pr-4 py-3 text-center text-sm tracking-widest font-mono border border-stone-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                        />
                        <KeyRound className="w-4 h-4 text-stone-400 absolute left-3.5 top-3.5" />
                      </div>
                      <div className="flex justify-between items-center text-[11px] text-stone-500 mt-1.5">
                        <span>{t('auth.otpDispatched', 'OTP sent to')} {loginIdentifier}</span>
                        <button
                          type="button"
                          onClick={handleSendOtp}
                          className="text-emerald-700 font-bold hover:underline"
                        >
                          {t('auth.resendOtp', 'Resend OTP')}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Remember Me */}
              <div className="flex items-center justify-between text-xs text-stone-600 pt-1">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    defaultChecked
                    className="w-4 h-4 rounded border-stone-300 text-emerald-700 focus:ring-emerald-500"
                  />
                  <span>{t('auth.rememberDevice', 'Keep me signed in on this device')}</span>
                </label>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-sm rounded-xl shadow-md transition disabled:opacity-60 cursor-pointer flex items-center justify-center gap-2"
              >
                {isSubmitting ? (
                  <span>{t('auth.verifying', 'Verifying Credentials...')}</span>
                ) : (
                  <>
                    <span>
                      {t('auth.signInToRole', 'Sign In as')} {activeRoleData.title}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          ) : (
            /* ================= REGISTER FORM ================= */
            <form onSubmit={handleRegisterSubmit} className="space-y-4 text-xs">
              
              {/* Selected Role Indicator */}
              <div className="p-3 bg-stone-50 border border-stone-200 rounded-xl flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-emerald-800 text-white flex items-center justify-center font-bold">
                    {React.createElement(activeRoleData.icon, { className: 'w-4 h-4' })}
                  </div>
                  <div>
                    <span className="text-[10px] text-stone-500 block uppercase tracking-wider font-bold">
                      {t('auth.registeringAs', 'Registering As')}
                    </span>
                    <span className="font-bold text-stone-900 text-xs">
                      {activeRoleData.title}
                    </span>
                  </div>
                </div>
                <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded">
                  {t('auth.freeRegistration', '100% Free Signup')}
                </span>
              </div>

              {/* Name */}
              <div>
                <label className="block font-bold text-stone-700 uppercase tracking-wider mb-1">
                  {t('auth.fullName', 'Full Name')} *
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="Suresh Shinde"
                    required
                    className="w-full pl-9 pr-3 py-2.5 border border-stone-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                  <User className="w-4 h-4 text-stone-400 absolute left-3 top-3" />
                </div>
              </div>

              {/* Contact Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-stone-700 uppercase tracking-wider mb-1">
                    {t('auth.mobileNumber', 'Mobile Number')} *
                  </label>
                  <div className="relative">
                    <input
                      type="tel"
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value)}
                      placeholder="+91 98220 12345"
                      required
                      className="w-full pl-9 pr-3 py-2.5 border border-stone-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    />
                    <Phone className="w-4 h-4 text-stone-400 absolute left-3 top-3" />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-stone-700 uppercase tracking-wider mb-1">
                    {t('auth.emailAddress', 'Email Address')} *
                  </label>
                  <div className="relative">
                    <input
                      type="email"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="suresh@gmail.com"
                      required
                      className="w-full pl-9 pr-3 py-2.5 border border-stone-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    />
                    <Mail className="w-4 h-4 text-stone-400 absolute left-3 top-3" />
                  </div>
                </div>
              </div>

              {/* Location Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">
                    {t('auth.state', 'State')} *
                  </label>
                  <input
                    type="text"
                    value={regState}
                    onChange={(e) => setRegState(e.target.value)}
                    required
                    className="w-full px-3 py-2 border border-stone-300 rounded-xl focus:ring-1 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">
                    {t('auth.district', 'District')} *
                  </label>
                  <input
                    type="text"
                    value={regDistrict}
                    onChange={(e) => setRegDistrict(e.target.value)}
                    required
                    className="w-full px-3 py-2 border border-stone-300 rounded-xl focus:ring-1 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">
                    {t('auth.villageTehsil', 'Village / Tehsil')}
                  </label>
                  <input
                    type="text"
                    value={regVillage}
                    onChange={(e) => setRegVillage(e.target.value)}
                    placeholder="Kalmeshwar"
                    className="w-full px-3 py-2 border border-stone-300 rounded-xl focus:ring-1 focus:ring-emerald-500"
                  />
                </div>
              </div>

              {/* Role Specific Additional Details */}
              {selectedRole === 'FARMER' ? (
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">
                    {t('auth.cultivationAcreage', 'Cultivation Land Area (Acres)')}
                  </label>
                  <input
                    type="number"
                    value={regLandAcreage}
                    onChange={(e) => setRegLandAcreage(e.target.value)}
                    placeholder="e.g. 15 Acres"
                    className="w-full px-3 py-2 border border-stone-300 rounded-xl focus:ring-1 focus:ring-emerald-500"
                  />
                </div>
              ) : selectedRole === 'OWNER' ? (
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">
                    {t('auth.machineryFleet', 'Primary Machinery You Own & Rent Out')}
                  </label>
                  <input
                    type="text"
                    value={regFleetType}
                    onChange={(e) => setRegFleetType(e.target.value)}
                    placeholder="e.g. 2 Tractors (50 HP), Rotavator, Super Seeder"
                    className="w-full px-3 py-2 border border-stone-300 rounded-xl focus:ring-1 focus:ring-emerald-500"
                  />
                </div>
              ) : null}

              {/* Password */}
              <div>
                <label className="block font-bold text-stone-700 uppercase tracking-wider mb-1">
                  {t('auth.createPassword', 'Create Security Password')} *
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    required
                    minLength={6}
                    className="w-full pl-9 pr-10 py-2.5 border border-stone-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                  <Lock className="w-4 h-4 text-stone-400 absolute left-3 top-3" />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-3 text-stone-400 hover:text-stone-600"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Terms checkbox */}
              <label className="flex items-start gap-2 cursor-pointer text-stone-600">
                <input
                  type="checkbox"
                  required
                  defaultChecked
                  className="w-4 h-4 rounded text-emerald-700 focus:ring-emerald-500 mt-0.5"
                />
                <span className="text-[11px]">
                  {t('auth.termsAgree', 'I agree to the Krishi Mitra Terms of Service, Machinery Safety Guidelines, and Escrow Security Policy.')}
                </span>
              </label>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-sm rounded-xl shadow-md transition disabled:opacity-60 cursor-pointer"
              >
                {isSubmitting ? t('auth.creatingProfile', 'Creating Profile...') : `${t('auth.registerAs', 'Register as')} ${activeRoleData.title}`}
              </button>
            </form>
          )}
        </div>

        {/* Right Card: Role Benefits, Trust Badges & Helpline */}
        <div className="lg:col-span-5 space-y-4">
          
          {/* Dynamic Role Highlights */}
          <div className="bg-white rounded-3xl p-6 border border-stone-200 shadow-xs space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-900 font-bold">
                {React.createElement(activeRoleData.icon, { className: 'w-5 h-5' })}
              </div>
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-800">
                  {t('auth.portalBenefits', 'Portal Privileges & Features')}
                </span>
                <h4 className="font-bold text-stone-900 text-sm font-display">
                  {activeRoleData.title}
                </h4>
              </div>
            </div>

            <p className="text-xs text-stone-600 leading-relaxed">
              {activeRoleData.subtitle}
            </p>

            <div className="space-y-2.5 pt-2 border-t border-stone-100">
              {activeRoleData.benefits.map((benefit, idx) => (
                <div key={idx} className="flex items-start gap-2 text-xs text-stone-700">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  <span>{benefit}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Security & Verification Guarantee */}
          <div className="bg-stone-900 text-white rounded-3xl p-6 space-y-3">
            <div className="flex items-center gap-2 text-amber-400 font-bold text-xs uppercase tracking-wider">
              <Shield className="w-4 h-4" />
              <span>{t('auth.securityPromise', 'Krishi Mitra Trust & Escrow Guarantee')}</span>
            </div>
            <p className="text-xs text-stone-300 leading-relaxed">
              {t('auth.securityDesc', 'Every machinery listing undergoes physical RC verification and GPS tracking validation. Payments are securely locked in escrow until agricultural tasks are successfully fulfilled.')}
            </p>
            <div className="pt-2 flex items-center justify-between text-[11px] text-stone-400 border-t border-stone-800">
              <span>🇮🇳 {t('auth.govtCompliant', 'Custom Hiring Centers (CHC) Compliant')}</span>
              <span className="text-emerald-400 font-bold">256-Bit SSL</span>
            </div>
          </div>

          {/* Kisan Helpline Support */}
          <div className="bg-amber-50 rounded-2xl p-4 border border-amber-200/80 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-200/80 text-amber-950 flex items-center justify-center font-bold">
                <Phone className="w-4 h-4" />
              </div>
              <div>
                <span className="text-[10px] text-amber-900 font-bold block uppercase tracking-wider">
                  {t('auth.kisanHelpline', 'Kisan Support Desk')}
                </span>
                <span className="font-bold text-xs text-stone-900">
                  1800-180-1551 (Toll-Free)
                </span>
              </div>
            </div>
            <span className="text-[10px] font-bold text-stone-600 bg-white px-2 py-1 rounded-lg border border-amber-200">
              6 AM - 10 PM
            </span>
          </div>

        </div>

      </div>

    </div>
  );
};
