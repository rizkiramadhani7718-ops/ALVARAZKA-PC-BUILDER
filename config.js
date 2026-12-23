/* =====================================================================
   CONFIG.JS : SEMUA DATA YANG BOLEH ANDA EDIT (harga, rekening, QRIS, WA)
   Setelah mengubah file ini, upload ulang ke GitHub.
   ===================================================================== */
window.CONFIG = {
  store: "ALVARAZKA PC BUILDER",
  tagline: "YOUR ULTIMATE PC SOLUTION",
  wa: "081915235774",                    // nomor WhatsApp admin
  logo: "Logo Alvarazka PC Builder.png",                              // contoh: "assets/images/logo.png" (kosongkan = ikon bawaan)
  qris: "qrisiki.jpeg",        // taruh gambar QRIS di folder assets/images
  bank: { name: "Bank Jago ", account: "103511259263", holder: "Muhammad Rizki Rama" },

  // Passcode admin (disimpan sebagai hash SHA-256). Default passcode: alvarazka2026
  // Ganti: buka website Anda di alamat #/hash, ketik passcode baru, salin hash-nya ke sini.
  adminHash: "b68129b09798d9ce1608485efd023a4ef101e064b44fd86ca267ab9f2f4bd751",

  // Layanan & harga (sesuai poster). active:false = disembunyikan.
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
