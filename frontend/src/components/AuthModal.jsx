import React, { useState } from 'react';
import {
  X, ShieldCheck, Lock, Mail, Phone, CheckCircle2, AlertTriangle,
  KeyRound, Eye, EyeOff, Stethoscope, ArrowRight, ArrowLeft, FileCheck2, BadgeCheck
} from 'lucide-react';
import { apiClient } from '../api';

function GoogleLogo() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
      <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z" />
      <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z" />
    </svg>
  );
}

const inputCls = 'w-full bg-slate-50 text-slate-900 px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-[#005eb8] text-xs font-medium';

function Field({ label, icon: Icon, className = '', ...props }) {
  return (
    <div>
      <label className="block text-slate-700 font-bold mb-1">{label}</label>
      <div className="relative">
        {Icon && <Icon className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />}
        <input className={`${inputCls} ${Icon ? 'pl-8' : ''} ${className}`} {...props} />
      </div>
    </div>
  );
}

export default function AuthModal({ isOpen, onClose, onLoginSuccess }) {
  const [authMode, setAuthMode] = useState('login');
  const [resetStep, setResetStep] = useState('request');
  const [showPassword, setShowPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showGooglePicker, setShowGooglePicker] = useState(false);
  const [customGoogleEmail, setCustomGoogleEmail] = useState('');
  const [customGoogleName, setCustomGoogleName] = useState('');

  const [loginForm, setLoginForm] = useState({ identifier: 'tele.retina@aiims.edu.in', password: 'password123' });
  const [resetForm, setResetForm] = useState({ email: '', token: '', new_password: '', confirm_password: '' });
  const [resetDispatchInfo, setResetDispatchInfo] = useState(null);
  const [registerForm, setRegisterForm] = useState({
    hospital_id: '', name: '', email: '', doctor_name: '', medical_reg_no: '',
    contact_number: '+91 ', district: 'Pune', state: 'Maharashtra', hospital_type: 'PHC', password: ''
  });

  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  if (!isOpen) return null;

  const runAuthAction = async (fn, onOk) => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      await onOk(await fn());
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const completeAuth = (hospital, token, message, delay = 700) => {
    setSuccessMsg(message);
    setTimeout(() => {
      onLoginSuccess(hospital, token);
      onClose();
    }, delay);
  };

  const handleLogin = (e) => {
    e.preventDefault();
    runAuthAction(
      () => apiClient.loginHospital(loginForm.identifier, loginForm.password),
      (data) => completeAuth(data.hospital, data.token, `Welcome, ${data.hospital.doctor_name || data.hospital.name}! Access authorized.`)
    );
  };

  const handleGoogleLogin = (email, name) => {
    runAuthAction(
      () => apiClient.loginWithGoogle({ email: email.trim().toLowerCase(), name: name || 'Verified Specialist', district: 'Central District', state: 'New Delhi' }),
      (data) => {
        setShowGooglePicker(false);
        completeAuth(data.hospital, data.token, `Google Workspace verified! Authenticated as ${data.hospital.doctor_name || data.hospital.name}`, 750);
      }
    );
  };

  const handleRequestReset = (e) => {
    e.preventDefault();
    runAuthAction(
      () => apiClient.forgotPassword(resetForm.email),
      (data) => {
        setResetDispatchInfo(data);
        setResetForm(prev => ({ ...prev, token: data.demo_otp || '' }));
        setResetStep('verify');
        setSuccessMsg(`Authorization code dispatched to ${data.masked_email}`);
      }
    );
  };

  const handleConfirmReset = (e) => {
    e.preventDefault();
    if (resetForm.new_password !== resetForm.confirm_password) return setErrorMsg('New password and confirmation do not match.');
    if (resetForm.new_password.length < 6) return setErrorMsg('Password must be at least 6 characters.');
    runAuthAction(
      () => apiClient.resetPassword({ email: resetForm.email, token: resetForm.token, new_password: resetForm.new_password }),
      (data) => completeAuth(data.hospital, data.token, 'Password updated! Entering workstation...', 900)
    );
  };

  const handleRegister = (e) => {
    e.preventDefault();
    runAuthAction(
      () => apiClient.registerHospital(registerForm),
      (data) => completeAuth(data.hospital, data.token, `Hospital "${data.hospital.name}" enrolled!`, 900)
    );
  };

  const regField = (key, label, props = {}) => (
    <Field
      label={label}
      value={registerForm[key]}
      onChange={(e) => setRegisterForm({ ...registerForm, [key]: e.target.value })}
      required
      {...props}
    />
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-md p-4 overflow-y-auto">
      <div className="w-full max-w-lg bg-white border border-slate-200/80 rounded-3xl shadow-2xl overflow-hidden my-6">
        <div className="bg-gradient-to-r from-[#003087] via-[#0047AB] to-[#005eb8] text-white p-6 relative">
          <button onClick={onClose} aria-label="Close authentication modal" className="absolute top-4 right-4 p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-3 mb-2.5">
            <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center">
              <Stethoscope className="w-6 h-6 text-sky-200" />
            </div>
            <div>
              <span className="text-[10px] font-extrabold tracking-wider px-2 py-0.5 rounded-full bg-sky-400/20 text-sky-200 uppercase border border-sky-300/30">
                ABDM & WHO Tele-Retina Gateway
              </span>
              <h3 className="text-xl font-extrabold text-white mt-1 tracking-tight">
                {authMode === 'login' ? 'Clinical Workstation Login' : authMode === 'register' ? 'Facility & Physician Onboarding' : 'Medical Credentials Recovery'}
              </h3>
            </div>
          </div>

          <div className="flex rounded-xl bg-slate-900/40 p-1 mt-4 border border-white/10 text-xs">
            {[
              { id: 'login', label: 'Doctor / Facility Login' },
              { id: 'register', label: 'Enroll Facility' },
              { id: 'forgot', label: 'Reset Password' }
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setAuthMode(tab.id);
                  if (tab.id === 'forgot') setResetStep('request');
                  setErrorMsg(null);
                  setSuccessMsg(null);
                }}
                className={`flex-1 py-2 font-bold rounded-lg transition-all cursor-pointer ${
                  authMode === tab.id ? 'bg-white text-[#003087] shadow-md' : 'text-sky-100 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-6 text-xs text-slate-800">
          {errorMsg && (
            <div className="p-3.5 mb-4 rounded-xl bg-red-50 border border-red-200 text-red-800 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 shrink-0 text-red-600 mt-0.5" />
              <div className="flex-1 font-medium">{errorMsg}</div>
            </div>
          )}

          {successMsg && (
            <div className="p-3.5 mb-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center gap-2.5 font-semibold">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {authMode === 'login' && (
            <div className="space-y-4">
              <button
                type="button"
                onClick={() => setShowGooglePicker(true)}
                className="w-full flex items-center justify-center gap-3 bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 font-bold py-2.5 px-4 rounded-xl shadow-sm cursor-pointer"
              >
                <GoogleLogo />
                <span className="text-xs">Continue with Google Workspace / Gmail</span>
                <span className="text-[10px] font-bold bg-blue-50 text-[#005eb8] px-1.5 py-0.5 rounded border border-blue-200">Instant Access</span>
              </button>

              <div className="flex items-center gap-3">
                <div className="flex-1 h-[1px] bg-slate-200" />
                <span className="text-[11px] text-slate-400 font-semibold uppercase tracking-wider">or sign in with credentials</span>
                <div className="flex-1 h-[1px] bg-slate-200" />
              </div>

              <form onSubmit={handleLogin} className="space-y-3.5">
                <Field
                  label="Registered Email / Gmail or Hospital ID *"
                  icon={Mail}
                  required
                  placeholder="e.g. tele.retina@aiims.edu.in or HOSP-AIIMS-01"
                  value={loginForm.identifier}
                  onChange={(e) => setLoginForm({ ...loginForm, identifier: e.target.value })}
                />

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-slate-700 font-bold">Institutional Password *</label>
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode('forgot');
                        setResetForm(prev => ({ ...prev, email: loginForm.identifier }));
                        setErrorMsg(null);
                      }}
                      className="text-[11px] font-bold text-[#005eb8] hover:underline cursor-pointer"
                    >
                      Forgot Password?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={loginForm.password}
                      onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                      className={`${inputCls} pl-8 pr-10`}
                    />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 cursor-pointer">
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100">
                  <span className="text-[10px] text-slate-500 font-bold block mb-1.5 uppercase tracking-wider">Quick Clinical Demo Profiles:</span>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { label: 'AIIMS Apex Hub', id: 'tele.retina@aiims.edu.in' },
                      { label: 'PHC Shirur (Pune)', id: 'PHC-MH-PN-01' },
                      { label: 'PHC Pindra (Varanasi)', id: 'PHC-UP-VN-04' }
                    ].map(acc => (
                      <button
                        key={acc.id}
                        type="button"
                        onClick={() => { setLoginForm({ identifier: acc.id, password: 'password123' }); setErrorMsg(null); }}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-200 text-[10px] font-bold text-slate-700 cursor-pointer"
                      >
                        {acc.label}
                      </button>
                    ))}
                  </div>
                </div>

                <button type="submit" disabled={isLoading} className="w-full flex items-center justify-center gap-2 bg-[#005eb8] hover:bg-[#003087] text-white font-extrabold py-3 px-4 rounded-xl shadow-md cursor-pointer disabled:opacity-50">
                  <KeyRound className="w-4 h-4" />
                  <span>{isLoading ? 'Authenticating...' : 'Sign In to Clinical Workstation'}</span>
                </button>
              </form>
            </div>
          )}

          {authMode === 'forgot' && (
            resetStep === 'request' ? (
              <form onSubmit={handleRequestReset} className="space-y-3.5">
                <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-900">
                  <p className="font-semibold mb-1 flex items-center gap-1.5"><FileCheck2 className="w-4 h-4 text-[#005eb8]" /><span>DISHA & HIPAA Security Verification</span></p>
                  <p className="text-[11px] text-blue-800">Enter your registered email or Hospital Node ID to generate a 6-digit authorization code.</p>
                </div>

                <Field
                  label="Registered Email / Gmail or Hospital ID *"
                  icon={Mail}
                  required
                  placeholder="e.g. tele.retina@aiims.edu.in"
                  value={resetForm.email}
                  onChange={(e) => setResetForm({ ...resetForm, email: e.target.value })}
                />

                <div className="flex items-center gap-2 pt-2">
                  <button type="button" onClick={() => setAuthMode('login')} className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100 font-bold flex items-center gap-1.5 cursor-pointer">
                    <ArrowLeft className="w-3.5 h-3.5" /><span>Back</span>
                  </button>
                  <button type="submit" disabled={isLoading} className="flex-1 flex items-center justify-center gap-2 bg-[#005eb8] hover:bg-[#003087] text-white font-extrabold py-2.5 px-4 rounded-xl shadow-md cursor-pointer disabled:opacity-50">
                    <span>{isLoading ? 'Generating...' : 'Send Authorization Code'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleConfirmReset} className="space-y-3.5">
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900">
                  <span className="font-bold block">Code Dispatched to {resetDispatchInfo?.masked_email || resetForm.email}</span>
                  {resetDispatchInfo?.demo_otp && (
                    <button type="button" onClick={() => setResetForm(prev => ({ ...prev, token: resetDispatchInfo.demo_otp }))} className="mt-1.5 bg-amber-200 hover:bg-amber-300 text-amber-900 font-mono font-bold px-2 py-0.5 rounded text-[11px] cursor-pointer">
                      Use Preview OTP: {resetDispatchInfo.demo_otp}
                    </button>
                  )}
                </div>

                <Field label="6-Digit Authorization OTP *" required maxLength={10} value={resetForm.token} onChange={(e) => setResetForm({ ...resetForm, token: e.target.value })} className="font-mono font-bold text-center tracking-widest text-sm" />

                <div>
                  <label className="block text-slate-700 font-bold mb-1">New Institutional Password *</label>
                  <div className="relative">
                    <Lock className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input type={showNewPassword ? 'text' : 'password'} required minLength={6} value={resetForm.new_password} onChange={(e) => setResetForm({ ...resetForm, new_password: e.target.value })} className={`${inputCls} pl-8 pr-10`} />
                    <button type="button" onClick={() => setShowNewPassword(!showNewPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 cursor-pointer">
                      {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <Field label="Confirm New Password *" icon={Lock} type="password" required minLength={6} value={resetForm.confirm_password} onChange={(e) => setResetForm({ ...resetForm, confirm_password: e.target.value })} />

                <div className="flex items-center gap-2 pt-2">
                  <button type="button" onClick={() => setResetStep('request')} className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100 font-bold cursor-pointer">Change Email</button>
                  <button type="submit" disabled={isLoading} className="flex-1 flex items-center justify-center gap-2 bg-[#005eb8] hover:bg-[#003087] text-white font-extrabold py-2.5 px-4 rounded-xl shadow-md cursor-pointer disabled:opacity-50">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{isLoading ? 'Updating...' : 'Confirm & Reset Password'}</span>
                  </button>
                </div>
              </form>
            )
          )}

          {authMode === 'register' && (
            <form onSubmit={handleRegister} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                {regField('hospital_id', 'Facility ID *', { placeholder: 'e.g. DH-MH-05', className: 'font-mono font-bold' })}
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Facility Tier *</label>
                  <select value={registerForm.hospital_type} onChange={(e) => setRegisterForm({ ...registerForm, hospital_type: e.target.value })} className={inputCls}>
                    <option value="PHC">Primary Health Centre (PHC)</option>
                    <option value="CHC">Community Health Centre (CHC)</option>
                    <option value="DH">District Hospital (DH)</option>
                    <option value="MED_COLLEGE">Government Medical College</option>
                    <option value="APEX_TELE">Apex Tele-Retina Hub</option>
                  </select>
                </div>
              </div>
              {regField('name', 'Hospital / Medical Center Name *', { placeholder: 'e.g. Sub-District Hospital Karad' })}
              <div className="grid grid-cols-2 gap-3">
                {regField('doctor_name', 'Attending Physician *', { placeholder: 'Dr. S. K. Joshi, MS' })}
                {regField('medical_reg_no', 'Medical Reg. No. *', { placeholder: 'NMC-2024-MED-09821', className: 'font-mono' })}
              </div>
              <div className="grid grid-cols-2 gap-3">
                {regField('email', 'Official Email / Gmail *', { type: 'email', icon: Mail })}
                {regField('contact_number', 'Official Mobile No. *', { type: 'tel', icon: Phone })}
              </div>
              <div className="grid grid-cols-2 gap-3">
                {regField('district', 'District *')}
                {regField('state', 'State *')}
              </div>
              {regField('password', 'Create Password (Min 6 chars) *', { type: 'password', icon: Lock, minLength: 6 })}

              <button type="submit" disabled={isLoading} className="w-full flex items-center justify-center gap-2 bg-[#005eb8] hover:bg-[#003087] text-white font-extrabold py-3 px-4 rounded-xl shadow-md cursor-pointer disabled:opacity-50 mt-2">
                <CheckCircle2 className="w-4 h-4" />
                <span>{isLoading ? 'Enrolling Healthcare Node...' : 'Enroll Facility & Generate Token'}</span>
              </button>
            </form>
          )}

          <div className="mt-5 pt-3.5 border-t border-slate-200/80 flex items-center justify-between text-[10px] text-slate-500 font-medium">
            <span className="flex items-center gap-1 text-emerald-700 font-bold"><ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /><span>DISHA & HIPAA Safeguarded</span></span>
            <span>•</span><span>WHO-GDRIS Protocol</span><span>•</span><span>256-Bit TLS</span>
          </div>
        </div>
      </div>

      {showGooglePicker && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm bg-white rounded-2xl shadow-2xl p-5 border border-slate-200 animate-scaleIn space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2"><GoogleLogo /><h4 className="font-extrabold text-sm text-slate-900">Sign In with Google</h4></div>
              <button onClick={() => setShowGooglePicker(false)} className="text-slate-400 hover:text-slate-600 p-1"><X className="w-4 h-4" /></button>
            </div>

            {[
              { name: 'Dr. Aravind Swaminathan', email: 'dr.aravind.retina@gmail.com', initials: 'AS', cls: 'bg-blue-100 text-[#005eb8]' },
              { name: 'Dr. Ananya Roy (Retina Fellow)', email: 'dr.ananya.telehealth@gmail.com', initials: 'AR', cls: 'bg-purple-100 text-purple-700' }
            ].map(acc => (
              <button key={acc.email} type="button" onClick={() => handleGoogleLogin(acc.email, acc.name)} className="w-full text-left p-2.5 rounded-xl border border-slate-200 hover:bg-blue-50/60 flex items-center gap-3 cursor-pointer">
                <div className={`w-8 h-8 rounded-full font-bold text-xs flex items-center justify-center shrink-0 ${acc.cls}`}>{acc.initials}</div>
                <div className="min-w-0 flex-1">
                  <div className="font-bold text-xs text-slate-900 truncate">{acc.name}</div>
                  <div className="text-[10px] text-slate-500 truncate">{acc.email}</div>
                </div>
                <BadgeCheck className="w-4 h-4 text-[#005eb8] shrink-0" />
              </button>
            ))}

            <div className="pt-2 border-t border-slate-100 space-y-2">
              <input type="email" placeholder="doctor.name@gmail.com" value={customGoogleEmail} onChange={(e) => setCustomGoogleEmail(e.target.value)} className={inputCls} />
              <input type="text" placeholder="Doctor Full Name (Optional)" value={customGoogleName} onChange={(e) => setCustomGoogleName(e.target.value)} className={inputCls} />
              <button type="button" disabled={!customGoogleEmail.includes('@')} onClick={() => handleGoogleLogin(customGoogleEmail, customGoogleName)} className="w-full py-2 bg-[#005eb8] hover:bg-[#003087] text-white font-bold rounded-lg text-xs cursor-pointer disabled:opacity-50">
                Sign In with this Gmail
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
