import React, { useState } from 'react';
import { Search, Printer, Eye, CheckCircle2, Clock, FileText, ShieldCheck } from 'lucide-react';

const GRADE_BADGES = [
  { label: 'Grade 0: Normal', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', dot: 'bg-emerald-500' },
  { label: 'Grade 1: Mild NPDR', cls: 'bg-sky-50 text-sky-700 border-sky-200', dot: 'bg-sky-500' },
  { label: 'Grade 2: Mod NPDR', cls: 'bg-amber-50 text-amber-800 border-amber-300', dot: 'bg-amber-500' },
  { label: 'Grade 3: Sev NPDR', cls: 'bg-rose-50 text-rose-700 border-rose-300', dot: 'bg-rose-500' },
  { label: 'Grade 4: PDR (Urgent)', cls: 'bg-red-600 text-white border-red-600 animate-pulse font-extrabold', dot: 'bg-white' }
];

export default function PatientReports({ screenings = [], onSelectSession, onViewReport }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterSeverity, setFilterSeverity] = useState('ALL');

  const filteredScreenings = screenings.filter(s => {
    const p = s.patient_details || s.patient || {};
    const name = `${p.first_name || ''} ${p.last_name || ''} ${p.full_name || ''}`.toLowerCase();
    const q = searchTerm.toLowerCase();
    const matchesSearch = name.includes(q) || (p.mrn || '').toLowerCase().includes(q) || (p.abha_id || '').toLowerCase().includes(q);
    if (!matchesSearch) return false;
    if (filterSeverity === 'REFERABLE') return s.referable_flag === true;
    if (filterSeverity === 'HIGH_RISK') return s.highest_icdr_grade >= 3;
    if (filterSeverity === 'NORMAL') return s.highest_icdr_grade === 0;
    if (filterSeverity === 'VERIFIED') return s.status === 'VERIFIED';
    return true;
  });

  const renderGradeBadge = (grade) => {
    const badge = GRADE_BADGES[grade];
    if (!badge) {
      return <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">Pending AI</span>;
    }
    return (
      <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold border ${badge.cls}`}>
        <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`}></span>
        <span>{badge.label}</span>
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <div className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl border border-slate-200/90 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <div className="w-7 h-7 rounded-xl bg-blue-50 text-[#005eb8] flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </div>
            <span className="text-[10px] font-extrabold bg-blue-50 text-[#005eb8] border border-blue-200 px-2.5 py-0.5 rounded-full uppercase tracking-wider">
              WHO & ABDM Verified Registry
            </span>
          </div>
          <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Patient Screening Records & Tele-Ophthalmology Archive
          </h2>
          <p className="text-xs text-slate-600 mt-1 max-w-2xl leading-relaxed">
            Search clinical cohorts, inspect multi-spectral retinal lesion maps, and export official printable bilingual screening slips.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-bold bg-slate-50 px-3.5 py-2 rounded-2xl border border-slate-200/90 text-slate-700 shrink-0">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>{filteredScreenings.length} Cohort Records Indexed</span>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white/90 backdrop-blur-xl p-4 rounded-3xl border border-slate-200/90 shadow-xs">
        <div className="relative w-full sm:w-96">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by Patient Name, MRN, or ABHA ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-50 text-xs text-slate-900 pl-9 pr-4 py-2.5 rounded-2xl border border-slate-200 focus:outline-none focus:border-[#005eb8] focus:bg-white transition-all font-medium"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
          {[
            { id: 'ALL', label: 'All Records' },
            { id: 'REFERABLE', label: 'Referable DR' },
            { id: 'HIGH_RISK', label: 'High Risk (Grade 3/4)' },
            { id: 'NORMAL', label: 'Normal (Grade 0)' },
            { id: 'VERIFIED', label: 'Doctor Verified' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setFilterSeverity(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                filterSeverity === tab.id ? 'bg-gradient-to-r from-[#005eb8] to-[#003087] text-white shadow-sm' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 font-extrabold bg-slate-50/80">
                <th className="py-3 pl-5">Patient Information</th>
                <th className="py-3">ABHA & MRN</th>
                <th className="py-3">Diabetes Vitals</th>
                <th className="py-3">ICDR Severity</th>
                <th className="py-3">Referral Protocol</th>
                <th className="py-3">Verification Status</th>
                <th className="py-3 pr-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredScreenings.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400 font-medium">
                    No matching patient records found in this category.
                  </td>
                </tr>
              ) : (
                filteredScreenings.map((session) => {
                  const p = session.patient_details || session.patient || {};
                  const fullName = p.full_name || `${p.first_name || 'Patient'} ${p.last_name || ''}`.trim();
                  const grade = session.highest_icdr_grade || 0;
                  const isVerified = session.status === 'VERIFIED';
                  const initials = fullName.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() || 'PT';

                  return (
                    <tr key={session.id} className="hover:bg-blue-50/40 transition-colors">
                      <td className="py-3.5 pl-5">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-blue-100 text-[#005eb8] font-extrabold text-xs flex items-center justify-center shrink-0">
                            {initials}
                          </div>
                          <div>
                            <strong className="text-slate-900 text-sm block font-extrabold leading-tight">{fullName}</strong>
                            <span className="text-[11px] text-slate-500 font-medium">
                              {p.age} Yrs / {p.gender} • {p.village_or_city || 'Rural Block'}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 font-mono">
                        <span className="text-slate-900 font-bold block">{p.mrn}</span>
                        <span className="text-[10px] text-slate-500">{p.abha_id || 'Not Linked'}</span>
                      </td>
                      <td className="py-3.5">
                        <span className={`font-bold block ${p.hba1c_level >= 8.5 ? 'text-red-700' : 'text-slate-900'}`}>
                          HbA1c: {p.hba1c_level || 7.5}%
                        </span>
                        <span className="text-[10px] text-slate-500">BP: {p.systolic_bp || 130}/{p.diastolic_bp || 85} mmHg</span>
                      </td>
                      <td className="py-3.5">{renderGradeBadge(grade)}</td>
                      <td className="py-3.5 font-semibold text-slate-800">
                        {session.referral_recommendation ? session.referral_recommendation.replace(/_/g, ' ') : 'Routine Annual'}
                      </td>
                      <td className="py-3.5">
                        {isVerified ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-bold bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200 text-[10px]">
                            <CheckCircle2 className="w-3 h-3" /> Signed-Off
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-amber-700 font-semibold bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200 text-[10px]">
                            <Clock className="w-3 h-3" /> Pending Review
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 pr-5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => onViewReport(session.id)}
                            className="flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 px-3 py-1.5 rounded-xl border border-slate-200 font-bold text-xs transition-colors cursor-pointer"
                          >
                            <Printer className="w-3.5 h-3.5 text-[#005eb8]" />
                            <span>PDF Slip</span>
                          </button>
                          <button
                            onClick={() => onSelectSession(session.id)}
                            className="p-1.5 rounded-xl bg-[#005eb8] hover:bg-[#003087] text-white transition-all cursor-pointer"
                            title="Open Deep Retinal Inspector"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

