/* APP.JS: logika website (tanpa server). Data layanan/rekening ada di config.js */
(() => {
const C = window.CONFIG, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const rp = n => 'Rp' + Number(n || 0).toLocaleString('id-ID');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = d => d ? new Date(d).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) : '-';
const STATUS = [['order_diterima', 'Order Diterima'], ['menunggu_pembayaran', 'Menunggu Pembayaran'], ['pembayaran_terverifikasi', 'Pembayaran Terverifikasi'], ['menunggu_antrean', 'Menunggu Antrean'], ['sedang_dikerjakan', 'Sedang Dikerjakan'], ['quality_control', 'Quality Control'], ['selesai', 'Selesai'], ['siap_diambil', 'Siap Diambil / Dikirim'], ['dibatalkan', 'Dibatalkan']];
const SL = Object.fromEntries(STATUS), PAY = { belum_dibayar: 'Belum Dibayar', menunggu_verifikasi: 'Menunggu Verifikasi', berhasil: 'Berhasil', ditolak: 'Ditolak' };
const LS = { get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch {} } };
const sha = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map(b => b.toString(16).padStart(2, '0')).join('');
const AL = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', rid = n => [...crypto.getRandomValues(new Uint32Array(n))].map(x => AL[x % AL.length]).join('');
const waUrl = (m, to = C.wa) => `https://wa.me/${String(to).replace(/^\+/, '').replace(/^0/, '62')}?text=${encodeURIComponent(m)}`;
const enc = o => btoa(unescape(encodeURIComponent(JSON.stringify(o)))), dec = s => JSON.parse(decodeURIComponent(escape(atob(s))));
const svcs = () => C.services.filter(s => s.active !== false);
const getStatus = () => fetch('status.json?t=' + Date.now()).then(r => { if (!r.ok) throw 0; return r.json() }).then(j => { window._st = { ok: true, n: (j.orders || []).length, upd: j.updated }; return j.orders || [] }).catch(() => { window._st = { ok: false, n: 0 }; return [] });
const mine = () => LS.get('alv_my', []), adm = () => LS.get('alv_admin', []);
const download = (name, text) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name; a.click() };
const notFound = m => `<div class="narrow card">${m}<p style="margin-top:12px"><a class="btn btn-o" href="#/cek">Cek Pesanan</a></p></div>`;
const orderMsg = o => `*ORDER BARU - ${C.store}*\nNo Order: ${o.no}\nKode Tracking: ${o.code}\nNama: ${o.name}\nWhatsApp: ${o.wa}\nLayanan: ${o.service} (${rp(o.price)})\nKomputer: ${o.brand || '-'}\nKeluhan: ${o.complaint || '-'}\nPenerimaan: ${o.fulfil === 'antar' ? 'Antar ke toko' : 'Dijemput - ' + o.address}\nCatatan: ${o.notes || '-'}\n\nKode impor admin:\nALV1.${enc(o)}`;

function timeline(o) {
  const idx = STATUS.findIndex(s => s[0] === o.status), cancel = o.status === 'dibatalkan', pct = cancel ? 0 : Math.round(Math.max(idx, 0) / 7 * 100);
  return `<div class="kv"><b>${SL[o.status] || o.status}</b><b>${cancel ? 'Dibatalkan' : pct + '%'}</b></div><div class="bar2"><i style="width:${pct}%"></i></div>` +
    (cancel ? '<p class="err sm" style="margin-top:12px">Pesanan ini dibatalkan.</p>' : `<ol class="tl">${STATUS.slice(0, 8).map(([k, t], i) => `<li class="${i < idx ? 'd' : i === idx ? 'd' : 'f'}"><span>${i < idx ? '&#10003;' : i + 1}</span>${t}</li>`).join('')}</ol>`);
}

