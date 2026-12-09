import React, { useState } from 'react';
import { browserSupportsWebAuthn, startAuthentication } from '@simplewebauthn/browser';
import {
  Activity,
  AlertTriangle,
  Fingerprint,
  KeyRound,
  Lock,
  ServerOff,
  Wifi,
} from 'lucide-react';
import { getApiUrl, opsFetch, setApiUrl } from '../lib/api';

export default function LoginView({ authStatus, serverOnline, lastChecked, onSuccess, onRetryHealth }) {
  const [pin, setPin] = useState('');
  const [loading, setLoading] = useState(null);
  const [error, setError] = useState('');
  const [showUrlEdit, setShowUrlEdit] = useState(false);
  const [endpointInput, setEndpointInput] = useState(getApiUrl());

  const isSetup = authStatus && !authStatus.initialized;

  async function handlePinSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading('pin');
    try {
      const path = isSetup ? '/api/auth/setup' : '/api/auth/login-pin';
      const data = await opsFetch(path, { method: 'POST', body: { pin } });
      onSuccess(data.token);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(null);
    }
  }

  async function handlePasskeyLogin() {
    setError('');
    setLoading('passkey');
    try {
      const { sessionId, options } = await opsFetch('/api/auth/webauthn/login-options', {
        method: 'POST',
      });
      const response = await startAuthentication({ optionsJSON: options });
      const data = await opsFetch('/api/auth/webauthn/login-verify', {
        method: 'POST',
        body: { sessionId, response },
      });
      onSuccess(data.token);
    } catch {
      setError('Verifikasi passkey tidak selesai. Coba lagi atau gunakan PIN ARASA.');
    } finally {
      setLoading(null);
    }
  }

  function saveEndpoint(e) {
    e.preventDefault();
    setApiUrl(endpointInput);
    setShowUrlEdit(false);
    onRetryHealth();
  }

  return (
    <main className="min-h-screen bg-[#F6F8F7] text-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-4">
        <div
          className={`rounded-2xl border p-4 flex items-start gap-3 bg-white ${
            serverOnline ? 'border-emerald-200' : 'border-rose-300 bg-rose-50'
          }`}
        >
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              serverOnline ? 'bg-[#ECFDF5] text-[#047857]' : 'bg-[#FEF2F2] text-[#B91C1C]'
            }`}
          >
            {serverOnline ? <Wifi className="w-5 h-5" aria-hidden="true" /> : <ServerOff className="w-5 h-5" aria-hidden="true" />}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-sm text-slate-900">
                {!lastChecked ? 'Memeriksa koneksi' : serverOnline ? 'Server terhubung' : 'Server tidak terjangkau'}
              </span>
              <button
                type="button"
                onClick={() => setShowUrlEdit((v) => !v)}
                disabled={Boolean(loading)}
                aria-expanded={showUrlEdit}
                className="text-xs font-semibold text-[#0B6B46] hover:underline min-h-11 px-1"
              >
                Pengaturan koneksi
              </button>
            </div>
            {!serverOnline && (
              <p className="text-xs text-[#B91C1C] mt-1.5 leading-relaxed">
                 Pastikan Tailscale aktif, lalu cek ulang koneksi.
              </p>
            )}
          </div>
        </div>

        {showUrlEdit && (
          <form onSubmit={saveEndpoint} className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
            <label className="block text-xs font-semibold text-slate-700" htmlFor="ops-endpoint">
              Alamat Backend Server
            </label>
            <input
              id="ops-endpoint"
              type="url"
              value={endpointInput}
              onChange={(e) => setEndpointInput(e.target.value)}
              className="w-full min-h-[44px] rounded-xl bg-[#F6F8F7] border border-slate-300 px-3 text-sm font-mono text-slate-900"
              placeholder="https://arasa.tail5ad5ce.ts.net"
              required
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowUrlEdit(false)}
                className="min-h-[44px] px-4 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                Batal
              </button>
              <button
                type="submit"
                className="min-h-[44px] px-4 rounded-xl text-sm font-semibold bg-[#0B6B46] text-white hover:bg-[#09583A]"
              >
                Simpan
              </button>
            </div>
          </form>
        )}

        <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#0B6B46] text-white flex items-center justify-center shrink-0">
              <Activity className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900">ARASA Ops</h1>
              <p className="text-xs text-slate-600">
                {isSetup ? 'Buat PIN awal untuk mengunci akses panel.' : 'Verifikasi untuk membuka panel.'}
              </p>
            </div>
          </div>

          {error && (
            <div role="alert" className="rounded-xl bg-[#FEF2F2] border border-rose-200 p-3 text-sm text-[#B91C1C] flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {!isSetup && authStatus?.hasPasskeys && window.isSecureContext && browserSupportsWebAuthn() && (
            <button
              type="button"
              disabled={!serverOnline || loading}
              onClick={handlePasskeyLogin}
              className="w-full min-h-[50px] rounded-xl bg-[#0B6B46] hover:bg-[#09583A] disabled:opacity-40 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
            >
              <Fingerprint className="w-5 h-5" aria-hidden="true" />
              <span>{loading === 'passkey' ? 'Memverifikasi perangkat…' : 'Masuk dengan passkey'}</span>
            </button>
          )}

          <form onSubmit={handlePinSubmit} className="space-y-4">
            <div>
              <label htmlFor="ops-pin" className="block text-xs font-semibold text-slate-700 mb-1.5">
                {isSetup ? 'PIN baru (6–12 angka)' : 'PIN ARASA'}
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  id="ops-pin"
                  type="password"
                  inputMode="numeric"
                  pattern="\d{6,12}"
                  minLength={6}
                  maxLength={12}
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                  placeholder="Ketik 6-12 angka"
                  required
                  disabled={!serverOnline || loading}
                  className="w-full min-h-[48px] pl-10 pr-4 rounded-xl bg-[#F6F8F7] border border-slate-300 text-slate-900 text-base disabled:opacity-50"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={!serverOnline || loading || pin.length < 6}
              className="w-full min-h-[48px] rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
            >
              <Lock className="w-4 h-4" aria-hidden="true" />
              <span>{loading === 'pin' ? 'Memeriksa PIN…' : isSetup ? 'Simpan PIN dan masuk' : 'Masuk dengan PIN'}</span>
            </button>
          </form>

          <div className="flex items-center justify-between text-xs text-slate-600 pt-3 border-t border-slate-100">
            <span>Cek terakhir: {lastChecked ? new Date(lastChecked).toLocaleTimeString('id-ID') : '-'}</span>
            <button
              type="button"
              onClick={onRetryHealth}
              className="font-semibold text-[#0B6B46] hover:underline min-h-11"
            >
              Cek Sekarang
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
