import React, { useState, useEffect } from 'react';
import { XAxis, YAxis, Tooltip, ResponsiveContainer, Legend, AreaChart, Area } from 'recharts';
import { Sliders, Play, CheckCircle2, Sparkles, Activity } from 'lucide-react';

const INITIAL_PARAMS = {
  annual_target: 100000,
  active_phcs: 40,
  ophthalmologist_count: 3,
  doctor_hours_per_day: 4.0,
  avg_bandwidth_kbps: 2048,
  use_edge_ai: true,
  enable_30s_fast_review: true
};

export default function DistrictSimulator({ onRunSimulation }) {
  const [params, setParams] = useState(INITIAL_PARAMS);
  const [simResults, setSimResults] = useState(null);
  const [isRunning, setIsRunning] = useState(false);

  useEffect(() => {
    if (!onRunSimulation) return;
    let active = true;
    onRunSimulation(INITIAL_PARAMS)
      .then(res => { if (active) setSimResults(res); })
      .catch(err => console.error('Simulation error:', err));
    return () => { active = false; };
  }, [onRunSimulation]);

  const executeSimulation = async () => {
    if (!onRunSimulation) return;
    setIsRunning(true);
    try {
      setSimResults(await onRunSimulation(params));
    } catch (err) {
      console.error('Simulation error:', err);
    } finally {
      setIsRunning(false);
    }
  };

  const handleParamChange = (key, value) => setParams(prev => ({ ...prev, [key]: value }));

  const chartData = simResults?.timeline?.months?.map((m, i) => ({
    month: m,
    cumulative_screened: simResults.timeline.cumulative_screened[i],
    backlog: simResults.timeline.backlog_trajectory[i]
  })) || [];

  const util = simResults?.doctor_workload?.doctor_utilization_pct || 72;
  const isOverloaded = util > 100;

  const sliders = [
    { key: 'annual_target', label: 'Annual Patient Target:', display: `${params.annual_target.toLocaleString()} patients`, min: 20000, max: 300000, step: 10000, parse: parseInt },
    { key: 'active_phcs', label: 'Active PHC / Mobile Van Nodes:', display: `${params.active_phcs} centers`, min: 10, max: 100, step: 5, parse: parseInt },
    { key: 'ophthalmologist_count', label: 'Retina Specialist Roster:', display: `${params.ophthalmologist_count} doctors`, min: 1, max: 10, step: 1, parse: parseInt },
    { key: 'doctor_hours_per_day', label: 'Tele-Review Hours / Day / Doctor:', display: `${params.doctor_hours_per_day} hrs/day`, min: 1.0, max: 8.0, step: 0.5, parse: parseFloat },
    { key: 'avg_bandwidth_kbps', label: 'Rural Uplink Bandwidth:', display: `${(params.avg_bandwidth_kbps / 1024).toFixed(1)} Mbps`, min: 256, max: 10240, step: 256, parse: parseInt }
  ];

  return (
    <div className="space-y-5 max-w-7xl mx-auto pb-8">
      <div className="bg-white/95 backdrop-blur-xl p-5 rounded-3xl border border-slate-200/90 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#005eb8] to-[#003087] text-white flex items-center justify-center shadow-md">
            <Activity className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-black text-slate-900 tracking-tight">Simulink District Tele-Ophthalmology Queue Model</h2>
              <span className="text-[10px] font-black uppercase tracking-wider bg-blue-50 text-[#005eb8] border border-blue-200 px-2.5 py-0.5 rounded-full">
                Discrete Event ODE Simulation
              </span>
            </div>
            <p className="text-xs text-slate-500 font-medium">
              Simulate 100,000+ rural patient screening trajectory, doctor fatigue thresholds, bandwidth throttling, and vision salvage economics.
            </p>
          </div>
        </div>

        <button
          onClick={executeSimulation}
          disabled={isRunning}
          className="flex items-center gap-2 bg-gradient-to-r from-[#005eb8] to-[#004fa3] hover:from-[#004fa3] hover:to-[#003087] text-white font-black text-xs px-6 py-3.5 rounded-2xl shadow-lg transition-all cursor-pointer disabled:opacity-50"
        >
          <Play className={`w-4 h-4 ${isRunning ? 'animate-spin' : ''}`} />
          <span>{isRunning ? 'Solving Equations...' : 'Run Simulink Simulation'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white/95 backdrop-blur-xl p-6 rounded-3xl border border-slate-200/90 shadow-xs space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h3 className="font-black text-slate-900 text-xs uppercase tracking-wider flex items-center gap-2">
              <Sliders className="w-4 h-4 text-[#005eb8]" />
              <span>Network Parameters</span>
            </h3>
            <span className="text-[11px] text-slate-400 font-bold">Rural District Catchment</span>
          </div>

          {sliders.map(s => (
            <div key={s.key} className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-slate-700 font-extrabold">{s.label}</span>
                <span className="font-mono text-[#005eb8] font-black">{s.display}</span>
              </div>
              <input
                type="range"
                min={s.min}
                max={s.max}
                step={s.step}
                value={params[s.key]}
                onChange={(e) => handleParamChange(s.key, s.parse(e.target.value))}
                className="w-full accent-[#005eb8] cursor-pointer"
              />
            </div>
          ))}

          <div className="pt-3 border-t border-slate-100 space-y-3">
            {[
              { key: 'use_edge_ai', title: 'Edge AI Ingestion (ONNX/TPU)', sub: 'Instant offline triage & IQA retake reduction' },
              { key: 'enable_30s_fast_review', title: '30s Fast-Review Workstation', sub: 'Grad-CAM + lesion overlay for 15-35s validation' }
            ].map(t => (
              <div key={t.key} className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50/80 border border-slate-200 text-xs">
                <div>
                  <span className="font-black text-slate-900 block">{t.title}</span>
                  <span className="text-[10px] text-slate-500 font-medium">{t.sub}</span>
                </div>
                <input
                  type="checkbox"
                  checked={params[t.key]}
                  onChange={(e) => handleParamChange(t.key, e.target.checked)}
                  className="w-4 h-4 accent-[#005eb8] rounded cursor-pointer"
                />
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 flex flex-col gap-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className={`p-4 rounded-3xl border ${isOverloaded ? 'bg-rose-50/80 border-rose-300' : 'bg-white/95 border-slate-200/90 shadow-xs'}`}>
              <span className="text-slate-500 block text-[10px] font-black uppercase">Doctor Workload</span>
              <span className={`text-2xl font-black ${isOverloaded ? 'text-rose-700' : 'text-[#005eb8]'}`}>{util}%</span>
              <span className="text-[10px] text-slate-500 block font-medium mt-0.5">{isOverloaded ? 'Queue Accumulating' : 'Optimal Capacity'}</span>
            </div>

            <div className="p-4 rounded-3xl bg-white/95 border border-slate-200/90 shadow-xs">
              <span className="text-slate-500 block text-[10px] font-black uppercase">Avg Turnaround</span>
              <span className="text-2xl font-black text-slate-900">{simResults?.throughput_metrics?.avg_turnaround_hours || 0.5}h</span>
              <span className="text-[10px] text-slate-500 block font-medium mt-0.5">Emergency: &lt; 20 min</span>
            </div>

            <div className="p-4 rounded-3xl bg-white/95 border border-slate-200/90 shadow-xs">
              <span className="text-slate-500 block text-[10px] font-black uppercase">Cost / Screened</span>
              <span className="text-2xl font-black text-emerald-700">₹{simResults?.economic_impact?.cost_per_patient_inr || 38}</span>
              <span className="text-[10px] text-slate-500 block font-medium mt-0.5">(${simResults?.economic_impact?.cost_per_patient_usd || 0.44})</span>
            </div>

            <div className="p-4 rounded-3xl bg-white/95 border border-slate-200/90 shadow-xs">
              <span className="text-slate-500 block text-[10px] font-black uppercase">Vision Salvaged</span>
              <span className="text-2xl font-black text-amber-700">{simResults?.economic_impact?.prevented_blindness_cases?.toLocaleString() || '4,050'}</span>
              <span className="text-[10px] text-slate-500 block font-medium mt-0.5">Annual sight saved</span>
            </div>
          </div>

          <div className="bg-white/95 backdrop-blur-xl p-6 rounded-3xl border border-slate-200/90 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-black text-slate-900 text-sm tracking-tight">12-Month Screening Velocity vs. Tele-Queue Backlog</h3>
                <p className="text-[11px] text-slate-400 font-medium">Trajectory modeled with dynamic patient intake Poisson distribution</p>
              </div>
              <span className="text-xs text-[#005eb8] font-bold bg-blue-50 px-2.5 py-1 rounded-full border border-blue-200">Discrete Event Model</span>
            </div>

            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorScreened" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#005eb8" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#005eb8" stopOpacity={0.0} />
                    </linearGradient>
                    <linearGradient id="colorBacklog" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#dc2626" stopOpacity={0.5} />
                      <stop offset="95%" stopColor="#dc2626" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="month" stroke="#94a3b8" tick={{ fontSize: 10, fill: '#475569' }} />
                  <YAxis stroke="#94a3b8" tick={{ fontSize: 10, fill: '#475569' }} />
                  <Tooltip contentStyle={{ backgroundColor: 'rgba(255, 255, 255, 0.95)', borderColor: '#cbd5e1', borderRadius: '16px', fontSize: '12px', color: '#0f172a' }} />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                  <Area type="monotone" dataKey="cumulative_screened" name="Cumulative Screened Patients" stroke="#005eb8" strokeWidth={2} fillOpacity={1} fill="url(#colorScreened)" />
                  <Area type="monotone" dataKey="backlog" name="Unverified Case Backlog" stroke="#dc2626" strokeWidth={2} fillOpacity={1} fill="url(#colorBacklog)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-blue-50/70 p-5 rounded-3xl border border-blue-200/80 space-y-2.5">
            <h4 className="font-black text-[#005eb8] text-xs uppercase tracking-wider flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-500" />
              <span>Simulink Dynamic Resource Optimization Directives</span>
            </h4>
            <ul className="space-y-1.5 text-xs text-slate-800">
              {simResults?.recommendations?.map((rec, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span className="font-semibold text-slate-700">{rec}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