const views = {};
/* ---------- BERANDA ---------- */
views[''] = app => {
  const cats = [...new Set(svcs().map(s => s.cat))];
  app.innerHTML = `<section class="hero"><div class="wrap"><p class="eyebrow">${esc(C.tagline)}</p>
  <h1>Maintenance, install ulang &amp; rakit PC, dipesan dari HP Anda.</h1>
  <p class="lead">Pilih paket, isi formulir, bayar lewat QRIS atau transfer, lalu pantau status pengerjaan komputer Anda kapan saja.</p>
  <div class="row"><a class="btn btn-p" href="#/order">Order Sekarang</a><a class="btn btn-o" href="#/" data-scroll="harga">Lihat Harga</a><a class="btn btn-wa" target="_blank" rel="noopener" href="${waUrl('Halo ' + C.store + ', saya ingin konsultasi.')}">WhatsApp</a></div></div></section>
  <section class="sec wrap"><div class="grid g5">${[['Invoice otomatis', 'Setiap order langsung punya invoice yang bisa dicetak.'], ['QRIS & transfer', 'Pembayaran manual diverifikasi admin.'], ['Status terpantau', 'Timeline pengerjaan dari halaman Cek Pesanan.'], ['Tanpa akun', 'Cukup nomor order dan kode tracking.']].map(([t, d]) => `<div class="card"><h3>${t}</h3><p class="mut sm">${d}</p></div>`).join('')}</div></section>
  <section class="sec wrap" id="harga"><h2>Katalog Layanan &amp; Harga</h2>${cats.map(c => `<h3 class="cat">${esc(c)}</h3><div class="grid g3">${svcs().filter(s => s.cat === c).map(s => `<div class="card"><h3>${esc(s.name)}</h3><p class="price">${rp(s.price)}</p>${s.note ? `<p class="mut sm">${esc(s.note)}</p>` : ''}
  <ul class="feat hide" id="f-${s.id}">${s.features.map(f => `<li>${esc(f)}</li>`).join('')}</ul><div class="row" style="margin-top:12px"><button class="btn btn-o" data-detail="${s.id}">Detail</button><a class="btn btn-p" href="#/order?service=${s.id}">Order Sekarang</a></div></div>`).join('')}</div>`).join('')}
  <p class="mut sm" style="margin-top:20px">Semua biaya belum termasuk transportasi ke lokasi.</p></section>
  <section class="sec wrap"><h2>Prosedur Pemesanan</h2><div class="grid g5">${['Pilih paket dan isi formulir', 'Dapat nomor order, kode tracking, invoice', 'Kirim order ke admin via WhatsApp', 'Bayar QRIS/transfer, kirim bukti', 'Pantau status di Cek Pesanan'].map((t, i) => `<div class="card"><span class="big" style="color:var(--acc)">${i + 1}</span><p class="sm">${t}</p></div>`).join('')}</div></section>
  <section class="sec wrap" id="faq" style="max-width:760px"><h2>FAQ</h2>${C.faq.map(([q, a]) => `<details class="card"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</section>`;
  $$('[data-detail]', app).forEach(b => b.onclick = () => $('#f-' + b.dataset.detail).classList.toggle('hide'));
};

/* ---------- FORM ORDER ---------- */
views.order = (app, p, q) => {
  let d = { name: '', wa: '', email: '', sid: q.get('service') || '', brand: '', specs: '', complaint: '', fulfil: 'antar', address: '', notes: '' };
  const fi = (k, l, extra = '') => `<div><label class="l">${l}</label><input class="input" name="${k}" value="${esc(d[k])}" ${extra}></div>`;
  const ta = (k, l, r = 2) => `<div><label class="l">${l}</label><textarea class="input" rows="${r}" name="${k}" maxlength="1000">${esc(d[k])}</textarea></div>`;
  function form(err = '') {
    const cats = [...new Set(svcs().map(s => s.cat))];
    app.innerHTML = `<form id="f" class="narrow stack"><h1>Form Pemesanan</h1>${fi('name', 'Nama lengkap *', 'maxlength="100"')}
    <div class="grid g2">${fi('wa', 'Nomor WhatsApp *', 'inputmode="tel" placeholder="08xxxxxxxxxx"')}${fi('email', 'Email (opsional)', 'type="email"')}</div>
    <div><label class="l">Jenis layanan &amp; paket *</label><select class="input" name="sid"><option value="">Pilih paket...</option>${cats.map(c => `<optgroup label="${esc(c)}">${svcs().filter(s => s.cat === c).map(s => `<option value="${s.id}" ${d.sid === s.id ? 'selected' : ''}>${esc(s.name)} (${rp(s.price)})</option>`).join('')}</optgroup>`).join('')}</select></div>
    ${fi('brand', 'Merek komputer', 'placeholder="Contoh: ASUS, rakitan"')}${ta('specs', 'Spesifikasi (opsional)')}${ta('complaint', 'Keluhan komputer', 3)}
    <div><label class="l">Penerimaan komputer</label><div class="grid g2">${[['antar', 'Antar ke toko'], ['jemput', 'Dijemput']].map(([v, t]) => `<label class="card" style="cursor:pointer"><input type="radio" name="fulfil" value="${v}" ${d.fulfil === v ? 'checked' : ''}> ${t}</label>`).join('')}</div></div>
    <div id="addr" class="${d.fulfil === 'jemput' ? '' : 'hide'}">${ta('address', 'Alamat penjemputan *')}</div>${ta('notes', 'Catatan tambahan')}
    <p class="err sm">${esc(err)}</p><button class="btn btn-p" style="width:100%">Lihat Ringkasan</button></form>`;
    $$('[name=fulfil]').forEach(r => r.onchange = () => $('#addr').classList.toggle('hide', r.value !== 'jemput'));
    $('#f').onsubmit = e => {
      e.preventDefault(); d = Object.fromEntries(new FormData(e.target)); d.wa = d.wa.replace(/[\s-]/g, '')
      if (d.name.trim().length < 2) return form('Nama lengkap wajib diisi.')
      if (!/^(\+?62|0)\d{8,13}$/.test(d.wa)) return form('Nomor WhatsApp tidak valid (contoh 0889xxxxxxx).')
      if (d.email && !/^\S+@\S+\.\S+$/.test(d.email)) return form('Format email tidak valid.')
      if (!svcs().find(s => s.id === d.sid)) return form('Pilih paket layanan.')
      if (d.fulfil === 'jemput' && d.address.trim().length < 5) return form('Alamat wajib diisi untuk penjemputan.')
      review()
    };
  }
  function review() {
    const s = svcs().find(x => x.id === d.sid); window.scrollTo(0, 0)
    app.innerHTML = `<div class="narrow stack"><h1>Ringkasan Pesanan</h1><div class="card">${[['Nama', d.name], ['WhatsApp', d.wa], ['Email', d.email || '-'], ['Layanan', s.name], ['Komputer', d.brand || '-'], ['Spesifikasi', d.specs || '-'], ['Keluhan', d.complaint || '-'], ['Penerimaan', d.fulfil === 'antar' ? 'Antar ke toko' : 'Dijemput'], ['Alamat', d.address || '-'], ['Catatan', d.notes || '-']].map(([k, v]) => `<div class="kv"><span>${k}</span><span>${esc(v)}</span></div>`).join('')}
    <hr style="border:0;border-top:1px solid var(--line);margin:10px 0"><div class="kv"><b>Total paket</b><b>${rp(s.price)}</b></div><p class="mut sm">Belum termasuk biaya transportasi, ditambahkan admin setelah disepakati.</p></div>
    <div class="row"><button class="btn btn-o" id="back" style="flex:1">Ubah</button><button class="btn btn-p" id="go" style="flex:1">Buat Order</button></div></div>`
    $('#back').onclick = () => form()
    $('#go').onclick = () => {
      const o = { no: 'ALV-' + new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Jakarta' }).replaceAll('-', '') + '-' + rid(4), code: rid(8), at: Date.now(), name: d.name.trim().slice(0, 100), wa: d.wa, email: d.email.trim(), sid: s.id, service: s.name, price: s.price, brand: d.brand.trim(), specs: d.specs.trim(), complaint: d.complaint.trim(), fulfil: d.fulfil, address: d.fulfil === 'jemput' ? d.address.trim() : '', notes: d.notes.trim() }
      LS.set('alv_my', [o, ...mine()].slice(0, 30)); location.hash = `#/bayar/${o.no}?new=1`
    }
  }
  form()
};

