# ALVARAZKA PC BUILDER: Website Statis (siap upload ke GitHub)

Tanpa Supabase, tanpa server, tanpa build. Cukup HTML + CSS + JS.

## Isi folder
```
index.html  style.css  app.js
config.js            <- EDIT DI SINI: harga, WhatsApp, rekening, QRIS, FAQ, passcode admin
data/status.json     <- status pesanan yang dilihat pelanggan (diperbarui admin)
assets/images/       <- taruh qris.jpg (dan logo.png jika ada)
assets/icons/favicon.svg
```

## Upload ke GitHub dan online (gratis)
1. Ekstrak zip. Di github.com buat repository baru (Public), misalnya `alvarazka`.
2. Klik **Add file > Upload files**, seret SEMUA ISI folder (index.html harus di paling luar, folder assets dan data ikut), lalu **Commit changes**.
3. **Settings > Pages > Deploy from a branch > main > / (root) > Save**.
4. Tunggu 1-2 menit. Link: `https://USERNAME.github.io/alvarazka/`

## Sebelum dibagikan
- Taruh gambar QRIS di `assets/images/qris.jpg` (atau ubah nama di config.js).
- Isi nama bank, nomor rekening, nama pemilik di `config.js`.
- Ganti passcode admin (default `alvarazka2026`): buka `LINK-ANDA/#/hash`, ketik passcode baru, salin hasilnya ke `adminHash` di config.js.
- Mengubah harga/paket: edit daftar `services` di config.js, upload ulang file itu.

## Cara kerja order (tanpa database)
1. Pelanggan isi form, dapat nomor order, kode tracking, dan invoice (disimpan di browser pelanggan).
2. Pelanggan menekan tombol **Kirim Order via WhatsApp**. Pesan ke WA Anda berisi detail order dan "kode impor".
3. Anda buka `LINK-ANDA/#/admin`, login, tab **Order & Tracking**, tempel pesan WA itu, klik **Impor Order**.
4. Pelanggan membayar (QRIS/transfer) dan mengirim bukti lewat WhatsApp. Anda cek, lalu ubah status pembayaran dan status pengerjaan di panel admin.
5. Tab **Publikasi & Backup > Unduh status.json**, lalu upload file itu ke folder `data` di GitHub (replace). Dalam sekitar 1 menit pelanggan melihat status terbaru di **Cek Pesanan** (dicek ulang otomatis tiap 30 detik).

## Batasan (karena tanpa server)
- Order baru masuk ke Anda lewat WhatsApp, bukan otomatis ke dashboard.
- Bukti pembayaran dikirim lewat WhatsApp (tidak bisa diunggah ke website).
- Data admin tersimpan di browser yang Anda pakai. Unduh backup secara berkala.
- Status baru terlihat pelanggan setelah Anda upload `status.json`.
- Nomor order memakai kode acak (ALV-20261221-K7QM), bukan urutan 001.
- Passcode admin hanya pagar ringan; data pelanggan tidak ada di GitHub, jadi tidak bocor dari repository. `status.json` tidak memuat nama/WA, dan kode tracking hanya tersimpan dalam bentuk hash.
