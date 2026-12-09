import React, { useEffect, useMemo, useState } from 'react';
import { ChevronDown, Download, EyeOff, Play, RefreshCw, Search, Square } from 'lucide-react';
import { openLogStream, opsFetch } from '../lib/api';

function formatLogRow(entry) {
  return `${entry.source} | ${entry.dateLabel} | ${entry.timeLabel} | ${entry.clientIdentity} | ${entry.message}${entry.durationMs == null ? '' : ` | ${entry.durationMs} ms`}`;
}

const sourceColors = ['bg-blue-100 text-blue-900', 'bg-violet-100 text-violet-900', 'bg-cyan-100 text-cyan-900', 'bg-indigo-100 text-indigo-900'];

function logTime(line) {
  if (Number.isFinite(line.epochMs)) return line.epochMs;
  const date = line.dateLabel?.match(/(\d{2})-(\d{2})-(\d{4})/);
  const time = line.timeLabel?.match(/\d{2}:\d{2}:\d{2}/);
  return date && time ? Date.parse(`${date[3]}-${date[2]}-${date[1]}T${time[0]}+07:00`) || 0 : 0;
}

export default function LogsTab({ containers, initialContainer }) {
  const [selected, setSelected] = useState(() => [initialContainer || containers?.[0]?.name || 'arasa_api']);
  const [bySource, setBySource] = useState({});
  const [search, setSearch] = useState('');
  const [levelFilter, setLevelFilter] = useState('ALL');
  const [hideHealth, setHideHealth] = useState(true);
  const [streaming, setStreaming] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);
  const sources = [...new Set([...containers.map((c) => c.name), ...selected])].sort();

  useEffect(() => {
    if (initialContainer) setSelected([initialContainer]);
  }, [initialContainer]);

  useEffect(() => {
    const controller = new AbortController();
    setError('');
    setLoading(false);
    if (!selected.length) return;

    if (streaming) {
      setBySource({});
      const stops = selected.map((source) => openLogStream(source, (entry) => {
        if (!controller.signal.aborted) setBySource((prev) => ({ ...prev, [source]: [...(prev[source] || []).slice(-299), entry] }));
      }, (msg) => {
        if (!controller.signal.aborted) setError((prev) => [prev, `${source}: ${msg}`].filter(Boolean).join(' · '));
      }));
      return () => { controller.abort(); stops.forEach((stop) => stop()); };
    }

    if (!reload) return;
    setLoading(true);
    Promise.allSettled(selected.map((source) => opsFetch(`/api/containers/${encodeURIComponent(source)}/logs?tail=300`, {
      signal: AbortSignal.any([controller.signal, AbortSignal.timeout(8000)]),
    }))).then((results) => {
      if (controller.signal.aborted) return;
      setBySource((prev) => ({ ...prev, ...Object.fromEntries(results.flatMap((result, i) => result.status === 'fulfilled' ? [[selected[i], result.value.lines || []]] : [])) }));
      setError(results.flatMap((result, i) => result.status === 'rejected' ? [`${selected[i]}: ${result.reason.message}`] : []).join(' · '));
      setLoading(false);
    });
    return () => controller.abort();
  }, [selected, streaming, reload]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return selected.flatMap((source) => (bySource[source] || []).map((line) => ({ ...line, source }))).filter((l) => {
      if (hideHealth && l.isHealthNoise) return false;
      if (levelFilter === 'WARN' && l.level !== 'WARN' && l.level !== 'ERROR') return false;
      if (levelFilter === 'ERROR' && l.level !== 'ERROR') return false;
      if (!q) return true;
      return (
        l.source.toLowerCase().includes(q) || l.message.toLowerCase().includes(q) ||
        l.clientIdentity.toLowerCase().includes(q) ||
        l.dateLabel.toLowerCase().includes(q)
      );
    }).reverse().sort((a, b) => logTime(b) - logTime(a)).slice(0, 800);
  }, [bySource, selected, search, levelFilter, hideHealth]);

  function handleDownload() {
    const content = filtered.map(formatLogRow).join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'aktivitas-layanan.txt';
    a.click();
    URL.revokeObjectURL(url);
  }

  function refreshSnapshot() {
    setReload((value) => value + 1);
  }

  return (
    <div className="space-y-4">
      <section aria-labelledby="activity-heading" className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="activity-heading" className="text-lg font-bold text-slate-900">Aktivitas layanan</h2>
            <p className="text-sm text-slate-600 mt-0.5">Pantau kejadian terbaru dari layanan yang dipilih.</p>
          </div>
          <span className="text-xs font-medium text-slate-500 whitespace-nowrap">{filtered.length} aktivitas</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <details className="relative min-w-0">
            <summary className="flex min-h-11 list-none items-center justify-between rounded-xl border border-slate-300 bg-[#F6F8F7] px-3 text-sm font-medium">Sumber ({selected.length}) <ChevronDown size={16} aria-hidden="true" /></summary>
            <fieldset className="absolute z-20 mt-1 max-h-72 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white p-2 shadow-md">
              <legend className="sr-only">Pilih sumber aktivitas</legend>
              {sources.map((source, index) => (
                <label key={source} className="flex min-h-11 items-center gap-3 rounded-lg px-2 hover:bg-slate-50">
                  <input type="checkbox" checked={selected.includes(source)} onChange={(e) => {
                    const checked = e.target.checked;
                    setSelected((prev) => checked ? [...prev, source] : prev.filter((item) => item !== source));
                  }} />
                  <span className={`rounded px-2 py-1 text-xs font-semibold [overflow-wrap:anywhere] ${sourceColors[index % sourceColors.length]}`}>{source}</span>
                </label>
              ))}
            </fieldset>
          </details>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <label htmlFor="log-search-input" className="sr-only">
              Cari aktivitas
            </label>
            <input
              id="log-search-input"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari aktivitas, IP, atau nama PC..."
              className="w-full min-h-[44px] pl-10 pr-3 rounded-xl bg-[#F6F8F7] border border-slate-300 text-sm text-slate-900"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'ALL', label: 'Semua' },
              { id: 'WARN', label: 'Peringatan' },
              { id: 'ERROR', label: 'Error' },
            ].map((lv) => (
              <button
                key={lv.id}
                type="button"
                onClick={() => setLevelFilter(lv.id)}
                aria-pressed={levelFilter === lv.id}
                className={`min-h-11 px-3.5 rounded-full text-xs font-semibold border transition-colors ${
                  levelFilter === lv.id
                    ? 'bg-[#0B6B46] text-white border-[#0B6B46]'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {lv.label}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setHideHealth((v) => !v)}
              aria-pressed={hideHealth}
              className={`min-h-11 px-3.5 rounded-full text-xs font-semibold border inline-flex items-center gap-1.5 ${
                hideHealth
                  ? 'bg-[#ECFDF5] text-[#047857] border-emerald-200'
                  : 'bg-white text-slate-700 border-slate-200'
              }`}
            >
              <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sembunyikan cek rutin</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
                onClick={() => { setReload(0); setStreaming((v) => !v); }}
              className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 border ${
                streaming
                  ? 'bg-[#ECFDF5] text-[#047857] border-emerald-200'
                  : 'bg-slate-100 text-slate-700 border-slate-200'
              }`}
            >
              {streaming ? <Square className="w-3.5 h-3.5" aria-hidden="true" /> : <Play className="w-3.5 h-3.5" aria-hidden="true" />}
              <span>{streaming ? 'Jeda' : 'Lanjutkan'}</span>
            </button>

            {!streaming && (
              <button
                type="button"
                onClick={refreshSnapshot}
                disabled={loading || !selected.length}
                className="min-h-[40px] px-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-800 inline-flex items-center gap-1"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Muat Ulang</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleDownload}
              disabled={!filtered.length}
              className="min-h-[40px] px-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-800 inline-flex items-center gap-1"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Unduh</span>
            </button>
          </div>
        </div>
      </section>

      {error && (
        <div role="alert" className="rounded-xl bg-[#FEF2F2] border border-rose-200 px-4 py-3 text-sm text-[#B91C1C]">
          Gagal memuat aktivitas: {error}
        </div>
      )}

      <section aria-label="Daftar aktivitas" className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
        <div className="h-[58vh] overflow-y-auto divide-y divide-slate-100">
          {filtered.length === 0 ? (
            <div className="text-slate-600 py-12 px-4 text-center text-sm">
              {!selected.length ? 'Pilih sumber untuk melihat aktivitas.' : loading ? 'Mengambil aktivitas…' : 'Belum ada aktivitas yang cocok dengan filter sekarang.'}
            </div>
          ) : (
            filtered.map((line, i) => {
              const rowKey = `${i}-${line.timeLabel}-${line.message.slice(0, 14)}`;
              const isError = line.level === 'ERROR';
              const isWarning = line.level === 'WARN';
              const levelClass = isError ? 'text-[#B91C1C] bg-[#FEF2F2]' : isWarning ? 'text-[#B45309] bg-[#FFFBEB]' : 'text-[#047857] bg-[#ECFDF5]';

              return (
                <article key={rowKey} className="space-y-2 px-4 py-3 sm:px-5">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 [&>span]:[overflow-wrap:anywhere]">
                    <span className={`rounded px-2 py-1 font-semibold ${sourceColors[sources.indexOf(line.source) % sourceColors.length]}`}>{line.source}</span>
                    <span>{line.dateLabel}</span><span>{line.timeLabel}</span><span>{line.clientIdentity}</span>
                  </div>
                  <div className="flex items-start justify-between gap-2">
                    <p className="min-w-0 text-sm leading-6 [overflow-wrap:anywhere]">{line.message}</p>
                    <span className={`shrink-0 rounded px-2 py-1 text-xs font-semibold tabular-nums ${levelClass}`}>
                      {Number.isFinite(line.durationMs) ? `${line.durationMs} ms · ` : ''}{isError ? 'Error' : isWarning ? 'Peringatan' : 'Normal'}
                    </span>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
