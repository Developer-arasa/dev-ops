import React, { useEffect, useState } from 'react';
import { startRegistration } from '@simplewebauthn/browser';
import { CheckCircle2, Fingerprint, KeyRound, Trash2, X } from 'lucide-react';
import { opsFetch } from '../lib/api';
import { formatWibTime } from '../lib/format';

export default function SecurityModal({ open, onClose }) {
  const [passkeys, setPasskeys] = useState([]);
  const [deviceLabel, setDeviceLabel] = useState('');
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function loadPasskeys() {
    try {
      const res = await opsFetch('/api/auth/passkeys');
      setPasskeys(res.passkeys || []);
    } catch (e) {
      setErr(e.message);
    }
  }

  useEffect(() => {
    if (open) {
      setMsg('');
      setErr('');
      loadPasskeys();
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  async function registerFingerprint() {
    setBusy(true);
    setErr('');
    setMsg('');
    try {
      const { sessionId, options } = await opsFetch('/api/auth/webauthn/register-options', { method: 'POST' });
      const response = await startRegistration({ optionsJSON: options });
      await opsFetch('/api/auth/webauthn/register-verify', {
        method: 'POST',
        body: {
          sessionId,
          response,
          label: deviceLabel.trim() || 'Perangkat Saya',
        },
      });
      setDeviceLabel('');
      setMsg('Sidik jari perangkat ini berhasil didaftarkan.');
      await loadPasskeys();
    } catch (e) {
      setErr(e.message || 'Gagal mendaftarkan sidik jari.');
    } finally {
      setBusy(false);
    }
  }

  async function removePasskey(id) {
    try {
      await opsFetch(`/api/auth/passkeys/${encodeURIComponent(id)}`, { method: 'DELETE' });
      await loadPasskeys();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function handleChangePin(e) {
    e.preventDefault();
    setBusy(true);
    setErr('');
    setMsg('');
    try {
      await opsFetch('/api/auth/change-pin', {
        method: 'POST',
        body: { currentPin, newPin },
      });
      setCurrentPin('');
      setNewPin('');
      setMsg('PIN berhasil diganti.');
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="sec-modal-title" className="fixed inset-0 z-50 bg-slate-900/60 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full max-w-lg rounded-t-3xl sm:rounded-2xl bg-white border border-slate-200 p-6 space-y-5 max-h-[90vh] overflow-y-auto shadow-xl">
        <div className="flex items-center justify-between">
          <h3 id="sec-modal-title" className="text-base font-bold text-slate-900">Passkey dan PIN</h3>
          <button
            type="button"
            aria-label="Tutup dialog"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] rounded-xl hover:bg-slate-100 flex items-center justify-center text-slate-600"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {msg && (
          <div className="rounded-xl bg-[#ECFDF5] border border-emerald-200 px-3.5 py-2.5 text-xs font-medium text-[#047857] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{msg}</span>
          </div>
        )}
        {err && (
          <div className="rounded-xl bg-[#FEF2F2] border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-[#B91C1C]">
            {err}
          </div>
        )}

        <div className="rounded-2xl bg-[#F6F8F7] border border-slate-200 p-4 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Fingerprint className="w-4 h-4 text-[#0B6B46]" aria-hidden="true" />
            <span>Daftarkan passkey</span>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <label htmlFor="sec-device-label" className="sr-only">Nama perangkat</label>
            <input
              id="sec-device-label"
              type="text"
              value={deviceLabel}
              onChange={(e) => setDeviceLabel(e.target.value)}
              placeholder="Nama HP/Laptop (misal: HP Bae)"
              className="flex-1 min-h-[44px] rounded-xl bg-white border border-slate-300 px-3 text-sm text-slate-900"
            />
            <button
              type="button"
              disabled={busy}
              onClick={registerFingerprint}
              className="min-h-[44px] px-4 rounded-xl bg-[#0B6B46] hover:bg-[#09583A] disabled:opacity-50 text-white font-semibold text-xs shrink-0"
            >
              Daftarkan Perangkat
            </button>
          </div>

          <div className="space-y-2 pt-1">
            {passkeys.map((pk) => (
              <div
                key={pk.id}
                className="flex items-center justify-between rounded-xl bg-white border border-slate-200 px-3.5 py-2.5 text-xs"
              >
                <div>
                  <div className="font-semibold text-slate-900">{pk.label}</div>
                  <div className="text-slate-600 font-mono">Terdaftar: {formatWibTime(pk.created_at)}</div>
                </div>
                <button
                  type="button"
                  aria-label={`Hapus passkey ${pk.label}`}
                  onClick={() => removePasskey(pk.id)}
                  className="min-h-[36px] min-w-[36px] rounded-lg text-[#B91C1C] hover:bg-[#FEF2F2] flex items-center justify-center"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            ))}
            {passkeys.length === 0 && (
              <p className="text-xs text-slate-600">Belum ada passkey yang terdaftar.</p>
            )}
          </div>
        </div>

        <form onSubmit={handleChangePin} className="rounded-2xl bg-[#F6F8F7] border border-slate-200 p-4 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <KeyRound className="w-4 h-4 text-[#0B6B46]" aria-hidden="true" />
            <span>Ganti PIN</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <label htmlFor="sec-old-pin" className="sr-only">PIN Lama</label>
            <input
              id="sec-old-pin"
              type="password"
              inputMode="numeric"
              required
              minLength={6}
              maxLength={12}
              value={currentPin}
              onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, ''))}
              placeholder="PIN Lama"
              className="min-h-[44px] rounded-xl bg-white border border-slate-300 px-3 text-sm font-mono text-slate-900"
            />
            <label htmlFor="sec-new-pin" className="sr-only">PIN Baru</label>
            <input
              id="sec-new-pin"
              type="password"
              inputMode="numeric"
              required
              minLength={6}
              maxLength={12}
              value={newPin}
              onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
              placeholder="PIN Baru (6-12 angka)"
              className="min-h-[44px] rounded-xl bg-white border border-slate-300 px-3 text-sm font-mono text-slate-900"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="min-h-[44px] px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
          >
            Simpan PIN Baru
          </button>
        </form>
      </div>
    </div>
  );
}
