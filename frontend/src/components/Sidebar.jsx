import React from 'react';
import {
  LayoutDashboard,
  PlusCircle,
  FileText,
  Sparkles,
  Stethoscope,
  Bot,
  Info,
  ShieldCheck,
  Lock,
  BadgeCheck,
  HeartPulse
} from 'lucide-react';

export default function Sidebar({
  activeTab,
  onSelectTab,
  pendingReviewCount = 0,
  hospital,
  onOpenAuthModal
}) {
  const navItems = [
    {
      id: 'dashboard',
      label: 'Clinical Dashboard',
      icon: LayoutDashboard,
      badge: null,
      desc: 'Surveillance & live epidemiological triage'
    },
    {
      id: 'new-analysis',
      label: 'New Patient Intake',
      icon: PlusCircle,
      badge: 'ABHA Link',
      badgeColor: 'bg-sky-50 text-sky-700 border-sky-200/80 font-bold',
      desc: 'Bilateral capture & live IQA validation'
    },
    {
      id: 'patient-reports',
      label: 'Patient Reports',
      icon: FileText,
      badge: null,
      desc: 'Bilingual WHO-GDRIS clinical certificates'
    },
    {
      id: 'ai-agent',
      label: 'Fast-Review Studio',
      icon: Sparkles,
      badge: pendingReviewCount > 0 ? `${pendingReviewCount} Priority` : '30s Studio',
      badgeColor: pendingReviewCount > 0
        ? 'bg-rose-50 text-rose-700 border-rose-300 font-extrabold animate-pulse'
        : 'bg-purple-50 text-purple-700 border-purple-200/80 font-bold',
      desc: 'Grad-CAM heatmaps & sub-pixel lesions'
    },
    {
      id: 'find-specialist',
      label: 'Tele-Ophthalmology',
      icon: Stethoscope,
      badge: 'Tele-Network',
      badgeColor: 'bg-emerald-50 text-emerald-800 border-emerald-200/80 font-bold',
      desc: 'Vitreoretinal specialist referral bridge'
    },
    {
      id: 'ai-assistant',
      label: 'Clinical Co-Pilot',
      icon: Bot,
      badge: 'ETDRS 4-2-1',
      badgeColor: 'bg-amber-50 text-amber-800 border-amber-200/80 font-bold',
      desc: 'Differential diagnosis & CSME guidance'
    },
    {
      id: 'about',
      label: 'Regulatory & Standards',
      icon: Info,
      badge: 'WHO / SIH',
      badgeColor: 'bg-slate-100 text-slate-700 border-slate-200 font-bold',
      desc: 'WHO-GDRIS & ABDM compliance documentation'
    }
  ];

  return (
    <aside className="w-full lg:w-76 bg-white/95 backdrop-blur-xl border-r border-slate-200/80 p-4 flex flex-col justify-between shrink-0 shadow-[4px_0_24px_-4px_rgba(3,27,78,0.02)] transition-all">
      <div className="space-y-1">
        <div className="px-3 py-2 text-[11px] font-extrabold text-slate-400 uppercase tracking-wider flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-slate-500">
            <HeartPulse className="w-3.5 h-3.5 text-[#005eb8]" />
            <span>Clinical Modules</span>
          </span>
          <span className="text-[10px] font-extrabold text-[#005eb8] bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200 shadow-2xs">
            v2.6 Enterprise
          </span>
        </div>

        <div className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                className={`w-full text-left p-2.5 rounded-2xl transition-all duration-200 flex items-start gap-3 cursor-pointer group relative ${
                  isActive
                    ? 'bg-gradient-to-r from-[#005eb8] via-[#004fa3] to-[#003087] text-white shadow-md shadow-blue-900/15 font-semibold'
                    : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900 border border-transparent hover:border-slate-200/60'
                }`}
              >
                {isActive && (
                  <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 bg-sky-300 rounded-r-full shadow-sm"></div>
                )}

                <div className={`p-2 rounded-xl shrink-0 mt-0.5 transition-all duration-200 ${
                  isActive
                    ? 'bg-white/15 text-white shadow-inner border border-white/20'
                    : 'bg-slate-100 text-slate-500 group-hover:bg-blue-50 group-hover:text-[#005eb8] group-hover:scale-105'
                }`}>
                  <Icon className="w-4 h-4" />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className={`text-sm font-extrabold truncate ${isActive ? 'text-white' : 'text-slate-900'}`}>
                      {item.label}
                    </span>
                    {item.badge && (
                      <span className={`text-[10px] px-1.5 py-0.5 rounded-full border shrink-0 ${
                        isActive ? 'bg-white/20 text-white border-white/30 font-bold' : item.badgeColor
                      }`}>
                        {item.badge}
                      </span>
                    )}
                  </div>
                  <p className={`text-[11px] line-clamp-1 mt-0.5 font-normal ${
                    isActive ? 'text-blue-100/90' : 'text-slate-500'
                  }`}>
                    {item.desc}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-4 space-y-3">
        <div className="p-3.5 rounded-2xl bg-gradient-to-br from-slate-50 via-white to-blue-50/40 border border-slate-200/90 shadow-2xs">
          {hospital ? (
            <div className="space-y-2.5">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#003087] to-[#005eb8] text-white flex items-center justify-center font-bold text-xs shadow-sm border border-blue-400/20">
                    <Stethoscope className="w-4 h-4 text-sky-200" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-extrabold text-slate-900 leading-tight truncate flex items-center gap-1 text-xs">
                      <span>{hospital.doctor_name || hospital.name}</span>
                      <BadgeCheck className="w-3.5 h-3.5 text-[#005eb8] shrink-0" />
                    </div>
                    <div className="text-[10px] text-slate-500 font-mono leading-tight mt-0.5">
                      {hospital.medical_reg_no || 'NMC-2024-MED-09821'}
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-white/80 p-2.5 rounded-xl border border-slate-200/80 text-[11px] space-y-1">
                <div className="flex items-center justify-between text-slate-600">
                  <span className="text-slate-400 font-medium">Facility ID:</span>
                  <span className="font-mono font-bold text-slate-800">{hospital.hospital_id}</span>
                </div>
                <div className="flex items-center justify-between text-slate-600">
                  <span className="text-slate-400 font-medium">Jurisdiction:</span>
                  <span className="font-semibold text-slate-800 truncate max-w-[130px]">{hospital.district}, {hospital.state}</span>
                </div>
              </div>

              <div className="pt-1 flex items-center justify-between text-[10px]">
                <span className="text-emerald-700 font-bold flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  <span>ABDM Secure Node</span>
                </span>
                <button
                  onClick={onOpenAuthModal}
                  className="text-[#005eb8] hover:text-[#003087] hover:underline font-bold cursor-pointer"
                >
                  Switch
                </button>
              </div>
            </div>
          ) : (
            <div className="text-center space-y-2 py-1">
              <div className="w-10 h-10 rounded-2xl bg-blue-50 text-[#005eb8] border border-blue-200 mx-auto flex items-center justify-center shadow-2xs">
                <Lock className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-extrabold text-slate-900">Physician Access Portal</div>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Sign in with Hospital ID or Gmail for authorized screening verification.
                </p>
              </div>
              <button
                onClick={onOpenAuthModal}
                className="w-full bg-gradient-to-r from-[#005eb8] to-[#003087] hover:from-[#0047AB] hover:to-[#002566] text-white font-extrabold py-2 rounded-xl text-xs transition-all cursor-pointer shadow-md shadow-blue-900/15"
              >
                Sign In with Gmail / ID
              </button>
            </div>
          )}
        </div>

        <div className="px-2 py-1.5 flex items-center justify-between text-[10px] text-slate-400 font-medium border-t border-slate-100">
          <span className="flex items-center gap-1 text-slate-500">
            <ShieldCheck className="w-3 h-3 text-emerald-600" />
            <span>256-Bit TLS</span>
          </span>
          <span>•</span>
          <span>DISHA / HIPAA</span>
          <span>•</span>
          <span>HL7 FHIR</span>
        </div>
      </div>
    </aside>
  );
}