/* ---------- PEMBAYARAN + HALAMAN BERHASIL ---------- */
views.bayar = async (app, p, q) => {
  const no = p[1], o = mine().find(x => x.no === no)
  if (!o) return app.innerHTML = notFound('Order tidak ditemukan di perangkat ini. Gunakan menu Cek Pesanan dengan nomor order dan kode tracking.')
  app.innerHTML = '<p class="narrow">Memuat...</p>'
  const st = (await getStatus()).find(x => x.no === no), total = o.price + (st?.extra || 0), pay = st?.pay || 'belum_dibayar'
  app.innerHTML = `<div class="narrow stack">${q.get('new') ? `<div class="card" style="text-align:center;border-color:#22c55e"><h1 class="ok">Order berhasil dibuat</h1><p>Nomor order: <b>${o.no}</b><br>Kode tracking: <b style="font-size:1.3rem;letter-spacing:.1em">${o.code}</b></p><p class="sm mut">Simpan kedua data ini. Order baru diterima admin setelah Anda mengirim pesan WhatsApp di bawah.</p></div>` : ''}
  <a class="btn btn-wa" style="width:100%" target="_blank" rel="noopener" href="${waUrl(orderMsg(o))}">1. Kirim Order ke Admin via WhatsApp</a>
  <div class="card"><div class="kv"><span>Total pembayaran</span><b class="big">${rp(total)}</b></div><p class="sm mut">Status pembayaran: <b>${PAY[pay]}</b>. Biaya transportasi ditambahkan admin setelah disepakati.</p><div class="row" style="margin-top:8px"><a class="btn btn-o" href="#/invoice/${o.no}">Lihat Invoice</a><a class="btn btn-o" href="#/cek?no=${o.no}&code=${o.code}">Cek Status</a></div></div>
  ${pay === 'berhasil' ? '<div class="card ok">Pembayaran sudah terverifikasi. Terima kasih!</div>' : `<div class="card stack"><h3>2. Pembayaran</h3><div class="grid g2"><button class="btn sel" data-m="qris">QRIS</button><button class="btn btn-o" data-m="tf">Transfer Bank</button></div>
  <div id="m-qris" style="text-align:center"><img src="${esc(C.qris)}" alt="QRIS" style="max-height:320px;margin:auto;background:#fff;padding:8px;border-radius:12px" onerror="this.outerHTML='<p class=&quot;mut sm&quot;>Gambar QRIS belum dipasang (lihat config.js).</p>'"><p class="sm">Bayar sebesar <b>${rp(total)}</b>.</p></div>
  <div id="m-tf" class="hide sm"><p>Bank: <b>${esc(C.bank.name)}</b></p><p>Atas nama: <b>${esc(C.bank.holder)}</b></p><p>No. rekening: <b style="font-size:1.1rem">${esc(C.bank.account)}</b> <button class="btn btn-o" id="cp" style="padding:4px 12px">Salin</button></p><p>Transfer sebesar <b>${rp(total)}</b>.</p></div>
  <a class="btn btn-wa" target="_blank" rel="noopener" href="${waUrl(`Halo admin, saya sudah membayar order ${o.no} sebesar ${rp(total)}. Berikut bukti pembayarannya (saya lampirkan foto).`)}">3. Kirim Bukti Pembayaran via WhatsApp</a>
  <p class="sm mut">Status menjadi Berhasil hanya setelah admin memeriksa bukti Anda.</p></div>`}</div>`
  $$('[data-m]', app).forEach(b => b.onclick = () => { $$('[data-m]', app).forEach(x => x.className = 'btn ' + (x === b ? 'sel' : 'btn-o')); $('#m-qris').classList.toggle('hide', b.dataset.m !== 'qris'); $('#m-tf').classList.toggle('hide', b.dataset.m !== 'tf') })
  if ($('#cp')) $('#cp').onclick = e => { navigator.clipboard?.writeText(C.bank.account); e.target.textContent = 'Tersalin' }
};

