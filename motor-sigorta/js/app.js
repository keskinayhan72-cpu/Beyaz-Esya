/* MotoSigortam — arayüz (DEMO). */
{
  'use strict';

  const P = window.Pricing, V = window.Validation, S = window.Store, I = window.Invoice, X = window.Samples;
  const view = document.getElementById('view');
  const nav = document.getElementById('nav');
  const tabbar = document.getElementById('tabbar');

  /* Çizgi simgeler (24×24, currentColor) */
  const svg = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ICON = {
    yeni: svg('<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M12 11v6M9 14h6"/>'),
    policelerim: svg('<path d="M12 3 4 6v6c0 4.5 3.4 8 8 9 4.6-1 8-4.5 8-9V6z"/><path d="m9 12 2 2 4-4"/>'),
    isler: svg('<path d="M4 13h4l2 3h4l2-3h4"/><path d="M5.5 5h13L20 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-5z"/>'),
    dosyalar: svg('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'),
    rapor: svg('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),
    ayarlar: svg('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
    camera: svg('<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="4"/>'),
    file: svg('<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>'),
    user: svg('<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6"/>'),
    moto: svg('<circle cx="5.5" cy="16.5" r="3.5"/><circle cx="18.5" cy="16.5" r="3.5"/><path d="M5.5 16.5 9 10h5l4.5 6.5M8 10H6M14 10l1-3h3"/>'),
    offer: svg('<path d="M12 3 4 6v6c0 4.5 3.4 8 8 9 4.6-1 8-4.5 8-9V6z"/>'),
    search: svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>'),
    check: svg('<path d="m5 12 5 5 9-10"/>'),
    card: svg('<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19M6.5 15h4"/>'),
    eye: svg('<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
    eyeOff: svg('<path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4M6.6 6.6C3.9 8.4 2 12 2 12s3.6 7 10 7a9.6 9.6 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2"/>'),
    coin: svg('<circle cx="12" cy="12" r="9"/><path d="M14.8 9.2A3 3 0 0 0 12 8c-1.7 0-3 .9-3 2s1.3 1.7 3 2 3 .9 3 2-1.3 2-3 2a3 3 0 0 1-2.8-1.2M12 6v2M12 16v2"/>'),
    send: svg('<path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"/>'),
    copy: svg('<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>'),
    lock: svg('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>')
  };
  const CANCEL_REASONS = ['Araç satışı iptal edildi', 'Müşteri vazgeçti', 'Hatalı düzenleme', 'Araç başka şirkette sigortalandı', 'Diğer'];

  /* ---------- yardımcılar ---------- */
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const tl = new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' });
  const moneyText = n => tl.format(n || 0);
  const money = n => `<span class="money">${esc(moneyText(n))}</span>`;
  const pad2 = n => String(n).padStart(2, '0');
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; };
  const nowIso = () => new Date().toISOString();
  const dateTr = iso => iso ? `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}` : '';
  const localDay = iso => { const d = new Date(iso); return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; };
  const maskId = t => t ? t.slice(0, 3) + '*'.repeat(t.length - 6) + t.slice(-3) : '';
  const phoneTr = p => p && p.length === 10 ? `0${p.slice(0, 3)} ${p.slice(3, 6)} ${p.slice(6, 8)} ${p.slice(8)}` : (p || '');
  const prodName = p => P.PRODUCTS[p] || p;
  const chip = (st, extra) => `<span class="chip ${esc(st)}">${esc(extra || S.STATUS[st] || st)}</span>`;
  const saleChip = sl => sl.status === 'kesim_bekliyor' && sl.payStage && sl.payStage !== 'odendi' ? chip('kesim_bekliyor', S.STATUS[sl.payStage]) : chip(sl.status);
  const plateText = v => v.plate || `${v.plateCode} · plaka bekleniyor`;
  const getPath = (o, p) => p.split('.').reduce((a, k) => a == null ? a : a[k], o);
  const setPath = (o, p, v) => { const ks = p.split('.'), last = ks.pop(); ks.reduce((a, k) => a[k], o)[last] = v; };

  let toastTimer = 0;
  function toast(msg, bad) {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.className = 'show' + (bad ? ' bad' : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.className = ''; }, 3400);
  }

  function ask(o) {
    const dlg = document.getElementById('dlg'), form = document.getElementById('dlg-form');
    document.getElementById('dlg-title').textContent = o.title;
    document.getElementById('dlg-body').innerHTML = o.body || '';
    const ok = document.getElementById('dlg-ok');
    ok.textContent = o.ok || 'Tamam';
    ok.className = o.danger ? 'danger' : '';
    if (o.bind) o.bind(form);
    return new Promise(resolve => {
      const done = v => { form.onsubmit = null; dlg.onclose = null; if (dlg.open) dlg.close(); resolve(v); };
      form.onsubmit = e => {
        e.preventDefault();
        const m = o.validate && o.validate(form);
        if (m) { toast(m, true); return; }
        done(form);
      };
      document.getElementById('dlg-cancel').onclick = () => done(null);
      dlg.onclose = () => done(null);
      try { dlg.showModal(); } catch (e) { dlg.setAttribute('open', ''); }
    });
  }

  /* ---------- durum ---------- */
  let state = null, me = 'u2', memoryOnly = false, draft = null;

  function persist() {
    try { S.save(state); memoryOnly = false; return; } catch (e) { /* kota dolmuş olabilir */ }
    // Eski dosyaların fatura önizlemelerini at, tekrar dene
    state.sales.slice(5).forEach(sl => { if (sl.doc) sl.doc.thumb = ''; });
    try { S.save(state); memoryOnly = false; } catch (e) { memoryOnly = true; }
  }

  const meUser = () => S.user(state, me);
  const isAgency = () => meUser().role === 'acente';
  const dealerOf = id => S.dealer(state, id) || { name: '—', plateCode: '' };
  const allVkns = () => state.dealers.map(d => d.vkn).filter(Boolean);

  /* Son beş haftaya yayılmış örnek dosyalar: plaka bekleyen (biri gecikmiş), tamamlanan, düzeltme bekleyen, iptalli. */
  function seed() {
    const s = S.newState(), t = today(), ago = n => P.addDays(t, -n), yr = Number(t.slice(0, 4));
    s.sbm[V.makeTckn('371950264')] = 6;
    const at = (n, h) => new Date(`${ago(n)}T${pad2(h)}:${pad2((n * 7) % 60)}:00`).toISOString();
    let polSeq = 4100;
    const mk = (n, u, ins, veh, products, sel, pending) => {
      const sl = S.issueSale(s, {
      insured: { idNo: ins[0], name: ins[1], phone: ins[2] },
      vehicle: { brand: veh[0], model: veh[1], year: yr, cc: veh[2], value: veh[3], vin: veh[4], engineNo: veh[5], usage: veh[6] || 'hususi', plateCode: S.dealer(s, S.user(s, u).dealerId).plateCode },
      products, ferdiKisi: 1, selection: sel || {}, card: { holder: ins[1], number: n % 2 ? '5555555555554444' : '4242424242424242', exp: '12/' + String(yr + 3).slice(2), cvv: '123', installments: 1 }, doc: { name: `proforma-${veh[4].slice(-6)}.pdf`, kind: 'proforma', thumb: '' }
      }, u, ago(n), at(n, 10 + (n % 6)));
      if (pending === 'link') return sl;
      const links = {};
      S.linkGroups(s, sl).forEach(g => { links[g.insurerId] = `https://odeme.demo-sigorta-${g.insurerId.toLowerCase()}.test/p/${sl.no}`; });
      S.sendPayLinks(s, sl.id, 'u1', links, at(n, 10 + (n % 6)));
      if (pending) return sl;
      const entries = { paidConfirmed: true };
      S.salePolicies(s, sl).forEach(p => { entries[p.id] = { insurerId: p.insurerId, no: `${p.insurerId}${yr}${++polSeq}`, gross: p.gross }; });
      return S.completeIssue(s, sl.id, 'u1', entries, ago(n), at(n, 11 + (n % 6)));
    };
    const same = { vin: { same: true }, engineNo: { same: true }, name: { same: true } };

    mk(38, 'u2', [V.makeTckn('284619375'), 'Mehmet Yılmaz', '05321234567'], ['Honda', 'PCX 125', 125, 162000, 'MLHJF8811R5100777', 'JF81E-5100777'], ['trafik', 'kasko']);
    const s2 = mk(25, 'u3', [V.makeTckn('371950264'), 'Ayşe Demir', '05447654321'], ['Yamaha', 'NMAX 155', 155, 185000, 'MH3SG6110R0012345', 'G3J8E-0012345'], ['trafik', 'kasko', 'ferdi']);
    S.registerPlate(s, s2.id, 'u3', { plate: '34 AYD 155', items: same }, at(10, 15));
    mk(20, 'u4', [V.makeVkn('123498765'), 'Hızlı Kurye Lojistik A.Ş. (Demo)', '02124441234'], ['Kuba', 'Trendy 125', 125, 69000, 'LXYPCB0A5S0000871', 'KB125-0000871', 'ticari'], ['trafik']);
    const s4 = mk(12, 'u2', [V.makeTckn('602847193'), 'Zeynep Kaya', '05301112233'], ['BMW Motorrad', 'R 1250 GS', 1254, 1450000, 'WB10M1209R6M12345', '12EAA-M12345'], ['trafik', 'kasko'], { kasko: 'B' });
    S.registerPlate(s, s4.id, 'u2', { plate: '64 ZK 1250', items: { vin: { same: true }, engineNo: { same: false, value: '12EAA-M12354' }, name: { same: true } } }, at(1, 11));
    const s5 = mk(6, 'u2', [V.makeTckn('438172659'), 'Emre Şahin', '05425550099'], ['CFMoto', '250 NK', 249, 210000, 'LCETDKP08S1000456', '249MT-1000456'], ['trafik', 'kasko', 'ferdi']);
    const ferdi = S.salePolicies(s, s5).find(p => p.product === 'ferdi');
    S.cancelPolicy(s, ferdi.id, 'u1', ago(4), 'Müşteri vazgeçti', at(4, 14));
    mk(1, 'u2', [V.makeTckn('826193547'), 'Elif Aydın', '05336667788'], ['Vespa', 'Primavera 150', 155, 240000, 'ZAPMA1100S0123456', 'M73E-0123456'], ['trafik', 'kasko']);
    mk(0, 'u3', [V.makeTckn('193746258'), 'Murat Koç', '05069998877'], ['Honda', 'CB 650R', 649, 520000, 'JH2RH0610SK000321', 'RH06E-000321'], ['trafik', 'kasko'], null, 'link');
    mk(0, 'u2', [V.makeTckn('547281936'), 'Can Öztürk', '05358884422'], ['Yamaha', 'MT-07', 689, 455000, 'JYARM321000012345', 'M413E-012345'], ['trafik', 'kasko', 'ferdi'], null, true);
    return s;
  }

  /* ---------- gezinme ---------- */
  function navItems() {
    const sales = S.visibleSales(state, meUser());
    if (isAgency()) {
      const corr = sales.filter(x => x.status === 'duzeltme' || x.status === 'kesim_bekliyor').length;
      return [['isler', 'İşler', corr], ['dosyalar', 'Dosyalar'], ['rapor', 'Rapor'], ['ayarlar', 'Ayarlar']];
    }
    const waiting = sales.filter(x => x.status === 'plaka_bekliyor' || x.status === 'duzeltme' || x.status === 'kesim_bekliyor').length;
    return [['yeni', 'Yeni poliçe'], ['policelerim', 'Poliçelerim', waiting]];
  }

  function renderChrome(active) {
    const items = navItems();
    const link = ([k, label, n]) => `<a href="#${k}"${k === active ? ' aria-current="page"' : ''}>${ICON[k]}<span>${esc(label)}</span>${n ? `<span class="count">${n}</span>` : ''}</a>`;
    nav.innerHTML = items.map(link).join('');
    tabbar.innerHTML = items.map(link).join('');
    const u = meUser();
    document.getElementById('avatar').textContent = (u.name.trim()[0] || '?').toLocaleUpperCase('tr');
    document.getElementById('me-name').textContent = isAgency() ? 'Acente' : u.name.split(' — ')[0];
    document.getElementById('me-sub').textContent = isAgency() ? 'Yönetim paneli' : dealerOf(u.dealerId).name;
    document.getElementById('me-btn').setAttribute('aria-label', `Kullanıcı: ${u.name}. Değiştirmek için dokunun`);
  }

  function openSheet() {
    const sheet = document.getElementById('sheet');
    const list = document.getElementById('who-list');
    list.innerHTML = state.users.map(u => `<button type="button" data-u="${esc(u.id)}" aria-pressed="${u.id === me}"><span class="avatar">${esc((u.name.trim()[0] || '?').toLocaleUpperCase('tr'))}</span><span>${esc(u.role === 'acente' ? 'Acente' : u.name.split(' — ')[0])}<small>${esc(u.role === 'acente' ? 'Yönetim paneli' : 'Plasiyer · ' + dealerOf(u.dealerId).name)}</small></span></button>`).join('');
    list.querySelectorAll('[data-u]').forEach(b => {
      b.onclick = () => {
        sheet.close();
        if (b.dataset.u === me) return;
        me = b.dataset.u;
        try { localStorage.setItem('motor-sigorta-demo-user', me); } catch (e) { /* yok */ }
        draft = null; rForm = null; listTab = 'bekleyen'; listQ = ''; listDealer = '';
        toast(`${meUser().name} olarak devam`);
        go(isAgency() ? 'isler' : 'yeni');
      };
    });
    try { sheet.showModal(); } catch (e) { sheet.setAttribute('open', ''); }
  }

  function go(h) { if (location.hash === '#' + h) render(); else location.hash = h; }

  function render() {
    const home = isAgency() ? 'isler' : 'yeni';
    const h = decodeURIComponent(location.hash.slice(1)) || home;
    let m, active = h, out;
    view.className = 'wrap';
    try {
      if (h === 'yeni' && !isAgency()) out = viewNew();
      else if (h === 'policelerim' || h === 'dosyalar') { active = isAgency() ? 'dosyalar' : 'policelerim'; out = viewSales(); }
      else if (h === 'isler' && isAgency()) out = viewWork();
      else if (h === 'rapor' && isAgency()) { view.className = 'wrap wide'; out = viewReport(); }
      else if (h === 'ayarlar' && isAgency()) { view.className = 'wrap wide'; out = viewSettings(); }
      else if ((m = /^dosya-(s\d+)$/.exec(h))) { active = isAgency() ? 'dosyalar' : 'policelerim'; out = viewSale(m[1]); }
      else if ((m = /^ruhsat-(s\d+)$/.exec(h))) { active = isAgency() ? 'dosyalar' : 'policelerim'; out = viewRuhsat(m[1]); }
      else if ((m = /^belge-(s\d+)$/.exec(h))) { active = ''; out = viewDocs(m[1]); }
      else { location.replace('#' + home); return; }
    } catch (e) { out = `<div class="card empty">${esc(e.message)}</div>`; }
    renderChrome(active);
    // Poliçe akışında (kontrol adımı) alt sekmeler gizlenir, yerine sabit "Poliçeyi kes" çubuğu gelir
    document.body.classList.toggle('flow', h === 'yeni' && !!draft && draft.stage === 'check');
    view.innerHTML = out.html || out;
    if (out.bind) out.bind();
  }

  const notFound = () => `<div class="card empty"><p>Dosya bulunamadı veya bu kullanıcıyla açılamıyor.</p></div>`;

  /* =========================================================
     PLASİYER: Yeni poliçe — fatura yükle → kontrol et → kes
     ========================================================= */
  function blankDraft() {
    return {
      stage: 'upload', reading: false, doc: null, found: [], touched: [],
      data: { insured: { idNo: '', name: '', phone: '', birthDate: '' },
        vehicle: { docSerial: '', vin: '', engineNo: '', brand: '', model: '', year: today().slice(0, 4), cc: '', usage: 'hususi', value: '', plateCode: dealerOf(meUser().dealerId).plateCode } },
      products: ['trafik', 'kasko'], ferdiKisi: 1, selection: {}, saleId: null
    };
  }

  function steps(n) {
    const names = ['Fatura', 'Teklif ve ödeme', 'Ofiste kesim'];
    return `<ol class="steps" aria-label="Adım ${n} / 3">${names.map((t, i) => `<li class="${i + 1 < n ? 'ok' : i + 1 === n ? 'on' : ''}"${i + 1 === n ? ' aria-current="step"' : ''}>${i + 1}. ${t}</li>`).join('')}</ol>`;
  }

  function viewNew() {
    if (!draft) draft = blankDraft();
    if (draft.stage === 'done') return viewDone();
    if (draft.stage === 'check') return viewCheck();
    if (draft.reading) return `${steps(1)}<h1>${draft.readingStep === 'ocr' ? 'Fotoğraf okunuyor' : 'Fatura okunuyor'}</h1>
      <div class="card ocr-wait" style="margin-top:18px"><div class="spin"></div><div><p>${esc(draft.readingName)} içinden bilgiler çıkarılıyor…</p>
        ${draft.readingStep === 'ocr' ? `<p class="small muted" id="ocr-prog">Hazırlanıyor…</p><div class="readbar"><i id="ocr-bar" style="width:0%"></i></div><p class="small muted" id="ocr-note">İlk okumada okuma motoru indirilir (~6 MB), sonrakiler hızlıdır.</p>` : ''}</div></div>`;
    const html = `
      ${steps(1)}
      <div class="head"><div><h1>Yeni poliçe</h1><p>Proforma veya faturayı yükleyin, bilgiler kendiliğinden dolsun.</p></div></div>
      <label class="drop" id="drop" for="file">
        <svg viewBox="0 0 72 72" aria-hidden="true"><rect x="14" y="6" width="44" height="58" rx="6" fill="var(--cobalt-soft)" stroke="var(--cobalt)" stroke-width="3"/><path d="M24 22h24M24 31h24M24 40h14" stroke="var(--cobalt)" stroke-opacity=".35" stroke-width="3" stroke-linecap="round"/><circle cx="52" cy="54" r="13" fill="var(--cobalt)"/><path d="M52 60V48m-5 5 5-5 5 5" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>
        <b>Faturayı yükle</b>
        <span class="muted">PDF veya fotoğraf<span class="desk"> · tıklayın ya da sürükleyip bırakın</span></span>
        <input type="file" id="file" accept="application/pdf,image/*">
      </label>
      <div class="picks">
        <label class="btn" for="cam">${ICON.camera}Fotoğraf çek<input type="file" id="cam" accept="image/*" capture="environment"></label>
        <label class="btn ghost" for="file2">${ICON.file}Dosya seç<input type="file" id="file2" accept="application/pdf,image/*"></label>
      </div>
      <div class="samples">
        <span class="muted small">Örnekle dene:</span>
        ${X.SAMPLES.map((s, i) => `<button class="ghost sm" data-sample="${i}">${esc(s.title)}</button>`).join('')}
        <button class="ghost sm" id="manual">Faturasız, elle gir</button>
      </div>
      <div class="note" style="margin-top:20px">Sıfır araçta poliçe ruhsat çıkmadan fatura bilgileriyle kesilir. Plaka yerine il kodu yazılır; ruhsat gelince <b>Poliçelerim</b>'den plakayı girersiniz.</div>`;
    return {
      html, bind() {
        const drop = document.getElementById('drop'), file = document.getElementById('file');
        file.onchange = () => { if (file.files[0]) handleFile(file.files[0]); };
        ['cam', 'file2'].forEach(id => { const el = document.getElementById(id); el.onchange = () => { if (el.files[0]) handleFile(el.files[0]); }; });
        ['dragenter', 'dragover'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('over'); }));
        ['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove('over'); }));
        drop.addEventListener('drop', e => { const f = e.dataTransfer.files[0]; if (f) handleFile(f); });
        view.querySelectorAll('[data-sample]').forEach(b => { b.onclick = () => trySample(X.SAMPLES[Number(b.dataset.sample)]); });
        document.getElementById('manual').onclick = () => { draft.stage = 'check'; render(); };
      }
    };
  }

  function loadScript(src) {
    return new Promise((res, rej) => {
      if (document.querySelector(`script[src="${src}"]`)) return res();
      const s = document.createElement('script');
      s.src = src; s.onload = () => res(); s.onerror = () => rej(new Error('PDF okuyucu yüklenemedi'));
      document.head.appendChild(s);
    });
  }

  async function readPdf(buf) {
    await loadScript('vendor/pdfjs/pdf.min.js');
    await loadScript('vendor/pdfjs/pdf.worker.min.js'); // ana iş parçacığında çalışır; ayrı Worker gerekmez
    const lib = window.pdfjsLib;
    lib.GlobalWorkerOptions.workerSrc = 'vendor/pdfjs/pdf.worker.min.js';
    const pdf = await lib.getDocument({ data: new Uint8Array(buf), isEvalSupported: false }).promise;
    const parts = [];
    for (let i = 1; i <= Math.min(pdf.numPages, 3); i++) {
      const page = await pdf.getPage(i);
      parts.push(I.itemsToText((await page.getTextContent()).items));
    }
    const page1 = await pdf.getPage(1);
    const vp0 = page1.getViewport({ scale: 1 });
    const vp = page1.getViewport({ scale: 2400 / vp0.width });
    const c = document.createElement('canvas');
    c.width = Math.round(vp.width); c.height = Math.round(vp.height);
    await page1.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
    return { text: parts.join('\n'), canvas: c, thumb: canvasThumb(c) };
  }

  function canvasThumb(c) {
    const k = Math.min(1, 1200 / Math.max(c.width, c.height));
    const t = document.createElement('canvas');
    t.width = Math.round(c.width * k); t.height = Math.round(c.height * k);
    t.getContext('2d').drawImage(c, 0, 0, t.width, t.height);
    return t.toDataURL('image/jpeg', 0.65);
  }

  /* Fotoğrafı OCR için tuvale çizer: çok büyük telefon fotoğrafları küçültülür (hız), küçükler büyütülür (okunurluk). */
  function imageToCanvas(file) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(file), img = new Image();
      img.onload = () => {
        const long = Math.max(img.width, img.height);
        const k = long > 2600 ? 2600 / long : long < 1400 ? 1400 / long : 1;
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        const g = c.getContext('2d');
        g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
        g.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        res(c);
      };
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('Fotoğraf açılamadı')); };
      img.src = url;
    });
  }

  /* OCR + ilerleme. Ekranda #ocr-prog varsa günceller. */
  async function ocrText(canvas) {
    const r = await window.Ocr.recognize(canvas, m => {
      const el = document.getElementById('ocr-prog');
      if (el) el.textContent = window.Ocr.progressText(m);
      const bar = document.getElementById('ocr-bar');
      if (bar && m && /recognizing/.test(m.status)) bar.style.width = Math.round((m.progress || 0) * 100) + '%';
      const note = document.getElementById('ocr-note');
      if (note && m && /^claude/.test(m.status)) note.textContent = 'Belge yalnızca okunmak için Claude\'a gönderilir. Okunanları mutlaka kontrol edin.';
      if (bar && m && m.status === 'claude') bar.classList.add('busy');
    });
    return I.cleanOcrText(r.text);
  }

  /* Metinden fatura bilgisi: ruhsat gibi görünüyorsa ruhsat etiketleri de kullanılır. */
  function parseDocText(text) {
    const inv = I.parseInvoiceText(text, { excludeVkn: allVkns() });
    if (!I.looksLikeRuhsat(text)) return inv;
    // Ruhsat etiketleri daha güvenilir: bulunan her alan ruhsattan alınır
    const r = I.ruhsatToInvoice(I.parseRuhsatText(text));
    ['insured', 'vehicle'].forEach(g => Object.keys(r.data[g]).forEach(k => {
      const key = g + '.' + k;
      if (r.found.includes(key)) { inv.data[g][k] = r.data[g][k]; if (!inv.found.includes(key)) inv.found.push(key); }
    }));
    inv.kind = 'ruhsat';
    return inv;
  }

  function applyParsed(parsed, doc) {
    const d = blankDraft();
    if (parsed) {
      Object.assign(d.data.insured, parsed.data.insured);
      Object.assign(d.data.vehicle, parsed.data.vehicle, { plateCode: parsed.data.vehicle.plateCode || d.data.vehicle.plateCode });
      if (!parsed.data.vehicle.year) d.data.vehicle.year = '';
      d.found = parsed.found;
    }
    d.doc = doc;
    d.stage = 'check';
    draft = d;
  }

  async function handleFile(file) {
    const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
    const isImg = /^image\//.test(file.type);
    if (!isPdf && !isImg) { toast('PDF veya fotoğraf yükleyin', true); return; }
    draft.reading = true; draft.readingStep = ''; draft.readingName = file.name; render();
    try {
      let canvas, thumb, text = '', scanned = false, isImage = false;
      if (isPdf) {
        const r = await readPdf(await file.arrayBuffer());
        canvas = r.canvas; thumb = r.thumb; text = r.text.trim();
        scanned = !text;
      } else {
        canvas = await imageToCanvas(file); thumb = canvasThumb(canvas); isImage = true;
      }
      const qr = canvas && window.Qr ? I.parseRuhsatQr(await window.Qr.read(canvas)) : null;
      let ocr = false, ocrError = '';
      if (!text) {
        draft.readingStep = 'ocr'; render();
        try { text = await ocrText(canvas); ocr = true; } catch (e) { ocrError = e.message; }
      }
      let parsed = text ? parseDocText(text) : null;
      if (parsed && !parsed.found.length) parsed = null;
      const qrKeys = [];
      if (qr) {
        // Karekod bilgileri (belge seri, plaka, kimlik no) fotoğraftan okunandan güvenilirdir
        parsed = parsed || { data: { insured: {}, vehicle: {} }, found: [], kind: 'ruhsat' };
        if (!parsed.kind) parsed.kind = 'ruhsat';
        if (qr.docSerial) { parsed.data.vehicle.docSerial = qr.docSerial; qrKeys.push('vehicle.docSerial'); }
        if (qr.idNo) { parsed.data.insured.idNo = qr.idNo; qrKeys.push('insured.idNo'); }
        if (qr.plate) { parsed.data.vehicle.plateCode = qr.plate.split(' ')[0]; qrKeys.push('vehicle.plateCode'); }
        qrKeys.forEach(k => { if (!parsed.found.includes(k)) parsed.found.push(k); });
      }
      applyParsed(parsed, { name: file.name, kind: parsed ? parsed.kind : '', thumb, scanned, isImage, ocr, ocrError, qr: !!qr, qrKeys, qrPlate: qr ? qr.plate : '' });
    } catch (e) {
      draft.reading = false;
      toast(e.message || 'Belge okunamadı', true);
    }
    render();
  }

  async function trySample(sample) {
    try {
      const r = await fetch('ornek/' + sample.fileName);
      if (!r.ok) throw new Error('yok');
      const blob = await r.blob();
      await handleFile(new File([blob], sample.fileName, { type: 'application/pdf' }));
    } catch (e) {
      // Dosyadan açıldığında (file://) örnek PDF okunamaz; aynı metni doğrudan işle
      applyParsed(I.parseInvoiceText(sample.text, { excludeVkn: allVkns() }), { name: sample.fileName, kind: /proforma/i.test(sample.text) ? 'proforma' : 'fatura', thumb: '' });
      render();
    }
  }

  const FIELDS = [
    { k: 'insured.idNo', l: 'T.C. kimlik no / vergi no', a: 'inputmode="numeric" maxlength="11" autocomplete="off"' },
    { k: 'insured.phone', l: 'Telefon', a: 'inputmode="tel" autocomplete="off"' },
    { k: 'insured.name', l: 'Ad soyad / şirket unvanı', a: 'autocomplete="off"', full: true },
    { k: 'insured.birthDate', l: 'Doğum tarihi', a: 'inputmode="numeric" maxlength="10" placeholder="GG.AA.YYYY" autocomplete="off"', opt: true, hint: 'Bireysel sigortalıda; şirket teklifi için müşteriye sorun' },
    { k: 'vehicle.docSerial', l: 'Ruhsat belge seri', a: 'maxlength="12" placeholder="GA 123456" autocomplete="off" autocapitalize="characters" style="text-transform:uppercase"', opt: true, hint: 'Ruhsat varsa; sıfır araçta boş kalır' },
    { k: 'vehicle.vin', l: 'Şasi no', a: 'maxlength="17" autocomplete="off" style="text-transform:uppercase"' },
    { k: 'vehicle.engineNo', l: 'Motor no', a: 'maxlength="20" autocomplete="off" style="text-transform:uppercase"' },
    { k: 'vehicle.brand', l: 'Marka', a: 'list="brands" autocomplete="off"' },
    { k: 'vehicle.model', l: 'Model', a: 'autocomplete="off"' },
    { k: 'vehicle.year', l: 'Model yılı', a: 'inputmode="numeric" maxlength="4"' },
    { k: 'vehicle.cc', l: 'Silindir (cc)', a: 'inputmode="numeric" maxlength="4"' },
    { k: 'vehicle.value', l: 'Fatura bedeli, KDV dahil (TL)', a: 'inputmode="numeric"' },
    { k: 'vehicle.plateCode', l: 'Plaka il kodu', a: 'inputmode="numeric" maxlength="2"', hint: 'Plaka çıkınca eklenir' }
  ];

  function isMissing(k) {
    return !!draft.doc && !draft.found.includes(k) && !draft.touched.includes(k) && k !== 'vehicle.plateCode' && !(FIELDS.find(f => f.k === k) || {}).opt && !String(getPath(draft.data, k) || '').trim();
  }

  const idTag = idNo => { const t = V.insuredTypeOf(idNo); return t ? `<span class="tag" id="idtag">${t === 'kurumsal' ? 'Kurumsal' : 'Bireysel'}</span>` : '<span id="idtag"></span>'; };

  function fieldHtml(f) {
    const miss = isMissing(f.k);
    const label = f.l + (f.k === 'insured.idNo' ? idTag(draft.data.insured.idNo) : '');
    return `<div class="f${f.full ? ' full' : ''}${miss ? ' miss' : ''}" data-f="${f.k}"><label for="f-${f.k}">${label}</label>
      <input id="f-${f.k}" data-k="${f.k}" value="${esc(getPath(draft.data, f.k))}" ${f.a}>
      <div class="hint">${miss ? 'Belgede bulunamadı, girin' : draft.doc && (draft.doc.qrKeys || []).includes(f.k) && !draft.touched.includes(f.k) ? 'Karekoddan okundu' : draft.doc && draft.doc.ocr && draft.found.includes(f.k) && !draft.touched.includes(f.k) ? 'Fotoğraftan okundu, kontrol edin' : esc(f.hint || '')}</div><div class="err"></div></div>`;
  }

  function viewCheck() {
    const d = draft, doc = d.doc;
    const readable = FIELDS.filter(f => f.k !== 'vehicle.plateCode' && !f.opt);
    const okCount = readable.filter(f => d.found.includes(f.k)).length;
    const docStrip = doc ? `
      <div class="doc-strip">
        ${doc.thumb ? `<img src="${esc(doc.thumb)}" alt="Yüklenen belge">` : '<div class="ph"></div>'}
        <div class="info"><b>${esc(doc.name)}</b>
          <span class="small muted">${doc.kind ? esc({ proforma: 'Proforma fatura', ruhsat: 'Ruhsat', fatura: 'Fatura' }[doc.kind] || 'Belge') + ' · ' : ''}${doc.ocr && okCount
            ? `${okCount}/${readable.length} bilgi ${doc.isImage ? 'fotoğraftan' : 'taramadan'} okundu, kontrol edin`
            : doc.ocrError ? `${doc.ocrError}. Bilgileri ${doc.isImage ? 'fotoğrafa' : 'belgeye'} bakarak girin`
            : doc.isImage || doc.scanned ? `Okunabilir yazı bulunamadı: bilgileri ${doc.isImage ? 'fotoğrafa' : 'belgeye'} bakarak girin`
            : `${okCount}/${readable.length} bilgi faturadan okundu`}${doc.qr ? ` · karekod okundu${doc.qrPlate ? ` (plaka ${esc(doc.qrPlate)})` : ''}` : ''}</span>
          ${(!doc.isImage && !doc.scanned) || (doc.ocr && okCount) ? `<div class="readbar"><i style="width:${Math.round(okCount / readable.length * 100)}%"></i></div>` : ''}</div>
        <button class="ghost sm" id="change">Değiştir</button>
      </div>
      ${doc.isImage || doc.scanned ? `<details${doc.ocr && okCount ? '' : ' open'} class="card"><summary class="small" style="cursor:pointer;font-weight:600">Belgeyi göster</summary><img class="photo" style="margin-top:10px" src="${esc(doc.thumb)}" alt="Yüklenen belge"></details>` : ''}` : '';

    const html = `
      ${steps(2)}
      <div class="head"><div><h1>Bilgileri kontrol edin</h1><p>${doc ? 'Sarı alanlar faturada bulunamadı.' : 'Fatura bilgilerini girin.'}</p></div>${doc ? '' : '<button class="ghost sm" id="change">Fatura yükle</button>'}</div>
      ${docStrip}
      <form id="cform" novalidate>
        <div class="card"><div class="sec">${ICON.user}<h2>Sigortalı</h2></div><div class="grid">
          ${FIELDS.filter(f => f.k.startsWith('insured.')).map(fieldHtml).join('')}
        </div></div>
        <div class="card"><div class="sec">${ICON.moto}<h2>Motosiklet</h2></div><div class="grid">
          ${FIELDS.filter(f => f.k.startsWith('vehicle.')).map(fieldHtml).join('')}
          <div class="f full" data-f="vehicle.usage"><label>Kullanım tarzı</label>
            <div class="seg" role="group" aria-label="Kullanım tarzı">${Object.keys(P.USAGE).map(k => `<button type="button" data-usage="${k}" aria-pressed="${d.data.vehicle.usage === k}">${esc(P.USAGE[k])}${k === 'ticari' ? ' (kurye vb.)' : ''}</button>`).join('')}</div><div class="err"></div></div>
        </div></div>
        <datalist id="brands">${I.BRANDS.map(b => `<option value="${esc(b)}">`).join('')}</datalist>
      </form>
      <section class="card" id="offer" aria-live="polite"></section>`;

    return {
      html, bind() {
        const ch = document.getElementById('change');
        if (ch) ch.onclick = () => { draft = blankDraft(); render(); };
        const form = document.getElementById('cform');
        form.addEventListener('submit', e => e.preventDefault());
        form.addEventListener('input', e => {
          const k = e.target.dataset.k;
          if (!k) return;
          setPath(draft.data, k, e.target.value);
          if (!draft.touched.includes(k)) draft.touched.push(k);
          const f = e.target.closest('.f');
          f.classList.remove('miss', 'bad');
          f.querySelector('.err').textContent = '';
          f.querySelector('.hint').textContent = (FIELDS.find(x => x.k === k) || {}).hint || '';
          if (k === 'insured.idNo') document.getElementById('idtag').outerHTML = idTag(e.target.value);
          renderOffer();
        });
        form.querySelectorAll('[data-usage]').forEach(b => {
          b.onclick = () => {
            draft.data.vehicle.usage = b.dataset.usage;
            form.querySelectorAll('[data-usage]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
            renderOffer();
          };
        });
        renderOffer();
      }
    };
  }

  function renderOffer() {
    const box = document.getElementById('offer');
    if (!box) return;
    const d = draft;
    const q = S.quote(state, { insured: d.data.insured, vehicle: d.data.vehicle, products: P.PRODUCT_ORDER, ferdiKisi: d.ferdiKisi });
    let total = 0, earnTotal = 0;
    const linkMode = S.payMode(state) === 'link';
    const dealerId = meUser().dealerId, share = dealerOf(dealerId).share || 0;
    const earnOf = o => S.dealerEarning(state, dealerId, o.commission);
    const rows = P.PRODUCT_ORDER.map(p => {
      const on = d.products.includes(p);
      const r = q.offers[p];
      let price = '', alt = '', need = '';
      if (!r) need = q.need || '';
      else if (r.error) need = r.error;
      else {
        if (!r.offers.some(o => o.insurerId === d.selection[p])) d.selection[p] = r.offers[0].insurerId;
        const o = r.offers.find(x => x.insurerId === d.selection[p]);
        if (on) { total += o.gross; earnTotal += earnOf(o); }
        price = `<div class="price">${money(o.gross)}<small>${esc(o.insurerName)}</small></div>`;
        if (!hideEarn) price += `<div class="earn${on ? '' : ' off'}">${ICON.coin}Kazancınız <b>${esc(moneyText(earnOf(o)))}</b></div>`;
        alt = r.offers.length > 1 && on ? `<div class="alt"><select id="alt-${p}" data-alt="${p}" aria-label="${esc(prodName(p))} için şirket">${r.offers.map(x => `<option value="${esc(x.insurerId)}"${x.insurerId === o.insurerId ? ' selected' : ''}>${esc(x.insurerName)} · ${esc(moneyText(x.gross))}${hideEarn ? '' : ` · kazanç ${esc(moneyText(earnOf(x)))}`}</option>`).join('')}</select></div>` : '';
      }
      const sub = p === 'trafik' ? 'Zorunlu' : p === 'kasko' ? 'Fatura bedeli üzerinden' : `${moneyText(state.tariff.ferdi.teminat)} vefat / sakatlık`;
      return `<div class="prod${on ? ' on' : ' off'}">
        <input type="checkbox" class="switch" role="switch" id="pr-${p}" data-prod="${p}"${on ? ' checked' : ''} aria-label="${esc(prodName(p))}">
        <label for="pr-${p}" style="margin:0;cursor:pointer"><span class="name">${esc(prodName(p))}</span><br><span class="who2">${esc(sub)}</span></label>
        ${price || '<div></div>'}
        ${need ? `<div class="need">${esc(need)}</div>` : ''}${alt}
        ${p === 'ferdi' && on ? `<label class="check alt small"><input type="checkbox" id="ferdi2"${d.ferdiKisi === 2 ? ' checked' : ''}> Yolcu da dahil</label>` : ''}
      </div>`;
    }).join('');
    box.innerHTML = `<div class="sec">${ICON.offer}<h2>Teklif</h2><span class="spacer"></span>${earnToggle()}</div>
      <p class="basamak">Hasarsızlık basamağı <b>${q.basamak.basamak}</b><span>${esc(q.basamak.source)}</span></p>
      ${rows}
      <div class="paybar">
        <div class="top"><div class="total"><small>Toplam · BSMV dahil, 1 yıl</small><b>${esc(moneyText(total))}</b></div>
 ${hideEarn ? `<span class="paynote">${linkMode ? ICON.send + 'Şirket ödeme linki' : ICON.card + 'Kartla ödeme'}</span>` : `<div class="earnbox"><small>Kazancınız · %${esc(share)} pay</small><b>${esc(moneyText(earnTotal))}</b></div>`}</div>
        <button class="big" id="issue" type="button">${linkMode ? ICON.send + 'Poliçeyi kes' : ICON.lock + 'Ödeme al ve poliçeyi kes'}</button>
        <div class="small" id="issue-err" style="color:var(--red);margin-top:6px"></div>
      </div>`;
    box.querySelectorAll('[data-prod]').forEach(c => {
      c.onchange = () => {
        draft.products = P.PRODUCT_ORDER.filter(p => p === c.dataset.prod ? c.checked : draft.products.includes(p));
        renderOffer();
      };
    });
    box.querySelectorAll('[data-alt]').forEach(sel => { sel.onchange = () => { draft.selection[sel.dataset.alt] = sel.value; renderOffer(); }; });
    const f2 = document.getElementById('ferdi2');
    if (f2) f2.onchange = () => { draft.ferdiKisi = f2.checked ? 2 : 1; renderOffer(); };
    document.getElementById('issue').onclick = issue;
    box.querySelectorAll('[data-earn-tg]').forEach(b => {
      b.onclick = () => { hideEarn = !hideEarn; try { localStorage.setItem('motosigortam-kazanc-gizli', hideEarn ? '1' : '0'); } catch (e) { /* yok */ } renderOffer(); };
    });
  }

  function showErrors(fields) {
    view.querySelectorAll('.f.bad').forEach(f => { f.classList.remove('bad'); f.querySelector('.err').textContent = ''; });
    let first = null;
    Object.keys(fields).forEach(k => {
      const f = view.querySelector(`.f[data-f="${k}"]`);
      if (!f) return;
      f.classList.add('bad');
      f.querySelector('.err').textContent = fields[k];
      first = first || f;
    });
    if (first) { first.scrollIntoView({ block: 'center' }); const i = first.querySelector('input'); if (i) i.focus({ preventScroll: true }); }
    return first;
  }

  function draftForm() {
    const d = draft;
    return { insured: d.data.insured, vehicle: d.data.vehicle, products: d.products, ferdiKisi: d.ferdiKisi, selection: d.selection, doc: d.doc };
  }

  function draftTotal() {
    const d = draft;
    const q = S.quote(state, { insured: d.data.insured, vehicle: d.data.vehicle, products: d.products, ferdiKisi: d.ferdiKisi });
    return d.products.reduce((a, p) => {
      const r = q.offers[p];
      if (!r || r.error) return a;
      const o = r.offers.find(x => x.insurerId === d.selection[p]) || r.offers[0];
      return a + o.gross;
    }, 0);
  }

  /* Kart formu (demo). Kart numarası yalnızca bu pencere açıkken bellekte durur, kaydedilmez. */
  function payBody(amount, c, msg) {
    const f = (k, label, input) => `<div class="f" data-c="${k}"><label for="c-${k}">${label}</label>${input}<div class="err"></div></div>`;
    return `
      <div class="pay-amount"><span>Tahsil edilecek</span><b>${esc(moneyText(amount))}</b><small>${esc(draft.data.insured.name || '')}</small></div>
      ${msg ? `<div class="note warn" style="margin-bottom:12px">${esc(msg)}</div>` : ''}
      <div class="pay-form">
        ${f('holder', 'Kart üzerindeki ad soyad', `<input id="c-holder" name="holder" value="${esc(c.holder)}" autocomplete="off" autocapitalize="characters" spellcheck="false">`)}
        ${f('number', 'Kart numarası', `<div class="card-in">${ICON.card}<input id="c-number" name="number" value="${esc(c.number)}" inputmode="numeric" autocomplete="off" maxlength="23" placeholder="0000 0000 0000 0000"><span class="brand" id="c-brand"></span></div>`)}
        <div class="pay-row">
          ${f('exp', 'Son kullanma', `<input id="c-exp" name="exp" value="${esc(c.exp)}" inputmode="numeric" autocomplete="off" maxlength="5" placeholder="AA/YY">`)}
          ${f('cvv', 'CVV', `<input id="c-cvv" name="cvv" value="${esc(c.cvv)}" inputmode="numeric" autocomplete="off" maxlength="4" placeholder="•••" type="password">`)}
        </div>
        ${f('installments', 'Taksit', `<select id="c-installments" name="installments">${[1, 2, 3, 6].map(n => `<option value="${n}"${Number(c.installments) === n ? ' selected' : ''}>${n === 1 ? 'Tek çekim' : `${n} taksit · ${moneyText(amount / n)} / ay`}</option>`).join('')}</select>`)}
      </div>
      <p class="small muted pay-demo">${ICON.lock}<span>Demo: gerçek ödeme alınmaz, gerçek kart girmeyin. Test kartı <b class="nowrap">4242 4242 4242 4242</b>, ileri bir tarih ve herhangi 3 hane. <b class="nowrap">4000 0000 0000 0002</b> reddedilir.</span></p>`;
  }

  function bindPay(form) {
    const num = form.querySelector('#c-number'), exp = form.querySelector('#c-exp'), brand = form.querySelector('#c-brand');
    const showBrand = () => { brand.textContent = V.digits(num.value).length >= 2 ? V.cardBrand(num.value) : ''; };
    num.oninput = () => { num.value = V.formatCardNo(num.value); showBrand(); };
    exp.oninput = e => {
      let v = V.digits(exp.value).slice(0, 4);
      if (v.length > 2 || (v.length === 2 && e.inputType !== 'deleteContentBackward')) v = v.slice(0, 2) + '/' + v.slice(2);
      exp.value = v;
    };
    form.querySelector('#c-cvv').oninput = e => { e.target.value = V.digits(e.target.value).slice(0, 4); };
    form.querySelectorAll('[data-c] input, [data-c] select').forEach(i => i.addEventListener('input', () => {
      const f = i.closest('.f'); f.classList.remove('bad'); f.querySelector('.err').textContent = '';
    }));
    showBrand();
  }

  function readCard(form) {
    const g = n => form.querySelector('#c-' + n).value;
    return { holder: g('holder'), number: g('number'), exp: g('exp'), cvv: g('cvv'), installments: Number(g('installments')) };
  }

  function markCard(form, errs) {
    form.querySelectorAll('[data-c]').forEach(f => { const m = errs[f.dataset.c]; f.classList.toggle('bad', !!m); f.querySelector('.err').textContent = m || ''; });
    const first = form.querySelector('[data-c].bad input');
    if (first) first.focus();
  }

  async function issue() {
    const errBox = document.getElementById('issue-err');
    errBox.textContent = '';
    try { S.checkSale(state, draftForm(), me, today()); }
    catch (e) {
      if (e.fields) { errBox.textContent = e.fields.products || `${Object.keys(e.fields).length} alanı düzeltin`; showErrors(e.fields); }
      else { errBox.textContent = e.message; toast(e.message, true); }
      return;
    }
    const amount = draftTotal();
    if (S.payMode(state) === 'link') return issueLink(amount, errBox);
    let card = { holder: (draft.data.insured.name || '').toLocaleUpperCase('tr'), number: '', exp: '', cvv: '', installments: 1 }, msg = '';
    for (;;) {
      const form = await ask({
        title: 'Kartla ödeme', ok: `${moneyText(amount)} öde ve kes`, body: payBody(amount, card, msg), bind: bindPay,
        validate(fm) {
          const errs = V.validateCard(readCard(fm), today());
          markCard(fm, errs);
          return Object.keys(errs).length ? 'Kart bilgilerini kontrol edin' : '';
        }
      });
      if (!form) { toast('Ödeme alınmadı, poliçe kesilmedi'); return; }
      card = readCard(form);
      document.getElementById('dlg-body').innerHTML = '';
      try {
        const sl = S.issueSale(state, Object.assign(draftForm(), { card }), me, today(), nowIso());
        card = null;
        persist();
        draft.stage = 'done'; draft.saleId = sl.id;
        toast('Ödeme alındı, talep ofise iletildi');
        window.scrollTo(0, 0);
        render();
        return;
      } catch (e) {
        if (e.cardFields || /kart|Kart/.test(e.message)) { msg = e.message; card.cvv = ''; await new Promise(r => setTimeout(r, 0)); continue; }
        if (e.fields) { errBox.textContent = `${Object.keys(e.fields).length} alanı düzeltin`; showErrors(e.fields); }
        else { errBox.textContent = e.message; toast(e.message, true); }
        return;
      }
    }
  }

  /* Şirket ödeme linki: kart bayide alınmaz; ofis şirketin linkini müşteriye SMS ile gönderir. */
  async function issueLink(amount, errBox) {
    const phone = phoneTr(V.normalizePhone(draft.data.insured.phone));
    const ok = await ask({
      title: 'Poliçe ofise gönderilsin mi?', ok: 'Gönder',
      body: `<div class="pay-amount"><span>Ödenecek</span><b>${esc(moneyText(amount))}</b><small>${esc(draft.data.insured.name || '')}</small></div>
        <p>Ofis poliçeyi sigorta şirketinde hazırlar, şirketin <b>ödeme linkini</b> müşterinin telefonuna SMS ile gönderir. Müşteri kartını şirketin güvenli sayfasında girer.</p>
        <p class="send-to">${ICON.send}<span>SMS gidecek numara<b>${esc(phone)}</b></span></p>
        <p class="small muted">Numara yanlışsa Vazgeç'e basıp Telefon alanını düzeltin.</p>`
    });
    if (!ok) return;
    try {
      const sl = S.issueSale(state, draftForm(), me, today(), nowIso());
      persist();
      draft.stage = 'done'; draft.saleId = sl.id;
      toast('Talep ofise iletildi');
      window.scrollTo(0, 0);
      render();
    } catch (e) {
      if (e.fields) { errBox.textContent = `${Object.keys(e.fields).length} alanı düzeltin`; showErrors(e.fields); }
      else { errBox.textContent = e.message; toast(e.message, true); }
    }
  }

  function payText(pay) {
    if (!pay) return '';
    if (pay.method === 'sirket_linki') return `Şirket ödeme linki · ${pay.insurers} · ${moneyText(pay.amount)}`;
    return `${pay.brand} •••• ${pay.last4} · ${pay.installments > 1 ? pay.installments + ' taksit' : 'tek çekim'} · ${moneyText(pay.amount)}`;
  }

  function viewDone() {
    const sl = S.sale(state, draft.saleId);
    const pols = S.salePolicies(state, sl);
    return {
      html: `
      ${steps(3)}
      <div class="done"><div class="tick">${ICON.check}</div><h1>${sl.payment ? 'Ödeme alındı, poliçe ofise gönderildi' : 'Poliçe ofise gönderildi'}</h1>
        <p style="margin-top:6px">${esc(sl.insured.name)} · ${esc(sl.vehicle.brand)} ${esc(sl.vehicle.model)} · ${esc(sl.vehicle.plateCode)} il kodu</p>
        ${sl.payment ? `<p class="paid-line">${ICON.card}<span>Ödeme alındı: ${esc(payText(sl.payment))}<small>${esc(sl.payment.ref)}</small></span></p>` : ''}
        <div class="sent-box">${ICON.send}<span><b>Talep ${esc(sl.no)} ofiste</b>${sl.paymentMode === 'link'
          ? `Ofis poliçeyi sigorta şirketinde hazırlayıp ödeme linkini <b class="nowrap">${esc(phoneTr(sl.insured.phone))}</b> numarasına SMS ile gönderecek. Müşteri kartını şirketin sayfasında girer; ödeme yapılınca poliçe kesilir. Link gelince <b>Poliçelerim</b>'den müşteriye siz de gösterebilirsiniz.`
          : `Ofis poliçeyi sigorta şirketinde keser. Poliçe numaraları gelince <b>Poliçelerim</b>'de görünür, belgeleri oradan yazdırırsınız.`}</span></div>
        ${hideEarn ? '' : `<div class="earn-banner">${ICON.coin}<span>Bu satıştan tahmini kazancınız<b>${esc(moneyText(S.saleEarning(state, sl)))}</b></span></div>`}
        <div class="items" style="margin-top:14px">${pols.map(p => `<div class="item"><div><b>${esc(prodName(p.product))}</b><div class="sub">${esc(p.insurerName)} · teklif</div>${hideEarn ? '' : `<div class="sub earn-sub">Kazancınız ${esc(moneyText(p.dealerCommission))}</div>`}</div><div class="act"><b class="money">${esc(moneyText(p.gross))}</b>${chip(p.status)}</div></div>`).join('')}</div>
        <div class="row" style="margin-top:16px"><a class="btn ghost" href="#dosya-${esc(sl.id)}">Dosyayı aç</a><button id="again">Yeni poliçe</button></div>
        <div style="margin-top:10px">${earnToggle()}</div>
      </div>
      <div class="note"><b>Sonraki adım:</b> Poliçe kesilince ruhsat gelene kadar beklenir. Ruhsat gelince Poliçelerim'den plakayı girin; şasi no, motor no ve ad-soyadı ruhsatla karşılaştırın.</div>`,
      bind() { document.getElementById('again').onclick = () => { draft = null; render(); }; bindEarnToggle(); }
    };
  }

  /* Ofisin şirket sistemine elle gireceği bilgiler (kart numarası yok: ödeme MotoSigortam'da alındı). */
  function issueText(sl) {
    const v = sl.vehicle, ins = sl.insured, pols = S.salePolicies(state, sl);
    return [
      `MotoSigortam kesim talebi ${sl.no} · ${dealerOf(sl.dealerId).name}`,
      `Sigortalı: ${ins.name} (${ins.type === 'kurumsal' ? 'VKN' : 'TCKN'} ${ins.idNo}) · Tel ${phoneTr(ins.phone)}` + (ins.birthDate ? ` · Doğum ${dateTr(ins.birthDate)}` : ''),
      `Araç: ${v.brand} ${v.model} · ${v.year} · ${v.cc} cc · ${P.USAGE[v.usage]}`,
      `Şasi: ${v.vin} · Motor: ${v.engineNo}` + (v.docSerial ? ` · Belge seri: ${v.docSerial}` : ''),
      `Plaka: ${v.plateCode} il kodu (sıfır araç, plaka sonra zeyilname)` + (v.value ? ` · Fatura bedeli: ${moneyText(v.value)}` : ''),
      `Basamak: ${sl.basamak}` + (sl.doc ? ` · Belge: ${sl.doc.name}` : ''),
      ...pols.map(p => `${prodName(p.product)}: ${p.insurerName} · teklif ${moneyText(p.gross)}` + (p.product === 'ferdi' ? ` · ${sl.ferdiKisi === 2 ? 'sürücü + yolcu' : 'sürücü'}` : '')),
      sl.payment ? `Tahsilat: ${payText(sl.payment)} · ${sl.payment.ref} (müşteriden alındı)` : sl.paymentMode === 'link' ? 'Tahsilat: şirket ödeme linki (müşteri kartla şirketin sayfasında öder)' : ''
    ].filter(Boolean).join('\n');
  }

  /* =========================================================
     Poliçelerim / Dosyalar
     ========================================================= */
  let listTab = 'bekleyen', listQ = '', listDealer = '';

  /* Bayi kazancı: plasiyer görür; müşteri yanındayken tek dokunuşla gizlenir. */
  let hideEarn = false;
  try { hideEarn = localStorage.getItem('motosigortam-kazanc-gizli') === '1'; } catch (e) { /* yok */ }
  function earnToggle() {
    return `<button type="button" class="ghost sm earn-tg" data-earn-tg aria-pressed="${hideEarn}">${hideEarn ? ICON.eye + 'Kazancı göster' : ICON.eyeOff + 'Kazancı gizle'}</button>`;
  }
  function bindEarnToggle(after) {
    view.querySelectorAll('[data-earn-tg]').forEach(b => {
      b.onclick = () => {
        hideEarn = !hideEarn;
        try { localStorage.setItem('motosigortam-kazanc-gizli', hideEarn ? '1' : '0'); } catch (e) { /* yok */ }
        if (after) after(); else render();
      };
    });
  }
  const earnText = n => hideEarn ? '••••' : moneyText(n);

  function saleItem(sl) {
    const waitDays = S.daysWaiting(sl, today());
    const late = sl.status === 'plaka_bekliyor' && waitDays > S.PLATE_LATE_DAYS;
    return `<div class="item" data-go="dosya-${esc(sl.id)}" style="cursor:pointer">
      <div><b><a href="#dosya-${esc(sl.id)}" style="color:inherit;text-decoration:none">${esc(sl.insured.name)}</a></b>
        <div class="sub">${esc(sl.vehicle.brand)} ${esc(sl.vehicle.model)} · <span class="nowrap">${esc(plateText(sl.vehicle))}</span></div>
        <div class="sub">${esc(dateTr(localDay(sl.createdAt)))}${isAgency() ? ' · ' + esc(dealerOf(sl.dealerId).name) : ''} · ${money(S.saleTotal(state, sl))}${hideEarn ? '' : ` · <span class="earn-sub">kazanç ${esc(moneyText(S.saleEarning(state, sl)))}</span>`}</div></div>
      <div class="act">${late ? chip('late', `${waitDays} gündür plaka yok`) : saleChip(sl)}
        ${sl.status === 'plaka_bekliyor' ? `<button class="sm" data-plate="${esc(sl.id)}">Ruhsat geldi</button>` : ''}</div>
    </div>`;
  }

  function bindItems() {
    view.querySelectorAll('[data-go]').forEach(el => { el.onclick = e => { if (e.target.closest('button')) return; go(el.dataset.go); }; });
    view.querySelectorAll('[data-plate]').forEach(b => { b.onclick = () => go('ruhsat-' + b.dataset.plate); });
  }

  function earnStats() {
    const t = today(), month = t.slice(0, 7);
    const r = S.report(state, meUser(), month + '-01', t)[0] || { dealerCommission: 0, policies: 0, waitingPlate: 0 };
    const all = S.report(state, meUser(), '', t)[0] || { dealerCommission: 0 };
    const monthName = new Date(t + 'T12:00:00').toLocaleDateString('tr-TR', { month: 'long' });
    return `<div class="earn-stats">
      <div class="earn-main">${ICON.coin}<span><small>${esc(monthName)} kazancınız</small><b>${esc(earnText(r.dealerCommission))}</b><small>Toplam: ${esc(earnText(all.dealerCommission))}</small></span>${earnToggle()}</div>
      <div class="stat"><div><b>${r.policies}</b><span>Bu ay poliçe</span></div><div><b>${r.waitingPlate}</b><span>Plaka bekleyen</span></div></div>
    </div>`;
  }

  function viewSales() {
    const all = S.visibleSales(state, meUser());
    const needle = listQ.trim().toLocaleLowerCase('tr');
    const tabs = [['bekleyen', 'Bekleyen', x => x.status === 'kesim_bekliyor' || x.status === 'plaka_bekliyor' || x.status === 'duzeltme'], ['tamam', 'Tamamlanan', x => x.status === 'tamam'], ['tumu', 'Tümü', () => true]];
    const tabFn = (tabs.find(t => t[0] === listTab) || tabs[2])[2];
    const list = all.filter(x => tabFn(x) && (!listDealer || x.dealerId === listDealer)
      && (!needle || [x.no, x.insured.name, x.insured.idNo, x.vehicle.vin, x.vehicle.plate, x.vehicle.brand + ' ' + x.vehicle.model].join(' ').toLocaleLowerCase('tr').includes(needle)));
    const html = `
      <div class="head"><div><h1>${isAgency() ? 'Dosyalar' : 'Poliçelerim'}</h1></div>${isAgency() ? '' : '<a class="btn" href="#yeni">Yeni poliçe</a>'}</div>
      ${isAgency() ? '' : earnStats()}
      <div class="tabs" role="group">${tabs.map(t => `<button data-tab="${t[0]}" aria-pressed="${listTab === t[0]}">${esc(t[1])} (${all.filter(t[2]).length})</button>`).join('')}</div>
      <div class="row" style="margin-bottom:14px"><div class="search">${ICON.search}<input id="q" type="search" placeholder="Ara: isim, şasi, plaka" value="${esc(listQ)}" aria-label="Ara"></div>
        ${isAgency() ? `<select id="qd" style="flex:1 1 180px" aria-label="Bayi"><option value="">Tüm bayiler</option>${state.dealers.map(d => `<option value="${esc(d.id)}"${listDealer === d.id ? ' selected' : ''}>${esc(d.name)}</option>`).join('')}</select>` : ''}</div>
      <div class="items">${list.map(saleItem).join('') || '<div class="card empty">Kayıt yok.</div>'}</div>`;
    return {
      html, bind() {
        bindItems();
        bindEarnToggle();
        view.querySelectorAll('[data-tab]').forEach(b => { b.onclick = () => { listTab = b.dataset.tab; render(); }; });
        const q = document.getElementById('q');
        q.oninput = () => { listQ = q.value; render(); const n = document.getElementById('q'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); };
        const qd = document.getElementById('qd');
        if (qd) qd.onchange = () => { listDealer = qd.value; render(); };
      }
    };
  }

  /* ---------- Dosya detayı ---------- */
  function corrDiff(c) {
    return `<ul class="diff" style="margin:8px 0;padding-left:18px">${c.changes.map(x => `<li>${esc(x.label)}: <s>${esc(x.old)}</s> → <ins>${esc(x.value)}</ins></li>`).join('')}<li>Plaka: <ins>${esc(c.plate)}</ins></li></ul>`;
  }

  function viewSale(id) {
    const sl = S.sale(state, id), u = meUser();
    if (!sl || !(u.role === 'acente' || u.dealerId === sl.dealerId)) return notFound();
    const agency = u.role === 'acente';
    const pols = S.salePolicies(state, sl);
    const v = sl.vehicle, ins = sl.insured;
    const html = `
      <div class="head"><div><h1>${esc(ins.name)}</h1><p>${esc(sl.no)} · ${esc(dealerOf(sl.dealerId).name)} · ${esc(dateTr(localDay(sl.createdAt)))}</p></div>${saleChip(sl)}</div>
      ${sl.note ? `<div class="note warn" style="margin-bottom:16px"><b>${sl.status === 'red' ? 'Ofis poliçeyi kesemedi' : 'Acente düzeltmeyi geri çevirdi'}:</b> ${esc(sl.note)}${sl.status === 'red' && sl.payment ? `<br>Müşteriye ${esc(moneyText(sl.payment.amount))} iade edilmeli (${esc(sl.payment.ref)}).` : ''}</div>` : ''}
      ${sl.status === 'kesim_bekliyor' ? (agency ? issueCard(sl, pols) : dealerPendingBox(sl)) : ''}
      ${sl.status === 'plaka_bekliyor' ? `<a class="btn big" href="#ruhsat-${esc(sl.id)}" style="margin-bottom:16px">Ruhsat geldi, plakayı gir</a>` : ''}
      ${sl.status === 'duzeltme' ? `<div class="card" style="border-color:var(--red)"><h2>Düzeltme acentede</h2><p class="small muted">${esc(sl.correction.requestedBy)} ruhsatta farklılık bildirdi:</p>${corrDiff(sl.correction)}
        ${agency ? '<div class="row"><button id="c-ok">Onayla, zeyilname kes</button><button class="ghost" id="c-no">Geri çevir</button></div>' : '<p class="small">Acente onaylayınca zeyilname kesilir.</p>'}</div>` : ''}
      <div class="card"><h2>Motosiklet</h2><dl class="dl">
        <dt>Plaka</dt><dd><b>${esc(plateText(v))}</b></dd><dt>Araç</dt><dd>${esc(v.brand)} ${esc(v.model)} (${esc(v.year)}) · ${esc(v.cc)} cc</dd>
        <dt>Şasi no</dt><dd>${esc(v.vin)}</dd><dt>Motor no</dt><dd>${esc(v.engineNo)}</dd>${v.docSerial ? `<dt>Belge seri</dt><dd>${esc(v.docSerial)}</dd>` : ''}
        <dt>Kullanım</dt><dd>${esc(P.USAGE[v.usage])}</dd>${v.value ? `<dt>Fatura bedeli</dt><dd>${money(v.value)}</dd>` : ''}</dl></div>
      <div class="card"><h2>Sigortalı</h2><dl class="dl">
        <dt>${ins.type === 'kurumsal' ? 'Vergi no' : 'T.C. kimlik'}</dt><dd>${esc(ins.idNo)}</dd><dt>${ins.type === 'kurumsal' ? 'Unvan' : 'Ad soyad'}</dt><dd>${esc(ins.name)}</dd>${ins.birthDate ? `<dt>Doğum tarihi</dt><dd>${esc(dateTr(ins.birthDate))}</dd>` : ''}
        <dt>Telefon</dt><dd class="nowrap">${esc(phoneTr(ins.phone))}</dd><dt>Basamak</dt><dd>${esc(sl.basamak)} · ${esc(sl.basamakSource)}</dd>${sl.payment ? `<dt>Ödeme</dt><dd>${esc(payText(sl.payment))}<br><span class="small muted">${esc(sl.payment.ref)}</span></dd>` : ''}</dl></div>
      <div class="card"><div class="row" style="margin-bottom:8px"><h2 style="margin:0">Poliçeler</h2><span class="spacer"></span>${pols.some(p => p.no) ? `<a class="btn ghost sm" href="#belge-${esc(sl.id)}">Yazdır</a>` : ''}</div>
        <div class="items">${pols.map(p => `<div class="item"><div><b>${esc(prodName(p.product))}</b><div class="sub">${esc(p.insurerName)} · ${p.no ? esc(p.no) : 'numara bekleniyor'}</div>
          ${hideEarn ? '' : `<div class="sub earn-sub">${agency ? 'Bayi payı' : 'Kazancınız'} ${esc(moneyText(p.dealerCommission))}${p.cancel ? ` · iptal kesintisi ${esc(moneyText(p.cancel.dealerCommissionReturn))}` : ''}</div>`}
          <div class="sub">${p.start ? `${esc(dateTr(p.start))} – ${esc(dateTr(p.end))}` : 'Teklif fiyatı; ofis kesince kesinleşir'}${p.cancel ? ` · iptal ${esc(dateTr(p.cancel.date))}, iade ${esc(moneyText(p.cancel.refund))}` : ''}</div></div>
          <div class="act"><b class="money">${esc(moneyText(p.gross))}</b>${chip(p.status)}${agency && p.status === 'aktif' ? `<button class="ghost sm" data-cancel="${esc(p.id)}">İptal</button>` : ''}</div></div>`).join('')}</div></div>
      ${sl.endorsements.length ? `<div class="card"><h2>Zeyilnameler</h2>${sl.endorsements.map(z => `<p><b>${z.no}. ${esc(z.type)}</b> <span class="small muted">${esc(dateTr(localDay(z.at)))} · ${esc(z.by)} · tüm poliçelere işlendi</span></p><ul class="diff" style="margin:6px 0 12px;padding-left:18px">${z.changes.map(c => `<li>${esc(c.label)}: <s>${esc(c.old)}</s> → <ins>${esc(c.value)}</ins></li>`).join('')}</ul>`).join('')}</div>` : ''}
      ${sl.doc ? `<div class="card"><h2>Fatura</h2><p class="small">${esc(sl.doc.name)}${sl.doc.kind ? ' · ' + esc(sl.doc.kind) : ''}</p>${sl.doc.thumb ? `<details><summary class="small" style="cursor:pointer">Göster</summary><img class="photo" style="margin-top:8px" src="${esc(sl.doc.thumb)}" alt="Fatura"></details>` : ''}</div>` : ''}`;
    return {
      html, bind() {
        const ok = document.getElementById('c-ok'), no = document.getElementById('c-no');
        if (ok) ok.onclick = () => act(() => S.resolveCorrection(state, sl.id, me, true, '', nowIso()), 'Zeyilname kesildi');
        if (no) no.onclick = async () => {
          const f = await ask({ title: 'Düzeltme geri çevrilsin mi?', body: '<label for="rj">Plasiyere not</label><textarea id="rj" name="rj" rows="3" placeholder="Ör. ruhsat fotoğrafını gönderin"></textarea>', ok: 'Geri çevir', danger: true, validate: f => f.rj.value.trim() ? '' : 'Not yazın' });
          if (f) act(() => S.resolveCorrection(state, sl.id, me, false, f.rj.value, nowIso()), 'Geri çevrildi');
        };
        view.querySelectorAll('[data-cancel]').forEach(b => { b.onclick = () => cancelDialog(S.policy(state, b.dataset.cancel)); });
        bindIssueCard(sl);
        if (!document.getElementById('issue-card')) bindPayLinks(sl);
      }
    };
  }

  /* Ödeme linkleri: müşteriye açtırmak / WhatsApp / SMS ile göndermek / kopyalamak için. */
  function payLinksBox(sl) {
    const tel = V.normalizePhone(sl.insured.phone);
    return `<div class="links">${sl.payLinks.map((l, i) => {
      const msg = S.payMessage(state, sl, l);
      return `<div class="paylink">
        <div class="pl-top"><div><b>${esc(l.insurerName)}</b><div class="sub">${esc(l.products.join(' + '))}</div></div><b class="money">${esc(moneyText(l.amount))}</b></div>
        <div class="pl-host">${ICON.lock}<span>${esc(l.host)}</span><small>${esc(timeAgo(l.sentAt))} SMS gönderildi</small></div>
        <div class="pl-btns">
          <a class="btn sm" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">Ödeme sayfasını aç</a>
          <a class="btn ghost sm" href="https://wa.me/90${esc(tel)}?text=${esc(encodeURIComponent(msg))}" target="_blank" rel="noopener noreferrer">WhatsApp</a>
          <a class="btn ghost sm" href="sms:+90${esc(tel)}?body=${esc(encodeURIComponent(msg))}">SMS</a>
          <button type="button" class="ghost sm" data-copy-link="${i}">${ICON.copy}Kopyala</button>
        </div></div>`;
    }).join('')}</div>`;
  }

  function bindPayLinks(sl) {
    view.querySelectorAll('[data-copy-link]').forEach(b => {
      b.onclick = async () => {
        const url = sl.payLinks[Number(b.dataset.copyLink)].url;
        try { await navigator.clipboard.writeText(url); toast('Link kopyalandı'); } catch (e) { prompt('Linki kopyalayın', url); }
      };
    });
  }

  function dealerPendingBox(sl) {
    if (sl.paymentMode === 'link' && sl.payStage === 'odeme_bekliyor') {
      return `<div class="card issue-card"><div class="sec">${ICON.card}<h2>Müşteri ödemesi bekleniyor</h2></div>
        <p class="small muted">Ofis ödeme linkini <b class="nowrap">${esc(phoneTr(sl.insured.phone))}</b> numarasına SMS ile gönderdi. Müşteri kartını şirketin sayfasında girer; mağazadaysa linki onun telefonunda açtırabilir veya WhatsApp ile yeniden gönderebilirsiniz. Ödeme yapılınca ofis poliçeyi keser.</p>
        ${payLinksBox(sl)}
        <p class="small muted pay-demo">${ICON.lock}<span>Kart bilgisini müşteri yalnızca kilit simgesinin yanındaki şirket adresinde girer. Kart bilgisini siz almayın, yazmayın.</span></p></div>`;
    }
    const txt = sl.paymentMode === 'link'
      ? 'Ofis poliçeyi şirkette hazırlıyor; ödeme linki müşteriye SMS ile gidecek ve burada da görünecek.'
      : 'Ofis poliçeyi kesince numaralar burada görünür.';
    return `<div class="sent-box" style="margin-bottom:16px">${ICON.send}<span><b>Ofiste kesiliyor</b>Talep ${esc(dateTr(localDay(sl.requestedAt)))} tarihinde gönderildi. ${txt}</span></div>`;
  }

  /* Ofis: talebi şirket sisteminde elle hazırlar; ödeme linkini gönderir, ödeme gelince poliçe no ve primi girer. */
  function issueCard(sl, pols) {
    const ins = state.tariff.insurers, linkMode = sl.paymentMode === 'link';
    const linkForm = (btn) => `<div class="linkform">${S.linkGroups(state, sl).map(g => {
      const cur = (sl.payLinks || []).find(l => l.insurerId === g.insurerId);
      return `<div class="f" data-f="${esc(g.insurerId)}"><label>${esc(g.insurerName)} ödeme linki <span class="muted">· ${esc(g.products.join(' + '))} · ${esc(moneyText(g.amount))}</span></label>
        <input data-link="${esc(g.insurerId)}" type="url" inputmode="url" autocomplete="off" spellcheck="false" placeholder="https://" value="${esc(cur ? cur.url : '')}"><div class="err"></div></div>`;
    }).join('')}
      <p class="send-to">${ICON.send}<span>SMS gidecek numara<b>${esc(phoneTr(sl.insured.phone))}</b></span></p>
      <button type="button" id="ic-send">${ICON.send}${btn}</button></div>`;
    const polForm = `${pols.filter(p => p.status === 'talep').map(p => `<div class="pform" data-p="${esc(p.id)}"><h3>${esc(prodName(p.product))} <span class="small muted">teklif ${esc(p.insurerName)} · ${esc(moneyText(p.gross))}</span></h3>
        <div class="pgrid">
          <div class="f" data-f="${esc(p.id)}.insurerId"><label>Şirket</label><select data-k="insurerId">${ins.map(i => `<option value="${esc(i.id)}"${i.id === p.insurerId ? ' selected' : ''}>${esc(i.name)}</option>`).join('')}</select><div class="err"></div></div>
          <div class="f" data-f="${esc(p.id)}.no"><label>Poliçe no</label><input data-k="no" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Şirketin verdiği no"><div class="err"></div></div>
          <div class="f" data-f="${esc(p.id)}.gross"><label>Brüt prim (TL)</label><input data-k="gross" inputmode="decimal" value="${esc(Number(p.gross).toFixed(2).replace('.', ','))}"><div class="err"></div></div>
        </div></div>`).join('')}
      ${linkMode ? `<div class="f" data-f="paidConfirmed" style="margin-top:12px"><label class="check paid-ok"><input type="checkbox" id="ic-paid"> Müşteri ödemeyi şirketin sayfasında yaptı (şirket sisteminde kontrol ettim)</label><div class="err"></div></div>` : ''}`;
    let body;
    if (linkMode && sl.payStage === 'link_bekliyor') {
      body = `<p class="small muted">1. Bilgileri kopyalayıp şirket sisteminde poliçeyi hazırlayın. 2. Şirketin verdiği <b>ödeme linkini</b> yapıştırıp müşteriye gönderin. Müşteri ödeyince bu ekrandan poliçe numarasını girersiniz.</p>
        <div class="copybox"><pre id="itext">${esc(issueText(sl))}</pre><button type="button" class="ghost sm" id="icopy">${ICON.copy}Kopyala</button></div>
        <h3 class="step-h">Ödeme linki</h3>${linkForm('Linki müşteriye gönder')}
        <div class="row" style="margin-top:14px"><span class="spacer"></span><button class="ghost" id="ic-no">Kesilemedi</button></div>`;
    } else if (linkMode) {
      const last = (sl.messages || []).slice(-sl.payLinks.length);
      body = `<p class="small muted">Ödeme linki gönderildi. Şirket sisteminde ödemeyi görünce poliçe numarasını ve primi girin.</p>
        <div class="copybox"><pre id="itext">${esc(issueText(sl))}</pre><button type="button" class="ghost sm" id="icopy">${ICON.copy}Kopyala</button></div>
        ${payLinksBox(sl)}
        <details class="small" style="margin:4px 0 6px"><summary style="cursor:pointer;font-weight:600">Gönderilen SMS</summary>${last.map(m => `<p class="sms">${esc(m.text)}</p>`).join('')}</details>
        <details class="small" style="margin:0 0 6px"><summary style="cursor:pointer;font-weight:600">Linki değiştir / tekrar gönder</summary>${linkForm('Tekrar gönder')}</details>
        <h3 class="step-h">Poliçe bilgileri</h3>${polForm}
        <div class="row" style="margin-top:6px"><button id="ic-ok">${ICON.check}Ödendi, kesildi</button><button class="ghost" id="ic-no">Kesilemedi</button></div>`;
    } else {
      body = `<p class="small muted">1. Bilgileri kopyalayıp sigorta şirketinin sisteminde poliçeyi kesin. 2. Şirketin verdiği poliçe numarasını ve kesilen primi aşağıya yazın.</p>
        <div class="copybox"><pre id="itext">${esc(issueText(sl))}</pre><button type="button" class="ghost sm" id="icopy">${ICON.copy}Kopyala</button></div>
        ${polForm}
        <div class="row" style="margin-top:6px"><button id="ic-ok">${ICON.check}Kesildi, kaydet</button><button class="ghost" id="ic-no">Kesilemedi</button></div>`;
    }
    return `<div class="card issue-card" id="issue-card"><div class="sec">${ICON.send}<h2>Kesim talebi</h2><span class="spacer"></span><span class="small muted">${esc(dateTr(localDay(sl.requestedAt)))} · ${esc(dealerOf(sl.dealerId).name)}</span></div>${body}</div>`;
  }

  function bindIssueCard(sl) {
    const card = document.getElementById('issue-card');
    if (!card) return;
    document.getElementById('icopy').onclick = async () => {
      const txt = document.getElementById('itext').textContent;
      try { await navigator.clipboard.writeText(txt); toast('Bilgiler kopyalandı'); }
      catch (e) { const r = document.createRange(); r.selectNodeContents(document.getElementById('itext')); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); toast('Metin seçildi, kopyalayın'); }
    };
    card.querySelectorAll('input,select').forEach(i => i.addEventListener('input', () => { const f = i.closest('.f'); f.classList.remove('bad'); f.querySelector('.err').textContent = ''; }));
    bindPayLinks(sl);
    const send = document.getElementById('ic-send');
    if (send) send.onclick = () => {
      const links = {};
      card.querySelectorAll('[data-link]').forEach(i => { links[i.dataset.link] = i.value; });
      try { S.sendPayLinks(state, sl.id, me, links, nowIso()); persist(); toast('Ödeme linki müşteriye SMS ile gönderildi'); render(); }
      catch (e) {
        if (!e.fields) return toast(e.message, true);
        card.querySelectorAll('.linkform .f').forEach(f => { const m = e.fields[f.dataset.f]; f.classList.toggle('bad', !!m); f.querySelector('.err').textContent = m || ''; });
      }
    };
    const okBtn = document.getElementById('ic-ok');
    if (okBtn) okBtn.onclick = () => {
      const paid = document.getElementById('ic-paid');
      const entries = { paidConfirmed: paid ? paid.checked : false };
      card.querySelectorAll('[data-p]').forEach(pf => {
        const g = k => pf.querySelector(`[data-k="${k}"]`).value;
        entries[pf.dataset.p] = { insurerId: g('insurerId'), no: g('no'), gross: I.parseAmount(g('gross')) };
      });
      try {
        S.completeIssue(state, sl.id, me, entries, today(), nowIso());
        persist(); toast('Poliçe kesildi, bayiye bildirildi'); render();
      } catch (e) {
        if (!e.fields) return toast(e.message, true);
        card.querySelectorAll('.pform .f, [data-f="paidConfirmed"]').forEach(f => { const m = e.fields[f.dataset.f]; f.classList.toggle('bad', !!m); f.querySelector('.err').textContent = m || ''; });
        const first = card.querySelector('.f.bad input, .f.bad select'); if (first) first.focus();
      }
    };
    document.getElementById('ic-no').onclick = async () => {
      const f = await ask({ title: 'Poliçe kesilemedi mi?', body: `<label for="rn">Neden (bayiye görünür)</label><textarea id="rn" name="rn" rows="3" placeholder="Ör. şirket riski kabul etmedi"></textarea>${sl.payment ? `<p class="small" style="margin-top:10px">Müşteriden alınan <b>${esc(moneyText(sl.payment.amount))}</b> iade edilmeli.</p>` : ''}`, ok: 'Kesilemedi olarak kapat', danger: true, validate: f => f.rn.value.trim() ? '' : 'Neden yazın' });
      if (f) act(() => S.rejectIssue(state, sl.id, me, f.rn.value, nowIso()), 'Talep kapatıldı');
    };
  }

  async function cancelDialog(p) {
    const t = today() < p.start ? p.start : today();
    const f = await ask({
      title: `${prodName(p.product)} poliçesi iptal edilsin mi?`,
      body: `<p class="small muted" style="margin-bottom:10px">${esc(p.no)} · ${esc(p.insurerName)}</p>
        <label for="cd">İptal tarihi</label><input type="date" id="cd" name="cd" value="${esc(t)}" min="${esc(p.start)}" max="${esc(p.end)}">
        <label for="cr" style="margin-top:10px">Gerekçe</label><select id="cr" name="cr">${CANCEL_REASONS.map(r => `<option>${esc(r)}</option>`).join('')}</select>
        <p id="cref" style="margin-top:12px"></p>`,
      ok: 'İptal et', danger: true,
      bind: form => {
        const upd = () => { const r = P.cancelRefund(p, form.cd.value || t); form.querySelector('#cref').innerHTML = `Gün esaslı iade: <b>${money(r.refund)}</b> (${r.usedDays} gün kullanıldı)`; };
        form.cd.oninput = upd; upd();
      },
      validate: f => f.cd.value ? '' : 'Tarih seçin'
    });
    if (f) act(() => S.cancelPolicy(state, p.id, me, f.cd.value, f.cr.value, nowIso()), 'Poliçe iptal edildi');
  }

  function act(fn, msg) {
    try { fn(); persist(); toast(msg); render(); } catch (e) { toast(e.message, true); }
  }

  /* ---------- Ruhsat kontrolü ---------- */
  let rForm = null;

  /* Ruhsattan okunan değerin poliçeyle karşılaştırması: birebir aynıysa otomatik "Aynı"; değilse insan karar verir. */
  function readLine(fd, val, pol, it) {
    const same = I.compareKey(val) === I.compareKey(pol);
    return `<div class="readline ${same ? 'ok' : 'diff'}">${same ? ICON.check : ''}<span>Ruhsattan okunan: <b>${esc(val)}</b>${same ? ' · poliçeyle aynı' : ' · poliçeden farklı görünüyor, ruhsata bakıp seçin (okuma hatası olabilir)'}</span>
      ${!same && !(it.same === false && it.value === val) ? `<button type="button" class="ghost sm" data-use-read="${fd.key}">Farklı, okunanı yaz</button>` : ''}</div>`;
  }

  async function readRuhsat(sl, file) {
    const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
    if (!isPdf && !/^image\//.test(file.type)) { toast('Fotoğraf veya PDF yükleyin', true); return; }
    rForm.reading = true; rForm.readMsg = ''; render();
    try {
      let canvas, text = '';
      if (isPdf) { const r = await readPdf(await file.arrayBuffer()); canvas = r.canvas; text = r.text.trim(); rForm.thumb = r.thumb; }
      else { canvas = await imageToCanvas(file); rForm.thumb = canvasThumb(canvas); }
      const qr = window.Qr ? I.parseRuhsatQr(await window.Qr.read(canvas)) : null;
      let r = { plate: '', vin: '', engineNo: '', name: '', idNo: '', docSerial: '' }, ocrErr = '';
      if (!text) { try { text = await ocrText(canvas); } catch (e) { if (!qr) throw e; ocrErr = e.message; } }
      if (text) r = I.parseRuhsatText(text).data;
      // Karekod: belge seri, plaka, kimlik no — fotoğraftan okunandan önceliklidir
      if (qr) ['docSerial', 'plate', 'idNo'].forEach(k => { if (qr[k]) r[k] = qr[k]; });
      rForm.read = { vin: r.vin, engineNo: r.engineNo, name: r.name, plate: r.plate, idNo: r.idNo, docSerial: r.docSerial };
      rForm.qr = !!qr;
      if (r.docSerial) rForm.docSerial = r.docSerial;
      let auto = 0;
      if (r.plate && V.isValidPlate(r.plate)) rForm.plate = r.plate;
      S.CHECK_FIELDS.forEach(fd => {
        if (r[fd.key] && I.compareKey(r[fd.key]) === I.compareKey(S.getPath(sl, fd.path))) { rForm.items[fd.key] = { same: true, value: '' }; auto++; }
      });
      const n = ['plate', 'vin', 'engineNo', 'name'].filter(k => r[k]).length;
      rForm.readBad = !n;
      const idDiff = r.idNo && r.idNo !== sl.insured.idNo;
      rForm.readMsg = !n ? 'Ruhsattan bilgi okunamadı. Daha net, düz ve aydınlık bir fotoğraf deneyin ya da bilgileri elle girin.'
        : `${n}/4 bilgi okundu${auto ? `, ${auto} tanesi poliçeyle aynı olduğu için "Aynı" işaretlendi` : ''}. Okunanları ruhsatla karşılaştırıp kaydedin.`
          + (r.plate && r.plate.split(' ')[0] !== sl.vehicle.plateCode ? ` Plakanın il kodu (${r.plate.split(' ')[0]}) poliçedekinden (${sl.vehicle.plateCode}) farklı.` : '')
          + (qr ? ` Karekod okundu${r.docSerial ? ', belge seri yazıldı' : ''}.` : '')
          + (idDiff ? ` DİKKAT: ruhsattaki kimlik no (${r.idNo}) poliçedekinden farklı; ruhsat başkası adına olabilir, acenteye danışın.` : '')
          + (ocrErr ? ` Şasi, motor ve ad fotoğraftan okunamadı (${ocrErr}).` : '');
      if (idDiff) rForm.readBad = true;
    } catch (e) {
      rForm.readBad = true;
      rForm.readMsg = (e.message || 'Ruhsat okunamadı') + '. Bilgileri elle girebilirsiniz.';
    }
    rForm.reading = false;
    render();
  }

  function viewRuhsat(id) {
    const sl = S.sale(state, id), u = meUser();
    if (!sl || !(u.role === 'acente' || u.dealerId === sl.dealerId)) return notFound();
    if (sl.status !== 'plaka_bekliyor') return `<div class="card empty"><p>Bu dosyada plaka beklenmiyor.</p><a class="btn ghost" href="#dosya-${esc(sl.id)}">Dosyayı aç</a></div>`;
    if (!rForm || rForm.id !== id) rForm = { id, plate: '', docSerial: '', items: {}, read: null };
    const rd = rForm.read;
    const html = `
      <div class="head"><div><h1>Ruhsat kontrolü</h1><p>${esc(sl.insured.name)} · ${esc(sl.vehicle.brand)} ${esc(sl.vehicle.model)}</p></div></div>
      <div class="card ruhsat-up"><div class="sec">${ICON.camera}<h2>Ruhsatı okut</h2></div>
        ${rForm.reading
          ? `<div class="ocr-wait"><div class="spin"></div><div><p>Ruhsat okunuyor…</p><p class="small muted" id="ocr-prog">Hazırlanıyor…</p><div class="readbar"><i id="ocr-bar" style="width:0%"></i></div></div></div>`
          : `<p class="small muted">Ruhsatın fotoğrafını çekin ya da JPG, PNG veya PDF yükleyin. Karekoddan belge seri, plaka ve kimlik no okunur; şasi no, motor no ve ad-soyad poliçeyle karşılaştırılır.</p>
            <div class="picks always">
              <label class="btn" for="r-cam">${ICON.camera}Fotoğraf çek<input type="file" id="r-cam" accept="image/*" capture="environment"></label>
              <label class="btn ghost" for="r-file">${ICON.file}Dosya seç<input type="file" id="r-file" accept="application/pdf,image/*"></label>
            </div>`}
        ${rForm.readMsg ? `<p class="read-msg${rForm.readBad ? ' bad' : ''}">${esc(rForm.readMsg)}</p>` : ''}
        ${rForm.thumb ? `<details><summary class="small" style="cursor:pointer;font-weight:600">Ruhsatı göster</summary><img class="photo" style="margin-top:8px" src="${esc(rForm.thumb)}" alt="Yüklenen ruhsat"></details>` : ''}
      </div>
      <div class="card"><div class="f" data-f="plate"><label for="plate">Ruhsattaki plaka</label>
        <div class="plate-wrap"><input id="plate" class="plate-in" value="${esc(rForm.plate)}" placeholder="${esc(sl.vehicle.plateCode)} ABC 123" autocomplete="off" autocapitalize="characters" spellcheck="false"></div><div class="err"></div></div>
        <div class="f" data-f="docSerial" style="margin-top:12px"><label for="docser">Ruhsat belge seri <span class="small muted">(karekodda yazar)</span></label>
          <input id="docser" value="${esc(rForm.docSerial || '')}" placeholder="GA 123456" maxlength="12" autocomplete="off" autocapitalize="characters" spellcheck="false" style="text-transform:uppercase"><div class="err"></div></div></div>
      <div class="card"><h2>Poliçedeki bilgiler ruhsatla aynı mı?</h2>
        ${S.CHECK_FIELDS.map(fd => {
          const it = rForm.items[fd.key] || {};
          return `<div class="cmp"><div class="small muted">${esc(fd.label)}</div><div class="val">${esc(S.getPath(sl, fd.path))}</div>
            <div class="seg"><button type="button" data-k="${fd.key}" data-v="1" aria-pressed="${it.same === true}">Aynı</button><button type="button" class="no" data-k="${fd.key}" data-v="0" aria-pressed="${it.same === false}">Farklı</button></div>
            ${rd && rd[fd.key] ? readLine(fd, rd[fd.key], S.getPath(sl, fd.path), it) : ''}
            ${it.same === false ? `<input style="margin-top:10px" data-fix="${fd.key}" value="${esc(it.value || '')}" placeholder="Ruhsattaki doğru ${esc(fd.label.toLocaleLowerCase('tr'))}" autocomplete="off" aria-label="Ruhsattaki ${esc(fd.label)}">` : ''}</div>`;
        }).join('')}
      </div>
      <button class="big" id="save">Kaydet</button>
      <p class="small muted" style="margin-top:10px">Hepsi aynıysa plaka hemen poliçelere işlenir. Farklılık varsa düzeltme acenteye gider.</p>`;
    return {
      html, bind() {
        const pl = document.getElementById('plate');
        pl.oninput = () => { rForm.plate = pl.value; };
        const ds = document.getElementById('docser');
        ds.oninput = () => { rForm.docSerial = ds.value; };
        ['r-cam', 'r-file'].forEach(fid => { const el = document.getElementById(fid); if (el) el.onchange = () => { if (el.files[0]) readRuhsat(sl, el.files[0]); }; });
        view.querySelectorAll('[data-use-read]').forEach(b => {
          b.onclick = () => { const k = b.dataset.useRead; rForm.items[k] = { same: false, value: rForm.read[k] }; const y = window.scrollY; render(); window.scrollTo(0, y); };
        });
        view.querySelectorAll('[data-k]').forEach(b => {
          b.onclick = () => {
            const k = b.dataset.k, prev = rForm.items[k] || {};
            rForm.items[k] = { same: b.dataset.v === '1', value: prev.value || '' };
            const y = window.scrollY;
            render();
            window.scrollTo(0, y);
            const fix = view.querySelector(`[data-fix="${k}"]`);
            if (fix) fix.focus({ preventScroll: true });
          };
        });
        view.querySelectorAll('[data-fix]').forEach(inp => { inp.oninput = () => { rForm.items[inp.dataset.fix].value = inp.value; }; });
        document.getElementById('save').onclick = () => {
          try {
            const r = S.registerPlate(state, sl.id, me, { plate: rForm.plate, docSerial: rForm.docSerial, items: rForm.items }, nowIso());
            persist();
            rForm = null;
            toast(r.done ? 'Plaka poliçelere işlendi' : 'Düzeltme acenteye gönderildi');
            go('dosya-' + sl.id);
          } catch (e) {
            if (/Plaka/.test(e.message)) showErrors({ plate: e.message });
            if (/Belge seri/.test(e.message)) showErrors({ docSerial: e.message });
            toast(e.message, true);
          }
        };
      }
    };
  }

  /* ---------- Belgeler (yazdırma) ---------- */
  function viewDocs(id) {
    const sl = S.sale(state, id), u = meUser();
    if (!sl || !(u.role === 'acente' || u.dealerId === sl.dealerId)) return notFound();
    const v = sl.vehicle, ins = sl.insured;
    const cover = p => ({
      trafik: `Karayolları Trafik Kanunu kapsamında zorunlu mali sorumluluk. Hasarsızlık basamağı ${sl.basamak}. Limitler düzenleme tarihindeki asgari tutarlardır (demo belgede gösterilmez).`,
      kasko: `Fatura bedeli ${moneyText(v.value)} üzerinden çarpma, çalınma, yanma ve doğal afet teminatları.`,
      ferdi: `Vefat ve sürekli sakatlık, kişi başı ${moneyText(state.tariff.ferdi.teminat)}; ${sl.ferdiKisi === 2 ? 'sürücü ve bir yolcu' : 'sürücü'}.`
    }[p.product]);
    const issuedPols = S.salePolicies(state, sl).filter(p => p.no);
    if (!issuedPols.length) return `<div class="card empty"><p>Poliçe henüz kesilmedi; ofis kesince yazdırabilirsiniz.</p><a class="btn ghost" href="#dosya-${esc(sl.id)}">Dosyaya dön</a></div>`;
    const docs = issuedPols.map(p => `
      <article class="doc"><div class="doc-top"><div><h1>${esc(prodName(p.product))} poliçesi</h1><div>${esc(p.no)} · ${esc(p.insurerName)}</div></div>
        <div style="text-align:right;font-size:13px"><b>MotoSigortam Demo Acentesi</b><br>Örnek belge, geçerli değildir</div></div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(15em,1fr));gap:14px 24px">
          <div><h3>Sigortalı</h3><dl class="dl"><dt>${ins.type === 'kurumsal' ? 'Unvan' : 'Ad soyad'}</dt><dd>${esc(ins.name)}</dd><dt>${ins.type === 'kurumsal' ? 'Vergi no' : 'T.C. kimlik'}</dt><dd>${esc(maskId(ins.idNo))}</dd><dt>Telefon</dt><dd>${esc(phoneTr(ins.phone))}</dd></dl></div>
          <div><h3>Motosiklet</h3><dl class="dl"><dt>Plaka</dt><dd>${esc(plateText(v))}</dd><dt>Araç</dt><dd>${esc(v.brand)} ${esc(v.model)} (${esc(v.year)})</dd><dt>Şasi no</dt><dd>${esc(v.vin)}</dd><dt>Motor no</dt><dd>${esc(v.engineNo)}</dd><dt>Kullanım</dt><dd>${esc(P.USAGE[v.usage])}</dd></dl></div>
        </div>
        <h3 style="margin-top:16px">Teminat</h3><p>${esc(cover(p))}</p>
        <dl class="dl" style="margin-top:12px"><dt>Süre</dt><dd>${esc(dateTr(p.start))} 12:00 – ${esc(dateTr(p.end))} 12:00</dd><dt>Net prim</dt><dd>${money(p.net)}</dd><dt>BSMV</dt><dd>${money(p.tax)}</dd><dt>Ödenecek</dt><dd><b>${money(p.gross)}</b></dd>
          ${p.status === 'iptal' ? `<dt>Durum</dt><dd><b>İPTAL</b> ${esc(dateTr(p.cancel.date))}</dd>` : ''}${sl.endorsements.length ? `<dt>Zeyilname</dt><dd>${sl.endorsements.length} adet işlendi</dd>` : ''}</dl>
        <div class="foot">Bu belge yazılım tanıtımı için üretilmiştir; gerçek bir sigorta şirketince düzenlenmemiştir, teminat sağlamaz. Ruhsat geldiğinde şasi, motor no, ad-soyad ve plakayı poliçeyle karşılaştırın.</div></article>`).join('');
    return {
      html: `<div class="row noprint" style="margin-bottom:14px"><a class="btn ghost" href="#dosya-${esc(sl.id)}">Dosyaya dön</a><span class="spacer"></span><button id="print">Yazdır / PDF</button></div>${docs}
        <p class="small muted noprint" style="text-align:center">Önizleme penceresinde yazdırma kapalı olabilir; program tarayıcıda açıldığında çalışır.</p>`,
      bind() { document.getElementById('print').onclick = () => { try { window.print(); } catch (e) { /* kapalı */ } }; }
    };
  }

  /* =========================================================
     ACENTE
     ========================================================= */
  function timeAgo(iso) {
    const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
    if (m < 1) return 'şimdi';
    if (m < 60) return `${m} dk önce`;
    if (m < 60 * 24) return `${Math.round(m / 60)} saat önce`;
    return `${Math.round(m / 1440)} gün önce`;
  }

  function viewWork() {
    const t = today(), all = state.sales;
    const corr = all.filter(x => x.status === 'duzeltme');
    const pend = S.pendingIssues(state, meUser());
    const late = all.filter(x => x.status === 'plaka_bekliyor' && S.daysWaiting(x, t) > S.PLATE_LATE_DAYS);
    const waiting = all.filter(x => x.status === 'plaka_bekliyor').length;
    const monthPols = state.policies.filter(p => p.issuedAt && p.status !== 'red' && localDay(p.issuedAt).slice(0, 7) === t.slice(0, 7));
    const html = `
      <div class="head"><div><h1>İşler</h1><p>Bu ay ${monthPols.length} poliçe kesildi · ${waiting} dosyada plaka bekleniyor</p></div></div>
      <h2 style="margin-bottom:10px">Kesilecek poliçeler (${pend.length})</h2>
      ${pend.length ? `<div class="items">${pend.map(sl => `<div class="item pend" data-go="dosya-${esc(sl.id)}" style="cursor:pointer">
        <div><b>${esc(sl.insured.name)}</b><div class="sub">${esc(dealerOf(sl.dealerId).name)} · ${esc(sl.vehicle.brand)} ${esc(sl.vehicle.model)}</div>
          <div class="sub">${S.salePolicies(state, sl).map(p => esc(prodName(p.product))).join(' + ')} · ${money(S.saleTotal(state, sl))} · ${esc(timeAgo(sl.requestedAt))}</div></div>
        <div class="act">${sl.paymentMode === 'link' ? saleChip(sl) : chip('kesim_bekliyor', 'Ödendi, kesilecek')}<a class="btn sm" href="#dosya-${esc(sl.id)}">${sl.payStage === 'link_bekliyor' ? 'Link gönder' : 'Kes'}</a></div></div>`).join('')}</div>` : '<div class="card empty">Kesilecek poliçe yok.</div>'}
      <h2 style="margin:22px 0 10px">Düzeltme bekleyen (${corr.length})</h2>
      ${corr.length ? corr.map(sl => `<div class="card"><div class="row"><b style="font-size:17px">${esc(sl.insured.name)}</b><span class="muted small">${esc(dealerOf(sl.dealerId).name)} · ${esc(sl.vehicle.brand)} ${esc(sl.vehicle.model)}</span></div>
        ${corrDiff(sl.correction)}
        <div class="row"><button data-ok="${esc(sl.id)}">Onayla, zeyilname kes</button><a class="btn ghost" href="#dosya-${esc(sl.id)}">Dosyayı aç</a></div></div>`).join('') : '<div class="card empty">Bekleyen düzeltme yok.</div>'}
      <h2 style="margin:22px 0 10px">Plakası ${S.PLATE_LATE_DAYS} günü geçenler (${late.length})</h2>
      <div class="items">${late.map(saleItem).join('') || '<div class="card empty">Geciken yok.</div>'}</div>
      <h2 style="margin:22px 0 10px">Son kesilenler</h2>
      <div class="items">${all.slice(0, 5).map(saleItem).join('')}</div>`;
    return {
      html, bind() {
        bindItems();
        view.querySelectorAll('[data-ok]').forEach(b => { b.onclick = () => act(() => S.resolveCorrection(state, b.dataset.ok, me, true, '', nowIso()), 'Zeyilname kesildi'); });
      }
    };
  }

  let repMonth = null;
  function viewReport() {
    const t = today();
    if (!repMonth) repMonth = t.slice(0, 7);
    const from = repMonth + '-01', to = P.addDays(P.addDays(from, 32).slice(0, 8) + '01', -1);
    const rows = S.report(state, meUser(), from, to);
    const sum = k => P.round2(rows.reduce((a, r) => a + r[k], 0));
    const cols = [['sales', 'Dosya'], ['policies', 'Poliçe'], ['cancelled', 'İptal'], ['waitingPlate', 'Plaka bekleyen']];
    const html = `
      <div class="head"><div><h1>Rapor</h1><p>Düzenleme tarihine göre; iptallerin iadesi düşülmüştür. Plaka bekleyen sayısı bugünkü durumdur.</p></div>
        <div class="row"><input type="month" id="rm" value="${esc(repMonth)}" aria-label="Ay" style="width:auto"><button class="ghost" id="csv">CSV kopyala</button></div></div>
      <div class="scroll"><table><thead><tr><th>Bayi</th>${cols.map(c => `<th class="num">${c[1]}</th>`).join('')}<th class="num">Brüt prim</th><th class="num">Acente kom.</th><th class="num">Bayi payı</th></tr></thead><tbody>
        ${rows.map(r => `<tr><td>${esc(r.dealerName)}</td>${cols.map(c => `<td class="num">${r[c[0]]}</td>`).join('')}<td class="num">${money(r.gross)}</td><td class="num">${money(r.commission)}</td><td class="num">${money(r.dealerCommission)}</td></tr>`).join('')}
        <tr><td><b>Toplam</b></td>${cols.map(c => `<td class="num"><b>${sum(c[0])}</b></td>`).join('')}<td class="num"><b>${money(sum('gross'))}</b></td><td class="num"><b>${money(sum('commission'))}</b></td><td class="num"><b>${money(sum('dealerCommission'))}</b></td></tr>
      </tbody></table></div>`;
    return {
      html, bind() {
        document.getElementById('rm').onchange = e => { if (e.target.value) { repMonth = e.target.value; render(); } };
        document.getElementById('csv').onclick = async () => {
          const n = x => String(x).replace('.', ',');
          const lines = [['Bayi', ...cols.map(c => c[1]), 'Brüt prim', 'Acente komisyonu', 'Bayi payı'].join(';')]
            .concat(rows.map(r => [r.dealerName, ...cols.map(c => r[c[0]]), n(r.gross), n(r.commission), n(r.dealerCommission)].join(';')));
          try { await navigator.clipboard.writeText(lines.join('\r\n')); toast('Kopyalandı; Excel\'e yapıştırabilirsiniz'); } catch (e) { toast('Pano erişimi kapalı', true); }
        };
      }
    };
  }

  function viewSettings() {
    const ins = state.tariff.insurers;
    const html = `
      <div class="head"><div><h1>Ayarlar</h1></div></div>
      <div class="card"><h2>Tahsilat</h2><p class="small muted" style="margin:-6px 0 10px">Yeni taleplerde geçerli olur; gönderilmiş talepler kendi yöntemiyle devam eder.</p>
        <div class="paymode" role="radiogroup" aria-label="Tahsilat yöntemi">
          ${[['link', 'Şirket ödeme linki', 'Plasiyer kart almaz. Ofis şirketin ödeme linkini müşteriye SMS ile gönderir, müşteri kartını şirketin sayfasında girer. Ödeme gelince ofis poliçeyi keser.'],
             ['kart', 'Bayide kartla (acente sanal POS)', 'Müşteri kartını bayide MotoSigortam ödeme penceresine girer, tutar acente hesabına çekilir. Ofis poliçeyi şirkette acente hesabından keser.']].map(([k, t, d]) => `
            <label class="pm${S.payMode(state) === k ? ' on' : ''}"><input type="radio" name="pm" value="${k}"${S.payMode(state) === k ? ' checked' : ''}><span><b>${esc(t)}</b><small>${esc(d)}</small></span></label>`).join('')}
        </div></div>
      <div class="card"><h2>Sigorta şirketleri</h2><p class="small muted" style="margin:-6px 0 10px">Fiyat katsayısı örnek tarifeyle çarpılır (1 = tarife fiyatı). Komisyon yüzde olarak.</p>
        <div class="scroll"><table><thead><tr><th>Şirket</th><th>Aktif</th><th>Trafik kat.</th><th>Kasko kat.</th><th>Ferdi kat.</th><th>Trafik %</th><th>Kasko %</th><th>Ferdi %</th><th></th></tr></thead><tbody>
        ${ins.map(i => `<tr data-ins="${esc(i.id)}"><td class="nowrap">${esc(i.name)}</td><td><input type="checkbox" data-a${i.active ? ' checked' : ''} aria-label="Aktif"></td>
          ${P.PRODUCT_ORDER.map(p => `<td><input data-m="${p}" value="${esc(i.mult[p])}" inputmode="decimal" style="width:5.5em" aria-label="${esc(prodName(p))} katsayı"></td>`).join('')}
          ${P.PRODUCT_ORDER.map(p => `<td><input data-c="${p}" value="${esc(i.commission[p])}" inputmode="decimal" style="width:4.5em" aria-label="${esc(prodName(p))} komisyon"></td>`).join('')}
          <td><button class="ghost sm" data-save-ins>Kaydet</button></td></tr>`).join('')}</tbody></table></div></div>
      <div class="card"><h2>Bayiler</h2><p class="small muted" style="margin:-6px 0 10px">İl kodu yeni poliçelerde plaka yerine yazılır. Vergi no, faturada satıcının alıcıyla karışmaması için kullanılır.</p>
        <div class="scroll"><table><thead><tr><th>Bayi</th><th>İl kodu</th><th>Vergi no</th><th>Bayi payı %</th><th>Aktif</th><th></th></tr></thead><tbody>
        ${state.dealers.concat([{ id: '', name: '', plateCode: '', vkn: '', share: 40, active: true }]).map(d => `<tr data-dl="${esc(d.id)}">
          <td><input data-n value="${esc(d.name)}" placeholder="${d.id ? '' : 'Yeni bayi adı'}" aria-label="Bayi adı" style="min-width:12em"></td>
          <td><input data-p value="${esc(d.plateCode)}" inputmode="numeric" maxlength="2" style="width:4em" aria-label="İl kodu"></td>
          <td><input data-v value="${esc(d.vkn)}" inputmode="numeric" maxlength="10" style="width:9em" aria-label="Vergi no"></td>
          <td><input data-s value="${esc(d.share)}" inputmode="numeric" style="width:4.5em" aria-label="Bayi payı"></td>
          <td><input type="checkbox" data-a${d.active ? ' checked' : ''} aria-label="Aktif"></td>
          <td><button class="ghost sm" data-save-dl>${d.id ? 'Kaydet' : 'Ekle'}</button></td></tr>`).join('')}</tbody></table></div></div>
      <div class="row"><span class="spacer"></span><button class="ghost" id="reset">Demo verisini sıfırla</button></div>`;
    return {
      html, bind() {
        view.querySelectorAll('input[name="pm"]').forEach(r => { r.onchange = () => act(() => S.setPayMode(state, me, r.value, nowIso()), r.value === 'link' ? 'Tahsilat: şirket ödeme linki' : 'Tahsilat: bayide kartla'); });
        view.querySelectorAll('[data-save-ins]').forEach(b => {
          b.onclick = () => {
            const tr = b.closest('tr'), o = { id: tr.dataset.ins, active: tr.querySelector('[data-a]').checked, mult: {}, commission: {} };
            P.PRODUCT_ORDER.forEach(p => { o.mult[p] = tr.querySelector(`[data-m="${p}"]`).value.replace(',', '.'); o.commission[p] = tr.querySelector(`[data-c="${p}"]`).value.replace(',', '.'); });
            act(() => S.updateInsurer(state, me, o, nowIso()), 'Kaydedildi');
          };
        });
        view.querySelectorAll('[data-save-dl]').forEach(b => {
          b.onclick = () => {
            const tr = b.closest('tr'), g = s => tr.querySelector(s);
            act(() => S.updateDealer(state, me, { id: tr.dataset.dl, name: g('[data-n]').value, plateCode: g('[data-p]').value, vkn: g('[data-v]').value.trim(), share: g('[data-s]').value, active: g('[data-a]').checked }, nowIso()), tr.dataset.dl ? 'Kaydedildi' : 'Bayi eklendi');
          };
        });
        document.getElementById('reset').onclick = async () => {
          if (!await ask({ title: 'Demo verisi sıfırlansın mı?', body: '<p>Tüm dosyalar ve ayarlar silinir, örnek kayıtlar yeniden yüklenir.</p>', ok: 'Sıfırla', danger: true })) return;
          try { S.reset(); } catch (e) { /* depolama yok */ }
          state = seed(); draft = null; persist(); toast('Demo verisi sıfırlandı'); render();
        };
      }
    };
  }

  /* ---------- açılış ---------- */
  function boot() {
    try { state = S.load(); } catch (e) { state = null; }
    if (!state) { state = seed(); persist(); }
    try { const u = localStorage.getItem('motor-sigorta-demo-user'); if (u && S.user(state, u)) me = u; } catch (e) { /* yok */ }
    const sheet = document.getElementById('sheet');
    document.getElementById('me-btn').onclick = openSheet;
    document.getElementById('sheet-close').onclick = () => sheet.close();
    sheet.addEventListener('click', e => { if (e.target === sheet) sheet.close(); });
    document.getElementById('sheet-reset').onclick = async () => {
      sheet.close();
      if (!await ask({ title: 'Demo verisi sıfırlansın mı?', body: '<p>Tüm dosyalar ve ayarlar silinir, örnek kayıtlar yeniden yüklenir.</p>', ok: 'Sıfırla', danger: true })) return;
      try { S.reset(); } catch (e) { /* depolama yok */ }
      state = seed(); draft = null; persist(); toast('Demo verisi sıfırlandı'); render();
    };
    window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); });
    render();
  }

  boot();
}
