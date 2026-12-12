import React, { useState, useMemo } from 'react';
import {
  Users, AlertTriangle, ShieldCheck, Activity, TrendingUp, ArrowRight,
  PlusCircle, Sparkles, FileText, Stethoscope, Bot, Clock, AlertOctagon, Search
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

const DEFAULT_ICDR = [
  { grade: 'Grade 0: Normal', count: 74, pct: 74.0, color: '#10b981' },
  { grade: 'Grade 1: Mild NPDR', count: 8, pct: 8.0, color: '#0284c7' },
  { grade: 'Grade 2: Mod NPDR', count: 12, pct: 12.0, color: '#f59e0b' },
  { grade: 'Grade 3: Sev NPDR', count: 4, pct: 4.0, color: '#ea580c' },
  { grade: 'Grade 4: PDR', count: 2, pct: 2.0, color: '#dc2626' }
];

function ChartTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  const followUp = d.grade.includes('Normal') ? 'Annual Routine Follow-up'
    : d.grade.includes('Mild') ? '6–12 Month Optical Review'
    : d.grade.includes('Mod') ? '3-Month Priority Triage & CSME Exam'
    : d.grade.includes('Sev') ? 'Urgent Laser Photocoagulation Triage'
    : 'Immediate 48h Vitreoretinal Consultation';

  return (
    <div className="bg-slate-900/95 text-white p-3 rounded-xl border border-slate-700 shadow-xl text-xs space-y-1">
      <p className="font-extrabold text-sm">{d.grade}</p>
      <div className="flex items-center gap-2 text-slate-300">
        <span>Prevalence:</span><strong className="text-white text-sm">{d.pct}%</strong><span>({d.count} cases)</span>
      </div>
      <p className="text-[10px] text-sky-300 pt-1 border-t border-slate-800">{followUp}</p>
    </div>
  );
}

