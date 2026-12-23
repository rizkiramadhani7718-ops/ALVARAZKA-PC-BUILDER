/* APP.JS: website ALVARAZKA PC BUILDER (HTML/CSS/JS + Supabase). Harga/bank/QRIS diatur dari dashboard admin. */
(() => {
const C = window.CONFIG, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const rp = n => 'Rp' + Number(n || 0).toLocaleString('id-ID');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = d => d ? new Date(d).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) : '-';
const STATUS = [['order_diterima', 'Order Diterima'], ['menunggu_pembayaran', 'Menunggu Pembayaran'], ['pembayaran_terverifikasi', 'Pembayaran Terverifikasi'], ['menunggu_antrean', 'Menunggu Antrean'], ['sedang_dikerjakan', 'Sedang Dikerjakan'], ['quality_control', 'Quality Control'], ['selesai', 'Selesai'], ['siap_diambil', 'Siap Diambil / Dikirim'], ['dibatalkan', 'Dibatalkan']];
const SL = Object.fromEntries(STATUS), PAY = { belum_dibayar: 'Belum Dibayar', menunggu_verifikasi: 'Menunggu Verifikasi', berhasil: 'Berhasil', ditolak: 'Ditolak' };
const LS = { get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch {} } };
const configured = window.supabase && C.supabaseUrl && C.supabaseKey && !/ISI_/.test(C.supabaseUrl + C.supabaseKey)
const sb = configured ? window.supabase.createClient(C.supabaseUrl, C.supabaseKey) : null
let S = { wa: '081915235774', store_name: 'ALVARAZKA PC BUILDER' }
const waUrl = (m, to = S.wa) => `https://wa.me/${String(to).replace(/^\+/, '').replace(/^0/, '62')}?text=${encodeURIComponent(m)}`
const myOrders = () => LS.get('alv_my', []), saveMine = (no, code) => LS.set('alv_my', [{ no, code, at: Date.now() }, ...myOrders().filter(x => x.no !== no)].slice(0, 30))
const notFound = m => `<div class="narrow card">${m}<p style="margin-top:12px"><a class="btn btn-o" href="#/cek">Cek Pesanan</a></p></div>`
const track = async (no, code) => (await sb.rpc('track_order', { p_no: no, p_code: code })).data
async function loadS() { const { data } = await sb.from('store_settings').select('*'); (data || []).forEach(r => { if (r.value) S[r.key] = r.value }); applyS() }
function applyS() {
  $('#brand').innerHTML = (S.logo_url ? `<img src="${esc(S.logo_url)}" alt="" onerror="this.remove()">` : '<svg viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#0A1428"/><rect x="18" y="18" width="28" height="28" rx="4" fill="none" stroke="#19D3F3" stroke-width="4"/><rect x="26" y="26" width="12" height="12" fill="#1E6BFF"/></svg>') + '<span>ALVARAZKA <b>PC BUILDER</b></span>'
  $('#fname').textContent = S.store_name; $('#fwa').textContent = S.wa; $('#wafab').href = waUrl('Halo ' + S.store_name + ', saya ingin bertanya.')
}
function timeline(o) {
  const idx = STATUS.findIndex(s => s[0] === o.status), cancel = o.status === 'dibatalkan', pct = cancel ? 0 : Math.round(Math.max(idx, 0) / 7 * 100)
  return `<div class="kv"><b>${SL[o.status] || o.status}</b><b>${cancel ? 'Dibatalkan' : pct + '%'}</b></div><div class="bar2"><i style="width:${pct}%"></i></div>` +
    (cancel ? '<p class="err sm" style="margin-top:12px">Pesanan ini dibatalkan.</p>' : `<ol class="tl">${STATUS.slice(0, 8).map(([k, t], i) => `<li class="${i <= idx ? 'd' : 'f'}"><span>${i < idx ? '&#10003;' : i + 1}</span>${t}</li>`).join('')}</ol>`)
}
const views = {}
/* ---------- BERANDA ---------- */
views[''] = async app => {
  const { data } = await sb.from('services').select('*').eq('active', true).order('sort'), svc = data || [], cats = [...new Set(svc.map(s => s.category))]
  app.innerHTML = `<section class="hero"><div class="wrap"><p class="eyebrow">YOUR ULTIMATE PC SOLUTION</p><h1>Maintenance, install ulang &amp; rakit PC, dipesan dari HP Anda.</h1>
  <p class="lead">Pilih paket, isi formulir, bayar lewat QRIS atau transfer, lalu pantau status pengerjaan komputer Anda kapan saja.</p>
  <div class="row"><a class="btn btn-p" href="#/order">Order Sekarang</a><a class="btn btn-o" href="#/" data-scroll="harga">Lihat Harga</a><a class="btn btn-wa" target="_blank" rel="noopener" href="${waUrl('Halo ' + S.store_name + ', saya ingin konsultasi.')}">WhatsApp</a></div></div></section>
  <section class="sec wrap"><div class="grid g5">${[['Invoice otomatis', 'Setiap order langsung punya invoice yang bisa dicetak.'], ['QRIS & transfer', 'Pembayaran manual diverifikasi admin.'], ['Status terpantau', 'Timeline pengerjaan diperbarui otomatis.'], ['Tanpa akun', 'Cukup nomor order dan kode tracking.']].map(([t, d]) => `<div class="card"><h3>${t}</h3><p class="mut sm">${d}</p></div>`).join('')}</div></section>
  <section class="sec wrap" id="harga"><h2>Katalog Layanan &amp; Harga</h2>${cats.map(c => `<h3 class="cat">${esc(c)}</h3><div class="grid g3">${svc.filter(s => s.category === c).map(s => `<div class="card"><h3>${esc(s.name)}</h3><p class="price">${rp(s.price)}</p>${s.note ? `<p class="mut sm">${esc(s.note)}</p>` : ''}
  <ul class="feat hide" id="f-${s.id}">${s.features.map(f => `<li>${esc(f)}</li>`).join('')}</ul><div class="row" style="margin-top:12px"><button class="btn btn-o" data-detail="${s.id}">Detail</button><a class="btn btn-p" href="#/order?service=${s.id}">Order Sekarang</a></div></div>`).join('')}</div>`).join('') || '<p class="mut">Layanan belum tersedia.</p>'}
  <p class="mut sm" style="margin-top:20px">Semua biaya belum termasuk transportasi ke lokasi.</p></section>
  <section class="sec wrap"><h2>Prosedur Pemesanan</h2><div class="grid g5">${['Pilih paket dan isi formulir', 'Dapat nomor order, kode tracking, invoice', 'Bayar via QRIS/transfer, unggah bukti', 'Admin verifikasi dan mengerjakan', 'Pantau status di Cek Pesanan'].map((t, i) => `<div class="card"><span class="big" style="color:var(--acc)">${i + 1}</span><p class="sm">${t}</p></div>`).join('')}</div></section>
  <section class="sec wrap" id="faq" style="max-width:760px"><h2>FAQ</h2>${C.faq.map(([q, a]) => `<details class="card"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</section>`
  $$('[data-detail]', app).forEach(b => b.onclick = () => $('#f-' + b.dataset.detail).classList.toggle('hide'))
}
/* ---------- FORM ORDER ---------- */
views.order = async (app, p, q) => {
  const { data } = await sb.from('services').select('*').eq('active', true).order('sort'), svc = data || []
  let d = { name: '', wa: '', email: '', sid: q.get('service') || '', brand: '', specs: '', complaint: '', fulfil: 'antar', address: '', notes: '' }
  const fi = (k, l, x = '') => `<div><label class="l">${l}</label><input class="input" name="${k}" value="${esc(d[k])}" ${x}></div>`
  const ta = (k, l, r = 2) => `<div><label class="l">${l}</label><textarea class="input" rows="${r}" name="${k}" maxlength="1000">${esc(d[k])}</textarea></div>`
  function form(err = '') {
    const cats = [...new Set(svc.map(s => s.category))]
    app.innerHTML = `<form id="f" class="narrow stack"><h1>Form Pemesanan</h1>${fi('name', 'Nama lengkap *', 'maxlength="100"')}
    <div class="grid g2">${fi('wa', 'Nomor WhatsApp *', 'inputmode="tel" placeholder="08xxxxxxxxxx"')}${fi('email', 'Email (opsional)', 'type="email"')}</div>
    <div><label class="l">Jenis layanan &amp; paket *</label><select class="input" name="sid"><option value="">Pilih paket...</option>${cats.map(c => `<optgroup label="${esc(c)}">${svc.filter(s => s.category === c).map(s => `<option value="${s.id}" ${d.sid === s.id ? 'selected' : ''}>${esc(s.name)} (${rp(s.price)})</option>`).join('')}</optgroup>`).join('')}</select></div>
    ${fi('brand', 'Merek komputer', 'placeholder="Contoh: ASUS, rakitan"')}${ta('specs', 'Spesifikasi (opsional)')}${ta('complaint', 'Keluhan komputer', 3)}
    <div><label class="l">Penerimaan komputer</label><div class="grid g2">${[['antar', 'Antar ke toko'], ['jemput', 'Dijemput']].map(([v, t]) => `<label class="card" style="cursor:pointer"><input type="radio" name="fulfil" value="${v}" ${d.fulfil === v ? 'checked' : ''}> ${t}</label>`).join('')}</div></div>
    <div id="addr" class="${d.fulfil === 'jemput' ? '' : 'hide'}">${ta('address', 'Alamat penjemputan *')}</div>${ta('notes', 'Catatan tambahan')}
    <p class="err sm">${esc(err)}</p><button class="btn btn-p" style="width:100%">Lihat Ringkasan</button></form>`
    $$('[name=fulfil]').forEach(r => r.onchange = () => $('#addr').classList.toggle('hide', r.value !== 'jemput'))
    $('#f').onsubmit = e => {
      e.preventDefault(); d = Object.fromEntries(new FormData(e.target)); d.wa = d.wa.replace(/[\s-]/g, '')
      if (d.name.trim().length < 2) return form('Nama lengkap wajib diisi.')
      if (!/^(\+?62|0)\d{8,13}$/.test(d.wa)) return form('Nomor WhatsApp tidak valid (contoh 0889xxxxxxx).')
      if (d.email && !/^\S+@\S+\.\S+$/.test(d.email)) return form('Format email tidak valid.')
      if (!svc.find(s => s.id === d.sid)) return form('Pilih paket layanan.')
      if (d.fulfil === 'jemput' && d.address.trim().length < 5) return form('Alamat wajib diisi untuk penjemputan.')
      review()
    }
  }
  function review() {
    const s = svc.find(x => x.id === d.sid); window.scrollTo(0, 0)
    app.innerHTML = `<div class="narrow stack"><h1>Ringkasan Pesanan</h1><div class="card">${[['Nama', d.name], ['WhatsApp', d.wa], ['Email', d.email || '-'], ['Layanan', s.name], ['Komputer', d.brand || '-'], ['Spesifikasi', d.specs || '-'], ['Keluhan', d.complaint || '-'], ['Penerimaan', d.fulfil === 'antar' ? 'Antar ke toko' : 'Dijemput'], ['Alamat', d.address || '-'], ['Catatan', d.notes || '-']].map(([k, v]) => `<div class="kv"><span>${k}</span><span>${esc(v)}</span></div>`).join('')}
    <hr style="border:0;border-top:1px solid var(--line);margin:10px 0"><div class="kv"><b>Total paket</b><b>${rp(s.price)}</b></div><p class="mut sm">Belum termasuk biaya transportasi, ditambahkan admin setelah disepakati.</p></div><p class="err sm" id="e"></p>
    <div class="row"><button class="btn btn-o" id="back" style="flex:1">Ubah</button><button class="btn btn-p" id="go" style="flex:1">Kirim Order</button></div></div>`
    $('#back').onclick = () => form()
    $('#go').onclick = async () => {
      $('#go').disabled = true
      const { data, error } = await sb.rpc('create_order', { p: { name: d.name.trim(), whatsapp: d.wa, email: d.email.trim(), service_id: d.sid, brand: d.brand, specs: d.specs, complaint: d.complaint, fulfillment: d.fulfil, address: d.address, notes: d.notes } })
      if (error) { $('#e').textContent = error.message; return $('#go').disabled = false }
      saveMine(data.order_no, data.tracking_code); location.hash = `#/bayar/${data.order_no}?code=${data.tracking_code}&baru=1`
    }
  }
  form()
}
/* ---------- PEMBAYARAN + BERHASIL ---------- */
views.bayar = async (app, p, q) => {
  const no = p[1], code = q.get('code') || ''; let method = 'qris'
  async function draw(o, msg = '') {
    if (!o) return app.innerHTML = notFound('Order tidak ditemukan. Periksa kembali link Anda.')
    const paid = o.payment_status === 'berhasil'
    app.innerHTML = `<div class="narrow stack">${q.get('baru') ? `<div class="card" style="text-align:center;border-color:#22c55e"><h1 class="ok">Order berhasil dibuat</h1><p>Nomor order: <b>${esc(o.order_no)}</b><br>Kode tracking: <b style="font-size:1.3rem;letter-spacing:.1em">${esc(code)}</b></p><p class="sm mut">Simpan kedua data ini untuk mengecek status pesanan.</p></div>` : ''}
    <div class="card"><div class="kv"><span>Total pembayaran</span><b class="big">${rp(o.total)}</b></div><p class="sm mut">Status pembayaran: <b>${PAY[o.payment_status]}</b>. Biaya transportasi ditambahkan admin setelah disepakati.</p><div class="row" style="margin-top:8px"><a class="btn btn-o" href="#/invoice/${o.order_no}?code=${code}">Lihat Invoice</a><a class="btn btn-o" href="#/cek?no=${o.order_no}&code=${code}">Cek Status</a><a class="btn btn-o" target="_blank" rel="noopener" href="${waUrl('Halo admin, saya ingin konfirmasi order ' + o.order_no)}">Chat Admin</a></div></div>
    ${paid ? '<div class="card ok">Pembayaran sudah terverifikasi. Terima kasih!</div>' : `<div class="card stack"><h3>Pembayaran</h3><div class="grid g2"><button class="btn ${method === 'qris' ? 'sel' : 'btn-o'}" data-m="qris">QRIS</button><button class="btn ${method === 'transfer' ? 'sel' : 'btn-o'}" data-m="transfer">Transfer Bank</button></div>
    ${method === 'qris' ? `<div style="text-align:center">${S.qris_url ? `<img src="${esc(S.qris_url)}" alt="QRIS" style="max-height:320px;margin:auto;background:#fff;padding:8px;border-radius:12px">` : '<p class="mut sm">QRIS belum diatur admin. Hubungi admin via WhatsApp.</p>'}<p class="sm">Bayar sebesar <b>${rp(o.total)}</b>.</p></div>`
      : `<div class="sm">${S.bank_account ? `<p>Bank: <b>${esc(S.bank_name)}</b></p><p>Atas nama: <b>${esc(S.bank_holder)}</b></p><p>No. rekening: <b style="font-size:1.1rem">${esc(S.bank_account)}</b> <button class="btn btn-o" id="cp" style="padding:4px 12px">Salin</button></p><p>Transfer sebesar <b>${rp(o.total)}</b>.</p>` : '<p class="mut">Rekening belum diatur admin. Hubungi admin via WhatsApp.</p>'}</div>`}
    <div><label class="l">Unggah bukti pembayaran (JPG/PNG/WEBP, maks 3 MB)</label><input type="file" id="pf" accept="image/jpeg,image/png,image/webp" class="input"></div><p class="sm" id="pm">${esc(msg)}</p>
    <button class="btn btn-p" id="send" style="width:100%">Kirim Bukti Pembayaran</button><p class="sm mut">Status menjadi Berhasil hanya setelah admin memeriksa bukti Anda.</p></div>`}</div>`
    $$('[data-m]', app).forEach(b => b.onclick = () => { method = b.dataset.m; draw(o) })
    if ($('#cp')) $('#cp').onclick = e => { navigator.clipboard?.writeText(S.bank_account); e.target.textContent = 'Tersalin' }
    if ($('#send')) $('#send').onclick = async () => {
      const f = $('#pf').files[0], m = $('#pm'); if (!f) return m.textContent = 'Pilih foto bukti pembayaran.'
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(f.type)) return m.textContent = 'Format harus JPG, PNG, atau WEBP.'
      if (f.size > 3 * 1024 * 1024) return m.textContent = 'Ukuran maksimal 3 MB.'
      $('#send').disabled = true; m.textContent = 'Mengunggah...'
      const path = `${no}/${crypto.randomUUID()}.${f.type.split('/')[1].replace('jpeg', 'jpg')}`
      const up = await sb.storage.from('proofs').upload(path, f, { contentType: f.type }); if (up.error) { $('#send').disabled = false; return m.textContent = up.error.message }
      const r = await sb.rpc('submit_payment', { p_no: no, p_code: code, p_method: method, p_path: path })
      if (r.error) { $('#send').disabled = false; return m.textContent = r.error.message }
      draw(await track(no, code), 'Bukti terkirim. Admin akan memverifikasi pembayaran Anda.')
    }
  }
  app.innerHTML = '<p class="narrow">Memuat...</p>'; draw(await track(no, code))
}
/* ---------- CEK PESANAN (auto-update tiap 10 detik) ---------- */
views.cek = (app, p, q) => {
  app.innerHTML = `<div class="narrow stack"><h1>Cek Pesanan</h1><form id="f" class="card grid g2"><input class="input" id="no" placeholder="Nomor order (ALV-...)" value="${esc(q.get('no') || '')}"><input class="input" id="code" placeholder="Kode tracking" value="${esc(q.get('code') || '')}"><button class="btn btn-p" style="grid-column:1/-1">Cek</button></form><div id="res"></div></div>`
  const run = async () => {
    const no = $('#no').value.trim().toUpperCase(), code = $('#code').value.trim().toUpperCase(), res = $('#res'); if (!no || !code) return
    const o = await track(no, code); if (!o) return res.innerHTML = '<p class="err">Nomor order atau kode tracking tidak cocok.</p>'
    res.innerHTML = `<div class="stack"><div class="card sm"><div class="kv"><b>${esc(o.order_no)}</b><span>${fmt(o.created_at)}</span></div><p>${o.items.map(i => esc(i.name)).join(', ')}</p><div class="grid g2" style="margin-top:8px"><div><span class="mut">Pembayaran</span><br><b>${PAY[o.payment_status]}</b></div><div><span class="mut">Estimasi selesai</span><br><b>${o.eta ? new Date(o.eta).toLocaleDateString('id-ID', { dateStyle: 'long' }) : 'Belum ditentukan'}</b></div></div>${o.tech_note ? `<p style="margin-top:10px"><b>Catatan teknisi:</b> ${esc(o.tech_note)}</p>` : ''}<div class="row" style="margin-top:10px"><a class="btn btn-o" href="#/invoice/${o.order_no}?code=${code}">Lihat Invoice</a>${o.payment_status !== 'berhasil' ? `<a class="btn btn-p" href="#/bayar/${o.order_no}?code=${code}">Bayar / Unggah Bukti</a>` : ''}</div></div>
    <div class="card">${timeline(o)}</div><div class="card"><h3>Riwayat Status</h3>${[...o.history].reverse().map(h => `<p class="sm" style="margin-top:8px"><b>${SL[h.status] || h.status}</b> <span class="mut">${fmt(h.at)}</span>${h.note ? `<br>${esc(h.note)}` : ''}</p>`).join('')}</div><p class="sm mut" style="text-align:center">Diperbarui otomatis setiap 10 detik.</p></div>`
  }
  $('#f').onsubmit = e => { e.preventDefault(); clearInterval(window._t); run(); window._t = setInterval(run, 10000) }
  const ml = myOrders(); if (ml.length && !q.get('no')) $('#res').innerHTML = `<h3 class="sm">Riwayat pesanan di perangkat ini</h3>${ml.map(m => `<a class="card sm" style="display:block;margin-top:8px" href="#/cek?no=${m.no}&code=${m.code}">${m.no} <span class="mut">${fmt(m.at)}</span></a>`).join('')}`
  if (q.get('no') && q.get('code')) { run(); window._t = setInterval(run, 10000) }
}
/* ---------- INVOICE ---------- */
views.invoice = async (app, p, q) => {
  const o = await track(p[1], q.get('code') || ''); if (!o) return app.innerHTML = notFound('Invoice tidak ditemukan atau kode tracking salah.')
  const sub = o.items.reduce((a, i) => a + i.price, 0)
  app.innerHTML = `<div class="narrow"><div class="row noprint" style="margin-bottom:14px"><button class="btn btn-p" onclick="print()">Print Invoice</button><button class="btn btn-o" onclick="print()">Download PDF</button></div><p class="sm mut noprint">Untuk PDF: pilih tujuan &quot;Simpan sebagai PDF&quot; di jendela cetak.</p>
  <div class="inv"><div class="row" style="justify-content:space-between;border-bottom:1px solid #e3e9f3;padding-bottom:12px"><b style="font:700 1.1rem Sora,sans-serif">${esc(S.store_name)}</b><div style="text-align:right"><b>INVOICE</b><br>${esc(o.invoice_no)}</div></div>
  <div class="row" style="justify-content:space-between;padding:14px 0;font-size:.92rem"><div><span style="color:#5B6B84">Pelanggan</span><br><b>${esc(o.customer_name)}</b><br>${esc(o.whatsapp)}</div><div style="text-align:right">Order: <b>${esc(o.order_no)}</b><br>Tanggal: ${fmt(o.created_at)}</div></div>
  <table><tr><th>Layanan</th><th class="r">Harga</th></tr>${o.items.map(i => `<tr><td>${esc(i.name)}</td><td class="r">${rp(i.price)}</td></tr>`).join('')}${o.extra_fee > 0 ? `<tr><td>Biaya tambahan (transportasi/lainnya)</td><td class="r">${rp(o.extra_fee)}</td></tr>` : ''}<tr><td><b>Total Pembayaran</b></td><td class="r"><b style="font-size:1.2rem">${rp(o.total)}</b></td></tr></table>
  <div class="row" style="justify-content:space-between;margin-top:14px;font-size:.92rem"><span>Status pembayaran: <b>${PAY[o.payment_status]}</b></span><span>Metode: <b>${o.method === 'qris' ? 'QRIS' : o.method === 'transfer' ? 'Transfer Bank' : '-'}</b></span></div>
  <p style="margin-top:12px;font-size:.8rem;color:#5B6B84">Biaya transportasi tidak termasuk dan dapat ditambahkan setelah disepakati.</p></div></div>`
}
/* ---------- ADMIN ---------- */
const A = { tab: 'overview', sel: null, q: '', msg: '', orders: [], services: [], set: {} }
views.admin = async app => {
  if (!window._authSub) window._authSub = sb.auth.onAuthStateChange((ev) => { if (ev === 'SIGNED_OUT' && location.hash.startsWith('#/admin')) route() })
  const { data: { session } } = await sb.auth.getSession(); if (!session) return login(app)
  const { data: pr } = await sb.from('profiles').select('role').eq('id', session.user.id).single()
  if (pr?.role !== 'admin') return app.innerHTML = '<div class="narrow card">Akun ini bukan admin. <button class="btn btn-o" id="lo">Keluar</button></div>', $('#lo').onclick = async () => { await sb.auth.signOut(); route() }
  await loadAdmin(); dash(app)
  if (!window._ch) window._ch = sb.channel('adm').on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, refresh).on('postgres_changes', { event: '*', schema: 'public', table: 'payments' }, refresh).subscribe()
}
function login(app) {
  app.innerHTML = `<form id="f" class="narrow card stack"><h1>Login Admin</h1><input class="input" id="em" type="email" placeholder="Email" autocomplete="username"><input class="input" id="pw" type="password" placeholder="Password" autocomplete="current-password"><p class="err sm" id="e"></p><button class="btn btn-p" style="width:100%">Masuk</button></form>`
  $('#f').onsubmit = async e => { e.preventDefault(); const { error } = await sb.auth.signInWithPassword({ email: $('#em').value.trim(), password: $('#pw').value }); if (error) $('#e').textContent = 'Email atau password salah.'; else route() }
}
async function loadAdmin() {
  const [o, s, st] = await Promise.all([sb.from('orders').select('*, order_items(*), payments(*)').order('created_at', { ascending: false }), sb.from('services').select('*').order('sort'), sb.from('store_settings').select('*')])
  A.orders = o.data || []; A.services = s.data || []; A.set = Object.fromEntries((st.data || []).map(r => [r.key, r.value ?? '']))
}
async function refresh() { await loadAdmin(); const a = document.activeElement; if (a && ['INPUT', 'TEXTAREA', 'SELECT'].includes(a.tagName) && $('#app').contains(a)) return; if (location.hash.startsWith('#/admin') && $('#pane')) dash($('#app')) }
const svcName = o => o.order_items.map(i => i.name).join(', ')
function dash(app) {
  const L = A.orders, c = f => L.filter(f).length, paid = L.filter(o => o.payment_status === 'berhasil')
  const tabs = [['overview', 'Overview'], ['orders', 'Order & Tracking'], ['services', 'Layanan'], ['cust', 'Pelanggan & Laporan'], ['settings', 'Pembayaran & Toko']]
  const pane = {
    overview: () => `<div class="grid g3">${[['Total Order', L.length], ['Order Baru', c(o => ['order_diterima', 'menunggu_pembayaran'].includes(o.status))], ['Sedang Dikerjakan', c(o => ['menunggu_antrean', 'sedang_dikerjakan', 'quality_control'].includes(o.status))], ['Order Selesai', c(o => ['selesai', 'siap_diambil'].includes(o.status))], ['Menunggu Pembayaran', c(o => o.status !== 'dibatalkan' && ['belum_dibayar', 'menunggu_verifikasi'].includes(o.payment_status))], ['Total Pendapatan', rp(paid.reduce((a, o) => a + o.total, 0))]].map(([k, v]) => `<div class="card"><p class="mut sm">${k}</p><p class="big">${v}</p></div>`).join('')}</div>`,
    orders: () => { const list = L.filter(o => (o.order_no + o.customer_name + o.whatsapp).toLowerCase().includes(A.q.toLowerCase())), o = L.find(x => x.id === A.sel)
      return `<div class="split"><div><input class="input" id="q" placeholder="Cari nomor order / nama / WA" value="${esc(A.q)}">${list.map(x => `<div class="card sm" data-sel="${x.id}" style="margin-top:10px;cursor:pointer;${A.sel === x.id ? 'border-color:var(--acc)' : ''}"><div class="kv"><b>${esc(x.order_no)}</b><b>${rp(x.total)}</b></div>${esc(x.customer_name)} &middot; ${esc(svcName(x))}<br><span class="mut">${SL[x.status] || x.status} &middot; Bayar: ${PAY[x.payment_status]}</span></div>`).join('') || '<p class="mut sm" style="margin-top:10px">Belum ada order.</p>'}</div>
      <div>${o ? `<div class="card stack sm"><div class="kv"><b>${esc(o.order_no)}</b><span>Kode: <b>${esc(o.tracking_code)}</b></span></div><p>${esc(o.customer_name)} &middot; <a href="${waUrl('Halo ' + o.customer_name + ', terkait order ' + o.order_no, o.whatsapp)}" target="_blank" rel="noopener" style="text-decoration:underline">${esc(o.whatsapp)}</a> ${esc(o.email || '')}</p><p>${esc(svcName(o))}<br>Komputer: ${esc(o.brand || '-')} | Spek: ${esc(o.specs || '-')}<br>Keluhan: ${esc(o.complaint || '-')}<br>Penerimaan: ${o.fulfillment} ${esc(o.address || '')}<br>Catatan: ${esc(o.notes || '-')}</p>
      <div class="grid g2"><div><label class="l">Status pengerjaan</label><select class="input" id="d-s">${STATUS.map(([k, t]) => `<option value="${k}" ${o.status === k ? 'selected' : ''}>${t}</option>`).join('')}</select></div><div><label class="l">Estimasi selesai</label><input type="date" class="input" id="d-e" value="${esc(o.eta || '')}"></div>
      <div><label class="l">Biaya tambahan (transportasi dll.)</label><input type="number" min="0" class="input" id="d-x" value="${o.extra_fee}"></div><div style="align-self:end">Total: <b>${rp(o.total)}</b></div></div><div><label class="l">Catatan teknisi (tampil ke pelanggan)</label><textarea class="input" id="d-n" rows="2">${esc(o.tech_note || '')}</textarea></div>
      <div class="row"><button class="btn btn-p" id="sv">Simpan</button><a class="btn btn-o" href="#/invoice/${esc(o.order_no)}?code=${esc(o.tracking_code)}">Invoice</a></div><p>${esc(A.msg)}</p><hr style="border:0;border-top:1px solid var(--line)"><h3>Pembayaran (${PAY[o.payment_status]})</h3>
      ${o.payments.length ? o.payments.map(p => `<div class="card row sm"><span>${p.method.toUpperCase()} &middot; ${fmt(p.created_at)} &middot; <b>${p.status}</b></span><button class="btn btn-o" data-proof="${esc(p.proof_path)}">Lihat bukti</button><button class="btn btn-p" data-pay="${p.id}|berhasil">Verifikasi</button><button class="btn btn-o" data-pay="${p.id}|ditolak">Tolak</button></div>`).join('') : '<p class="mut">Belum ada bukti pembayaran.</p>'}</div>` : '<p class="mut sm">Pilih order untuk melihat detail.</p>'}</div></div>` },
    services: () => `<p class="sm mut">Perubahan harga hanya berlaku untuk order baru.</p>${A.services.map(s => `<div class="card row sm" style="margin-top:10px"><div style="flex:1;min-width:180px"><b>${esc(s.name)}</b><br><span class="mut">${esc(s.category)}</span></div><input type="number" class="input" style="width:140px" id="pr-${s.id}" value="${s.price}"><button class="btn btn-o" data-price="${s.id}">Simpan harga</button><button class="btn ${s.active ? 'btn-o' : 'btn-p'}" data-act="${s.id}|${s.active}">${s.active ? 'Nonaktifkan' : 'Aktifkan'}</button></div>`).join('')}
      <div class="card grid g2" style="margin-top:14px"><input class="input" id="n-c" placeholder="Kategori" value="Maintenance"><input class="input" id="n-n" placeholder="Nama paket"><input class="input" id="n-p" type="number" placeholder="Harga"><input class="input" id="n-f" placeholder="Fitur, pisahkan dengan koma"><button class="btn btn-p" id="n-add">Tambah Paket</button></div><p class="sm">${esc(A.msg)}</p>`,
    cust: () => { const cu = {}, mo = {}; L.forEach(o => { (cu[o.whatsapp] ??= { n: o.customer_name, c: 0, t: 0 }); cu[o.whatsapp].c++; if (o.payment_status === 'berhasil') { cu[o.whatsapp].t += o.total; const k = o.created_at.slice(0, 7); mo[k] = (mo[k] || 0) + o.total } })
      return `<div class="grid g2"><div class="card"><h3>Laporan Pendapatan</h3>${Object.entries(mo).sort().reverse().map(([k, v]) => `<div class="kv"><span>${k}</span><b>${rp(v)}</b></div>`).join('') || '<p class="mut sm">Belum ada pembayaran berhasil.</p>'}</div><div class="card"><h3>Data Pelanggan</h3>${Object.entries(cu).map(([w, x]) => `<div class="kv sm"><span>${esc(x.n)} (${esc(w)})</span><span>${x.c} order &middot; ${rp(x.t)}</span></div>`).join('') || '<p class="mut sm">Belum ada.</p>'}</div></div>` },
    settings: () => `<div class="card stack" style="max-width:560px">${[['store_name', 'Nama toko'], ['wa', 'Nomor WhatsApp'], ['bank_name', 'Nama bank'], ['bank_account', 'Nomor rekening'], ['bank_holder', 'Nama pemilik rekening']].map(([k, t]) => `<div><label class="l">${t}</label><input class="input" data-set="${k}" value="${esc(A.set[k] || '')}"></div>`).join('')}
      ${[['qris_url', 'Gambar QRIS'], ['logo_url', 'Logo toko']].map(([k, t]) => `<div><label class="l">${t} (JPG/PNG/WEBP, maks 2 MB)</label>${A.set[k] ? `<img src="${esc(A.set[k])}" alt="" style="max-height:120px;margin-bottom:6px;border-radius:8px">` : ''}<input type="file" accept="image/jpeg,image/png,image/webp" class="input" data-up="${k}"></div>`).join('')}<button class="btn btn-p" id="ss">Simpan Pengaturan</button><p class="sm">${esc(A.msg)}</p></div>`
  }
  app.innerHTML = `<div class="wrap pad"><div class="row" style="margin-bottom:20px">${tabs.map(([k, t]) => `<button class="btn ${A.tab === k ? 'btn-p' : 'btn-o'}" data-tab="${k}">${t}</button>`).join('')}<button class="btn btn-o" id="out" style="margin-left:auto">Keluar</button></div><div id="pane">${pane[A.tab]()}</div></div>`
  const re = async (reload = true) => { if (reload) await loadAdmin(); dash(app) }
  $('#out').onclick = async () => { await sb.auth.signOut(); if (window._ch) { sb.removeChannel(window._ch); window._ch = null } route() }
  $$('[data-tab]').forEach(b => b.onclick = () => { A.tab = b.dataset.tab; A.msg = ''; re(false) })
  $$('[data-sel]').forEach(b => b.onclick = () => { A.sel = b.dataset.sel; A.msg = ''; re(false) })
  if ($('#q')) $('#q').oninput = e => { A.q = e.target.value; const pos = e.target.selectionStart; dash(app); const n = $('#q'); n.focus(); n.setSelectionRange(pos, pos) }
  if ($('#sv')) $('#sv').onclick = async () => {
    const o = L.find(x => x.id === A.sel), fee = Math.max(0, Number($('#d-x').value) || 0), base = o.order_items.reduce((a, i) => a + i.price, 0)
    const { error } = await sb.from('orders').update({ status: $('#d-s').value, eta: $('#d-e').value || null, tech_note: $('#d-n').value, extra_fee: fee, total: base + fee }).eq('id', o.id)
    A.msg = error ? error.message : 'Tersimpan. Pelanggan langsung melihat perubahan ini.'; re()
  }
  $$('[data-pay]').forEach(b => b.onclick = async () => { const [id, st] = b.dataset.pay.split('|'); const { error } = await sb.from('payments').update({ status: st }).eq('id', id); A.msg = error ? error.message : 'Status pembayaran diperbarui.'; re() })
  $$('[data-proof]').forEach(b => b.onclick = async () => { const { data } = await sb.storage.from('proofs').createSignedUrl(b.dataset.proof, 300); if (data) window.open(data.signedUrl, '_blank') })
  $$('[data-price]').forEach(b => b.onclick = async () => { const { error } = await sb.from('services').update({ price: Math.max(0, Number($('#pr-' + b.dataset.price).value) || 0) }).eq('id', b.dataset.price); A.msg = error ? error.message : 'Harga tersimpan.'; re() })
  $$('[data-act]').forEach(b => b.onclick = async () => { const [id, a] = b.dataset.act.split('|'); await sb.from('services').update({ active: a !== 'true' }).eq('id', id); re() })
  if ($('#n-add')) $('#n-add').onclick = async () => {
    if (!$('#n-n').value || $('#n-p').value === '') { A.msg = 'Nama dan harga wajib diisi.'; return re(false) }
    const { error } = await sb.from('services').insert({ category: $('#n-c').value, name: $('#n-n').value, price: Number($('#n-p').value), features: $('#n-f').value.split(',').map(s => s.trim()).filter(Boolean), sort: A.services.length + 1 }); A.msg = error ? error.message : 'Paket ditambahkan.'; re()
  }
  $$('[data-up]').forEach(i => i.onchange = async () => {
    const f = i.files[0]; if (!f) return; if (f.size > 2 * 1024 * 1024) { A.msg = 'Maksimal 2 MB.'; return re(false) }
    const path = `${i.dataset.up}-${Date.now()}.${f.type.split('/')[1].replace('jpeg', 'jpg')}`, up = await sb.storage.from('store').upload(path, f, { contentType: f.type })
    if (up.error) { A.msg = up.error.message; return re(false) } A.set[i.dataset.up] = sb.storage.from('store').getPublicUrl(path).data.publicUrl; A.msg = 'Gambar terunggah. Klik Simpan Pengaturan.'; re(false)
  })
  if ($('#ss')) $('#ss').onclick = async () => { $$('[data-set]').forEach(i => A.set[i.dataset.set] = i.value.trim()); const { error } = await sb.from('store_settings').upsert(Object.entries(A.set).map(([key, value]) => ({ key, value }))); A.msg = error ? error.message : 'Pengaturan tersimpan.'; if (!error) await loadS(); re(false) }
}
/* ---------- ROUTER & TEMA ---------- */
function scrollNow() { const id = window._scroll; window._scroll = null; if (!id) return; (id === 'top' ? document.body : document.getElementById(id))?.scrollIntoView({ behavior: 'smooth' }) }
async function route() {
  clearInterval(window._t)
  const [path, qs] = (location.hash.slice(1) || '/').split('?'), p = path.split('/').filter(Boolean)
  if (window._ch && p[0] !== 'admin') { sb.removeChannel(window._ch); window._ch = null }
  if (!configured) return $('#app').innerHTML = '<div class="narrow card"><h2>Website belum tersambung ke database</h2><p>Isi <b>supabaseUrl</b> dan <b>supabaseKey</b> di config.js (lihat PANDUAN-SETUP.md langkah 3), lalu upload ulang.</p></div>'
  try { await (views[p[0] || ''] || views[''])($('#app'), p, new URLSearchParams(qs || '')) } catch (e) { $('#app').innerHTML = `<div class="narrow card"><p class="err">Terjadi kesalahan: ${esc(e.message)}</p></div>` }
  if (!window._scroll) window.scrollTo(0, 0); scrollNow()
}
document.addEventListener('click', e => { const a = e.target.closest('[data-scroll]'); $('#nav').classList.remove('open'); if (!a) return; window._scroll = a.dataset.scroll; if (!location.hash || location.hash === '#/' || location.hash === '#') { e.preventDefault(); scrollNow() } })
$('#yr').textContent = new Date().getFullYear(); applyS()
$('#theme').onclick = () => { const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = t; try { localStorage.setItem('theme', t) } catch {} }
$('#burger').onclick = () => $('#nav').classList.toggle('open')
addEventListener('hashchange', route); (configured ? loadS() : Promise.resolve()).then(route)
})()
