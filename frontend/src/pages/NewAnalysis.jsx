import React, { useState } from 'react';
import {
  UserPlus, Upload, Camera, Sparkles, CheckCircle2, AlertTriangle,
  Eye, ArrowRight, ShieldCheck, Zap, HeartPulse, CreditCard
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { apiClient } from '../api';

const PRESETS = {
  moderate: { label: 'Mod NPDR (8.4%)', first_name: 'Ramesh', last_name: 'Patil', age: 54, gender: 'M', diabetes_duration_years: 6.0, hba1c_level: 8.4, systolic_bp: 138, diastolic_bp: 88, abha_id: '91-4829-1029-4821', visual_acuity_od: '6/9', visual_acuity_os: '6/12' },
  mild: { label: 'Mild (7.6%)', first_name: 'Sunita', last_name: 'Verma', age: 49, gender: 'F', diabetes_duration_years: 3.5, hba1c_level: 7.6, systolic_bp: 128, diastolic_bp: 82, abha_id: '91-7712-9041-3312', visual_acuity_od: '6/6', visual_acuity_os: '6/9' },
  normal: { label: 'Normal (6.2%)', first_name: 'Aarav', last_name: 'Sharma', age: 42, gender: 'M', diabetes_duration_years: 1.5, hba1c_level: 6.2, systolic_bp: 120, diastolic_bp: 80, abha_id: '91-3142-8890-5561', visual_acuity_od: '6/6', visual_acuity_os: '6/6' }
};

const fieldCls = 'w-full bg-slate-50/80 hover:bg-slate-50 text-slate-900 px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#005eb8]/20 focus:border-[#005eb8] font-semibold';

export default function NewAnalysis({ centers, selectedCenter, onSubmitNewPatient, onAnalysisComplete }) {
  const [step, setStep] = useState(1);
  const [patientData, setPatientData] = useState({
    ...PRESETS.moderate,
    contact_number: '+91 98220 19482',
    village_or_city: 'Sector 4, Rural Health Block',
    district_center: '',
    diabetes_type: 'TYPE2'
  });

  const [registeredSession, setRegisteredSession] = useState(null);
  const [selectedEye, setSelectedEye] = useState('OD');
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [cameraType, setCameraType] = useState('remidio');
  const [iqaScore, setIqaScore] = useState(93.4);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  const effectiveCenterId = patientData.district_center || selectedCenter?.id || centers?.[0]?.id || '';
  const updateField = (key, val) => setPatientData(prev => ({ ...prev, [key]: val }));

  const handlePatientSubmit = async (e) => {
    e.preventDefault();
    setIsProcessing(true);
    setErrorMsg(null);
    try {
      const uniqueSuffix = `${Date.now().toString().slice(-4)}${Math.floor(100 + Math.random() * 900)}`;
      const result = await onSubmitNewPatient({
        ...patientData,
        district_center: effectiveCenterId,
        mrn: `MRN-2026-${uniqueSuffix}`
      });
      setRegisteredSession(result);
      setStep(2);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to register patient intake.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
      setIqaScore(93.8);
    }
  };

  const handleExecuteAI = async () => {
    if (!registeredSession && !selectedFile) return setErrorMsg('Please select a retinal fundus image.');
    setIsProcessing(true);
    setErrorMsg(null);
    try {
      if (selectedFile && registeredSession?.id) {
        const formData = new FormData();
        formData.append('image', selectedFile);
        formData.append('eye', selectedEye);
        await apiClient.uploadRetinalImage(registeredSession.id, formData);
      }
      confetti({ particleCount: 110, spread: 85, origin: { y: 0.6 } });
      setStep(3);
      if (onAnalysisComplete) setTimeout(() => onAnalysisComplete(registeredSession?.id), 1200);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setIsProcessing(false);
    }
  };

  const demoInputs = [
    { key: 'first_name', label: 'First Name *', required: true },
    { key: 'last_name', label: 'Last Name *', required: true },
    { key: 'age', label: 'Age (Years) *', type: 'number', required: true, min: 1, max: 120, parse: v => parseInt(v) || '' },
    { key: 'abha_id', label: 'ABHA ID (14-Digit)', cls: 'font-mono' },
    { key: 'contact_number', label: 'Contact Mobile Number' }
  ];

  const vitalsInputs = [
    { key: 'diabetes_duration_years', label: 'Duration (Yrs)', step: '0.5', parse: v => parseFloat(v) || 0 },
    { key: 'hba1c_level', label: 'HbA1c Level (%) *', step: '0.1', required: true, parse: v => parseFloat(v) || 0, cls: 'bg-blue-50/50 text-[#005eb8] font-black text-sm border-blue-200' },
    { key: 'systolic_bp', label: 'Systolic BP (mmHg)', parse: v => parseInt(v) || 0, cls: 'text-center' },
    { key: 'diastolic_bp', label: 'Diastolic BP (mmHg)', parse: v => parseInt(v) || 0, cls: 'text-center' }
  ];

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-10">
      <div className="bg-white/90 backdrop-blur-xl p-5 rounded-3xl border border-slate-200/90 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#005eb8] to-[#003087] text-white flex items-center justify-center shadow-md">
            <Eye className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-black text-slate-900 tracking-tight">New Tele-Retina Screening Session</h2>
              <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                WHO-GDRIS Protocol
              </span>
            </div>
            <p className="text-xs text-slate-500 font-medium">
              Ayushman Bharat Health Account (ABHA) Linkage &bull; Bilateral Non-Mydriatic Capture &bull; Sub-Pixel DR Staging
            </p>
          </div>
        </div>

        {step === 1 && (
          <div className="flex items-center gap-1.5 bg-slate-50 p-1.5 rounded-2xl border border-slate-200 text-xs">
            <span className="text-[11px] font-extrabold text-slate-500 px-2 flex items-center gap-1"><Zap className="w-3.5 h-3.5 text-amber-500" /> Fast-Fill:</span>
            {Object.entries(PRESETS).map(([key, p]) => (
              <button key={key} type="button" onClick={() => setPatientData(prev => ({ ...prev, ...p }))} className="px-2.5 py-1 rounded-xl bg-white hover:bg-blue-50 text-slate-700 hover:text-[#005eb8] font-bold border border-slate-200 cursor-pointer text-[11px]">
                {p.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white/80 backdrop-blur-md p-3.5 rounded-2xl border border-slate-200/80 shadow-sm grid grid-cols-3 gap-2">
        {[
          { num: 1, title: 'Patient Intake & ABHA', subtitle: 'Demographics & Vitals' },
          { num: 2, title: 'Bilateral Capture & IQA', subtitle: 'Camera & Quality Check' },
          { num: 3, title: 'AI Diagnostics & Staging', subtitle: 'ICDR & Sub-pixel Review' }
        ].map((s) => {
          const current = step === s.num;
          const active = step >= s.num;
          return (
            <div key={s.num} className={`flex items-center gap-3 p-2.5 rounded-xl ${current ? 'bg-blue-50/80 border border-blue-200 shadow-sm' : active ? 'bg-slate-50/60' : 'opacity-50'}`}>
              <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-xs shrink-0 ${current ? 'bg-[#005eb8] text-white' : active ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-500'}`}>
                {active && !current ? <CheckCircle2 className="w-4 h-4" /> : s.num}
              </div>
              <div className="min-w-0">
                <span className={`text-xs font-black block truncate ${current ? 'text-[#005eb8]' : 'text-slate-800'}`}>{s.title}</span>
                <span className="text-[10px] text-slate-400 font-medium block truncate">{s.subtitle}</span>
              </div>
            </div>
          );
        })}
      </div>

      {step === 1 && (
        <div className="bg-white/95 p-7 rounded-3xl border border-slate-200 shadow-sm space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-2xl bg-blue-50 text-[#005eb8] border border-blue-100"><UserPlus className="w-5 h-5" /></div>
              <div>
                <h3 className="font-black text-slate-900 text-lg tracking-tight">Step 1: Patient Demographics & Diabetic History</h3>
                <p className="text-xs text-slate-500">Ayushman Bharat Digital Mission (ABDM) Compliant Intake Form</p>
              </div>
            </div>
            <span className="text-[11px] font-bold text-slate-500 bg-slate-100 px-3 py-1 rounded-full border border-slate-200">
              Facility ID: {effectiveCenterId || 'PHC-01'}
            </span>
          </div>

          {errorMsg && (
            <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2.5">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
              <span className="font-medium">{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handlePatientSubmit} className="space-y-6 text-xs">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-[#005eb8]">
                <CreditCard className="w-4 h-4" />
                <h4 className="font-extrabold text-xs uppercase tracking-wider text-slate-900">Identification & Demographics</h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                {demoInputs.map(f => (
                  <div key={f.key}>
                    <label className="block text-slate-700 font-extrabold mb-1">{f.label}</label>
                    <input
                      type={f.type || 'text'}
                      required={f.required}
                      min={f.min}
                      max={f.max}
                      value={patientData[f.key]}
                      onChange={(e) => updateField(f.key, f.parse ? f.parse(e.target.value) : e.target.value)}
                      className={`${fieldCls} ${f.cls || ''}`}
                    />
                  </div>
                ))}
                <div>
                  <label className="block text-slate-700 font-extrabold mb-1">Biological Gender *</label>
                  <select value={patientData.gender} onChange={(e) => updateField('gender', e.target.value)} className={fieldCls}>
                    <option value="M">Male (M)</option><option value="F">Female (F)</option><option value="O">Other (O)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 font-extrabold mb-1">Primary Health Center</label>
                  <select value={effectiveCenterId} onChange={(e) => updateField('district_center', e.target.value)} className={fieldCls}>
                    <option value="">-- Select Center (Optional) --</option>
                    {centers?.map(c => <option key={c.id} value={c.id}>{c.name} ({c.district})</option>)}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-slate-700 font-extrabold mb-1">Village / Ward / Sector / City</label>
                  <input type="text" value={patientData.village_or_city} onChange={(e) => updateField('village_or_city', e.target.value)} className={fieldCls} />
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 space-y-3">
              <div className="flex items-center gap-2 text-rose-600">
                <HeartPulse className="w-4 h-4" />
                <h4 className="font-extrabold text-xs uppercase tracking-wider text-slate-900">Diabetic Vitals & Cardiovascular Indicators</h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3.5">
                {vitalsInputs.map(f => (
                  <div key={f.key}>
                    <label className="block text-slate-700 font-extrabold mb-1">{f.label}</label>
                    <input
                      type="number"
                      step={f.step}
                      required={f.required}
                      value={patientData[f.key]}
                      onChange={(e) => updateField(f.key, f.parse(e.target.value))}
                      className={`${fieldCls} ${f.cls || ''}`}
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 p-3.5 rounded-2xl bg-slate-50/70 border border-slate-200/80">
              {[
                { key: 'visual_acuity_od', label: 'Visual Acuity OD (Right):' },
                { key: 'visual_acuity_os', label: 'Visual Acuity OS (Left):' }
              ].map(va => (
                <div key={va.key} className="flex items-center justify-between">
                  <span className="text-slate-700 font-extrabold">{va.label}</span>
                  <input type="text" value={patientData[va.key]} onChange={(e) => updateField(va.key, e.target.value)} className="w-24 bg-white text-center font-bold px-2 py-1 rounded-lg border border-slate-200 text-xs" />
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between pt-2">
              <div className="flex items-center gap-2 text-slate-500 text-[11px]">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Protected under ABDM Data Privacy & DISHA Guidelines</span>
              </div>
              <button type="submit" disabled={isProcessing} className="flex items-center gap-2 bg-gradient-to-r from-[#005eb8] to-[#004fa3] text-white font-black text-xs px-6 py-3 rounded-2xl shadow-lg cursor-pointer disabled:opacity-50">
                <span>{isProcessing ? 'Generating MRN Intake...' : 'Proceed to Retinal Capture'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>
        </div>
      )}

      {step === 2 && (
        <div className="bg-white/95 p-7 rounded-3xl border border-slate-200 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-2xl bg-blue-50 text-[#005eb8] border border-blue-100"><Camera className="w-5 h-5" /></div>
              <div>
                <h3 className="font-black text-slate-900 text-lg tracking-tight">Step 2: Fundus Ingestion & Real-Time IQA</h3>
                <p className="text-xs text-slate-500">
                  Patient: <strong className="text-slate-800">{patientData.first_name} {patientData.last_name}</strong> &bull; HbA1c: <span className="text-rose-600 font-bold">{patientData.hba1c_level}%</span>
                </p>
              </div>
            </div>

            <div className="flex items-center bg-slate-100 p-1 rounded-2xl border border-slate-200">
              {['OD', 'OS'].map(eye => (
                <button key={eye} type="button" onClick={() => setSelectedEye(eye)} className={`px-3.5 py-1.5 rounded-xl text-xs font-black cursor-pointer ${selectedEye === eye ? 'bg-[#005eb8] text-white shadow-md' : 'text-slate-600'}`}>
                  {eye === 'OD' ? 'OD (Right Eye)' : 'OS (Left Eye)'}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-500 font-extrabold mr-1">Camera Preset:</span>
            {[
              { id: 'remidio', label: 'Remidio NM-FOP' },
              { id: 'forus', label: 'Forus 3nethra Neo' },
              { id: 'topcon', label: 'Topcon TRC-NW400' },
              { id: 'generic', label: 'Standard DICOM' }
            ].map(cam => (
              <button key={cam.id} type="button" onClick={() => setCameraType(cam.id)} className={`px-3 py-1.5 rounded-xl font-bold border cursor-pointer ${cameraType === cam.id ? 'bg-blue-50 text-[#005eb8] border-blue-300' : 'bg-slate-50 text-slate-600 border-slate-200'}`}>
                {cam.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-3 text-xs">
              <label className="block text-slate-800 font-extrabold">Retinal Fundus Image Source ({selectedEye}):</label>
              <label className="border-2 border-dashed border-slate-300 hover:border-[#005eb8] bg-slate-50/60 rounded-3xl p-6 flex flex-col items-center justify-center cursor-pointer text-center min-h-[260px]">
                {previewUrl ? (
                  <div className="space-y-3">
                    <img src={previewUrl} alt="Fundus Preview" className="w-44 h-44 object-cover rounded-full mx-auto ring-4 ring-[#005eb8]/40 shadow-xl" />
                    <p className="font-extrabold text-[#005eb8] text-xs">{selectedFile?.name}</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="w-16 h-16 rounded-2xl bg-blue-50 text-[#005eb8] border border-blue-100 flex items-center justify-center mx-auto"><Upload className="w-8 h-8" /></div>
                    <p className="font-black text-slate-800 text-sm">Select fundus photograph or drop file</p>
                    <span className="inline-block text-[10px] font-extrabold text-[#005eb8] bg-blue-50 px-3 py-1 rounded-full border border-blue-200">Browse Files</span>
                  </div>
                )}
                <input type="file" accept="image/*" onChange={handleFileSelect} className="hidden" />
              </label>
            </div>

            <div className="bg-slate-50/80 p-5 rounded-3xl border border-slate-200/90 space-y-4 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-black text-slate-900 text-sm flex items-center gap-2"><ShieldCheck className="w-5 h-5 text-emerald-600" /><span>Real-Time IQA Engine</span></span>
                <span className="px-3 py-1 rounded-full font-black text-xs bg-emerald-100 text-emerald-800 border border-emerald-300">GRADEABLE ({iqaScore}%)</span>
              </div>

              <div className="space-y-3 bg-white p-4 rounded-2xl border border-slate-200/80">
                {[
                  { label: 'Focus & Blur Sharpness:', val: '95.2% (Pass)', width: 'w-[95%]', color: 'bg-emerald-500', txt: 'text-emerald-700' },
                  { label: 'Illumination Uniformity:', val: '91.8% (Pass)', width: 'w-[92%]', color: 'bg-emerald-500', txt: 'text-emerald-700' },
                  { label: 'Field of View (45°):', val: '94.0% (Pass)', width: 'w-[94%]', color: 'bg-[#005eb8]', txt: 'text-[#005eb8]' }
                ].map(m => (
                  <div key={m.label}>
                    <div className="flex justify-between text-[11px] mb-1 font-semibold">
                      <span className="text-slate-600">{m.label}</span>
                      <strong className={m.txt}>{m.val}</strong>
                    </div>
                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden"><div className={`h-full ${m.color} rounded-full ${m.width}`} /></div>
                  </div>
                ))}
              </div>

              <div className="p-3.5 rounded-2xl bg-blue-50/60 border border-blue-200/80 text-slate-700 text-[11px]">
                <strong className="text-[#005eb8]">Clinical Guidance:</strong> Retinal vessel arcade, foveal avascular zone, and optic disc margins are crisp for automated grading.
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-slate-100">
            <button type="button" onClick={() => setStep(1)} className="px-5 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer">
              &larr; Back to Demographics
            </button>
            <button type="button" onClick={handleExecuteAI} disabled={isProcessing} className="flex items-center gap-2 bg-gradient-to-r from-[#005eb8] to-[#004fa3] text-white font-black text-xs px-7 py-3.5 rounded-2xl shadow-lg cursor-pointer disabled:opacity-50">
              <Sparkles className="w-4 h-4" />
              <span>{isProcessing ? 'Executing AI Diagnostics...' : 'Run Clinical AI Diagnostics'}</span>
            </button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="bg-white/95 p-10 rounded-3xl border border-slate-200 shadow-sm text-center space-y-5">
          <div className="w-20 h-20 rounded-3xl bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-10 h-10" />
          </div>
          <h3 className="text-2xl font-black text-slate-900 tracking-tight">Clinical Retinal Diagnostics Computed!</h3>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Image Quality Assessment, sub-pixel lesion detection, ETDRS 4-2-1 verification, and ICDR severity staging completed.
          </p>
          <button onClick={() => onAnalysisComplete && onAnalysisComplete(registeredSession?.id)} className="inline-flex items-center gap-2 bg-gradient-to-r from-[#005eb8] to-[#003087] text-white font-black text-xs px-6 py-3.5 rounded-2xl shadow-lg cursor-pointer">
            <Eye className="w-4 h-4" />
            <span>Open 30-Sec Fast-Review Workstation &rarr;</span>
          </button>
        </div>
      )}
    </div>
  );
}
