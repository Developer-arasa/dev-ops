# ARASA Ops Console — Design System (`DESIGN.md`)

Dial: ENERGY 2 / RHYTHM 2 / MOTION 1

## Design Read
Ops monitor mobile-first untuk developer & pemilik ARASA ERP, dengan bahasa visual bersih bernuansa emerald-putih: status server menjadi fokus utama, diikuti panel perhatian, metrik resource, layanan, dan aktivitas yang mudah dipindai di HP.

## Color Palette (Verified WCAG AA)
- **Canvas**: `#F6F8F7` (off-white sejuk, tidak menyilaukan di layar HP; teks `#475569` di atasnya = `7.17:1`)
- **Surface Card**: `#FFFFFF` (border `#E2E8F0` hairline, teks utama `#0F172A` = `17.85:1`, teks sekunder `#475569` = `7.58:1`)
- **Primary / Accent**: `#0B6B46` (Forest Emerald; teks `#FFFFFF` di atasnya = `6.55:1`, `#ECFDF5` = `6.22:1`; digunakan khusus pada 1 Hero Card status server, tombol aksi utama, dan pill tab aktif)
- **Semantic Status** (selalu berpasangan dengan ikon & label teks):
  - Sehat: `#047857` di `#ECFDF5` (`5.21:1`)
  - Peringatan: `#B45309` di `#FFFBEB` (`4.84:1`)
  - Mati / Error: `#B91C1C` di `#FEF2F2` (`5.91:1`)
- **Aktivitas**: permukaan putih dengan pemisah antarbaris; tingkat kejadian memakai ikon dan label teks.

## Typography
- **UI Sans**: `Inter`, `system-ui`, `-apple-system`, sans-serif — bersih dan terbaca cepat di layar kecil; angka metrik pakai `tabular-nums`.
- **Mono**: `JetBrains Mono`, `ui-monospace` — khusus identitas teknis; pesan aktivitas menggunakan font sans.

## Radii & Elevation
- Cards: `16px` (`rounded-2xl`), border `1px solid #E2E8F0`, tanpa drop shadow berat.
- Inputs & Action Buttons: `12px` (`rounded-xl`), tinggi minimal `44px`.
- Filter Pills & Quick-Action Icons: `rounded-full` / `rounded-2xl` untuk membedakan kontrol filter dari kartu data.

## One-Line Reasons (R-31)
- **Kenapa `#0B6B46` & `#F6F8F7`**: Menjaga identitas hijau-putih dan keterbacaan tinggi di luar ruangan lewat HP.
- **Kenapa status dulu**: Ringkasan menampilkan kondisi dan waktu pembaruan sebelum metrik; aksi menuju aktivitas tetap tersedia di tiap container tanpa mengulang navigasi.
- **Kenapa daftar hingga tablet**: Daftar container tetap ringkas di layar sempit; tabel detail muncul mulai breakpoint `lg:`.
- **Kenapa MOTION 1**: Aplikasi ops memprioritaskan respons instan dan stabilitas angka real-time tanpa animasi hiasan berulang.