/* ---------- CEK PESANAN ---------- */
views.cek = (app, p, q) => {
  app.innerHTML = `<div class="narrow stack"><h1>Cek Pesanan</h1><form id="f" class="card grid g2"><input class="input" id="no" placeholder="Nomor order (ALV-...)" value="${esc(q.get('no') || '')}"><input class="input" id="code" placeholder="Kode tracking" value="${esc(q.get('code') || '')}"><button class="btn btn-p" style="grid-column:1/-1">Cek</button></form><div id="res"></div></div>`
  const run = async () => {
    const no = $('#no').value.trim().toUpperCase(), code = $('#code').value.trim().toUpperCase(), res = $('#res'); if (!no || !code) return
    const st = (await getStatus()).find(x => x.no === no)
    if (st) {
      if (st.h !== await sha(code)) return res.innerHTML = '<p class="err">Nomor order atau kode tracking tidak cocok.</p>'
      res.innerHTML = `<div class="stack"><div class="card sm"><div class="kv"><b>${esc(st.no)}</b><span>${fmt(st.at)}</span></div><p>${esc(st.service)}</p><div class="grid g2" style="margin-top:8px"><div><span class="mut">Pembayaran</span><br><b>${PAY[st.pay] || '-'}</b></div><div><span class="mut">Estimasi selesai</span><br><b>${st.eta ? new Date(st.eta).toLocaleDateString('id-ID', { dateStyle: 'long' }) : 'Belum ditentukan'}</b></div></div>${st.note ? `<p style="margin-top:10px"><b>Catatan teknisi:</b> ${esc(st.note)}</p>` : ''}<div class="row" style="margin-top:10px"><a class="btn btn-o" href="#/invoice/${esc(st.no)}">Lihat Invoice</a>${st.pay !== 'berhasil' ? `<a class="btn btn-p" href="#/bayar/${esc(st.no)}">Pembayaran</a>` : ''}</div></div>
      <div class="card">${timeline(st)}</div><div class="card"><h3>Riwayat Status</h3>${[...(st.history || [])].reverse().map(h => `<p class="sm" style="margin-top:8px"><b>${SL[h.s] || h.s}</b> <span class="mut">${fmt(h.at)}</span>${h.n ? `<br>${esc(h.n)}` : ''}</p>`).join('')}</div><p class="sm mut" style="text-align:center">Diperbarui otomatis setiap 30 detik. Terakhir diperbarui admin: ${fmt(st.updated)}</p></div>`
    } else {
      const m = mine().find(x => x.no === no && x.code === code)
      res.innerHTML = m ? `<div class="card"><b>${esc(m.no)}</b> sudah dibuat di perangkat ini, tetapi belum diproses admin. Pastikan Anda sudah mengirim order lewat WhatsApp; status akan tampil di sini setelah admin mempublikasikannya.<p style="margin-top:10px"><a class="btn btn-wa" target="_blank" rel="noopener" href="${waUrl(orderMsg(m))}">Kirim Order via WhatsApp</a></p></div>` : `<p class="err">Pesanan tidak ditemukan atau belum dipublikasikan admin.</p><p class="sm mut">Info teknis: ${window._st?.ok ? `status.json terbaca, berisi ${window._st.n} order (diperbarui ${fmt(window._st.upd)}). Nomor ini belum ada di dalamnya.` : 'status.json GAGAL dimuat. Pastikan file status.json ada di folder utama repository (sejajar dengan index.html).'}</p>`
    }
  }
  $('#f').onsubmit = e => { e.preventDefault(); run() }
  const ml = mine(); if (ml.length && !q.get('no')) $('#res').innerHTML = `<h3 class="sm">Riwayat pesanan di perangkat ini</h3>${ml.map(m => `<a class="card sm" style="display:block;margin-top:8px" href="#/cek?no=${m.no}&code=${m.code}">${m.no} <span class="mut">${fmt(m.at)}</span></a>`).join('')}`
  if (q.get('no') && q.get('code')) { run(); window._t = setInterval(run, 30000) }
};

