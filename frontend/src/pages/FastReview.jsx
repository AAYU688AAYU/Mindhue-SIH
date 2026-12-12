import React, { useState, useEffect } from 'react';
import { getMediaUrl } from '../api';
import {
  Eye, Clock, CheckCircle2, AlertTriangle, ShieldCheck, Layers,
  ZoomIn, ZoomOut, ArrowLeft, Sparkles, Printer, Sliders, RotateCcw
} from 'lucide-react';
import confetti from 'canvas-confetti';

const GRADE_TEMPLATES = {
  0: { notes: 'Normal retinal vasculature and clear macula. Follow annual routine screening.', plan: 'Maintain strict glycemic and blood pressure targets. Routine 12-month recall.' },
  1: { notes: 'Mild NPDR with isolated microaneurysms. No macular edema or urgent proliferative signs.', plan: 'Intensify metabolic control. Early 6-month fundus screening recall.' },
  2: { notes: 'Moderate NPDR with hard exudates and microaneurysms. Macula monitored for DME progression.', plan: 'Referral to district retina clinic for OCT scan. 3-month follow-up.' },
  3: { notes: 'Severe NPDR meeting ICDR 4-2-1 criteria. Quadrant hemorrhages and venous beading noted.', plan: 'Urgent tele-retina consultation for anti-VEGF / PRP evaluation within 30 days.' },
  4: { notes: 'EMERGENCY: High-risk Proliferative Diabetic Retinopathy with neovascularization.', plan: 'EMERGENCY: Immediate vitreoretinal surgical / laser intervention within 48-72 hours.' }
};

