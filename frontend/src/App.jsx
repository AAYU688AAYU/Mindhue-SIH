import React, { useState, useEffect, useCallback, lazy, Suspense } from 'react';
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import ErrorBoundary from './components/ErrorBoundary';
import LoadingSkeleton from './components/LoadingSkeleton';
import { apiClient } from './api';

const Dashboard = lazy(() => import('./pages/Dashboard'));
const NewAnalysis = lazy(() => import('./pages/NewAnalysis'));
const PatientReports = lazy(() => import('./pages/PatientReports'));
const Workstation = lazy(() => import('./pages/Workstation'));
const Specialists = lazy(() => import('./pages/Specialists'));
const Assistant = lazy(() => import('./pages/Assistant'));
const About = lazy(() => import('./pages/About'));

const ReportModal = lazy(() => import('./components/ReportModal'));
const AuthModal = lazy(() => import('./components/AuthModal'));

function readStoredHospital() {
  try {
    const token = localStorage.getItem('mindhue_token');
    const raw = localStorage.getItem('mindhue_hospital');
    return token && raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [centers, setCenters] = useState([]);
  const [selectedCenter, setSelectedCenter] = useState(null);
  const [screenings, setScreenings] = useState([]);
  const [activeSessionId, setActiveSessionId] = useState(null);
  const [activeSessionDetail, setActiveSessionDetail] = useState(null);
  const [analyticsStats, setAnalyticsStats] = useState(null);
  const [isSeeding, setIsSeeding] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [hospital, setHospital] = useState(readStoredHospital);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [reportSession, setReportSession] = useState(null);

  const refreshData = useCallback(async () => {
    try {
      const [centersData, screeningsData, statsData] = await Promise.all([
        apiClient.getCenters(),
        apiClient.getScreenings(),
        apiClient.getAnalyticsOverview()
      ]);

      setCenters(centersData || []);
      if (centersData?.length > 0) setSelectedCenter(centersData[0]);
      setScreenings(screeningsData || []);
      if (screeningsData?.length > 0) setActiveSessionId(prev => prev || screeningsData[0].id);
      setAnalyticsStats(statsData || null);
    } catch (err) {
      console.error('Error loading clinical telemetry:', err);
    } finally {
      setIsInitialLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    if (!readStoredHospital()) {
      apiClient.getHospitalMe()
        .then(res => {
          if (active && res.authenticated && res.hospital) setHospital(res.hospital);
        })
        .catch(() => {});
    }
    Promise.all([
      apiClient.getCenters(),
      apiClient.getScreenings(),
      apiClient.getAnalyticsOverview()
    ])
      .then(([centersData, screeningsData, statsData]) => {
        if (!active) return;
        setCenters(centersData || []);
        if (centersData?.length > 0) setSelectedCenter(centersData[0]);
        setScreenings(screeningsData || []);
        if (screeningsData?.length > 0) setActiveSessionId(screeningsData[0].id);
        setAnalyticsStats(statsData || null);
      })
      .catch(err => console.error('Error loading initial clinical telemetry:', err))
      .finally(() => {
        if (active) setIsInitialLoading(false);
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!activeSessionId) return;
    apiClient.getScreeningDetail(activeSessionId)
      .then(setActiveSessionDetail)
      .catch(err => console.error('Failed to load session details:', err));
  }, [activeSessionId]);

  const handleLoginSuccess = (hospData, token) => {
    setHospital(hospData);
    localStorage.setItem('mindhue_token', token);
    localStorage.setItem('mindhue_hospital', JSON.stringify(hospData));
    refreshData();
  };

  const handleLogoutHospital = () => {
    setHospital(null);
    localStorage.removeItem('mindhue_token');
    localStorage.removeItem('mindhue_hospital');
  };

  const handleSelectSession = (sessionId) => {
    setActiveSessionId(sessionId);
    setActiveTab('ai-agent');
  };

  const handleViewReport = async (sessionId) => {
    try {
      const detail = await apiClient.getScreeningDetail(sessionId);
      setReportSession(detail);
      setIsReportModalOpen(true);
    } catch (err) {
      console.error('Failed to view clinical report:', err);
    }
  };

  const handleCreatePatient = async (patientData) => {
    const centerId = patientData.district_center || selectedCenter?.id || centers?.[0]?.id || null;
    const uniqueSuffix = `${Date.now().toString().slice(-4)}${Math.floor(100 + Math.random() * 900)}`;
    const mrn = patientData.mrn && !patientData.mrn.match(/^MRN-2026-\d{3}$/)
      ? patientData.mrn
      : `MRN-2026-${uniqueSuffix}`;

    const newPatient = await apiClient.createPatient({
      ...patientData,
      mrn,
      district_center: centerId,
      hospital_account: hospital?.id || null
    });

    const newSession = await apiClient.createScreeningSession({
      patient: newPatient.id,
      session_code: `SESS-${newPatient.mrn}`,
      district_center: newPatient.district_center || centerId,
      hospital_account: hospital?.id || null
    });

    setScreenings(await apiClient.getScreenings());
    return newSession;
  };

  const handleValidateSession = async (sessionId, validationData) => {
    const updated = await apiClient.validateSession(sessionId, validationData);
    setActiveSessionDetail(updated);
    const [updatedScreenings, updatedStats] = await Promise.all([
      apiClient.getScreenings(),
      apiClient.getAnalyticsOverview()
    ]);
    setScreenings(updatedScreenings);
    setAnalyticsStats(updatedStats);
  };

  const handleSeedBenchmark = async () => {
    setIsSeeding(true);
    try {
      await apiClient.seedBenchmark();
      await refreshData();
    } catch (err) {
      console.error('Error seeding benchmark dataset:', err);
    } finally {
      setIsSeeding(false);
    }
  };

  const pendingCount = screenings.filter(s => s.status === 'AI_GRADED' || s.status === 'PENDING_AI').length;

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 flex flex-col font-sans selection:bg-[#005eb8] selection:text-white">
      {isInitialLoading && (
        <div className="h-1 w-full bg-blue-100 overflow-hidden fixed top-0 left-0 z-50">
          <div className="h-full bg-gradient-to-r from-[#005eb8] via-[#0ea5e9] to-[#003087] animate-pulse w-full origin-left" />
        </div>
      )}

      <Header
        centers={centers}
        selectedCenter={selectedCenter}
        onSelectCenter={setSelectedCenter}
        stats={analyticsStats}
        onSeedData={handleSeedBenchmark}
        isSeeding={isSeeding}
        hospital={hospital}
        onOpenAuthModal={() => setIsAuthModalOpen(true)}
        onLogoutHospital={handleLogoutHospital}
      />

      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        <Sidebar
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          pendingReviewCount={pendingCount}
          hospital={hospital}
          onOpenAuthModal={() => setIsAuthModalOpen(true)}
        />

        <main className="flex-1 p-4 lg:p-7 overflow-y-auto max-h-[calc(100vh-90px)] bg-[#f8fafc] bg-[radial-gradient(ellipse_80%_80%_at_50%_-10%,rgba(14,165,233,0.06),rgba(248,250,252,0))]">
          <ErrorBoundary>
            <Suspense fallback={<LoadingSkeleton />}>
              {activeTab === 'dashboard' && (
                <Dashboard
                  stats={analyticsStats}
                  screenings={screenings}
                  hospital={hospital}
                  onNavigate={setActiveTab}
                  onSelectSession={handleSelectSession}
                  onOpenReport={handleViewReport}
                />
              )}
              {activeTab === 'new-analysis' && (
                <NewAnalysis
                  centers={centers}
                  selectedCenter={selectedCenter}
                  onSubmitNewPatient={handleCreatePatient}
                  onAnalysisComplete={(sessionId) => {
                    if (sessionId) setActiveSessionId(sessionId);
                    setActiveTab('ai-agent');
                  }}
                />
              )}
              {activeTab === 'patient-reports' && (
                <PatientReports screenings={screenings} onSelectSession={handleSelectSession} onViewReport={handleViewReport} />
              )}
              {activeTab === 'ai-agent' && (
                <Workstation
                  session={activeSessionDetail || screenings[0]}
                  onBack={() => setActiveTab('dashboard')}
                  onValidate={handleValidateSession}
                  onViewReport={handleViewReport}
                  onRunSimulation={apiClient.runSimulation}
                />
              )}
              {activeTab === 'find-specialist' && <Specialists hospital={hospital} />}
              {activeTab === 'ai-assistant' && <Assistant />}
              {activeTab === 'about' && <About />}
            </Suspense>
          </ErrorBoundary>
        </main>
      </div>

      <Suspense fallback={null}>
        {isAuthModalOpen && (
          <AuthModal isOpen={isAuthModalOpen} onClose={() => setIsAuthModalOpen(false)} onLoginSuccess={handleLoginSuccess} />
        )}
        {isReportModalOpen && (
          <ReportModal isOpen={isReportModalOpen} onClose={() => setIsReportModalOpen(false)} session={reportSession} />
        )}
      </Suspense>
    </div>
  );
}
