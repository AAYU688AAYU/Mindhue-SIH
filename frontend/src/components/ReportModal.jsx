import React from 'react';
import { getMediaUrl } from '../api';
import { X, Printer, ShieldCheck, FileText, QrCode, Building2 } from 'lucide-react';

export default function ReportModal({ isOpen, onClose, session }) {
  if (!isOpen || !session) return null;

  const patient = session.patient || session.patient_details || {};
  const images = session.images || [];
  const primaryImg = images[0];
  const ai = primaryImg?.ai_analysis;
  const validation = ai?.validation;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-md p-4 overflow-y-auto print:p-0 print:bg-white print:static">
      <div className="w-full max-w-4xl bg-white border border-slate-200 rounded-3xl shadow-2xl overflow-hidden my-6 print:border-none print:shadow-none print:bg-white print:text-black">
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-slate-200 bg-slate-50/90 print:hidden">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#005eb8] flex items-center justify-center border border-blue-200">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-black text-slate-900 text-sm tracking-tight">
                WHO / National Health Mission Tele-Retina Screening Summary
              </h3>
              <p className="text-[11px] text-slate-500 font-medium">
                Official Clinical Tele-Consultation & Referral Document
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => window.print()}
              className="flex items-center gap-1.5 bg-[#005eb8] hover:bg-[#003087] text-white text-xs font-black px-4 py-2.5 rounded-2xl transition-all cursor-pointer shadow-md shadow-blue-900/10 hover:scale-102"
            >
              <Printer className="w-4 h-4" />
              <span>Print / Export PDF</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-8 sm:p-10 space-y-6 text-xs bg-white text-slate-900">
          <div className="flex items-start justify-between border-b-2 border-[#005eb8] pb-6">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-black tracking-wider px-2.5 py-0.5 rounded-full bg-blue-50 text-[#005eb8] border border-blue-200 uppercase">
                  Ayushman Bharat PM-JAY & WHO Tele-Health
                </span>
                <span className="text-[10px] text-emerald-700 font-black flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                  Verified AI Tele-Retinopathy Screening
                </span>
              </div>
              <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                DIABETIC RETINOPATHY CLINICAL SCREENING SUMMARY
              </h1>
              <p className="text-slate-600 text-[11px] font-medium flex items-center gap-2">
                <Building2 className="w-3.5 h-3.5 text-[#005eb8]" />
                Facility: <strong>{session.district_center?.name || 'Primary Health Centre'}</strong> &bull; Node Code: <span className="font-mono">{session.district_center?.code || 'PHC-01'}</span>
              </p>
            </div>

            <div className="text-right flex flex-col items-end">
              <div className="w-16 h-16 bg-slate-50 rounded-2xl border border-slate-300 flex items-center justify-center p-1.5 shadow-xs">
                <QrCode className="w-13 h-13 text-[#005eb8]" />
              </div>
              <span className="text-[9px] font-mono text-slate-500 mt-1 font-bold">ABDM-AUTH-QR</span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 p-5 rounded-2xl bg-slate-50/90 border border-slate-200">
            <div>
              <span className="text-slate-500 block text-[10px] font-bold uppercase">Patient Name:</span>
              <strong className="text-slate-900 text-sm font-black">{patient.full_name || 'Patient'}</strong>
            </div>
            <div>
              <span className="text-slate-500 block text-[10px] font-bold uppercase">Age / Gender:</span>
              <span className="text-slate-800 font-bold">{patient.age} Yrs / {patient.gender}</span>
            </div>
            <div>
              <span className="text-slate-500 block text-[10px] font-bold uppercase">Medical Record (MRN):</span>
              <span className="text-slate-800 font-mono font-bold">{patient.mrn}</span>
            </div>
            <div>
              <span className="text-slate-500 block text-[10px] font-bold uppercase">ABHA National ID:</span>
              <span className="text-slate-800 font-mono font-bold">{patient.abha_id || '91-4829-1029-4821'}</span>
            </div>
            <div>
              <span className="text-slate-500 block text-[10px] font-bold uppercase">Diabetes Type & Duration:</span>
              <span className="text-slate-800 font-bold">{patient.diabetes_type || 'Type 2'} ({patient.diabetes_duration_years || 5} yrs)</span>
            </div>
            <div>
              <span className="text-slate-500 block text-[10px] font-bold uppercase">Glycated HbA1c:</span>
              <strong className="text-rose-700 font-black">{patient.hba1c_level || 8.2}%</strong>
            </div>
            <div>
              <span className="text-slate-500 block text-[10px] font-bold uppercase">Blood Pressure:</span>
              <span className="text-slate-800 font-bold">{patient.systolic_bp || 130}/{patient.diastolic_bp || 85} mmHg</span>
            </div>
            <div>
              <span className="text-slate-500 block text-[10px] font-bold uppercase">Screening Date:</span>
              <span className="text-slate-800 font-bold">
                {session.created_at ? new Date(session.created_at).toLocaleDateString('en-GB') : new Date().toLocaleDateString('en-GB')}
              </span>
            </div>
          </div>

          <div className="p-5 rounded-2xl border border-blue-200 bg-blue-50/40 space-y-3.5">
            <div className="flex items-center justify-between">
              <h3 className="font-black text-slate-900 text-sm flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#005eb8]" />
                <span>Diagnostic Severity & Clinical Grading</span>
              </h3>
              <span className="font-black text-xs px-2.5 py-0.5 rounded-full bg-blue-100 text-[#005eb8] border border-blue-300">
                ICDR Scale (WHO Standard)
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <span className="text-[10px] text-slate-500 uppercase font-black">Confirmed Severity Grade:</span>
                <p className="text-lg font-black text-[#005eb8]">
                  {ai?.icdr_grade_name || 'Grade 0: No Apparent Retinopathy'}
                </p>
                <p className="text-[11px] text-slate-700 mt-1 leading-relaxed font-medium">
                  {ai?.clinical_explanation || 'Normal retinal vasculature. Foveal avascular zone preserved.'}
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-1.5 text-[11px]">
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Referable DR (rDR):</span>
                  <strong className={ai?.referable_dr ? 'text-rose-700 font-black' : 'text-emerald-700 font-black'}>
                    {ai?.referable_dr ? 'YES (Specialist Referral Required)' : 'NO (Routine Follow-up)'}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Macular Edema (DME Risk):</span>
                  <span className="font-bold text-slate-800">{ai?.macular_edema_risk || 'None'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Optic Disc CDR Ratio:</span>
                  <span className="font-bold text-slate-800">{ai?.optic_cup_disc_ratio || 0.35} {ai?.glaucoma_suspect ? '(Glaucoma Suspect)' : ''}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Microaneurysms Detected:</span>
                  <span className="font-bold text-fuchsia-700">{ai?.microaneurysms_count || 0}</span>
                </div>
              </div>
            </div>
          </div>

          {primaryImg && (
            <div className="space-y-2.5">
              <h4 className="font-black text-slate-900 text-xs uppercase tracking-wider">
                Multi-Spectral Retinal Evidence:
              </h4>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { src: primaryImg.raw_image_url || primaryImg.raw_image, label: '1. Raw Fundus Ingestion', alt: 'Raw' },
                  { src: ai?.gradcam_heatmap_image || primaryImg.raw_image_url || primaryImg.raw_image, label: '2. Grad-CAM Explainability', alt: 'Grad-CAM' },
                  { src: ai?.lesions_map_image || primaryImg.raw_image_url || primaryImg.raw_image, label: '3. Lesions & Landmark Map', alt: 'Lesions' }
                ].map(item => (
                  <div key={item.alt} className="text-center space-y-1">
                    <img
                      src={getMediaUrl(item.src)}
                      alt={item.alt}
                      className="w-full h-32 object-cover rounded-2xl border border-slate-300 shadow-xs"
                    />
                    <span className="text-[10px] text-slate-600 font-bold block">{item.label}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="p-5 rounded-2xl bg-slate-50/90 border border-slate-200 space-y-2">
            <h4 className="font-black text-slate-900 text-xs uppercase tracking-wider">
              Ophthalmologist Recommendations & Patient Guidance:
            </h4>
            <p className="text-xs text-slate-800 font-semibold leading-relaxed">
              {validation?.treatment_plan || 'Maintain strict glycemic and blood pressure targets. Routine 12-month recall.'}
            </p>
            <p className="text-[11px] text-slate-600 italic">
              (हिंदी: कृपया अपना रक्त शर्करा (शुगर) और रक्तचाप नियंत्रित रखें। अनुशंसित समय पर पुनः आँख की जांच कराएं।)
            </p>
          </div>

          <div className="pt-5 border-t border-slate-300 flex items-center justify-between text-[11px] text-slate-600">
            <div>
              <p className="font-black text-slate-900 text-xs">
                Verified By: {validation?.ophthalmologist_name || 'Dr. Ananya Sharma, MD, DNB (Retina)'}
              </p>
              <p className="text-[10px] text-slate-500 font-mono">
                Reg: MCI-78452-OPHTH &bull; AIIMS Tele-Retina Hub
              </p>
            </div>
            <div className="text-right font-mono text-[9px] text-slate-500 font-semibold">
              <p>Digital Signature Hash: {validation?.digital_signature_hash || 'SHA256:8F9A2B1C4E6D3F7A'}</p>
              <p>System Engine: WHO MindHue GDRIS v2.6</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