/* ---------- INVOICE ---------- */
views.invoice = async (app, p) => {
  const no = p[1], o = [...mine(), ...adm()].find(x => x.no === no)
  if (!o) return app.innerHTML = notFound('Invoice tidak ditemukan di perangkat ini.')
  const st = (await getStatus()).find(x => x.no === no), extra = o.extra ?? st?.extra ?? 0, pay = o.pay ?? st?.pay ?? 'belum_dibayar', method = o.method || st?.method || ''
  app.innerHTML = `<div class="narrow"><div class="row noprint" style="margin-bottom:14px"><button class="btn btn-p" onclick="print()">Print Invoice</button><button class="btn btn-o" onclick="print()">Download PDF</button></div><p class="sm mut noprint">Untuk PDF: pilih tujuan &quot;Simpan sebagai PDF&quot; di jendela cetak.</p>
  <div class="inv"><div class="row" style="justify-content:space-between;border-bottom:1px solid #e3e9f3;padding-bottom:12px"><b style="font:700 1.1rem Sora,sans-serif">${esc(C.store)}</b><div style="text-align:right"><b>INVOICE</b><br>INV-${esc(o.no)}</div></div>
  <div class="row" style="justify-content:space-between;padding:14px 0;font-size:.92rem"><div><span style="color:#5B6B84">Pelanggan</span><br><b>${esc(o.name)}</b><br>${esc(o.wa)}</div><div style="text-align:right">Order: <b>${esc(o.no)}</b><br>Tanggal: ${fmt(o.at)}</div></div>
  <table><tr><th>Layanan</th><th class="r">Harga</th></tr><tr><td>${esc(o.service)}</td><td class="r">${rp(o.price)}</td></tr>${extra > 0 ? `<tr><td>Biaya tambahan (transportasi/lainnya)</td><td class="r">${rp(extra)}</td></tr>` : ''}<tr><td><b>Total Pembayaran</b></td><td class="r"><b style="font-size:1.2rem">${rp(o.price + extra)}</b></td></tr></table>
  <div class="row" style="justify-content:space-between;margin-top:14px;font-size:.92rem"><span>Status pembayaran: <b>${PAY[pay]}</b></span><span>Metode: <b>${method === 'qris' ? 'QRIS' : method === 'transfer' ? 'Transfer Bank' : '-'}</b></span></div>
  <p style="margin-top:12px;font-size:.8rem;color:#5B6B84">Biaya transportasi tidak termasuk dan dapat ditambahkan setelah disepakati.</p></div></div>`
};

