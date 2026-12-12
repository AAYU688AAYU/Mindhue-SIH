import React, { useState } from 'react';
import { Sparkles, Zap, Layers, Sliders } from 'lucide-react';
import FastReview from './FastReview';
import RetinalInspector from './RetinalInspector';
import DistrictSimulator from './DistrictSimulator';

export default function Workstation({ session, onBack, onValidate, onViewReport, onRunSimulation }) {
  const [activeSubTab, setActiveSubTab] = useState('fast-review');

  const tabs = [
    { id: 'fast-review', label: '30-Sec Fast Review', icon: Zap, iconCls: 'text-amber-300' },
    { id: 'inspector', label: 'Retinal Inspector', icon: Layers, iconCls: 'text-sky-300' },
    { id: 'district-sim', label: 'District 100k Simulator', icon: Sliders, iconCls: 'text-emerald-300' }
  ];

  return (
    <div className="space-y-5">
      <div className="bg-white/90 backdrop-blur-xl p-4 rounded-3xl border border-slate-200/90 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-purple-600 via-indigo-600 to-blue-600 text-white flex items-center justify-center shadow-md shrink-0">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-extrabold text-slate-900 text-base tracking-tight">MindHue AI Tele-Retina Agent Workstation</h2>
              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200">
                Deep Learning v2.6
              </span>
            </div>
            <p className="text-[11px] text-slate-500 font-medium mt-0.5">
              Multi-task diagnostic intelligence suite: 30-Sec Fast Review, Sub-Pixel Lesion Inspector & 100k District Simulator
            </p>
          </div>
        </div>

        <div className="flex rounded-2xl bg-slate-100/90 p-1 border border-slate-200/80 text-xs font-bold overflow-x-auto">
          {tabs.map(t => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setActiveSubTab(t.id)}
                className={`px-3.5 py-2 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                  activeSubTab === t.id
                    ? 'bg-gradient-to-r from-[#005eb8] to-[#003087] text-white shadow-sm font-extrabold'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${t.iconCls}`} />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        {activeSubTab === 'fast-review' && (
          <FastReview session={session} onBack={onBack} onValidate={onValidate} onViewReport={onViewReport} />
        )}
        {activeSubTab === 'inspector' && <RetinalInspector session={session} />}
        {activeSubTab === 'district-sim' && <DistrictSimulator onRunSimulation={onRunSimulation} />}
      </div>
    </div>
  );
}

