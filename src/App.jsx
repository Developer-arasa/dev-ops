import React, { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import {
  Activity,
  Fingerprint,
  Lock,
  List,
  MonitorSmartphone,
  ServerOff,
  Users,
  Wifi,
} from 'lucide-react';
import { clearLegacySnapshot, getToken, opsFetch, setToken } from './lib/api';
import LoginView from './components/LoginView';
import OverviewTab from './components/OverviewTab';
import LogsTab from './components/LogsTab';
import SessionsTab from './components/SessionsTab';
import UsersTab from './components/UsersTab';
import SecurityModal from './components/SecurityModal';

const TABS = [
  { id: 'overview', label: 'Ringkasan', desktopLabel: 'Ringkasan', icon: Activity },
  { id: 'logs', label: 'Aktivitas', desktopLabel: 'Aktivitas Layanan', icon: List },
  { id: 'sessions', label: 'PC Login', desktopLabel: 'Sesi PC Aktif', icon: MonitorSmartphone },
  { id: 'users', label: 'Akun', desktopLabel: 'Akun ERP', icon: Users },
];

export default function App() {
  const [token, setTokenState] = useState(getToken);
  const [loginAttempt, setLoginAttempt] = useState(0);
  const loginGeneration = useRef(0);
  const [serverOnline, setServerOnline] = useState(true);
  const [lastChecked, setLastChecked] = useState(null);
  const [authStatus, setAuthStatus] = useState(null);
  const [overview, setOverview] = useState(null);
  const [cpuHistory, setCpuHistory] = useState([]);
  const [lastSnapshot, setLastSnapshot] = useState(null);
  const [tab, setTab] = useState('overview');
  const [selectedLogContainer, setSelectedLogContainer] = useState('');
  const [securityOpen, setSecurityOpen] = useState(false);

  const checkHealth = useCallback(async () => {
    try {
      await opsFetch('/api/health');
      const status = await opsFetch('/api/auth/status');
      setAuthStatus(status);
      setServerOnline(true);
    } catch {
      setServerOnline(false);
    } finally {
      setLastChecked(new Date().toISOString());
    }
  }, []);

  const handleLock = useCallback(() => {
    loginGeneration.current += 1;
    setLoginAttempt(loginGeneration.current);
    setToken('');
    setTokenState('');
    setOverview(null);
    setCpuHistory([]);
    setLastSnapshot(null);
    setSelectedLogContainer('');
    setSecurityOpen(false);
    setTab('overview');
  }, []);

  useEffect(() => {
    clearLegacySnapshot();
    const lockCachedPage = (event) => {
      if (event.persisted) flushSync(handleLock);
    };
    window.addEventListener('pagehide', lockCachedPage);
    window.addEventListener('pageshow', lockCachedPage);
    return () => {
      window.removeEventListener('pagehide', lockCachedPage);
      window.removeEventListener('pageshow', lockCachedPage);
    };
  }, [handleLock]);

  const fetchOverview = useCallback(async () => {
    if (!token) return;
    try {
      const data = await opsFetch('/api/system/overview');
      if (getToken() !== token) return;
      setOverview(data);
      setCpuHistory((prev) => [...prev.slice(-19), Number(data?.host?.cpuPercent || 0)]);
      setServerOnline(true);
      setLastChecked(new Date().toISOString());
      setLastSnapshot({ savedAt: new Date().toISOString(), overview: data });
    } catch (err) {
      if (getToken() !== token) return;
      if (err.status === 401) {
        handleLock();
        return;
      }
      setServerOnline(false);
    }
  }, [token, handleLock]);

  useEffect(() => {
    checkHealth();
    const timer = setInterval(checkHealth, 12000);
    return () => clearInterval(timer);
  }, [checkHealth]);

  useEffect(() => {
    if (!token) return;
    fetchOverview();
    const timer = setInterval(fetchOverview, 5000);
    return () => clearInterval(timer);
  }, [token, fetchOverview]);

  if (!token) {
    return (
      <LoginView
        key={loginAttempt}
        authStatus={authStatus}
        serverOnline={serverOnline}
        lastChecked={lastChecked}
        onRetryHealth={checkHealth}
        onSuccess={(newToken) => {
          if (loginGeneration.current !== loginAttempt) return;
          setToken(newToken);
          setTokenState(newToken);
        }}
      />
    );
  }

  const displayedOverview = serverOnline ? overview : lastSnapshot?.overview || overview;

  return (
    <div className="min-h-screen bg-[#F6F8F7] text-slate-900 pb-24 md:pb-10">
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#0B6B46] text-white flex items-center justify-center shrink-0">
              <Activity className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm font-bold text-slate-900 truncate">ARASA Ops</h1>
              <p className="text-[11px] text-slate-600 font-mono truncate">
                {displayedOverview?.host?.hostname || 'arasa'} · .1.72 / .10.10
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span
              className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-full border ${
                serverOnline
                  ? 'bg-[#ECFDF5] text-[#047857] border-emerald-200'
                  : 'bg-[#FEF2F2] text-[#B91C1C] border-rose-200'
              }`}
            >
              {serverOnline ? <Wifi className="w-3.5 h-3.5" aria-hidden="true" /> : <ServerOff className="w-3.5 h-3.5" aria-hidden="true" />}
              <span>{serverOnline ? 'Terhubung' : 'Tidak terjangkau'}</span>
            </span>

            <button
              type="button"
              onClick={() => setSecurityOpen(true)}
              aria-label="Pengaturan passkey dan PIN"
              className="min-h-[40px] px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-800 inline-flex items-center gap-1.5"
            >
              <Fingerprint className="w-4 h-4 text-[#0B6B46]" aria-hidden="true" />
              <span className="hidden sm:inline">Keamanan</span>
            </button>

            <button
              type="button"
              onClick={handleLock}
              aria-label="Kunci panel"
              className="min-h-[40px] px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-800 inline-flex items-center gap-1.5"
            >
              <Lock className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">Kunci</span>
            </button>
          </div>
        </div>

        <nav aria-label="Menu utama" className="hidden md:flex w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 gap-1 border-t border-slate-100">
          {TABS.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`min-h-[46px] px-4 text-xs font-semibold inline-flex items-center gap-2 border-b-2 transition-colors ${
                  active
                    ? 'border-[#0B6B46] text-[#0B6B46]'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
                <span>{item.desktopLabel}</span>
              </button>
            );
          })}
        </nav>
      </header>

      <main className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-5 space-y-4">
        {!serverOnline && (
          <div className="rounded-2xl bg-[#FEF2F2] border border-rose-200 p-4 flex items-start gap-3 text-sm text-[#B91C1C]">
            <ServerOff className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <div className="font-bold">Server tidak terjangkau</div>
              <p className="text-xs mt-0.5">
                {lastSnapshot ? `Menampilkan data terakhir (${new Date(lastSnapshot.savedAt).toLocaleString('id-ID')}).` : 'Belum ada data server untuk ditampilkan.'}
              </p>
            </div>
          </div>
        )}

        {tab === 'overview' && (
          <OverviewTab
            overview={displayedOverview}
            cpuHistory={cpuHistory}
            serverOnline={serverOnline}
            updatedAt={lastSnapshot?.savedAt}
            onOpenLogs={(name) => {
              setSelectedLogContainer(name);
              setTab('logs');
            }}
          />
        )}
        {tab === 'logs' && (
          <LogsTab containers={displayedOverview?.containers || []} initialContainer={selectedLogContainer} />
        )}
        {tab === 'sessions' && <SessionsTab />}
        {tab === 'users' && <UsersTab />}
      </main>

      <nav aria-label="Navigasi bawah" className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-slate-200 px-2 pb-[env(safe-area-inset-bottom)]">
        <div className="grid grid-cols-4 gap-1">
          {TABS.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`min-h-[58px] flex flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-semibold transition-colors ${
                  active ? 'text-[#0B6B46]' : 'text-slate-600'
                }`}
              >
                <Icon className={`w-5 h-5 ${active ? 'text-[#0B6B46]' : 'text-slate-500'}`} aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <SecurityModal open={securityOpen} onClose={() => setSecurityOpen(false)} />
    </div>
  );
}
