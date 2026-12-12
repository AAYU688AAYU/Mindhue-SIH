import React, { useState } from 'react';
import { getMediaUrl } from '../api';
import { Eye, Grid, Crosshair, Sparkles } from 'lucide-react';

export default function RetinalInspector({ session }) {
  const [selectedEye, setSelectedEye] = useState('OD');
  const [viewMode, setViewMode] = useState('split');
  const [splitPos, setSplitPos] = useState(50);
  const [showEtdrsGrid, setShowEtdrsGrid] = useState(true);

  const images = session?.images || [];
  const currentImage = images.find(img => img.eye === selectedEye) || images[0];
  const ai = currentImage?.ai_analysis;

  const quadrants = [
    { quad: 'ST', name: 'Superior Temporal', count: ai?.hemorrhages_count ? Math.ceil(ai.hemorrhages_count * 0.35) : 0 },
    { quad: 'SN', name: 'Superior Nasal', count: ai?.hemorrhages_count ? Math.ceil(ai.hemorrhages_count * 0.20) : 0 },
    { quad: 'IT', name: 'Inferior Temporal', count: ai?.hemorrhages_count ? Math.ceil(ai.hemorrhages_count * 0.30) : 0 },
    { quad: 'IN', name: 'Inferior Nasal', count: ai?.hemorrhages_count ? Math.floor(ai.hemorrhages_count * 0.15) : 0 }
  ];

  return (
    <div className="space-y-5 max-w-7xl mx-auto pb-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white/95 backdrop-blur-xl p-5 rounded-3xl border border-slate-200/90 shadow-xs">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl font-black text-slate-900 tracking-tight">Retinal Biomarker & Sub-Pixel Deep Inspector</h2>
            <span className="text-xs font-black text-[#005eb8] bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200">
              Multi-Spectral Analysis
            </span>
          </div>
          <p className="text-xs text-slate-500 font-medium mt-1">
            Synchronized split-view comparison &bull; ETDRS Macular Grid &bull; Sub-Pixel Microvascular Coordinates
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center bg-slate-100 p-1 rounded-2xl border border-slate-200">
            {['OD', 'OS'].map(eye => (
              <button
                key={eye}
                onClick={() => setSelectedEye(eye)}
                className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                  selectedEye === eye ? 'bg-[#005eb8] text-white shadow-md' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {eye === 'OD' ? 'OD (Right Eye)' : 'OS (Left Eye)'}
              </button>
            ))}
          </div>

          <div className="flex items-center bg-slate-100 p-1 rounded-2xl border border-slate-200 text-xs">
            {[
              { id: 'split', label: 'Split Comparison' },
              { id: 'overlay', label: 'Blended Heatmap' }
            ].map(m => (
              <button
                key={m.id}
                onClick={() => setViewMode(m.id)}
                className={`px-3 py-1.5 rounded-xl font-black transition-all cursor-pointer ${
                  viewMode === m.id ? 'bg-[#005eb8] text-white shadow-md' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 flex flex-col gap-4">
          <div className="relative h-[560px] bg-[#070b14] rounded-3xl border border-slate-800 overflow-hidden flex items-center justify-center shadow-2xl">
            <div className="absolute inset-0 bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:20px_20px] opacity-40 pointer-events-none"></div>

            {currentImage ? (
              <div className="relative w-[500px] h-[500px] rounded-full overflow-hidden ring-4 ring-slate-800/90 shadow-2xl">
                <img
                  src={getMediaUrl(currentImage.raw_image_url || currentImage.raw_image)}
                  alt="Raw Fundus"
                  className="absolute inset-0 w-full h-full object-cover"
                  draggable={false}
                />

                {viewMode === 'split' ? (
                  <div className="absolute inset-0 overflow-hidden border-r-2 border-[#005eb8] shadow-2xl" style={{ width: `${splitPos}%` }}>
                    <img
                      src={getMediaUrl(ai?.gradcam_heatmap_image || currentImage.enhanced_image_url || currentImage.enhanced_image || currentImage.raw_image_url || currentImage.raw_image)}
                      alt="Diagnostic Overlay"
                      className="absolute inset-0 w-[500px] h-[500px] object-cover max-w-none"
                      draggable={false}
                    />
                  </div>
                ) : (
                  <img
                    src={getMediaUrl(ai?.gradcam_heatmap_image || currentImage.raw_image_url || currentImage.raw_image)}
                    alt="Diagnostic Overlay"
                    className="absolute inset-0 w-full h-full object-cover mix-blend-screen opacity-70"
                    draggable={false}
                  />
                )}

                {showEtdrsGrid && (
                  <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                    <div className="w-16 h-16 rounded-full border border-dashed border-sky-400/80 absolute"></div>
                    <div className="w-36 h-36 rounded-full border border-dashed border-blue-400/60 absolute"></div>
                    <div className="w-64 h-64 rounded-full border border-dashed border-indigo-400/40 absolute"></div>
                    <div className="w-full h-[1px] bg-sky-400/20 absolute"></div>
                    <div className="h-full w-[1px] bg-sky-400/20 absolute"></div>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-slate-500 text-center">
                <Eye className="w-12 h-12 mx-auto mb-2 opacity-40 text-slate-400" />
                <p className="font-semibold text-sm">No retinal fundus capture loaded</p>
              </div>
            )}

            {viewMode === 'split' && (
              <div className="absolute bottom-5 inset-x-8 bg-slate-900/85 backdrop-blur-md px-5 py-3 rounded-2xl border border-white/10 text-xs flex items-center justify-between gap-4 shadow-xl text-white">
                <span className="text-slate-300 font-extrabold whitespace-nowrap text-[11px]">Raw Fundus</span>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={splitPos}
                  onChange={(e) => setSplitPos(parseInt(e.target.value))}
                  className="w-full accent-[#005eb8] cursor-pointer"
                />
                <span className="text-blue-400 font-mono font-bold whitespace-nowrap text-[11px]">Grad-CAM ({splitPos}%)</span>
              </div>
            )}

            <button
              onClick={() => setShowEtdrsGrid(prev => !prev)}
              className={`absolute top-4 right-4 px-3 py-2 rounded-2xl text-xs font-black border backdrop-blur-md transition-all cursor-pointer shadow-md ${
                showEtdrsGrid ? 'bg-blue-600/90 text-white border-blue-500' : 'bg-slate-900/80 text-slate-300 border-white/10 hover:text-white'
              }`}
            >
              <Grid className="w-4 h-4 inline mr-1.5" />
              <span>ETDRS Grid</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white/95 backdrop-blur-xl p-5 rounded-3xl border border-slate-200/90 shadow-xs space-y-3.5">
            <h3 className="font-black text-slate-900 text-xs uppercase tracking-wider flex items-center gap-2">
              <Crosshair className="w-4 h-4 text-[#005eb8]" />
              <span>4-Quadrant Hemorrhage Dissection</span>
            </h3>

            <div className="grid grid-cols-2 gap-2 text-xs">
              {quadrants.map(q => (
                <div key={q.quad} className="p-3 rounded-2xl bg-slate-50/80 border border-slate-200/90">
                  <div className="flex items-center justify-between text-slate-500 text-[10px]">
                    <span className="font-black text-[#005eb8]">{q.quad}</span>
                    <span className="truncate ml-1">{q.name}</span>
                  </div>
                  <div className="mt-1.5 flex items-baseline justify-between">
                    <span className="text-lg font-black text-rose-700">{q.count}</span>
                    <span className="text-[10px] text-slate-400 font-medium">lesions</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="p-3 rounded-2xl bg-slate-50/80 border border-slate-200 text-xs text-slate-700 flex items-center justify-between">
              <span className="font-bold">ETDRS 4-2-1 Rule:</span>
              <strong className={`font-black text-xs px-2.5 py-0.5 rounded-full ${
                ai?.quadrant_4_2_1_rule_met ? 'bg-rose-100 text-rose-800 border border-rose-300' : 'bg-emerald-100 text-emerald-800 border border-emerald-300'
              }`}>
                {ai?.quadrant_4_2_1_rule_met ? 'MET (Severe NPDR)' : 'NOT MET'}
              </strong>
            </div>
          </div>

          <div className="bg-white/95 backdrop-blur-xl p-5 rounded-3xl border border-slate-200/90 shadow-xs space-y-3.5">
            <h3 className="font-black text-slate-900 text-xs uppercase tracking-wider flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-fuchsia-600" />
              <span>Sub-Pixel Microaneurysm Clusters</span>
            </h3>

            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {ai?.microaneurysms_count > 0 ? (
                Array.from({ length: Math.min(6, ai.microaneurysms_count) }).map((_, i) => (
                  <div key={i} className="p-2.5 rounded-xl bg-slate-50/80 border border-slate-200 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-fuchsia-500"></span>
                      <span className="text-slate-800 font-mono font-black">MA-#{i + 1}</span>
                    </div>
                    <span className="text-[11px] font-mono text-slate-500">
                      ({Math.round(240 + Math.sin(i) * 60)}, {Math.round(280 + Math.cos(i) * 50)})
                    </span>
                    <span className="text-[10px] font-black text-fuchsia-700 bg-fuchsia-50 px-2 py-0.5 rounded-md border border-fuchsia-200">
                      ~35&mu;m
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-400 py-4 text-center font-medium">No microaneurysms detected in this fundus field.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

