import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Edit2, Plus, RefreshCw, Trash2, UserCheck, X } from 'lucide-react';
import { opsFetch } from '../lib/api';

const EMPTY_FORM = {
  username: '',
  nama_lengkap: '',
  role: 'kasir',
  cabang_id: '',
  sumber_uuid: '',
  password: '',
  pin: '',
  is_active: true,
};

export default function UsersTab() {
  const [users, setUsers] = useState([]);
  const [meta, setMeta] = useState({ bridgeReady: true, outlets: [], sumber: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  async function loadAll() {
    setLoading(true);
    setError('');
    try {
      const [uRes, mRes] = await Promise.all([
        opsFetch('/api/erp/users?all=true'),
        opsFetch('/api/erp/users/meta').catch(() => ({ bridgeReady: false, outlets: [], sumber: [] })),
      ]);
      setUsers(uRes.users || []);
      setMeta({ bridgeReady: uRes.bridgeReady, outlets: mRes.outlets || [], sumber: mRes.sumber || [] });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  useEffect(() => {
    if (!modalOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setModalOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modalOpen]);

  function openCreate() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  }

  function openEdit(u) {
    setEditingId(u.id);
    setForm({
      username: u.username || '',
      nama_lengkap: u.nama_lengkap || '',
      role: u.role || 'kasir',
      cabang_id: u.cabang_id ?? '',
      sumber_uuid: u.sumber_uuid || '',
      password: '',
      pin: '',
      is_active: u.is_active !== false,
    });
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = {
        username: form.username.trim(),
        nama_lengkap: form.nama_lengkap.trim(),
        role: form.role,
        cabang_id: form.cabang_id === '' ? null : Number(form.cabang_id),
        sumber_uuid: form.role === 'produksi' ? form.sumber_uuid || null : null,
        is_active: Boolean(form.is_active),
      };
      if (form.password.trim()) payload.password = form.password.trim();
      if (form.pin.trim()) payload.pin = form.pin.trim();

      if (editingId) {
        await opsFetch(`/api/erp/users/${editingId}`, { method: 'PUT', body: payload });
      } else {
        await opsFetch('/api/erp/users', { method: 'POST', body: payload });
      }
      setModalOpen(false);
      await loadAll();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDeactivate(u) {
    if (!window.confirm(`Nonaktifkan akun "${u.username}"?`)) return;
    try {
      await opsFetch(`/api/erp/users/${u.id}`, { method: 'DELETE' });
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-slate-900">Kelola Akun ERP</h2>
          <p className="text-xs text-slate-600">Tambah akun, ubah username, kata sandi, PIN, atau matikan akses.</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadAll}
            disabled={loading}
            aria-label="Muat ulang daftar akun"
            className="min-h-[44px] px-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-800 inline-flex items-center gap-1.5"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin motion-reduce:animate-none' : ''}`} aria-hidden="true" />
            <span className="hidden sm:inline">Muat Ulang</span>
          </button>

          <button
            type="button"
            onClick={openCreate}
            className="min-h-[44px] px-4 rounded-xl bg-[#0B6B46] hover:bg-[#09583A] text-white font-semibold text-xs inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Tambah Akun</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-[#FEF2F2] border border-rose-200 px-4 py-3 text-sm text-[#B91C1C] flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <div className="space-y-3 md:hidden">
        {users.map((u) => (
          <div key={u.id} className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-mono font-bold text-base text-slate-900">{u.username}</div>
                <div className="text-xs text-slate-600">{u.nama_lengkap}</div>
              </div>
              <span
                className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full ${
                  u.is_active ? 'bg-[#ECFDF5] text-[#047857]' : 'bg-[#FEF2F2] text-[#B91C1C]'
                }`}
              >
                {u.is_active ? <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" /> : <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />}
                <span>{u.is_active ? 'Aktif' : 'Mati'}</span>
              </span>
            </div>

            <div className="flex flex-wrap gap-2 text-xs">
              <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 font-semibold uppercase font-mono">
                {u.role}
              </span>
              {(u.cabang_nama || u.cabang_id) && (
                <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700">
                  {u.cabang_nama || `Outlet #${u.cabang_id}`}
                </span>
              )}
              {u.sumber_nama && (
                <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700">{u.sumber_nama}</span>
              )}
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => openEdit(u)}
                className="flex-1 min-h-[44px] rounded-xl bg-[#0B6B46] hover:bg-[#09583A] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
              >
                <Edit2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Ubah Akun</span>
              </button>
              {u.is_active && (
                <button
                  type="button"
                  onClick={() => handleDeactivate(u)}
                  className="min-h-[44px] px-4 rounded-xl bg-[#FEF2F2] hover:bg-rose-100 border border-rose-200 text-xs font-semibold text-[#B91C1C] inline-flex items-center justify-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Matikan</span>
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="hidden md:block rounded-2xl bg-white border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F6F8F7] text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-5 py-3">Username</th>
                <th className="px-5 py-3">Nama</th>
                <th className="px-5 py-3">Peran</th>
                <th className="px-5 py-3">Outlet / Stasiun</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50">
                  <td className="px-5 py-3.5 font-mono font-bold text-slate-900">{u.username}</td>
                  <td className="px-5 py-3.5 text-slate-800">{u.nama_lengkap}</td>
                  <td className="px-5 py-3.5">
                    <span className="text-xs font-mono font-semibold uppercase px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800">
                      {u.role}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-600">
                    {u.cabang_nama || (u.cabang_id ? `Outlet #${u.cabang_id}` : 'Semua Outlet')}
                    {u.sumber_nama ? ` · ${u.sumber_nama}` : ''}
                  </td>
                  <td className="px-5 py-3.5">
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full ${
                        u.is_active ? 'bg-[#ECFDF5] text-[#047857]' : 'bg-[#FEF2F2] text-[#B91C1C]'
                      }`}
                    >
                      {u.is_active ? <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" /> : <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />}
                      <span>{u.is_active ? 'Aktif' : 'Nonaktif'}</span>
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEdit(u)}
                        className="min-h-[38px] px-3.5 rounded-xl bg-[#0B6B46] hover:bg-[#09583A] text-xs font-semibold text-white inline-flex items-center gap-1.5"
                      >
                        <Edit2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Ubah</span>
                      </button>
                      {u.is_active && (
                        <button
                          type="button"
                          onClick={() => handleDeactivate(u)}
                          className="min-h-[38px] px-3.5 rounded-xl bg-[#FEF2F2] hover:bg-rose-100 border border-rose-200 text-xs font-semibold text-[#B91C1C] inline-flex items-center gap-1.5"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Matikan</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {users.length === 0 && !loading && (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-slate-600">
                    Belum ada data akun ERP.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div role="dialog" aria-modal="true" aria-labelledby="user-modal-title" className="fixed inset-0 z-50 bg-slate-900/60 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full max-w-lg rounded-t-3xl sm:rounded-2xl bg-white border border-slate-200 p-6 space-y-4 max-h-[90vh] overflow-y-auto shadow-xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-[#0B6B46]" aria-hidden="true" />
                <h3 id="user-modal-title" className="text-base font-bold text-slate-900">
                  {editingId ? 'Ubah Akun ERP' : 'Tambah Akun Baru'}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Tutup dialog"
                onClick={() => setModalOpen(false)}
                className="min-h-[40px] min-w-[40px] rounded-xl hover:bg-slate-100 flex items-center justify-center text-slate-600"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="f-username" className="block text-xs font-semibold text-slate-700 mb-1">Username</label>
                  <input
                    id="f-username"
                    type="text"
                    required
                    minLength={3}
                    value={form.username}
                    onChange={(e) => setForm({ ...form, username: e.target.value })}
                    className="w-full min-h-[44px] rounded-xl bg-[#F6F8F7] border border-slate-300 px-3 text-sm font-mono text-slate-900"
                  />
                </div>
                <div>
                  <label htmlFor="f-nama" className="block text-xs font-semibold text-slate-700 mb-1">Nama Lengkap</label>
                  <input
                    id="f-nama"
                    type="text"
                    required
                    value={form.nama_lengkap}
                    onChange={(e) => setForm({ ...form, nama_lengkap: e.target.value })}
                    className="w-full min-h-[44px] rounded-xl bg-[#F6F8F7] border border-slate-300 px-3 text-sm text-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="f-role" className="block text-xs font-semibold text-slate-700 mb-1">Peran</label>
                  <select
                    id="f-role"
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value })}
                    className="w-full min-h-[44px] rounded-xl bg-[#F6F8F7] border border-slate-300 px-3 text-sm text-slate-900"
                  >
                    <option value="kasir">kasir</option>
                    <option value="spv">spv</option>
                    <option value="produksi">produksi</option>
                    <option value="admin">admin</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="f-outlet" className="block text-xs font-semibold text-slate-700 mb-1">Outlet</label>
                  {meta.outlets.length > 0 ? (
                    <select
                      id="f-outlet"
                      value={form.cabang_id}
                      onChange={(e) => setForm({ ...form, cabang_id: e.target.value })}
                      className="w-full min-h-[44px] rounded-xl bg-[#F6F8F7] border border-slate-300 px-3 text-sm text-slate-900"
                    >
                      <option value="">Semua Outlet</option>
                      {meta.outlets.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.nama}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      id="f-outlet"
                      type="number"
                      min="1"
                      value={form.cabang_id}
                      onChange={(e) => setForm({ ...form, cabang_id: e.target.value })}
                      placeholder="ID outlet (opsional)"
                      className="w-full min-h-[44px] rounded-xl bg-[#F6F8F7] border border-slate-300 px-3 text-sm text-slate-900"
                    />
                  )}
                </div>
              </div>

              {form.role === 'produksi' && (
                <div>
                  <label htmlFor="f-sumber" className="block text-xs font-semibold text-slate-700 mb-1">Stasiun Produksi</label>
                  {meta.sumber.length > 0 ? (
                    <select
                      id="f-sumber"
                      required
                      value={form.sumber_uuid}
                      onChange={(e) => setForm({ ...form, sumber_uuid: e.target.value })}
                      className="w-full min-h-[44px] rounded-xl bg-[#F6F8F7] border border-slate-300 px-3 text-sm text-slate-900"
                    >
                      <option value="">Pilih Stasiun</option>
                      {meta.sumber.map((s) => (
                        <option key={s.uuid} value={s.uuid}>
                          {s.kode} - {s.nama}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      id="f-sumber"
                      type="text"
                      required
                      value={form.sumber_uuid}
                      onChange={(e) => setForm({ ...form, sumber_uuid: e.target.value })}
                      placeholder="UUID stasiun produksi"
                      className="w-full min-h-[44px] rounded-xl bg-[#F6F8F7] border border-slate-300 px-3 text-sm font-mono text-slate-900"
                    />
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="f-pass" className="block text-xs font-semibold text-slate-700 mb-1">
                    {editingId ? 'Password Baru (opsional)' : 'Password'}
                  </label>
                  <input
                    id="f-pass"
                    type="password"
                    required={!editingId}
                    minLength={4}
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    className="w-full min-h-[44px] rounded-xl bg-[#F6F8F7] border border-slate-300 px-3 text-sm text-slate-900"
                  />
                </div>
                {(form.role === 'spv' || form.role === 'admin') && (
                  <div>
                    <label htmlFor="f-pin" className="block text-xs font-semibold text-slate-700 mb-1">PIN Otorisasi (opsional)</label>
                    <input
                      id="f-pin"
                      type="password"
                      value={form.pin}
                      onChange={(e) => setForm({ ...form, pin: e.target.value })}
                      className="w-full min-h-[44px] rounded-xl bg-[#F6F8F7] border border-slate-300 px-3 text-sm text-slate-900"
                    />
                  </div>
                )}
              </div>

              {editingId && (
                <label className="flex items-center gap-2.5 text-sm font-medium text-slate-800 pt-1">
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                    className="w-5 h-5 rounded"
                  />
                  <span>Akun aktif</span>
                </label>
              )}

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="min-h-[46px] px-4 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="min-h-[46px] px-5 rounded-xl bg-[#0B6B46] hover:bg-[#09583A] disabled:opacity-50 text-white font-semibold text-sm"
                >
                  {saving ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