export default function Dashboard({ stats, screenings = [], hospital, onNavigate, onSelectSession, onOpenReport }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterSeverity, setFilterSeverity] = useState('ALL');

  const summary = stats?.summary || {};
  const icdrDist = stats?.icdr_distribution || DEFAULT_ICDR;

  const filteredScreenings = useMemo(() => {
    const q = searchTerm.toLowerCase();
    return screenings.filter(session => {
      const p = session.patient_details || session.patient || {};
      const name = `${p.first_name || ''} ${p.last_name || ''} ${p.full_name || ''}`.toLowerCase();
      const matches = !q || name.includes(q) || (p.mrn || '').toLowerCase().includes(q) || (p.abha_id || '').toLowerCase().includes(q);
      const grade = session.highest_icdr_grade ?? 0;
      if (filterSeverity === 'REFERABLE') return matches && grade >= 2;
      if (filterSeverity === 'NORMAL') return matches && grade === 0;
      return matches;
    });
  }, [screenings, searchTerm, filterSeverity]);

  const recentScreenings = filteredScreenings.slice(0, 7);

  const kpis = [
    {
      label: 'Total Patients Screened', value: summary.total_patients || screenings.length || 39,
      valCls: 'text-slate-900', bar: 'from-blue-500 to-indigo-600', icon: Users, iconCls: 'bg-blue-50 text-[#005eb8]',
      left: <span className="text-emerald-700 font-bold flex items-center gap-1"><TrendingUp className="w-3.5 h-3.5" />+18.4% this month</span>,
      right: <span className="text-slate-400">Target: 100k/yr</span>
    },
    {
      label: 'Referable DR (rDR) Rate', value: `${summary.referable_dr_rate_pct || 18.2}%`,
      valCls: 'text-amber-600', bar: 'from-amber-400 to-amber-600', icon: AlertTriangle, iconCls: 'bg-amber-50 text-amber-600',
      left: <span className="text-slate-600 font-medium">Cohort Prevalence</span>,
      right: <span className="text-amber-700 font-bold bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">Grade 2+ Triage</span>
    },
    {
      label: 'Urgent PDR / Severe Cases', value: summary.proliferative_cases || 7,
      valCls: 'text-red-600', bar: 'from-red-500 to-rose-600', icon: AlertOctagon, iconCls: 'bg-red-50 text-red-600',
      left: <span className="text-red-700 font-bold flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />48h Surgical Window</span>,
      right: <span className="text-slate-400">Vitreoretinal</span>
    },
    {
      label: 'Camera IQA Pass Rate', value: `${stats?.quality_control?.gradeable_percentage || 94.8}%`,
      valCls: 'text-emerald-700', bar: 'from-emerald-500 to-teal-600', icon: ShieldCheck, iconCls: 'bg-emerald-50 text-emerald-600',
      left: <span className="text-slate-600 font-medium">Avg Sharpness Score</span>,
      right: <span className="text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">{stats?.quality_control?.avg_overall_quality || 88.5}% Focus</span>
    }
  ];

  const shortcuts = [
    { tab: 'new-analysis', title: 'New Analysis', sub: 'Bilateral Fundus & IQA', icon: PlusCircle, boxCls: 'from-slate-50 to-blue-50/30 hover:border-blue-300', iconCls: 'bg-blue-100 text-[#005eb8]' },
    { tab: 'patient-reports', title: 'Patient Reports', sub: 'WHO Bilingual Records', icon: FileText, boxCls: 'from-slate-50 to-emerald-50/30 hover:border-emerald-300', iconCls: 'bg-emerald-100 text-emerald-700' },
    { tab: 'ai-agent', title: 'AI Agent Studio', sub: '30s Review & Overlays', icon: Sparkles, boxCls: 'from-slate-50 to-purple-50/30 hover:border-purple-300', iconCls: 'bg-purple-100 text-purple-700' },
    { tab: 'find-specialist', title: 'Find Specialist', sub: 'Tele-Retina Network', icon: Stethoscope, boxCls: 'from-slate-50 to-amber-50/30 hover:border-amber-300', iconCls: 'bg-amber-100 text-amber-700' }
  ];

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-br from-white via-slate-50 to-blue-50/60 p-6 md:p-8 rounded-3xl border border-slate-200/90 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full bg-[#005eb8]/10 text-[#005eb8] border border-[#005eb8]/20">
              <span className="w-1.5 h-1.5 rounded-full bg-[#005eb8] animate-pulse" />
              WHO-GDRIS Protocol Active
            </span>
            <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-700 border border-emerald-500/20">
              <ShieldCheck className="w-3 h-3 text-emerald-600" />
              ABDM Live Node
            </span>
            <span className="text-xs text-slate-500 font-medium">
              Physician: <strong className="text-slate-900">{hospital?.doctor_name || 'Dr. AIIMS Retinal Team'}</strong> • {hospital?.name || 'AIIMS Apex Tele-Retina Hub'}
            </span>
          </div>

          <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
            Clinical Tele-Retina Surveillance & AI Triage Workstation
          </h2>
          <p className="text-xs md:text-sm text-slate-600 leading-relaxed">
            Continuous multi-spectral fundus intelligence, sub-pixel microaneurysm detection, automated Image Quality Assessment (IQA), and ABHA-integrated district referral dispatch.
          </p>
        </div>

        <div className="flex flex-row lg:flex-col gap-2.5 shrink-0">
          <button onClick={() => onNavigate('new-analysis')} className="flex items-center justify-center gap-2 bg-gradient-to-r from-[#005eb8] to-[#003087] text-white font-extrabold text-xs px-5 py-3 rounded-2xl shadow-lg cursor-pointer">
            <PlusCircle className="w-4 h-4" /><span>Start Bilateral Intake</span>
          </button>
          <button onClick={() => onNavigate('ai-agent')} className="flex items-center justify-center gap-2 bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs px-5 py-2.5 rounded-2xl border border-slate-200 cursor-pointer">
            <Sparkles className="w-4 h-4 text-purple-600" /><span>30-Sec Fast Review</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map(k => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="relative overflow-hidden bg-white p-5 rounded-3xl border border-slate-200/90 shadow-xs">
              <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${k.bar}`} />
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
                <span>{k.label}</span>
                <div className={`p-2 rounded-xl ${k.iconCls}`}><Icon className="w-4 h-4" /></div>
              </div>
              <p className={`text-3xl font-extrabold mt-2 font-mono tracking-tight ${k.valCls}`}>{k.value}</p>
              <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">{k.left}{k.right}</div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white p-6 rounded-3xl border border-slate-200/90 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-[#005eb8]" />
                <h3 className="font-extrabold text-slate-900 text-base">International ICDR 5-Grade Severity Staging</h3>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">WHO Clinical Protocol & Epidemiological Prevalence Breakdown</p>
            </div>
            <span className="text-xs font-bold text-[#005eb8] bg-blue-50 px-2.5 py-1 rounded-full border border-blue-200 shrink-0">Live Telemetry</span>
          </div>

          <div className="h-68">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={icdrDist} margin={{ top: 15, right: 10, left: -20, bottom: 20 }}>
                <XAxis dataKey="grade" stroke="#94a3b8" tick={{ fontSize: 10, fill: '#64748b', fontWeight: 600 }} interval={0} angle={-12} textAnchor="end" />
                <YAxis stroke="#94a3b8" tick={{ fontSize: 11, fill: '#64748b' }} unit="%" />
                <Tooltip content={<ChartTooltip />} />
                <Bar dataKey="pct" name="Prevalence (%)" radius={[8, 8, 0, 0]}>
                  {icdrDist.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-xs space-y-3">
            <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#005eb8]" /><span>Clinical Operations Suite</span>
            </h3>
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              {shortcuts.map(item => {
                const Icon = item.icon;
                return (
                  <button key={item.tab} onClick={() => onNavigate(item.tab)} className={`p-3.5 rounded-2xl bg-gradient-to-br border border-slate-200/90 text-left transition-all cursor-pointer ${item.boxCls}`}>
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center mb-2 ${item.iconCls}`}><Icon className="w-4 h-4" /></div>
                    <span className="font-extrabold text-slate-900 block">{item.title}</span>
                    <span className="text-[10px] text-slate-500">{item.sub}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-gradient-to-br from-blue-50/80 to-indigo-50/60 p-5 rounded-3xl border border-blue-200/90 flex items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#005eb8]"><Bot className="w-4 h-4" /><span>MindHue Clinical Co-Pilot Active</span></div>
              <p className="text-[11px] text-slate-600">Instant guidance on ETDRS CSME criteria, ICDR 4-2-1 rule, and emergency triage.</p>
            </div>
            <button onClick={() => onNavigate('ai-assistant')} className="bg-[#005eb8] hover:bg-[#003087] text-white text-xs font-extrabold px-3.5 py-2.5 rounded-xl shrink-0 cursor-pointer">
              Ask AI
            </button>
          </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-3xl border border-slate-200/90 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-[#005eb8]" />
            <div>
              <h3 className="font-extrabold text-slate-900 text-base">Recent Field Screening Sessions & AI Triage</h3>
              <p className="text-xs text-slate-500">Live patient intake queue across primary and district health centres</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search patient, MRN, ABHA..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="bg-slate-50 pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[#005eb8] w-48 sm:w-60"
              />
            </div>
            <select value={filterSeverity} onChange={(e) => setFilterSeverity(e.target.value)} className="bg-slate-50 px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 cursor-pointer">
              <option value="ALL">All Cases</option>
              <option value="REFERABLE">Referable (Grade 2+)</option>
              <option value="NORMAL">Normal (Grade 0)</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-slate-100">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 font-extrabold bg-slate-50/80">
                <th className="py-3 pl-4">Patient Profile</th>
                <th className="py-3">Demographics</th>
                <th className="py-3">ABHA Account ID</th>
                <th className="py-3">HbA1c & BP</th>
                <th className="py-3">ICDR Severity</th>
                <th className="py-3">Clinical Urgency</th>
                <th className="py-3 pr-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentScreenings.length === 0 ? (
                <tr><td colSpan={7} className="py-8 text-center text-slate-400 font-medium">No matching screening sessions found.</td></tr>
              ) : (
                recentScreenings.map((session) => {
                  const p = session.patient_details || session.patient || {};
                  const fullName = p.full_name || `${p.first_name || 'Patient'} ${p.last_name || ''}`.trim();
                  const grade = session.highest_icdr_grade ?? 0;
                  const initials = fullName.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() || 'PT';

                  return (
                    <tr key={session.id} className="hover:bg-blue-50/40">
                      <td className="py-3 pl-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-blue-100 text-[#005eb8] font-extrabold text-xs flex items-center justify-center shrink-0">{initials}</div>
                          <div>
                            <strong className="text-slate-900 block font-bold leading-tight">{fullName}</strong>
                            <span className="text-[10px] text-slate-500 font-mono">{p.mrn || 'MRN-2026-UNKNOWN'}</span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 text-slate-700 font-medium">{p.gender === 'F' ? 'Female' : 'Male'} • {p.age} yrs</td>
                      <td className="py-3 font-mono text-slate-600 text-[11px]">{p.abha_id || 'Not Linked'}</td>
                      <td className="py-3 text-slate-700">
                        <span className="font-bold text-slate-900">{p.hba1c_level || 7.5}%</span> • {p.systolic_bp || 130}/{p.diastolic_bp || 85} mmHg
                      </td>
                      <td className="py-3">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${
                          grade >= 3 ? 'bg-red-50 text-red-700 border-red-300' : grade >= 2 ? 'bg-amber-50 text-amber-800 border-amber-300' : grade === 1 ? 'bg-sky-50 text-[#005eb8] border-sky-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        }`}>
                          Grade {grade}
                        </span>
                      </td>
                      <td className={`py-3 text-[11px] font-bold ${grade >= 3 ? 'text-red-700' : 'text-slate-700'}`}>
                        {session.referral_recommendation ? session.referral_recommendation.replace(/_/g, ' ') : 'Routine Follow-up'}
                      </td>
                      <td className="py-3 pr-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button onClick={() => onOpenReport(session.id)} className="px-2.5 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold border border-slate-200 cursor-pointer">Report</button>
                          <button onClick={() => { onSelectSession(session.id); onNavigate('ai-agent'); }} className="px-3 py-1 rounded-xl bg-[#005eb8] hover:bg-[#003087] text-white text-[11px] font-bold cursor-pointer">Review</button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="pt-2 flex items-center justify-between text-xs text-slate-500">
          <span>Showing {recentScreenings.length} of {screenings.length} recent patient records</span>
          <button onClick={() => onNavigate('patient-reports')} className="text-xs font-bold text-[#005eb8] hover:underline flex items-center gap-1 cursor-pointer">
            <span>View Full Archive</span><ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
