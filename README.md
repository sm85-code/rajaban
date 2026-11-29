# Rajaban

Pencatatan iuran kegiatan **Peringatan Isra' Mi'raj Nabi Muhammad SAW, Haul Masyayikh, dan Khotmil Qur'an wal Kutub Pondok Pesantren Bani Husen Pangandaran**. Antarmuka berbahasa Indonesia. Aplikasi berjalan di Cloudflare Workers (paket gratis) dengan database D1. Tidak ada proses di VPS.

Halaman publik menampilkan tab **Khataman** (tabel Catatan Pembayaran Iuran Kegiatan). Tab **Non-Khataman** dan **Menu 2** masih bertuliskan "Segera hadir".

## Tumpukan

Next.js (ekspor statis) dilayani sebagai aset Workers. API dan sesi ada di Worker kecil (`worker/index.ts`) yang memakai D1. OpenNext tidak dipakai: paket Workers Free membatasi CPU 10 ms per permintaan, dan runtime server Next.js biasanya melewati batas itu. Aset statis di paket gratis tidak dihitung sebagai permintaan Worker. Pratinjau lokal memakai Wrangler dan Miniflare.

## Peran

| Peran | Melihat | Mengubah |
| --- | --- | --- |
| Publik (tanpa masuk) | Tab Khataman | — |
| Admin | Semua data | Semua data, termasuk akun dan peran |
| Bendahara Khataman | Semua data | Data Khataman |
| Bendahara Non-Khataman | Semua data | Data Non-Khataman (belum ada isian) |

Kata sandi di-hash dengan PBKDF2-SHA256, 10.000 iterasi, dan garam acak per akun. Jumlah iterasi dipilih agar masuk masih muat di batas CPU 10 ms. Sesi berupa cookie `HttpOnly` + `SameSite=Lax`. Token sesi disimpan sebagai hash SHA-256. Tidak ada kata sandi di repositori.

Iuran laki-laki Rp 410.000, perempuan Rp 510.000. **Bayar** adalah jumlah cicilan. **Sisa** = iuran − Bayar. Tanpa cicilan: Belum Bayar. Ada cicilan dan sisa bukan 0: Sudah Mencicil. Sisa 0: Sudah Lunas. L/P dan Tingkat boleh kosong (opsi "— pilih —"). Jika L/P kosong, Sisa ditampilkan "—" dan Keterangan menjadi Belum Bayar bila belum ada cicilan, atau Sudah Mencicil bila sudah ada. Migrasi `0002` menanam 26 santri Khataman tanpa L/P, Tingkat, dan pembayaran. Admin dan Bendahara Khataman dapat mengubah nama, L/P, Tingkat, serta menghapus santri.

## Menjalankan lokal

Perlu Node.js 22.

```bash
npm ci
npm test
npm run build
npm run db:migrate:local
ADMIN_USERNAME=admin ADMIN_PASSWORD='ganti-dengan-sandi-panjang' ADMIN_DISPLAY_NAME='Admin' npm run seed:admin
npm run preview
```

Buka http://127.0.0.1:8787 . `npm run preview` menjalankan `wrangler dev` (Miniflare, D1 lokal). Perintah seed menolak jika sudah ada admin. Jangan menyimpan kata sandi di berkas repositori.

## Deploy

Lakukan berurutan. Zona DNS `banihusen.web.id` harus sudah berada di akun Cloudflare yang sama sebelum hostname dikaitkan.

### 1. Buat database D1

```bash
npx wrangler login
npx wrangler d1 create rajaban
```

Salin `database_id` dari keluaran perintah itu ke `database_id` di `wrangler.jsonc` (pengganti `00000000-0000-0000-0000-000000000000`). UUID database bukan rahasia; commit perubahan itu. Binding-nya bernama `DB`, nama database `rajaban`.

### 2. Terapkan migrasi

```bash
npx wrangler d1 migrations apply rajaban --remote
```

Migrasi ada di `migrations/`. Wrangler mencatat migrasi yang sudah jalan, jadi perintah ini aman diulang.

### 3. Set secrets

**Rahasia repositori GitHub** (Settings → Secrets and variables → Actions), belum diisi:

- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_ACCOUNT_ID`

Buat token di https://dash.cloudflare.com/profile/api-tokens dengan izin:

- Account → Workers Scripts → Edit
- Account → D1 → Edit
- Account → Workers Observability → Edit
- Zone → Workers Routes → Edit
- Zone → DNS → Edit

Zona dibatasi ke `banihusen.web.id`. Account ID ada di URL dasbor (`dash.cloudflare.com/<account_id>`).

**Tidak ada secret Worker.** Jangan menjalankan `wrangler secret put` untuk kata sandi. Aplikasi tidak membaca secret runtime. Admin pertama dibuat sekali dengan variabel lingkungan, bukan dengan nilai di git:

```bash
ADMIN_USERNAME=admin ADMIN_PASSWORD='sandi-yang-tidak-masuk-git' ADMIN_DISPLAY_NAME='Nama Admin' npm run seed:admin -- --remote
```

Ulangan perintah ini gagal jika admin sudah ada. Deploy dari mesin sendiri memakai sesi `wrangler login`, atau variabel `CLOUDFLARE_API_TOKEN` dan `CLOUDFLARE_ACCOUNT_ID` yang sama.

### 4. Deploy

```bash
npm run deploy
```

Perintah itu membangun Next.js lalu menjalankan `wrangler deploy`.

### 5. Domain kustom `rajaban.banihusen.web.id`

`wrangler.jsonc` sudah berisi:

```jsonc
"routes": [
  { "pattern": "rajaban.banihusen.web.id", "custom_domain": true }
]
```

Saat deploy, Wrangler mengikat hostname itu dan membuat catatan DNS jika zona `banihusen.web.id` ada di akun yang sama. Tidak perlu langkah dasbor terpisah selama zona sudah aktif.

Jika deploy gagal karena zona belum ada, tambahkan zona `banihusen.web.id` ke akun, lalu deploy lagi. Untuk mencoba Worker tanpa domain dulu, hapus sementara blok `routes`, deploy, kembalikan blok itu, lalu deploy sekali lagi.

## GitHub Actions

`.github/workflows/deploy.yml` berjalan pada push ke `main` dan lewat *workflow dispatch*. Alurnya: `npm ci`, tes, build, `wrangler d1 migrations apply rajaban --remote`, lalu `wrangler deploy`. Workflow memakai rahasia `CLOUDFLARE_API_TOKEN` dan `CLOUDFLARE_ACCOUNT_ID`. Selama `database_id` di `wrangler.jsonc` masih placeholder, langkah migrasi jarak jauh akan gagal — itu diharapkan sampai langkah 1 selesai dan perubahannya di-commit ke `main`.

## Pengembangan

```bash
npm test          # logika Sisa, Keterangan, rupiah, hash, dan validasi
npm run typecheck
npm run cf-typegen   # setelah mengubah wrangler.jsonc
```
