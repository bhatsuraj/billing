import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { t } from '../i18n/translations';
import { Leaf, User, Mail, Phone, Globe, Shield } from 'lucide-react';
import PhoneInput, { isValidE164Phone } from '../components/ui/phone-input';

const LANG_OPTIONS = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिंदी' },
  { code: 'kn', label: 'ಕನ್ನಡ' },
];

export default function RegisterPage() {
  const { language, setLanguage, getUsers, saveUsers } = useApp();
  const navigate = useNavigate();
  const [form, setForm]     = useState({ name: '', email: '', phone: '' });
  const [error, setError]   = useState('');
  const [success, setSuccess] = useState('');

  // First user to register becomes Superior Admin
  const existingUsers = getUsers();
  const isFirstUser   = existingUsers.length === 0;

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleRegister = () => {
    setError('');
    if (!form.name.trim() || !form.email.trim() || !form.phone.trim()) {
      setError('All fields are required.'); return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      setError('Please enter a valid email address.'); return;
    }
    
    // Validate E.164 phone format
    if (!isValidE164Phone(form.phone)) {
      setError('Please enter a valid phone number with country code (e.g., +919876543210)'); 
      return;
    }
    
    const users = getUsers();
    if (users.find(u => u.email === form.email)) { setError('This email is already registered.'); return; }
    if (users.find(u => u.phone === form.phone)) { setError('This phone number is already registered.'); return; }

    const empId = `ECO${String(users.length + 1).padStart(3, '0')}`;
    // First user = superior, subsequent = assistant
    const role  = users.length === 0 ? 'superior' : 'assistant';
    const newUser = {
      ...form,
      id: Date.now(),
      employeeId: empId,
      role,
      createdAt: new Date().toISOString(),
    };
    saveUsers([...users, newUser]);
    setSuccess(t(language, 'registerSuccess'));
    setTimeout(() => navigate('/login'), 1500);
  };

  return (
    <div className="min-h-screen flex" style={{ fontFamily: "'DM Sans', sans-serif" }}>
      {/* Left Panel */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-green-800">
        <img src="https://images.unsplash.com/photo-1730320631955-fb257a118940?crop=entropy&cs=srgb&fm=jpg&q=85&w=900"
          alt="bg" className="absolute inset-0 w-full h-full object-cover opacity-25" />
        <div className="relative z-10 flex flex-col justify-center items-center text-white p-12 w-full">
          <div className="w-20 h-20 bg-white/20 rounded-2xl flex items-center justify-center border border-white/30 mb-6">
            <Leaf size={40} className="text-white" />
          </div>
          <h1 className="text-4xl font-bold text-center mb-3" style={{ fontFamily: "'Outfit', sans-serif" }}>
            Eco Pest Solutions
          </h1>
          {isFirstUser && (
            <div className="mt-4 bg-white/20 border border-white/30 rounded-xl p-4 max-w-xs text-center">
              <Shield size={24} className="mx-auto mb-2 text-white" />
              <p className="text-white font-semibold text-sm">First registration</p>
              <p className="text-green-100 text-xs mt-1">You will become the Superior Admin with full access</p>
            </div>
          )}
        </div>
      </div>

      {/* Right Panel */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-slate-50">
        <div className="w-full max-w-md">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-2 lg:hidden">
              <div className="w-9 h-9 bg-green-700 rounded-xl flex items-center justify-center">
                <Leaf size={18} className="text-white" />
              </div>
              <span className="font-bold text-slate-900" style={{ fontFamily: "'Outfit', sans-serif" }}>Eco Pest</span>
            </div>
            <div className="flex items-center gap-2 ml-auto">
              <Globe size={16} className="text-slate-500" />
              <select value={language} onChange={e => setLanguage(e.target.value)}
                className="text-sm border border-slate-200 rounded-lg px-2 py-1 bg-white text-slate-700">
                {LANG_OPTIONS.map(l => <option key={l.code} value={l.code}>{l.label}</option>)}
              </select>
            </div>
          </div>

          <div className="fade-in">
            <h2 className="text-3xl font-bold text-slate-900 mb-1" style={{ fontFamily: "'Outfit', sans-serif" }}>
              {t(language, 'register')}
            </h2>
            <p className="text-slate-500 mb-2 text-sm">
              {isFirstUser ? 'Create the Superior Admin account' : 'Create your employee account'}
            </p>
            {isFirstUser && (
              <div className="mb-4 flex items-center gap-2 text-xs bg-purple-50 border border-purple-200 rounded-lg px-3 py-2 text-purple-700">
                <Shield size={14} />
                <span>First user → <strong>Superior Admin</strong> (full access + billing approval)</span>
              </div>
            )}

            <div className="space-y-4">
              {/* Name Field */}
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">{t(language, 'fullName')}</label>
                <div className="relative">
                  <User size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input 
                    data-testid="register-name-input" 
                    name="name" 
                    type="text"
                    className="w-full pl-10 pr-4 py-3 border border-slate-300 rounded-xl bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 transition-all"
                    placeholder="Full Name" 
                    value={form.name} 
                    onChange={handleChange}
                  />
                </div>
              </div>

              {/* Email Field */}
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">{t(language, 'email')}</label>
                <div className="relative">
                  <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input 
                    data-testid="register-email-input" 
                    name="email" 
                    type="email"
                    className="w-full pl-10 pr-4 py-3 border border-slate-300 rounded-xl bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 transition-all"
                    placeholder="email@example.com" 
                    value={form.email} 
                    onChange={handleChange}
                  />
                </div>
              </div>

              {/* Phone Field with PhoneInput Component */}
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">{t(language, 'phone')}</label>
                <PhoneInput
                  value={form.phone}
                  onChange={(value) => setForm({ ...form, phone: value })}
                  placeholder="9876543210"
                  testId="register-phone-input"
                />
              </div>

              {error   && <p data-testid="register-error"   className="text-red-500 text-sm bg-red-50 px-3 py-2 rounded-lg">{error}</p>}
              {success && <p data-testid="register-success" className="text-green-700 text-sm bg-green-50 px-3 py-2 rounded-lg">{success}</p>}

              <button data-testid="register-submit-button" onClick={handleRegister}
                className="w-full py-3 bg-green-700 text-white font-semibold rounded-xl hover:bg-green-800 transition-colors text-sm">
                {isFirstUser ? 'Create Superior Admin Account' : t(language, 'register')}
              </button>
            </div>

            <p className="mt-6 text-center text-slate-500 text-sm">
              {t(language, 'hasAccount')}{' '}
              <Link to="/login" className="text-green-700 font-semibold hover:text-green-800 transition-colors">
                {t(language, 'loginNow')}
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