function SignOffForm({ ai, sessionId, reviewSeconds, onStopTimer, onValidate }) {
  const initialGrade = ai?.icdr_grade ?? 0;
  const initialTemplate = GRADE_TEMPLATES[initialGrade] || GRADE_TEMPLATES[0];

  const [confirmedGrade, setConfirmedGrade] = useState(initialGrade);
  const [doctorName, setDoctorName] = useState('Dr. Ananya Sharma, MD, DNB (Retina)');
  const [clinicalNotes] = useState(initialTemplate.notes);
  const [treatmentPlan, setTreatmentPlan] = useState(initialTemplate.plan);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const applyTemplate = (gradeNum) => {
    setConfirmedGrade(gradeNum);
    if (GRADE_TEMPLATES[gradeNum]) setTreatmentPlan(GRADE_TEMPLATES[gradeNum].plan);
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    onStopTimer();
    try {
      await onValidate(sessionId, {
        ophthalmologist_name: doctorName,
        confirmed_icdr_grade: confirmedGrade,
        clinical_notes: clinicalNotes,
        treatment_plan: treatmentPlan,
        validation_duration_seconds: reviewSeconds
      });
      confetti({ particleCount: 90, spread: 75, origin: { y: 0.6 } });
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-white/95 backdrop-blur-xl p-5 rounded-3xl border border-blue-200/90 shadow-xs space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-[#005eb8]" />
          <h3 className="font-black text-slate-900 text-sm">Ophthalmologist Clinical Sign-Off</h3>
        </div>
        <input
          type="text"
          value={doctorName}
          onChange={(e) => setDoctorName(e.target.value)}
          className="text-xs text-slate-800 font-bold bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-200 focus:outline-none focus:border-[#005eb8]"
        />
      </div>

      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="text-xs font-black text-slate-700 block">Confirm / Override ICDR Severity Level:</label>
          <span className="text-[10px] text-slate-400 font-medium">WHO GDRIS 5-Grade</span>
        </div>
        <div className="grid grid-cols-5 gap-1.5">
          {['0: Normal', '1: Mild', '2: Mod', '3: Sev', '4: PDR'].map((label, grade) => (
            <button
              key={grade}
              type="button"
              onClick={() => applyTemplate(grade)}
              className={`py-2 px-1 rounded-xl text-xs font-black transition-all border cursor-pointer ${
                confirmedGrade === grade ? 'bg-[#005eb8] text-white border-[#005eb8] shadow-md' : 'bg-slate-100/90 text-slate-700 border-slate-200 hover:bg-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-black text-slate-700 block">Clinical Directives & Treatment Plan:</label>
        <textarea
          value={treatmentPlan}
          onChange={(e) => setTreatmentPlan(e.target.value)}
          rows={2}
          className="w-full bg-slate-50/80 text-xs text-slate-900 p-3 rounded-2xl border border-slate-200 focus:outline-none focus:border-[#005eb8] font-medium"
        />
      </div>

      <button
        onClick={handleSubmit}
        disabled={isSubmitting}
        className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-[#005eb8] to-[#004fa3] text-white font-black text-xs py-3.5 px-4 rounded-2xl shadow-lg cursor-pointer disabled:opacity-50"
      >
        <CheckCircle2 className="w-4 h-4" />
        <span>{isSubmitting ? 'Recording Validation...' : '1-Click Clinical Sign-Off & Generate Tele-Referral'}</span>
      </button>
    </div>
  );
}

export default function FastReview({ session, onBack, onValidate, onViewReport }) {
  const [selectedEye, setSelectedEye] = useState('OD');
  const [activeOverlays, setActiveOverlays] = useState({ enhanced: false, gradcam: true, vessels: false, microaneurysms: true, exudates: true, hemorrhages: true });
  const [heatmapOpacity, setHeatmapOpacity] = useState(0.65);
  const [zoomLevel, setZoomLevel] = useState(1.0);
  const [panPos, setPanPos] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [reviewSeconds, setReviewSeconds] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(true);

  const images = session?.images || [];
  const currentImage = images.find(img => img.eye === selectedEye) || images[0];
  const ai = currentImage?.ai_analysis;
  const patient = session?.patient || {};

  useEffect(() => {
    if (!isTimerRunning) return;
    const interval = setInterval(() => setReviewSeconds(prev => prev + 1), 1000);
    return () => clearInterval(interval);
  }, [isTimerRunning]);

  const timerInfo = reviewSeconds <= 20
    ? { badge: 'bg-emerald-50 text-emerald-800 border-emerald-300', ring: 'text-emerald-600', label: 'Optimal (<20s)' }
    : reviewSeconds <= 30
      ? { badge: 'bg-amber-50 text-amber-800 border-amber-300', ring: 'text-amber-600', label: 'Target Limit' }
      : { badge: 'bg-rose-50 text-rose-800 border-rose-300 font-extrabold', ring: 'text-rose-600', label: 'Exceeded 30s' };

  const overlays = [
    { id: 'gradcam', label: 'Grad-CAM Attention', activeClass: 'bg-blue-100 text-[#005eb8] border-blue-300' },
    { id: 'vessels', label: 'Vessel Arcade', activeClass: 'bg-emerald-100 text-emerald-800 border-emerald-300' },
    { id: 'microaneurysms', label: 'Microaneurysms', activeClass: 'bg-fuchsia-100 text-fuchsia-800 border-fuchsia-300' },
    { id: 'exudates', label: 'Hard Exudates', activeClass: 'bg-amber-100 text-amber-800 border-amber-300' },
    { id: 'hemorrhages', label: 'Hemorrhages', activeClass: 'bg-red-100 text-red-800 border-red-300 font-extrabold' },
    { id: 'enhanced', label: 'CLAHE Mode', activeClass: 'bg-cyan-100 text-cyan-800 border-cyan-300' }
  ];

  return (
    <div className="space-y-4 max-w-7xl mx-auto pb-8">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white/95 p-4 sm:p-5 rounded-3xl border border-slate-200/90 shadow-xs">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="p-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 cursor-pointer">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-black text-slate-900 tracking-tight">{patient.full_name || 'Patient'}</h2>
              <span className="font-mono text-xs font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-lg border border-slate-200">{patient.mrn}</span>
              <span className="text-xs font-extrabold text-[#005eb8] px-2.5 py-0.5 rounded-full bg-blue-50 border border-blue-200">
                {patient.age}y &bull; {patient.gender} &bull; HbA1c: {patient.hba1c_level}%
              </span>
            </div>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Screening Code: <strong className="font-mono text-slate-700">{session?.session_code}</strong> &bull; Center: {session?.district_center?.name || 'Primary Eye Clinic'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center bg-slate-100/90 p-1 rounded-2xl border border-slate-200">
            {['OD', 'OS'].map(eye => (
              <button key={eye} onClick={() => setSelectedEye(eye)} className={`px-3 py-1.5 rounded-xl text-xs font-black cursor-pointer ${selectedEye === eye ? 'bg-[#005eb8] text-white shadow-md' : 'text-slate-600'}`}>
                {eye === 'OD' ? 'OD (Right Eye)' : 'OS (Left Eye)'}
              </button>
            ))}
          </div>

          <div className={`flex items-center gap-2 px-3 py-1.5 rounded-2xl border font-mono text-xs ${timerInfo.badge}`}>
            <Clock className={`w-4 h-4 ${timerInfo.ring} shrink-0`} />
            <div className="text-right leading-none">
              <div className="flex items-baseline gap-1"><span className="font-black text-sm">{reviewSeconds}s</span><span className="text-[10px] opacity-70">/ 30s</span></div>
              <span className="text-[9px] uppercase font-bold opacity-80">{timerInfo.label}</span>
            </div>
          </div>

          <button onClick={() => onViewReport && onViewReport(session?.id)} className="flex items-center gap-1.5 bg-white hover:bg-slate-50 text-slate-800 text-xs font-black px-3.5 py-2 rounded-2xl border border-slate-300 cursor-pointer">
            <Printer className="w-4 h-4 text-[#005eb8]" /><span>WHO Report Slip</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-7 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-white/95 p-3 rounded-2xl border border-slate-200/90 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-slate-700 font-black mr-1 flex items-center gap-1.5"><Layers className="w-4 h-4 text-[#005eb8]" /> Overlays:</span>
              {overlays.map(l => (
                <button key={l.id} onClick={() => setActiveOverlays(p => ({ ...p, [l.id]: !p[l.id] }))} className={`px-2.5 py-1 rounded-xl text-[11px] font-extrabold border cursor-pointer ${activeOverlays[l.id] ? l.activeClass : 'bg-slate-100/80 text-slate-500 border-slate-200'}`}>
                  {l.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
              <button onClick={() => setZoomLevel(p => Math.max(0.8, p - 0.2))} className="p-1.5 text-slate-600 rounded-lg hover:bg-white"><ZoomOut className="w-3.5 h-3.5" /></button>
              <span className="text-[10px] font-mono font-black text-slate-700 w-9 text-center">{Math.round(zoomLevel * 100)}%</span>
              <button onClick={() => setZoomLevel(p => Math.min(3.0, p + 0.2))} className="p-1.5 text-slate-600 rounded-lg hover:bg-white"><ZoomIn className="w-3.5 h-3.5" /></button>
              <button onClick={() => { setZoomLevel(1.0); setPanPos({ x: 0, y: 0 }); }} className="p-1.5 text-slate-600 ml-1 border-l border-slate-300 pl-2 rounded-lg hover:bg-white"><RotateCcw className="w-3.5 h-3.5" /></button>
            </div>
          </div>

          <div
            className="relative h-[530px] bg-[#070b14] rounded-3xl border border-slate-800 overflow-hidden flex items-center justify-center cursor-grab active:cursor-grabbing select-none shadow-2xl"
            onMouseDown={(e) => { setIsDragging(true); setDragStart({ x: e.clientX - panPos.x, y: e.clientY - panPos.y }); }}
            onMouseMove={(e) => isDragging && setPanPos({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y })}
            onMouseUp={() => setIsDragging(false)}
            onMouseLeave={() => setIsDragging(false)}
          >
            {currentImage ? (
              <div className="relative transition-transform duration-75 origin-center" style={{ transform: `translate(${panPos.x}px, ${panPos.y}px) scale(${zoomLevel})` }}>
                <img
                  src={getMediaUrl(activeOverlays.enhanced && (currentImage.enhanced_image_url || currentImage.enhanced_image) ? (currentImage.enhanced_image_url || currentImage.enhanced_image) : (currentImage.raw_image_url || currentImage.raw_image))}
                  alt="Retinal Fundus"
                  className="w-[470px] h-[470px] object-cover rounded-full shadow-2xl ring-4 ring-slate-800/90"
                  draggable={false}
                />
                {activeOverlays.vessels && ai?.vessel_map_image && (
                  <img src={getMediaUrl(ai.vessel_map_image)} alt="Vessel Map" className="absolute inset-0 w-[470px] h-[470px] object-cover rounded-full pointer-events-none mix-blend-screen opacity-70" draggable={false} />
                )}
                {(activeOverlays.microaneurysms || activeOverlays.exudates || activeOverlays.hemorrhages) && ai?.lesions_map_image && (
                  <img src={getMediaUrl(ai.lesions_map_image)} alt="Lesions Overlay" className="absolute inset-0 w-[470px] h-[470px] object-cover rounded-full pointer-events-none opacity-85" draggable={false} />
                )}
                {activeOverlays.gradcam && ai?.gradcam_heatmap_image && (
                  <img src={getMediaUrl(ai.gradcam_heatmap_image)} alt="Grad-CAM Heatmap" className="absolute inset-0 w-[470px] h-[470px] object-cover rounded-full pointer-events-none mix-blend-screen" style={{ opacity: heatmapOpacity }} draggable={false} />
                )}
              </div>
            ) : (
              <div className="text-center text-slate-500"><Eye className="w-12 h-12 mx-auto mb-2 opacity-40" /><p className="font-semibold text-sm">No retinal fundus capture loaded for {selectedEye}</p></div>
            )}

            {currentImage && (
              <div className="absolute top-4 left-4 bg-slate-900/85 p-3.5 rounded-2xl border border-white/10 text-xs space-y-1 text-white">
                <div className="flex justify-between gap-4 font-black"><span className="text-slate-400">IQA Score:</span><span className="text-emerald-400 font-mono">{currentImage.iqa_overall_score || 92}%</span></div>
                <div className="flex justify-between gap-4 text-[10px]"><span className="text-slate-400">Sharpness:</span><span>{currentImage.iqa_focus_score || 94}%</span></div>
                <div className="flex justify-between gap-4 text-[10px]"><span className="text-slate-400">Illumination:</span><span>{currentImage.iqa_illumination_score || 91}%</span></div>
              </div>
            )}

            {activeOverlays.gradcam && (
              <div className="absolute bottom-4 left-4 bg-slate-900/85 px-4 py-2.5 rounded-2xl border border-white/10 text-xs flex items-center gap-3 text-white">
                <Sliders className="w-3.5 h-3.5 text-blue-400" />
                <span className="text-slate-300 text-[11px] font-semibold">Grad-CAM Alpha:</span>
                <input type="range" min="0.1" max="1.0" step="0.05" value={heatmapOpacity} onChange={(e) => setHeatmapOpacity(parseFloat(e.target.value))} className="w-24 accent-[#005eb8] cursor-pointer" />
                <span className="font-mono text-blue-400 font-bold text-[11px]">{Math.round(heatmapOpacity * 100)}%</span>
              </div>
            )}
          </div>
        </div>

        <div className="xl:col-span-5 flex flex-col gap-4">
          <div className="bg-white/95 p-5 rounded-3xl border border-slate-200/90 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2"><Sparkles className="w-4 h-4 text-[#005eb8]" /><h3 className="font-black text-slate-900 text-xs uppercase tracking-wider">Automated Clinical AI Biomarkers</h3></div>
              <span className="text-xs font-black px-2.5 py-0.5 rounded-full bg-blue-50 text-[#005eb8] border border-blue-200">Confidence: {Math.round((ai?.referable_confidence || 0.94) * 100)}%</span>
            </div>

            <div className={`p-4 rounded-2xl border flex items-start gap-3.5 ${(ai?.icdr_grade || 0) >= 3 ? 'bg-red-50/80 border-red-300 text-red-950' : (ai?.icdr_grade || 0) >= 2 ? 'bg-amber-50/80 border-amber-300 text-amber-950' : 'bg-emerald-50/80 border-emerald-300 text-emerald-950'}`}>
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
              <div>
                <h4 className="font-black text-base tracking-tight">{ai?.icdr_grade_name || 'Grade 0: Normal'}</h4>
                <p className="text-xs mt-1 leading-relaxed font-medium">{ai?.clinical_explanation || 'No diabetic retinopathy detected.'}</p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-xs">
              {[
                { k: 'Microaneurysms', v: ai?.microaneurysms_count || 0, sub: 'Sub-pixel Hessian', cls: 'text-fuchsia-700' },
                { k: 'Hard Exudates', v: ai?.hard_exudates_count || 0, sub: `DME: ${ai?.macular_edema_risk || 'None'}`, cls: 'text-amber-700' },
                { k: 'Hemorrhages', v: ai?.hemorrhages_count || 0, sub: ai?.quadrant_4_2_1_rule_met ? '4-2-1 Met' : 'Isolated', cls: 'text-rose-700' }
              ].map(m => (
                <div key={m.k} className="p-3 rounded-2xl bg-slate-50/80 border border-slate-200">
                  <span className="text-slate-500 block text-[10px] font-bold uppercase">{m.k}</span>
                  <span className={`font-black text-lg ${m.cls}`}>{m.v}</span>
                  <span className="text-[10px] text-slate-400 block font-medium">{m.sub}</span>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between text-xs p-3.5 rounded-2xl bg-slate-50/70 border border-slate-200">
              <div className="flex items-center gap-2">
                <span className="text-slate-600 font-bold">Cup-to-Disc (CDR):</span>
                <span className="font-mono font-black text-slate-900">{ai?.optic_cup_disc_ratio || 0.35}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-slate-600 font-bold">Neovascularization:</span>
                <span className={`font-black ${ai?.neovascularization_detected ? 'text-rose-700' : 'text-emerald-700'}`}>{ai?.neovascularization_detected ? 'Detected (PDR)' : 'Absent'}</span>
              </div>
            </div>
          </div>

          <SignOffForm
            key={currentImage?.id || 'none'}
            ai={ai}
            sessionId={session?.id}
            reviewSeconds={reviewSeconds}
            onStopTimer={() => setIsTimerRunning(false)}
            onValidate={onValidate}
          />
        </div>
      </div>
    </div>
  );
}
