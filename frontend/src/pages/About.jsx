import React from 'react';
import { Globe2, ShieldCheck, Award, CheckCircle2, Layers, Cpu, HeartPulse } from 'lucide-react';

export default function About() {
  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-10 text-slate-800">
      <div className="relative overflow-hidden bg-gradient-to-br from-[#002266] via-[#003087] to-[#005eb8] text-white p-8 sm:p-10 rounded-3xl shadow-xl space-y-6">
        <div className="flex flex-wrap items-center gap-2 relative z-10">
          <span className="text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-full bg-white/15 text-white border border-white/20">
            Smart India Hackathon (SIH) Edition
          </span>
          <span className="text-xs text-sky-200 font-bold flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            WHO Global Eye Health 2030 Aligned
          </span>
        </div>

        <div className="space-y-3 relative z-10 max-w-3xl">
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-white leading-tight">
            MindHue: AI-Assisted Clinical Tele-Ophthalmology Workstation
          </h1>
          <p className="text-sm text-blue-100 leading-relaxed font-normal">
            India has over <strong className="text-white font-black">77 million diabetic adults</strong> &mdash; the second highest globally. Diabetic Retinopathy affects ~18% of this population and is a leading cause of preventable blindness. With only <strong className="text-white font-black">~1 ophthalmologist per 100,000 rural population</strong>, mass manual screening is impossible without explainable, multi-tenant AI.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 relative z-10">
          {[
            { k: 'Target Population', v: '77 Million+', s: 'Diabetic adults', c: 'text-white' },
            { k: 'Specialist Gap', v: '1 : 100,000', s: 'Rural doctor ratio', c: 'text-amber-300' },
            { k: 'Review Latency', v: '< 30 Sec', s: 'Per patient sign-off', c: 'text-emerald-300' },
            { k: 'ROC-AUC Score', v: '0.962', s: 'κ = 0.892 Kappa', c: 'text-white' }
          ].map(m => (
            <div key={m.k} className="p-3.5 rounded-2xl bg-white/10 border border-white/15">
              <span className="text-[10px] text-blue-200 uppercase font-black tracking-wider block">{m.k}</span>
              <span className={`text-xl font-black ${m.c}`}>{m.v}</span>
              <span className="text-[10px] text-sky-200 block">{m.s}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white/95 backdrop-blur-xl p-7 rounded-3xl border border-slate-200/90 shadow-xs space-y-5">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-2xl bg-blue-50 text-[#005eb8] border border-blue-100">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-black text-slate-900 tracking-tight">Dual Core Implementation Architecture</h2>
            <p className="text-xs text-slate-500 font-medium">
              Bridging rural Primary Health Centres with centralized tertiary eye care networks
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
          <div className="p-5 rounded-3xl bg-slate-50/80 border border-slate-200/90 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-black text-[#005eb8] text-sm flex items-center gap-1.5">
                <HeartPulse className="w-4 h-4 text-[#005eb8]" />
                <span>Flow A: Clinical Tele-Screening</span>
              </span>
              <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-blue-100 text-[#005eb8] border border-blue-200">
                Field Deployment
              </span>
            </div>
            <ul className="space-y-2 text-slate-700">
              <li className="flex items-start gap-2.5"><CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" /><span><strong>Multi-Tenant Node Auth:</strong> Hospital ID or Email/Gmail login with 2-step OTP recovery.</span></li>
              <li className="flex items-start gap-2.5"><CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" /><span><strong>Real-Time IQA Engine:</strong> Automated Tenengrad focus score, dynamic illumination, and 45&deg; mask verification.</span></li>
              <li className="flex items-start gap-2.5"><CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" /><span><strong>30-Second Fast-Review Workstation:</strong> Multi-layer toggle, Grad-CAM attention, and 1-click sign-off.</span></li>
              <li className="flex items-start gap-2.5"><CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" /><span><strong>Bilingual Clinical Slip:</strong> English + Hindi referral summary with verification QR code.</span></li>
            </ul>
          </div>

          <div className="p-5 rounded-3xl bg-slate-50/80 border border-slate-200/90 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-black text-purple-700 text-sm flex items-center gap-1.5">
                <Cpu className="w-4 h-4 text-purple-700" />
                <span>Flow B: Clinical AI Pipeline</span>
              </span>
              <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-700 border border-purple-200">
                37k+ Image Benchmarks
              </span>
            </div>
            <ul className="space-y-2 text-slate-700">
              <li className="flex items-start gap-2.5"><CheckCircle2 className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" /><span>Calibrated on 2.7k+ &amp; 35.1k+ multi-center diabetic retinopathy fundus captures.</span></li>
              <li className="flex items-start gap-2.5"><CheckCircle2 className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" /><span>EfficientNetV2-S multi-task backbone fused with sub-pixel lesion detectors.</span></li>
              <li className="flex items-start gap-2.5"><CheckCircle2 className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" /><span>Automated MinIO disorder-partitioned archival across ICDR grades 0–4.</span></li>
              <li className="flex items-start gap-2.5"><CheckCircle2 className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" /><span>Edge TPU optimization for offline rural screening.</span></li>
            </ul>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
        {[
          { title: 'WHO-GDRIS Protocol', desc: 'Strict adherence to Global Diabetic Retinopathy Screening standards and ICDR 5-grade staging.', icon: Globe2, cls: 'bg-blue-50 text-[#005eb8]' },
          { title: 'ABDM & Ayushman Bharat', desc: 'Interoperable 14-digit ABHA ID integration and tele-referral dispatch compliant with PM-JAY.', icon: ShieldCheck, cls: 'bg-emerald-50 text-emerald-600' },
          { title: 'Explainable Clinical AI', desc: 'Grad-CAM spatial heatmap attribution eliminates black-box concerns for consulting retina specialists.', icon: Award, cls: 'bg-purple-50 text-purple-600' }
        ].map(card => {
          const Icon = card.icon;
          return (
            <div key={card.title} className="bg-white/95 p-5 rounded-3xl border border-slate-200/90 shadow-xs space-y-2">
              <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${card.cls}`}>
                <Icon className="w-5 h-5" />
              </div>
              <h3 className="font-black text-slate-900 text-sm">{card.title}</h3>
              <p className="text-slate-500 leading-relaxed font-medium">{card.desc}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

