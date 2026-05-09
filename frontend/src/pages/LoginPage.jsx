import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { t } from '../i18n/translations';
import { Leaf, Mail, Key, Globe } from 'lucide-react';

const LANG_OPTIONS = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिंदी' },
  { code: 'kn', label: 'ಕನ್ನಡ' },
];

export default function LoginPage() {
  const { language, setLanguage, login, getUsers } = useApp();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [credential, setCredential] = useState('');
  const [otp, setOtp] = useState('');
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [error, setError] = useState('');
  const [foundUser, setFoundUser] = useState(null);

  const handleSendOTP = () => {
    setError('');
    if (!credential.trim()) { setError('Please enter email or phone number.'); return; }
    const users = getUsers();
    const user = users.find(u => u.email === credential.trim() || u.phone === credential.trim());
    if (!user) { setError('User not found. Please register first.'); return; }
    setFoundUser(user);
    const newOtp = String(Math.floor(100000 + Math.random() * 900000));
    setGeneratedOtp(newOtp);
    setStep(2);
  };

  const handleVerifyOTP = () => {
    setError('');
    if (otp !== generatedOtp) { setError('Invalid OTP. Please try again.'); return; }
    login(foundUser);
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen flex" style={{ fontFamily: "'DM Sans', sans-serif" }}>
      {/* Left Panel */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-green-800">
        <img
          src="https://images.unsplash.com/photo-1773700066931-f33f507cfbd3?crop=entropy&cs=srgb&fm=jpg&q=85&w=900"
          alt="bg" className="absolute inset-0 w-full h-full object-cover opacity-30"
        />
        <div className="relative z-10 flex flex-col justify-center items-center text-white p-12 w-full">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center border border-white/30">
              <Leaf size={32} className="text-white" />
            </div>
          </div>
          <h1 className="text-4xl font-bold text-center mb-3" style={{ fontFamily: "'Outfit', sans-serif" }}>
            Eco Pest Solutions
          </h1>
          <p className="text-green-100 text-lg text-center max-w-sm mb-8">
            {t(language, 'tagline')}
          </p>
          <div className="grid grid-cols-2 gap-4 w-full max-w-sm">
            {['Professional Service','Eco-Friendly','100% Safe','Guaranteed Results'].map(f => (
              <div key={f} className="bg-white/10 border border-white/20 rounded-xl p-3 text-center">
                <p className="text-white text-sm font-medium">{f}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Panel */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-slate-50">
        <div className="w-full max-w-md">
          {/* Language + Mobile logo */}
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-2 lg:hidden">
              <div className="w-9 h-9 bg-green-700 rounded-xl flex items-center justify-center">
                <Leaf size={18} className="text-white" />
              </div>
              <span className="font-bold text-slate-900" style={{ fontFamily: "'Outfit', sans-serif" }}>Eco Pest</span>
            </div>
            <div className="flex items-center gap-2 ml-auto">
              <Globe size={16} className="text-slate-500" />
              <select
                data-testid="language-select-dropdown"
                value={language}
                onChange={e => setLanguage(e.target.value)}
                className="text-sm border border-slate-200 rounded-lg px-2 py-1 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-green-500"
              >
                {LANG_OPTIONS.map(l => <option key={l.code} value={l.code}>{l.label}</option>)}
              </select>
            </div>
          </div>

          <div className="fade-in">
            <h2 className="text-3xl font-bold text-slate-900 mb-1" style={{ fontFamily: "'Outfit', sans-serif" }}>
              Welcome Back
            </h2>
            <p className="text-slate-500 mb-8 text-sm">Sign in to your billing account</p>

            {step === 1 ? (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">
                    {t(language, 'enterEmailOrPhone')}
                  </label>
                  <div className="relative">
                    <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      data-testid="login-credential-input"
                      type="text"
                      className="w-full pl-10 pr-4 py-3 border border-slate-300 rounded-xl bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                      placeholder="email@example.com or 9876543210"
                      value={credential}
                      onChange={e => setCredential(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && handleSendOTP()}
                    />
                  </div>
                </div>
                {error && <p data-testid="login-error" className="text-red-500 text-sm bg-red-50 px-3 py-2 rounded-lg">{error}</p>}
                <button data-testid="send-otp-button" onClick={handleSendOTP}
                  className="w-full py-3 bg-green-700 text-white font-semibold rounded-xl hover:bg-green-800 transition-colors text-sm">
                  {t(language, 'sendOTP')}
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div data-testid="otp-display" className="p-4 bg-green-50 border border-green-200 rounded-xl">
                  <p className="text-green-800 font-semibold text-sm">{t(language, 'otpSent')}</p>
                  <p className="text-green-900 text-3xl font-bold tracking-[0.3em] mt-1">{generatedOtp}</p>
                  <p className="text-green-600 text-xs mt-1">Demo mode — OTP shown for testing</p>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">{t(language, 'enterOTP')}</label>
                  <div className="relative">
                    <Key size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      data-testid="otp-input"
                      type="text" maxLength={6}
                      className="w-full pl-10 pr-4 py-3 border border-slate-300 rounded-xl bg-white text-slate-900 text-center text-2xl tracking-[0.4em] font-bold focus:outline-none focus:ring-2 focus:ring-green-500 transition-all"
                      placeholder="------"
                      value={otp}
                      onChange={e => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    />
                  </div>
                </div>
                {error && <p data-testid="otp-error" className="text-red-500 text-sm bg-red-50 px-3 py-2 rounded-lg">{error}</p>}
                <button data-testid="verify-otp-button" onClick={handleVerifyOTP}
                  className="w-full py-3 bg-green-700 text-white font-semibold rounded-xl hover:bg-green-800 transition-colors text-sm">
                  {t(language, 'verifyOTP')}
                </button>
                <button onClick={() => { setStep(1); setError(''); setOtp(''); setCredential(''); }}
                  className="w-full py-2 text-slate-500 text-sm hover:text-slate-700 transition-colors">
                  ← Back
                </button>
              </div>
            )}

            <p className="mt-6 text-center text-slate-500 text-sm">
              {t(language, 'noAccount')}{' '}
              <Link data-testid="register-link" to="/register" className="text-green-700 font-semibold hover:text-green-800 transition-colors">
                {t(language, 'registerNow')}
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
