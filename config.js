/* =====================================================================
   CONFIG.JS: isi 2 data dari Supabase (lihat PANDUAN-SETUP.md langkah 3)
   Gunakan anon / publishable key. JANGAN PERNAH memakai service_role key.
   Bank, QRIS, logo, WhatsApp, dan harga diatur dari dashboard admin.
   ===================================================================== */
window.CONFIG = {
  supabaseUrl: "https://xxxxx.supabase.co",      // contoh: https://abcdxyz.supabase.co
  supabaseKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF2c2Vwanp6aHh2enFxaWN3Y3BsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTgwMzU5MzUsImV4cCI6MjExMzYxMTkzNX0.EDl_GOXDXqTVzBq2J4NK7bvmfvepq2IFcS9XZC6GePQ",          // key panjang yang diawali eyJ...
  faq: [
    ["Apakah harus membuat akun?", "Tidak. Isi formulir order lalu simpan nomor order dan kode tracking Anda."],
    ["Apakah harga sudah termasuk transportasi?", "Belum. Biaya transportasi disepakati dengan admin lalu ditambahkan ke invoice."],
    ["Bagaimana cara membayar?", "Lewat QRIS atau transfer bank. Unggah bukti pembayaran, lalu admin memverifikasinya."],
    ["Bagaimana memantau pengerjaan?", "Buka Cek Pesanan, masukkan nomor order dan kode tracking. Status diperbarui otomatis."],
    ["Rakit komputer sudah termasuk part?", "Belum. Rp500.000 adalah biaya jasa, di luar harga part."]
  ]
};
