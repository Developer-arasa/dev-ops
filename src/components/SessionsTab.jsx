import React, { useEffect, useState } from 'react';
import { Check, Edit3, Monitor, RefreshCw, Shield, X } from 'lucide-react';
import { opsFetch } from '../lib/api';
import { formatWibTime, ZONE_META } from '../lib/format';

export default function SessionsTab() {
  const [data, setData] = useState({ active: [], recent: [], labels: [] });
  const [zoneFilter, setZoneFilter] = useState('all');
  const [showHistory, setShowHistory] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editingIp, setEditingIp] = useState(null);
  const [labelInput, setLabelInput] = useState('');

  async function loadSessions() {
    setLoading(true);
    setError('');
    try {
      const res = await opsFetch(`/api/erp/sessions?history=${showHistory ? 'true' : 'false'}`);
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSessions();
    const timer = setInterval(loadSessions, 10000);
    return () => clearInterval(timer);
  }, [showHistory]);

  async function saveLabel(ip, zone) {
    if (!labelInput.trim()) return;
    try {
      await opsFetch(`/api/erp/devices/${encodeURIComponent(ip)}`, {
        method: 'PUT',
        body: { label: labelInput.trim(), zone },
      });
      setEditingIp(null);
      setLabelInput('');
      await loadSessions();
    } catch (err) {
      setError(err.message);
    }
  }

  const rows = showHistory ? data.recent : data.active;
  const visible = rows.filter((r) => zoneFilter === 'all' || r.network_zone === zoneFilter);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Komputer yang Login ERP</h2>
            <p className="text-xs text-slate-600">Pantau IP dan jalur jaringan tiap komputer kasir atau kantor.</p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowHistory((v) => !v)}
              className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold border ${
                showHistory
                  ? 'bg-[#FFFBEB] text-[#B45309] border-amber-200'
                  : 'bg-slate-100 text-slate-800 border-slate-200'
              }`}
            >
              {showHistory ? 'Riwayat (50)' : 'Aktif Sekarang'}
            </button>

            <button
              type="button"
              onClick={loadSessions}
              disabled={loading}
              className="min-h-[40px] px-3.5 rounded-xl bg-[#0B6B46] hover:bg-[#09583A] text-xs font-semibold text-white inline-flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin motion-reduce:animate-none' : ''}`} aria-hidden="true" />
              <span>Cek Ulang</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'all', label: 'Semua' },
            { id: 'kasir_lan', label: 'Jalur Kasir' },
            { id: 'admin_lan', label: 'Jalur Kantor' },
            { id: 'tailscale', label: 'Tailscale' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setZoneFilter(opt.id)}
              className={`min-h-[40px] px-4 rounded-full text-xs font-semibold border transition-colors ${
                zoneFilter === opt.id
                  ? 'bg-[#0B6B46] text-white border-[#0B6B46]'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-[#FEF2F2] border border-rose-200 px-4 py-3 text-sm text-[#B91C1C]">
          {error}
        </div>
      )}

      <div className="space-y-3 md:hidden">
        {visible.map((s) => {
          const zm = ZONE_META[s.network_zone] || ZONE_META.external;
          const isEditing = editingIp === s.client_ip;
          return (
            <div key={s.token_hash} className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-base font-bold text-slate-900">{s.username}</div>
                  <div className="text-xs text-slate-600">
                    {s.nama_lengkap || '-'} · <span className="uppercase font-semibold">{s.role}</span>
                  </div>
                </div>
                <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${zm.badge}`}>
                  {zm.label}
                </span>
              </div>

              <div className="rounded-xl bg-[#F6F8F7] border border-slate-200 p-3 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Alamat IP</span>
                  <span className="font-mono font-semibold text-slate-900">{s.client_ip}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-600">Nama PC</span>
                  {isEditing ? (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        aria-label="Nama PC"
                        value={labelInput}
                        onChange={(e) => setLabelInput(e.target.value)}
                        placeholder="Misal: Kasir 1"
                        className="min-h-[36px] w-32 rounded-lg bg-white border border-slate-300 px-2 text-xs text-slate-900"
                      />
                      <button
                        type="button"
                        aria-label="Simpan nama PC"
                        onClick={() => saveLabel(s.client_ip, s.network_zone)}
                        className="min-h-[36px] min-w-[36px] rounded-lg bg-[#0B6B46] text-white flex items-center justify-center"
                      >
                        <Check className="w-4 h-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label="Batal"
                        onClick={() => setEditingIp(null)}
                        className="min-h-[36px] min-w-[36px] rounded-lg bg-slate-200 text-slate-700 flex items-center justify-center"
                      >
                        <X className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingIp(s.client_ip);
                        setLabelInput(s.device_label || s.computer_name || '');
                      }}
                      className="inline-flex items-center gap-1 font-semibold text-[#0B6B46]"
                    >
                      <span>{s.device_label || s.computer_name || 'Kasih Nama PC'}</span>
                      <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Aktivitas Terakhir</span>
                  <span className="font-mono text-slate-800">{formatWibTime(s.last_seen_at)}</span>
                </div>
              </div>
            </div>
          );
        })}
        {visible.length === 0 && (
          <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-sm text-slate-600">
            Belum ada komputer yang login lewat jalur ini.
          </div>
        )}
      </div>

      <div className="hidden md:block rounded-2xl bg-white border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F6F8F7] text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-5 py-3">Akun</th>
                <th className="px-5 py-3">IP & Jalur</th>
                <th className="px-5 py-3">Nama / ID PC</th>
                <th className="px-5 py-3">Aplikasi</th>
                <th className="px-5 py-3">Terakhir Aktif</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visible.map((s) => {
                const zm = ZONE_META[s.network_zone] || ZONE_META.external;
                const isEditing = editingIp === s.client_ip;
                return (
                  <tr key={s.token_hash} className="hover:bg-slate-50">
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-slate-900">{s.username}</div>
                      <div className="text-xs text-slate-600">
                        {s.nama_lengkap || '-'} · <span className="uppercase">{s.role}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 space-y-1">
                      <div className="font-mono font-medium text-slate-900">{s.client_ip}</div>
                      <span className={`inline-block text-[11px] font-semibold px-2 py-0.5 rounded-full border ${zm.badge}`}>
                        {zm.label}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      {isEditing ? (
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            aria-label="Nama PC"
                            value={labelInput}
                            onChange={(e) => setLabelInput(e.target.value)}
                            placeholder="Misal: Kasir 1"
                            className="min-h-[36px] w-40 rounded-lg bg-white border border-slate-300 px-2.5 text-xs text-slate-900"
                          />
                          <button
                            type="button"
                            aria-label="Simpan nama PC"
                            onClick={() => saveLabel(s.client_ip, s.network_zone)}
                            className="min-h-[36px] min-w-[36px] rounded-lg bg-[#0B6B46] text-white flex items-center justify-center"
                          >
                            <Check className="w-4 h-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            aria-label="Batal"
                            onClick={() => setEditingIp(null)}
                            className="min-h-[36px] min-w-[36px] rounded-lg bg-slate-200 text-slate-700 flex items-center justify-center"
                          >
                            <X className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <Monitor className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
                          <span className="font-medium text-slate-800">
                            {s.device_label || s.computer_name || s.device_id || 'Belum dinamai'}
                          </span>
                          <button
                            type="button"
                            aria-label={`Ubah nama PC ${s.client_ip}`}
                            onClick={() => {
                              setEditingIp(s.client_ip);
                              setLabelInput(s.device_label || s.computer_name || '');
                            }}
                            className="p-1.5 rounded hover:bg-slate-100 text-slate-500 hover:text-[#0B6B46]"
                          >
                            <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-xs font-mono text-slate-600">
                      <div>{s.client_app || '-'}</div>
                      <div className="text-slate-500 truncate max-w-[160px]">{s.last_path || '/login'}</div>
                    </td>
                    <td className="px-5 py-3.5 text-xs font-mono text-slate-600">
                      <div>Masuk: {formatWibTime(s.login_at)}</div>
                      <div>Aktif: {formatWibTime(s.last_seen_at)}</div>
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full ${
                          s.is_active ? 'bg-[#ECFDF5] text-[#047857]' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        <Shield className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{s.is_active ? 'Aktif' : 'Keluar'}</span>
                      </span>
                    </td>
                  </tr>
                );
              })}
              {visible.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-slate-600 text-sm">
                    Belum ada sesi aktif yang masuk lewat jalur ini.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