/* ---------- ADMIN ---------- */
const A = { tab: 'overview', sel: null, q: '', msg: '' };
views.admin = app => sessionStorage.getItem('alv_ok') === '1' ? dash(app) : login(app);
function login(app) {
  app.innerHTML = `<form id="f" class="narrow card stack"><h1>Login Admin</h1><input class="input" id="pw" type="password" placeholder="Passcode admin" autocomplete="current-password"><p class="err sm" id="e"></p><button class="btn btn-p" style="width:100%">Masuk</button></form>`
  $('#f').onsubmit = async e => {
    e.preventDefault(); const v = $('#pw').value, want = String(C.adminHash).trim().toLowerCase()
    for (const x of [v, v.trim(), v.trim().toLowerCase(), v.replace(/\s/g, '')]) if (await sha(x) === want) { sessionStorage.setItem('alv_ok', '1'); return dash(app) }
    $('#e').textContent = `Passcode salah. Panjang ketikan: ${v.length} karakter. Hash ketikan: ${(await sha(v.trim())).slice(0, 8)}, hash di config.js: ${want.slice(0, 8)}`
  }
}
function dash(app) {
  const L = adm(), tabs = [['overview', 'Overview'], ['orders', 'Order & Tracking'], ['publish', 'Publikasi & Backup']]
  const c = f => L.filter(f).length
  const pane = {
    overview: () => `<div class="grid g3">${[['Total Order', L.length], ['Order Baru', c(o => ['order_diterima', 'menunggu_pembayaran'].includes(o.status))], ['Sedang Dikerjakan', c(o => ['menunggu_antrean', 'sedang_dikerjakan', 'quality_control'].includes(o.status))], ['Order Selesai', c(o => ['selesai', 'siap_diambil'].includes(o.status))], ['Menunggu Pembayaran', c(o => o.status !== 'dibatalkan' && ['belum_dibayar', 'menunggu_verifikasi'].includes(o.pay))], ['Total Pendapatan', rp(L.filter(o => o.pay === 'berhasil').reduce((a, o) => a + o.price + o.extra, 0))]].map(([k, v]) => `<div class="card"><p class="mut sm">${k}</p><p class="big">${v}</p></div>`).join('')}</div>`,
    orders: () => { const list = L.filter(o => (o.no + o.name + o.wa).toLowerCase().includes(A.q.toLowerCase())), o = L.find(x => x.no === A.sel)
      return `<div class="card stack" style="margin-bottom:16px"><label class="l">Impor order: tempel pesan WhatsApp dari pelanggan (yang berisi kode "ALV1.")</label><textarea class="input" id="imp" rows="3"></textarea><div class="row"><button class="btn btn-p" id="doimp">Impor Order</button><span class="sm">${esc(A.msg)}</span></div></div>
      <div class="split"><div><input class="input" id="q" placeholder="Cari nomor order / nama / WA" value="${esc(A.q)}">${list.map(x => `<div class="card sm" data-sel="${x.no}" style="margin-top:10px;cursor:pointer;${A.sel === x.no ? 'border-color:var(--acc)' : ''}"><div class="kv"><b>${esc(x.no)}</b><b>${rp(x.price + x.extra)}</b></div>${esc(x.name)} &middot; ${esc(x.service)}<br><span class="mut">${SL[x.status]} &middot; Bayar: ${PAY[x.pay]}</span></div>`).join('') || '<p class="mut sm" style="margin-top:10px">Belum ada order.</p>'}</div>
      <div>${o ? `<div class="card stack sm"><div class="kv"><b>${esc(o.no)}</b><span>Kode: <b>${esc(o.code)}</b></span></div><p>${esc(o.name)} &middot; <a href="${waUrl('Halo ' + o.name + ', terkait order ' + o.no, o.wa)}" target="_blank" rel="noopener" style="text-decoration:underline">${esc(o.wa)}</a> ${esc(o.email)}</p><p>${esc(o.service)} (${rp(o.price)})<br>Komputer: ${esc(o.brand || '-')} | Spek: ${esc(o.specs || '-')}<br>Keluhan: ${esc(o.complaint || '-')}<br>Penerimaan: ${o.fulfil} ${esc(o.address)}<br>Catatan: ${esc(o.notes || '-')}</p>
      <div class="grid g2"><div><label class="l">Status pengerjaan</label><select class="input" id="d-s">${STATUS.map(([k, t]) => `<option value="${k}" ${o.status === k ? 'selected' : ''}>${t}</option>`).join('')}</select></div><div><label class="l">Status pembayaran</label><select class="input" id="d-p">${Object.entries(PAY).map(([k, t]) => `<option value="${k}" ${o.pay === k ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
      <div><label class="l">Metode bayar</label><select class="input" id="d-m"><option value="">-</option><option value="qris" ${o.method === 'qris' ? 'selected' : ''}>QRIS</option><option value="transfer" ${o.method === 'transfer' ? 'selected' : ''}>Transfer Bank</option></select></div><div><label class="l">Estimasi selesai</label><input type="date" class="input" id="d-e" value="${esc(o.eta)}"></div>
      <div><label class="l">Biaya tambahan (transportasi dll.)</label><input type="number" min="0" class="input" id="d-x" value="${o.extra}"></div></div><div><label class="l">Catatan teknisi (tampil ke pelanggan)</label><textarea class="input" id="d-n" rows="2">${esc(o.note)}</textarea></div>
      <div class="row"><button class="btn btn-p" id="sv">Simpan</button><a class="btn btn-o" href="#/invoice/${esc(o.no)}">Invoice</a><button class="btn btn-o" id="del">Hapus</button></div><p class="mut">Setelah menyimpan, buka tab Publikasi agar pelanggan melihat perubahan.</p></div>` : '<p class="mut sm">Pilih order untuk melihat detail.</p>'}</div></div>` },
    publish: () => `<div class="card stack sm"><h3>Publikasikan status ke pelanggan</h3><p>Pelanggan melihat status dari file <b>data/status.json</b> di GitHub. Klik tombol, lalu upload file hasil unduhan ke folder utama repository, sejajar dengan index.html (replace file lama). Status tampil sekitar 1 menit setelah commit. File ini tidak memuat nama atau nomor WhatsApp pelanggan.</p><button class="btn btn-p" id="pub">Unduh status.json</button><hr style="border:0;border-top:1px solid var(--line)"><h3>Backup data admin</h3><p>Data order admin tersimpan di browser ini saja. Unduh backup secara berkala.</p><div class="row"><button class="btn btn-o" id="bk">Unduh backup</button><input type="file" id="rs" accept=".json" class="input" style="max-width:260px"></div><p>${esc(A.msg)}</p></div>`
  }
  app.innerHTML = `<div class="wrap pad"><div class="row" style="margin-bottom:20px">${tabs.map(([k, t]) => `<button class="btn ${A.tab === k ? 'btn-p' : 'btn-o'}" data-tab="${k}">${t}</button>`).join('')}<button class="btn btn-o" id="out" style="margin-left:auto">Keluar</button></div>${pane[A.tab]()}</div>`
  const re = () => dash(app); $('#out').onclick = () => { sessionStorage.removeItem('alv_ok'); login(app) }
  $$('[data-tab]').forEach(b => b.onclick = () => { A.tab = b.dataset.tab; A.msg = ''; re() })
  $$('[data-sel]').forEach(b => b.onclick = () => { A.sel = b.dataset.sel; re() })
  if ($('#q')) $('#q').oninput = e => { A.q = e.target.value; const pos = e.target.selectionStart; re(); const n = $('#q'); n.focus(); n.setSelectionRange(pos, pos) }
  if ($('#doimp')) $('#doimp').onclick = () => {
    try {
      const m = $('#imp').value.match(/ALV1\.([A-Za-z0-9+/=]+)/); if (!m) throw 0
      const x = dec(m[1]); if (!x.no || !x.code || !x.name) throw 0; if (L.find(o => o.no === x.no)) { A.msg = 'Order sudah ada.'; return re() }
      const s = String, n = Number
      L.unshift({ no: s(x.no).slice(0, 30), code: s(x.code).slice(0, 12), at: n(x.at) || Date.now(), name: s(x.name).slice(0, 100), wa: s(x.wa).slice(0, 20), email: s(x.email || '').slice(0, 120), sid: s(x.sid || ''), service: s(x.service).slice(0, 120), price: n(x.price) || 0, brand: s(x.brand || ''), specs: s(x.specs || ''), complaint: s(x.complaint || ''), fulfil: x.fulfil === 'jemput' ? 'jemput' : 'antar', address: s(x.address || ''), notes: s(x.notes || ''), extra: 0, pay: 'belum_dibayar', method: '', status: 'order_diterima', eta: '', note: '', history: [{ s: 'order_diterima', n: 'Order diterima', at: Date.now() }] })
      LS.set('alv_admin', L); A.msg = 'Order berhasil diimpor.'
    } catch { A.msg = 'Kode impor tidak valid.' } re()
  }
  if ($('#sv')) $('#sv').onclick = () => {
    const o = L.find(x => x.no === A.sel), ns = $('#d-s').value, np = $('#d-p').value
    o.pay = np; o.method = $('#d-m').value; o.eta = $('#d-e').value; o.extra = Math.max(0, Number($('#d-x').value) || 0)
    let st = ns; if (np === 'berhasil' && ['order_diterima', 'menunggu_pembayaran'].includes(ns)) st = 'pembayaran_terverifikasi'
    if (st !== o.status) o.history.push({ s: st, n: $('#d-n').value, at: Date.now() }); o.status = st; o.note = $('#d-n').value
    LS.set('alv_admin', L); re()
  }
  if ($('#del')) $('#del').onclick = () => { if (confirm('Hapus order ini dari data admin?')) { LS.set('alv_admin', L.filter(x => x.no !== A.sel)); A.sel = null; re() } }
  if ($('#pub')) $('#pub').onclick = async () => download('status.json', JSON.stringify({ updated: Date.now(), orders: await Promise.all(L.map(async o => ({ no: o.no, h: await sha(o.code), service: o.service, price: o.price, extra: o.extra, pay: o.pay, method: o.method, status: o.status, eta: o.eta, note: o.note, history: o.history, at: o.at }))) }))
  if ($('#bk')) $('#bk').onclick = () => download('backup-admin.json', JSON.stringify(L))
  if ($('#rs')) $('#rs').onchange = e => { const r = new FileReader(); r.onload = () => { try { const j = JSON.parse(r.result); if (!Array.isArray(j)) throw 0; LS.set('alv_admin', j); A.msg = 'Backup dipulihkan.' } catch { A.msg = 'File backup tidak valid.' } re() }; r.readAsText(e.target.files[0]) }
}

/* ---------- Pembuat hash passcode ---------- */
views.hash = app => { app.innerHTML = `<div class="narrow card stack"><h2>Buat hash passcode</h2><input class="input" id="t" placeholder="Passcode baru"><textarea class="input" id="o" rows="3" readonly></textarea><p class="sm mut">Salin hasilnya ke adminHash di config.js.</p></div>`; $('#t').oninput = async e => $('#o').value = e.target.value.trim() ? await sha(e.target.value.trim()) : '' }

/* ---------- ROUTER & TEMA ---------- */
function scrollNow() { const id = window._scroll; window._scroll = null; if (!id) return; (id === 'top' ? document.body : document.getElementById(id))?.scrollIntoView({ behavior: 'smooth' }) }
async function route() {
  clearInterval(window._t)
  const [path, qs] = (location.hash.slice(1) || '/').split('?'), p = path.split('/').filter(Boolean), v = views[p[0] || ''] || views['']
  await v($('#app'), p, new URLSearchParams(qs || '')); if (!window._scroll) window.scrollTo(0, 0); scrollNow()
}
document.addEventListener('click', e => {
  const a = e.target.closest('[data-scroll]'); $('#nav').classList.remove('open'); if (!a) return
  window._scroll = a.dataset.scroll; if (!location.hash || location.hash === '#/' || location.hash === '#') { e.preventDefault(); scrollNow() }
})
$('#brand').innerHTML = (C.logo ? `<img src="${esc(C.logo)}" alt="" onerror="this.remove()">` : '<svg viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#0A1428"/><rect x="18" y="18" width="28" height="28" rx="4" fill="none" stroke="#19D3F3" stroke-width="4"/><rect x="26" y="26" width="12" height="12" fill="#1E6BFF"/></svg>') + `<span>ALVARAZKA <b>PC BUILDER</b></span>`
$('#yr').textContent = new Date().getFullYear(); $('#fname').textContent = C.store; $('#fwa').textContent = C.wa
$('#wafab').href = waUrl('Halo ' + C.store + ', saya ingin bertanya.')
$('#theme').onclick = () => { const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = t; try { localStorage.setItem('theme', t) } catch {} }
$('#burger').onclick = () => $('#nav').classList.toggle('open')
addEventListener('hashchange', route); route()
})()
