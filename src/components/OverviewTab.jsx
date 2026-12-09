import React from 'react';
import {
  AlertCircle,
  Box,
  CheckCircle2,
  ChevronRight,
  Network,
  List,
} from 'lucide-react';
import { formatBytes, formatRate, formatUptime } from '../lib/format';

const NIC_LABELS = {
  enp8s0: 'Jalur Internet (MyRep)',
  enp6s0: 'Jalur Kasir (D-Link)',
  tailscale0: 'Akses Tailscale',
};

function DonutRing({ percent, label, sub }) {
  const safe = Math.min(100, Math.max(0, Number(percent) || 0));
  const r = 30;
  const circ = 2 * Math.PI * r;
  const dash = (safe / 100) * circ;
  const stroke = safe >= 85 ? '#B91C1C' : safe >= 70 ? '#B45309' : '#0B6B46';

  return (
    <div className="flex items-center gap-3.5">
      <svg width="76" height="76" viewBox="0 0 76 76" className="shrink-0" role="img" aria-label={`${label} ${safe}%`}>
        <circle cx="38" cy="38" r={r} fill="none" stroke="#E2E8F0" strokeWidth="8" />
        <circle
          cx="38"
          cy="38"
          r={r}
          fill="none"
          stroke={stroke}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circ}`}
          transform="rotate(-90 38 38)"
        />
        <text x="38" y="42" textAnchor="middle" className="fill-slate-900 text-xs font-bold tabular-nums">
          {Math.round(safe)}%
        </text>
      </svg>
      <div className="min-w-0">
        <div className="text-sm font-bold text-slate-900">{label}</div>
        <div className="text-xs text-slate-600 font-mono truncate">{sub}</div>
      </div>
    </div>
  );
}

function CpuSparkline({ samples }) {
  if (!samples || samples.length < 2) {
    return (
      <div className="h-16 flex items-center justify-center text-xs text-slate-500 bg-[#F6F8F7] rounded-xl">
        Mengumpulkan sampel beban CPU (tiap 5 detik)...
      </div>
    );
  }
  const w = 280;
  const h = 64;
  const pts = samples.map((val, idx) => {
    const x = (idx / (samples.length - 1)) * w;
    const y = h - 6 - (Math.min(100, Math.max(0, val)) / 100) * (h - 12);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const areaPts = `0,${h} ${pts.join(' ')} ${w},${h}`;

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-16 overflow-visible" role="img" aria-label="Grafik beban CPU real-time">
      <polygon points={areaPts} fill="#ECFDF5" />
      <polyline points={pts.join(' ')} fill="none" stroke="#0B6B46" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function OverviewTab({ overview, cpuHistory, onOpenLogs, serverOnline, updatedAt }) {
  if (!overview) {
    return (
      <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-sm text-slate-600">
        {serverOnline ? 'Memuat kondisi server…' : 'Status belum diketahui. Server tidak terjangkau.'}
      </div>
    );
  }

  const { host, containers = [], services = {}, activeErpSessionsCount = 0 } = overview;
  const memPct = host?.memory?.totalBytes
    ? Math.round((host.memory.usedBytes / host.memory.totalBytes) * 1000) / 10
    : 0;
  const diskPct = host?.disk?.usedPercent || 0;
  const runningCount = containers.filter((c) => c.state === 'running').length;
  const hasContainerData = containers.length > 0;
  const apiKnown = typeof services.arasaApi?.ok === 'boolean';
  const hasIssues = services.arasaApi?.ok === false || services.waGateway?.ok === false || runningCount < containers.length;
  const statusUnknown = !serverOnline || (!hasIssues && (!apiKnown || !hasContainerData));
  const allHealthy = !statusUnknown && !hasIssues;
  const attentionItems = [
    !apiKnown ? 'Status API belum tersedia.' : !services.arasaApi.ok ? 'API ARASA ERP perlu diperiksa.' : null,
    services.waGateway?.ok === false ? 'Akasha WA Gateway perlu diperiksa.' : null,
    !hasContainerData ? 'Belum ada data container.' : runningCount < containers.length ? `${containers.length - runningCount} container tidak berjalan.` : null,
  ].filter(Boolean);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-5 items-start">
      <div className="min-w-0 space-y-5">
      <section aria-labelledby="server-status-heading" className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm text-slate-600">Ringkasan server</p>
            <h2 id="server-status-heading" className="text-2xl font-bold mt-1 tracking-tight">
              {statusUnknown ? 'Status belum diketahui' : allHealthy ? 'Layanan terpantau normal' : 'Ada gangguan'}
            </h2>
            {updatedAt && <p className="mt-1 text-sm text-slate-600">{serverOnline ? 'Diperbarui' : 'Data terakhir'} {new Date(updatedAt).toLocaleTimeString('id-ID')}</p>}
          </div>
          <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full ${allHealthy ? 'bg-[#ECFDF5] text-[#047857]' : 'bg-slate-100 text-slate-700'}`}>
            {statusUnknown ? <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" /> : allHealthy ? <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" /> : <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />}
            <span>{statusUnknown ? 'Data belum lengkap' : `${runningCount}/${containers.length} container aktif`}</span>
          </span>
        </div>

        <p className="border-t border-slate-100 pt-3 text-sm text-slate-600">Waktu aktif: {host?.uptimeSec == null ? '—' : formatUptime(host.uptimeSec)} · {activeErpSessionsCount} sesi ERP aktif</p>
      </section>

      {serverOnline && attentionItems.length > 0 && (
        <section aria-labelledby="attention-heading" className="rounded-2xl bg-white border border-slate-200 p-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#FFFBEB] text-[#B45309] flex items-center justify-center shrink-0">
              <AlertCircle className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h3 id="attention-heading" className="text-sm font-bold text-slate-900">Perlu perhatian</h3>
              <ul className="mt-1 space-y-1 text-sm text-slate-600">
                {attentionItems.map((item) => <li key={item}>{item}</li>)}
              </ul>
            </div>
          </div>
        </section>
      )}
      </div>

      {/* Visualisasi Real Data: RAM/SSD & Grafik CPU */}
      <section aria-label="Pemakaian sumber daya" className="grid min-w-0 grid-cols-1 gap-5">
        <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 space-y-4">
          <h3 className="text-sm font-bold text-slate-900">Pemakaian Memori & SSD</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-4">
            <DonutRing
              percent={memPct}
              label="RAM"
              sub={`${formatBytes(host?.memory?.usedBytes)} / ${formatBytes(host?.memory?.totalBytes)}`}
            />
            <DonutRing
              percent={diskPct}
              label="SSD Root"
              sub={`${formatBytes(host?.disk?.usedBytes)} / ${formatBytes(host?.disk?.totalBytes)}`}
            />
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900">CPU · {host?.cpuPercent == null ? '—' : `${host.cpuPercent}%`}</h3>
            <span className="text-xs font-mono text-slate-600">
              Load: {(host?.loadAvg || []).map((n) => Number(n).toFixed(2)).join(' · ')}
            </span>
          </div>
          <CpuSparkline samples={cpuHistory} />
        </div>
      </section>
      </div>

      {/* Layanan & Jalur Jaringan (Icon-List Layout) */}
      <section className="rounded-2xl bg-white border border-slate-200 divide-y divide-slate-100">
        <div className="px-4 sm:px-5 py-3.5 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">Jalur Jaringan & Layanan</h3>
          <span className="text-xs text-slate-600">Update tiap 5 detik</span>
        </div>

        <ServiceRow title="API ARASA ERP" data={services.arasaApi} />
        {services.waGateway && <ServiceRow title="Akasha WA Gateway" data={services.waGateway} />}

        {(host?.nics || []).map((nic) => {
          const isUp = nic.operstate === 'up' || nic.operstate === 'unknown';
          return (
            <div key={nic.name} className="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    isUp ? 'bg-[#ECFDF5] text-[#047857]' : 'bg-[#FFFBEB] text-[#B45309]'
                  }`}
                >
                  <Network className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-900 truncate">{NIC_LABELS[nic.name] || nic.name}</div>
                  <div className="text-xs text-slate-600 font-mono truncate">
                    {nic.name} · Masuk {formatRate(nic.rxBps)} · Keluar {formatRate(nic.txBps)}
                  </div>
                </div>
              </div>
              <span
                className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full shrink-0 ${
                  isUp ? 'bg-[#ECFDF5] text-[#047857]' : 'bg-[#FFFBEB] text-[#B45309]'
                }`}
              >
                {isUp ? <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" /> : <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />}
                <span>{isUp ? 'Aktif' : 'Belum Nyolok'}</span>
              </span>
            </div>
          );
        })}
      </section>

      {/* Semua Container (Icon-List di HP, Tabel di Desktop) */}
      <section className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">Container Docker ({containers.length})</h3>
        </div>

        <div className="divide-y divide-slate-100 lg:hidden">
          {containers.map((c) => {
            const running = c.state === 'running';
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => onOpenLogs(c.name)}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      running ? 'bg-[#ECFDF5] text-[#047857]' : 'bg-[#FEF2F2] text-[#B91C1C]'
                    }`}
                  >
                    <Box className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-mono font-bold text-sm text-slate-900 truncate">{c.name}</div>
                    <div className="text-xs text-slate-600 truncate">{c.status}</div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0B6B46] shrink-0">
                  <span>Aktivitas</span>
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </div>
              </button>
            );
          })}
          {containers.length === 0 && (
            <div className="p-6 text-center text-sm text-slate-600">
              {overview.containerError || 'Tidak ada container terdeteksi.'}
            </div>
          )}
        </div>

        <div className="hidden lg:block overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F6F8F7] text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-5 py-3">Container</th>
                <th className="px-5 py-3">Image</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Port</th>
                <th className="px-5 py-3 text-right">Aktivitas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {containers.map((c) => {
                const running = c.state === 'running';
                return (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3.5 font-mono font-semibold text-slate-900">{c.name}</td>
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-600">{c.image}</td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full ${
                          running ? 'bg-[#ECFDF5] text-[#047857]' : 'bg-[#FEF2F2] text-[#B91C1C]'
                        }`}
                      >
                        {running ? <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" /> : <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />}
                        <span>{c.status}</span>
                      </span>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-600">
                      {c.ports?.length ? c.ports.join(', ') : 'internal'}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => onOpenLogs(c.name)}
                        className="min-h-11 px-3.5 rounded-xl bg-[#0B6B46] hover:bg-[#09583A] text-xs font-semibold text-white inline-flex items-center gap-1.5"
                      >
                        <List className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Lihat aktivitas</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function ServiceRow({ title, data }) {
  const ok = Boolean(data?.ok);
  return (
    <div className="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <div
          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
            ok ? 'bg-[#ECFDF5] text-[#047857]' : 'bg-[#FEF2F2] text-[#B91C1C]'
          }`}
        >
          {ok ? <CheckCircle2 className="w-5 h-5" aria-hidden="true" /> : <AlertCircle className="w-5 h-5" aria-hidden="true" />}
        </div>
        <div className="min-w-0">
          <div className="text-sm font-semibold text-slate-900">{title}</div>
          <div className="text-xs text-slate-600 font-mono truncate">
            {ok ? `Respon ${data.latencyMs} ms · Database terhubung` : data?.error || `Error ${data?.status || 0}`}
          </div>
        </div>
      </div>
      <span
        className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full shrink-0 ${
          ok ? 'bg-[#ECFDF5] text-[#047857]' : 'bg-[#FEF2F2] text-[#B91C1C]'
        }`}
      >
        <span>{ok ? 'Sehat' : 'Mati'}</span>
      </span>
    </div>
  );
}
