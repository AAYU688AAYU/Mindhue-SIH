import React, { useState, useEffect } from 'react';
import {
  Eye,
  Wifi,
  Cpu,
  RefreshCw,
  Lock,
  LogOut,
  Building2,
  Globe2,
  KeyRound,
  Stethoscope,
  BadgeCheck,
  Clock
} from 'lucide-react';

export default function Header({
  centers,
  selectedCenter,
  onSelectCenter,
  stats,
  onSeedData,
  isSeeding,
  hospital,
  onOpenAuthModal,
  onLogoutHospital
}) {
  const [currentTime, setCurrentTime] = useState('');

  useEffect(() => {
    const updateTime = () => {
      setCurrentTime(
        new Date().toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: true
        })
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-xl border-b border-slate-200/80 shadow-[0_4px_24px_-4px_rgba(3,27,78,0.04)] transition-all">
      <div className="bg-gradient-to-r from-[#031b4e] via-[#003087] to-[#031b4e] text-white px-4 lg:px-7 py-1.5 text-[11px] font-medium flex items-center justify-between border-b border-blue-950/40">
        <div className="flex items-center gap-2.5">
          <span className="flex items-center gap-1.5 font-extrabold tracking-wide uppercase text-sky-200">
            <Globe2 className="w-3.5 h-3.5 text-sky-400 animate-pulse" />
            <span>WHO Global Eye Health 2030</span>
          </span>
          <span className="text-sky-400/40 hidden sm:inline">•</span>
          <span className="hidden md:inline text-sky-100/90 font-medium">
            Ayushman Bharat Digital Mission (ABDM) • DISHA Clinical Data Protection
          </span>
          <span className="hidden xl:inline px-2 py-0.2 rounded-full bg-sky-400/20 text-sky-200 text-[10px] font-semibold border border-sky-300/20">
            FHIR / DICOM v3.0
          </span>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-1.5 text-sky-200/90 font-mono text-[10px]">
            <Clock className="w-3 h-3 text-sky-400" />
            <span>{currentTime || '02:30 PM IST'}</span>
          </div>

          <span className="text-sky-400/40 hidden sm:inline">•</span>

          {hospital ? (
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-[10px] font-bold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                <span>Active Physician Node</span>
              </span>
              <span className="font-mono text-[10px] text-sky-100 font-bold hidden lg:inline">
                {hospital.doctor_name || hospital.name}
              </span>
              <button
                onClick={onLogoutHospital}
                className="text-sky-200 hover:text-white text-[10px] font-bold underline ml-1 cursor-pointer transition-colors"
                title="Sign out of clinical node session"
              >
                Sign Out
              </button>
            </div>
          ) : (
            <button
              onClick={onOpenAuthModal}
              className="flex items-center gap-1.5 bg-white/10 hover:bg-white/20 text-white text-[10px] font-bold px-2.5 py-0.5 rounded-lg transition-all cursor-pointer border border-white/20 shadow-xs hover:border-white/30"
            >
              <KeyRound className="w-3 h-3 text-sky-300" />
              <span>Doctor / Node Login</span>
            </button>
          )}
        </div>
      </div>

      <div className="px-4 lg:px-7 py-3 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3.5">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="relative group">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#005eb8] via-[#0284c7] to-[#003087] flex items-center justify-center shadow-lg shadow-blue-600/20 shrink-0 border border-sky-400/30 transition-transform duration-300 group-hover:scale-105">
                <Eye className="w-6 h-6 text-white" />
              </div>
              <div className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-emerald-400 border-2 border-white animate-pulse"></div>
            </div>

            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-extrabold tracking-tight text-slate-900 flex items-center gap-1.5 whitespace-nowrap">
                  <span>MindHue</span>
                  <span className="bg-gradient-to-r from-[#005eb8] to-[#0284c7] bg-clip-text text-transparent font-extrabold text-base">
                    Tele-Retina AI
                  </span>
                </h1>
                <span className="text-[10px] font-extrabold tracking-wider px-2 py-0.5 rounded-full bg-blue-50 text-[#005eb8] border border-blue-200 uppercase whitespace-nowrap shadow-2xs">
                  WHO-GDRIS
                </span>
                <span className="hidden xl:inline text-[10px] font-extrabold tracking-wider px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 uppercase whitespace-nowrap">
                  ISO 13485
                </span>
              </div>
              <p className="text-[11px] text-slate-500 font-medium whitespace-nowrap flex items-center gap-1.5">
                <span>Diabetic Retinopathy Tele-Screening Workstation</span>
                <span className="text-slate-300">•</span>
                <span className="text-slate-600 font-semibold">ICDR Staging 0–4</span>
              </p>
            </div>
          </div>

          <div className="hidden xl:block h-9 w-[1px] bg-slate-200/80"></div>

          <div className="hidden md:flex items-center gap-2 bg-slate-50/90 hover:bg-slate-100/90 px-3.5 py-2 rounded-2xl border border-slate-200/90 text-xs text-slate-700 transition-all shadow-2xs group">
            <Building2 className="w-4 h-4 text-[#005eb8] group-hover:scale-110 transition-transform shrink-0" />
            <div className="flex flex-col">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider leading-none">
                Screening Node
              </span>
              <select
                value={selectedCenter?.id || ''}
                onChange={(e) => {
                  const c = centers.find(item => item.id === e.target.value);
                  if (c) onSelectCenter(c);
                }}
                className="bg-transparent text-slate-900 font-bold focus:outline-none cursor-pointer pr-3 text-xs mt-0.5 leading-none"
              >
                {centers.map(center => (
                  <option key={center.id} value={center.id} className="bg-white text-slate-900 py-1">
                    {center.name} ({center.district})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 bg-slate-50/90 px-3 py-1.5 rounded-2xl border border-slate-200/90 text-xs shadow-2xs">
            <div className="flex items-center gap-1.5 text-slate-700 font-medium">
              <Cpu className="w-3.5 h-3.5 text-[#005eb8]" />
              <span className="font-bold text-slate-900">Edge TPU</span>
            </div>
            <span className="text-slate-300">|</span>
            <div className="flex items-center gap-1.5 text-emerald-700 font-medium">
              <Wifi className="w-3.5 h-3.5 text-emerald-600" />
              <span className="font-bold">{selectedCenter?.bandwidth_kbps ? `${(selectedCenter.bandwidth_kbps / 1024).toFixed(1)} Mbps` : '2.0 Mbps'}</span>
            </div>
          </div>

          {stats && (
            <div className="hidden sm:flex items-center gap-2">
              <div className="bg-slate-50/90 px-3 py-1.5 rounded-2xl border border-slate-200/90 text-xs shadow-2xs">
                <span className="text-slate-500 font-medium">Screened: </span>
                <span className="font-extrabold text-slate-900 font-mono ml-1">{stats.summary?.total_patients || 0}</span>
              </div>

              <div className="bg-red-50/90 px-3 py-1.5 rounded-2xl border border-red-200 text-xs flex items-center gap-1.5 shadow-2xs">
                <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>
                <span className="text-red-700 font-semibold">Referable: </span>
                <span className="font-extrabold text-red-800 font-mono">{stats.summary?.proliferative_cases || 0} PDR</span>
              </div>
            </div>
          )}

          {hospital ? (
            <div className="flex items-center gap-1.5 bg-gradient-to-r from-blue-50/90 to-sky-50/90 border border-blue-200/90 rounded-2xl p-1 pr-2.5 shadow-xs">
              <button
                onClick={onOpenAuthModal}
                className="flex items-center gap-2 text-left cursor-pointer hover:opacity-85 transition-opacity"
                title="Physician Credentials, Medical License & Facility Details"
              >
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#005eb8] to-[#003087] text-white flex items-center justify-center shrink-0 shadow-xs">
                  <Stethoscope className="w-4 h-4 text-sky-200" />
                </div>
                <div className="min-w-0 pr-1">
                  <div className="text-[11px] font-extrabold text-slate-900 leading-tight truncate flex items-center gap-1">
                    <span>{hospital.doctor_name || hospital.name}</span>
                    <BadgeCheck className="w-3.5 h-3.5 text-[#005eb8] shrink-0" />
                  </div>
                  <div className="text-[10px] text-slate-500 font-mono leading-tight">
                    {hospital.hospital_id} • {hospital.hospital_type || 'PHC'}
                  </div>
                </div>
              </button>
              <button
                onClick={onLogoutHospital}
                className="p-1.5 rounded-xl hover:bg-red-50 text-slate-400 hover:text-red-600 transition-colors cursor-pointer"
                title="Sign out of hospital node"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              onClick={onOpenAuthModal}
              className="flex items-center gap-2 bg-gradient-to-r from-[#005eb8] to-[#003087] hover:from-[#0047AB] hover:to-[#002566] text-white text-xs font-extrabold px-3.5 py-2 rounded-2xl transition-all cursor-pointer shadow-md shadow-blue-900/15"
            >
              <Lock className="w-3.5 h-3.5 text-sky-200" />
              <span>Doctor / Node Login</span>
            </button>
          )}

          <button
            onClick={onSeedData}
            disabled={isSeeding}
            className="flex items-center gap-1.5 bg-slate-100/90 hover:bg-slate-200/90 text-slate-700 text-xs font-bold px-3 py-2 rounded-2xl border border-slate-200 transition-all cursor-pointer disabled:opacity-50 shadow-2xs hover:border-slate-300"
            title="Seed clinical benchmark retinal cases across all 5 ICDR severity levels"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSeeding ? 'animate-spin text-[#005eb8]' : 'text-slate-500'}`} />
            <span className="hidden md:inline">{isSeeding ? 'Seeding...' : 'Seed Data'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}

