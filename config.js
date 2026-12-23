/* =====================================================================
   CONFIG.JS: isi 2 data dari Supabase (lihat PANDUAN-SETUP.md langkah 3)
   Gunakan anon / publishable key. JANGAN PERNAH memakai service_role key.
   Bank, QRIS, logo, WhatsApp, dan harga diatur dari dashboard admin.
   ===================================================================== */
window.CONFIG = {
  supabaseUrl: "https://xxxxx.supabase.co",      // contoh: https://abcdxyz.supabase.co
  supabaseKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF2c2Vwanp6aHh2enFxaWN3Y3BsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTgwMzU5MzUsImV4cCI6MjExMzYxMTkzNX0.EDl_GOXDXqTVzBq2J4NK7bvmfvepq2IFcS9XZC6GePQ",          // key panjang yang diawali eyJ...
 services: [
    { id: "maint-standar", cat: "Maintenance", name: "Maintenance Paket Standar", price: 150000, features: ["Cleaning Hardware Tanpa Bongkar", "Cleaning Debu Dari Casing", "Ganti Pasta Processor"] },
    { id: "maint-plus", cat: "Maintenance", name: "Maintenance Paket Plus", price: 250000, features: ["Cleaning Hardware (Bongkar Sebagian Komponen)", "Cleaning Debu Dari Casing", "Ganti Pasta Processor"] },
    { id: "maint-prime", cat: "Maintenance", name: "Maintenance Paket Prime", price: 350000, features: ["Cleaning Hardware", "Bongkar Seluruh Hardware", "Cleaning Casing Luar Dalam", "Setup Kabel", "Ganti Pasta Processor"] },
    { id: "os-tanpa", cat: "Install Ulang", name: "Install Ulang Tanpa Aktivasi", price: 150000, features: ["Install ulang komputer"] },
    { id: "os-aktivasi", cat: "Install Ulang", name: "Install Ulang Plus Aktivasi", price: 300000, features: ["Windows 11 Pro Original", "MS Office 2026/2019/2021 Professional Plus Original"] },
    { id: "rakit", cat: "Rakit / Upgrade", name: "Rakit / Upgrade Komputer", price: 500000, note: "Di luar harga part", features: ["Setup Kabel", "Install Windows & Office Original"] }
  ],
  faq: [
    ["Apakah harus membuat akun?", "Tidak. Isi formulir order, lalu kirim ke admin lewat WhatsApp dan simpan nomor order serta kode tracking."],
    ["Apakah harga sudah termasuk transportasi?", "Belum. Biaya transportasi disepakati dengan admin lalu ditambahkan ke invoice."],
    ["Bagaimana cara membayar?", "Lewat QRIS atau transfer bank. Kirim bukti pembayaran ke admin via WhatsApp, lalu admin memverifikasinya."],
    ["Bagaimana memantau pengerjaan?", "Buka Cek Pesanan, masukkan nomor order dan kode tracking. Status diperbarui admin dan tampil otomatis."],
    ["Rakit komputer sudah termasuk part?", "Belum. Rp500.000 adalah biaya jasa, di luar harga part."]
  ]
};
