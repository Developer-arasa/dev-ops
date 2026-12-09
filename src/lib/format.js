export function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const idx = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const val = bytes / 1024 ** idx;
  return `${val.toFixed(idx === 0 ? 0 : 1)} ${units[idx]}`;
}

export function formatRate(bps) {
  if (!Number.isFinite(bps) || bps <= 0) return '0 B/s';
  return `${formatBytes(bps)}/s`;
}

export function formatUptime(sec) {
  if (!Number.isFinite(sec) || sec <= 0) return '-';
  const d = Math.floor(sec / 86400);
  const h = Math.floor((sec % 86400) / 3600);
  const m = Math.floor((sec % 3600) / 60);
  if (d > 0) return `${d} hari ${h} jam`;
  if (h > 0) return `${h} jam ${m} mnt`;
  return `${m} menit`;
}

export function formatWibTime(isoOrSql) {
  if (!isoOrSql) return '-';
  const normalized = isoOrSql.includes('T') ? isoOrSql : `${isoOrSql.replace(' ', 'T')}Z`;
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) return isoOrSql;
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

export const ZONE_META = {
  kasir_lan: { label: 'Jalur Kasir', badge: 'bg-sky-50 text-sky-700 border-sky-200' },
  admin_lan: { label: 'Jalur Kantor', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  tailscale: { label: 'Tailscale', badge: 'bg-violet-50 text-violet-700 border-violet-200' },
  localhost: { label: 'Lokal Server', badge: 'bg-slate-100 text-slate-700 border-slate-200' },
  docker: { label: 'Internal', badge: 'bg-amber-50 text-amber-700 border-amber-200' },
  external: { label: 'Luar', badge: 'bg-rose-50 text-rose-700 border-rose-200' },
};
