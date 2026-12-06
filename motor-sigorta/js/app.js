/* Moto Sigorta — arayüz (DEMO). Pricing, Validation ve Store'u kullanır. */
{
  'use strict';

  const P = window.Pricing, V = window.Validation, S = window.Store;
  const view = document.getElementById('view');
  const nav = document.getElementById('nav');
  const whoSel = document.getElementById('who');

  const CITIES = ['Adana','Adıyaman','Afyonkarahisar','Ağrı','Aksaray','Amasya','Ankara','Antalya','Ardahan','Artvin','Aydın','Balıkesir','Bartın','Batman','Bayburt','Bilecik','Bingöl','Bitlis','Bolu','Burdur','Bursa','Çanakkale','Çankırı','Çorum','Denizli','Diyarbakır','Düzce','Edirne','Elazığ','Erzincan','Erzurum','Eskişehir','Gaziantep','Giresun','Gümüşhane','Hakkari','Hatay','Iğdır','Isparta','İstanbul','İzmir','Kahramanmaraş','Karabük','Karaman','Kars','Kastamonu','Kayseri','Kilis','Kırıkkale','Kırklareli','Kırşehir','Kocaeli','Konya','Kütahya','Malatya','Manisa','Mardin','Mersin','Muğla','Muş','Nevşehir','Niğde','Ordu','Osmaniye','Rize','Sakarya','Samsun','Şanlıurfa','Siirt','Sinop','Şırnak','Sivas','Tekirdağ','Tokat','Trabzon','Tunceli','Uşak','Van','Yalova','Yozgat','Zonguldak'];
  const BRANDS = ['Arora','Bajaj','BMW Motorrad','CFMoto','Ducati','Harley-Davidson','Hero','Honda','Kawasaki','Kuba','KTM','Kymco','Mondial','Peugeot','RKS','Royal Enfield','Suzuki','SYM','Triumph','TVS','Vespa','Volta','Yamaha','Yuki'];
  const CANCEL_REASONS = ['Araç satıldı','Müşteri talebi','Hatalı düzenleme','Araç hurdaya ayrıldı','Diğer'];

  /* ---------- yardımcılar ---------- */
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const tl = new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY', minimumFractionDigits: 2 });
  const money = n => `<span class="money">${esc(tl.format(n || 0))}</span>`;
  const moneyText = n => tl.format(n || 0);
  const pct = n => '%' + String(n).replace('.', ',');
  const pad2 = n => String(n).padStart(2, '0');
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; };
  const nowIso = () => new Date().toISOString();
  const dateTr = iso => iso ? `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}` : '';
  const dateTimeTr = iso => { if (!iso) return ''; const d = new Date(iso); return `${pad2(d.getDate())}.${pad2(d.getMonth() + 1)}.${d.getFullYear()} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`; };
  const maskTckn = t => t ? t.slice(0, 3) + '*****' + t.slice(8) : '';
  const phoneTr = p => p && p.length === 10 ? `0${p.slice(0, 3)} ${p.slice(3, 6)} ${p.slice(6, 8)} ${p.slice(8)}` : (p || '');
  const prodName = p => P.PRODUCTS[p] || p;
  const chip = st => `<span class="chip ${esc(st)}">${esc(S.STATUS_LABELS[st] || st)}</span>`;
  const getPath = (o, path) => path.split('.').reduce((a, k) => a == null ? a : a[k], o);
  const setPath = (o, path, v) => { const ks = path.split('.'); const last = ks.pop(); ks.reduce((a, k) => a[k], o)[last] = v; };

  let toastTimer = 0;
  function toast(msg, bad) {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.className = 'show' + (bad ? ' bad' : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.className = ''; }, 3200);
  }

  /* Kendi onay penceremiz (alert/confirm kullanılmaz). */
  function ask(opts) {
    const dlg = document.getElementById('dlg');
    document.getElementById('dlg-title').textContent = opts.title;
    document.getElementById('dlg-body').innerHTML = opts.body || '';
    const ok = document.getElementById('dlg-ok');
    ok.textContent = opts.ok || 'Tamam';
    ok.className = opts.danger ? 'danger' : '';
    return new Promise(resolve => {
      const form = document.getElementById('dlg-form');
      const done = val => { form.onsubmit = null; document.getElementById('dlg-cancel').onclick = null; dlg.onclose = null; if (dlg.open) dlg.close(); resolve(val); };
      form.onsubmit = e => {
        e.preventDefault();
        if (opts.validate) { const m = opts.validate(form); if (m) { toast(m, true); return; } }
        done(form);
      };
      document.getElementById('dlg-cancel').onclick = () => done(null);
      dlg.onclose = () => done(null);
      try { dlg.showModal(); } catch (e) { dlg.setAttribute('open', ''); }
      const first = dlg.querySelector('#dlg-body input, #dlg-body select, #dlg-body textarea');
      if (first) first.focus();
    });
  }

  function tryPrint() {
    try { window.print(); } catch (e) { /* önizlemede kapalı olabilir */ }
  }

  /* ---------- durum ---------- */
  let state = null;
  let memoryOnly = false;
  let me = 'u1';
  let draft = null;

  function persist() {
    try { S.save(state); memoryOnly = false; } catch (e) { memoryOnly = true; }
  }

  function makeTckn(nine) {
    const d = nine.split('').map(Number);
    const odd = d[0] + d[2] + d[4] + d[6] + d[8];
    const even = d[1] + d[3] + d[5] + d[7];
    d.push(((odd * 7 - even) % 10 + 10) % 10);
    d.push(d.reduce((a, b) => a + b, 0) % 10);
    return d.join('');
  }

  /* Son üç haftaya yayılmış örnek kayıtlar: kesilmiş, iptal, bekleyen, reddedilen, süresi dolan. */
  function seed() {
    const s = S.newState();
    const t = today();
    const ago = n => P.addDays(t, -n);
    const opts = (basamak, muafiyet, teminat, kisi) => ({ trafik: { basamak }, kasko: { muafiyet }, ferdi: { teminat, kisi } });
    const rows = [
      { ago: 20, u: 'u2', c: ['Mehmet Yılmaz', '284619375', '1996-03-14', '05321234567', 'İstanbul'], v: ['Honda', 'PCX 125', 2026, 125, '34 KLM 482', 'MLHJF8811R5100231', 162000], p: ['trafik', 'kasko'], o: opts(4, false, 250000, 1), then: 'issue' },
      { ago: 18, u: 'u3', c: ['Ayşe Demir', '371950264', '1988-11-02', '05447654321', 'İzmir'], v: ['Yamaha', 'NMAX 155', 2025, 155, '35 AYD 77', 'MH3SG6110R0012345', 185000], p: ['trafik', 'kasko', 'ferdi'], o: opts(6, true, 250000, 2), then: 'issue' },
      { ago: 17, u: 'u4', c: ['Can Arslan', '519283746', '2003-07-21', '05055551212', 'Ankara'], v: ['Kuba', 'Blueberry 50', 2026, 50, '', 'LXYPCB0A5S0000871', 0], p: ['trafik'], o: opts(4, false, 100000, 1), then: 'none' },
      { ago: 12, u: 'u2', c: ['Zeynep Kaya', '602847193', '1979-01-30', '05301112233', 'Kocaeli'], v: ['BMW Motorrad', 'R 1250 GS', 2024, 1254, '41 ZK 1250', 'WB10M1209R6M12345', 1450000], p: ['trafik', 'kasko'], o: opts(7, true, 500000, 1), then: 'cancel' },
      { ago: 9, u: 'u3', c: ['Emre Şahin', '438172659', '1999-05-05', '05425550099', 'Manisa'], v: ['CFMoto', '250 NK', 2026, 249, '45 ES 250', 'LCETDKP08S1000456', 210000], p: ['trafik', 'ferdi'], o: opts(4, false, 100000, 1), then: 'issue' },
      { ago: 5, u: 'u4', c: ['Hakan Çelik', '715364829', '1992-09-17', '05387778899', 'Ankara'], v: ['Mondial', 'Drift L 125', 2026, 125, '06 HC 125', 'LZSJCNLB3S1234567', 98000], p: ['trafik', 'kasko'], o: opts(3, false, 250000, 1), then: 'reject' },
      { ago: 2, u: 'u2', c: ['Elif Aydın', '826193547', '2001-12-08', '05336667788', 'İstanbul'], v: ['Vespa', 'Primavera 150', 2026, 155, '', 'ZAPMA1100S0123456', 240000], p: ['trafik', 'kasko', 'ferdi'], o: opts(4, false, 250000, 1), then: 'request' },
      { ago: 1, u: 'u4', c: ['Murat Koç', '193746258', '1985-04-11', '05069998877', 'Konya'], v: ['Honda', 'CB 650R', 2025, 649, '42 MK 650', 'JH2RH0610SK000321', 520000], p: ['trafik', 'kasko'], o: opts(5, true, 250000, 1), then: 'request' },
      { ago: 0, u: 'u3', c: ['Deniz Öztürk', '347261958', '1994-06-25', '05554443322', 'İzmir'], v: ['RKS', 'Bitter 125', 2026, 125, '', 'LRPRKS125S0099887', 85000], p: ['trafik', 'kasko', 'ferdi'], o: opts(4, false, 100000, 1), then: 'none' }
    ];
    rows.forEach((r, i) => {
      const day = ago(r.ago);
      const at = `${day}T${pad2(9 + (i % 8))}:${pad2((i * 13) % 60)}:00`;
      const iso = new Date(at).toISOString();
      const form = {
        customer: { name: r.c[0], tckn: makeTckn(r.c[1]), birthDate: r.c[2], phone: r.c[3], city: r.c[4] },
        vehicle: { brand: r.v[0], model: r.v[1], year: r.v[2], cc: r.v[3], plate: r.v[4], newRegistration: !r.v[4], vin: r.v[5], value: r.v[6] },
        products: r.p, options: r.o, startDate: day
      };
      const q = S.createQuote(s, form, r.u, day, iso);
      const later = new Date(new Date(at).getTime() + 3600e3).toISOString();
      if (r.then === 'issue' || r.then === 'cancel') {
        if (!S.canIssue(s, S.user(s, r.u), q)) S.requestIssue(s, q.id, r.u, day, later);
        S.issueQuote(s, q.id, 'u1', day, later);
      }
      if (r.then === 'cancel') {
        const pid = q.policyIds.find(id => S.policy(s, id).product === 'kasko');
        S.cancelPolicy(s, pid, 'u1', ago(3), 'Müşteri talebi', new Date(`${ago(3)}T11:20:00`).toISOString());
      }
      if (r.then === 'request' || r.then === 'reject') S.requestIssue(s, q.id, r.u, day, later);
      if (r.then === 'reject') S.rejectRequest(s, q.id, 'u1', 'Şasi numarası ruhsatla uyuşmuyor; ruhsat fotoğrafını kontrol edin.', later);
    });
    return s;
  }

  function sampleDraft() {
    return {
      dealerId: S.user(state, me).role === 'acente' ? 'd1' : '',
      customer: { name: 'Selin Acar', tckn: makeTckn('452819367'), birthDate: '1998-08-19', phone: '0532 404 50 60', city: 'İstanbul' },
      vehicle: { brand: 'Yamaha', model: 'XMAX 250', year: String(new Date().getFullYear()), cc: '249', plate: '', newRegistration: true, vin: 'VG5SG4110S0012399', value: '345000' },
      products: ['trafik', 'kasko', 'ferdi'],
      options: { trafik: { basamak: 4 }, kasko: { muafiyet: false }, ferdi: { teminat: 250000, kisi: 2 } },
      startDate: today(), sel: {}
    };
  }

  function blankDraft() {
    return {
      dealerId: '',
      customer: { name: '', tckn: '', birthDate: '', phone: '', city: '' },
      vehicle: { brand: '', model: '', year: String(new Date().getFullYear()), cc: '', plate: '', newRegistration: false, vin: '', value: '' },
      products: ['trafik'],
      options: { trafik: { basamak: 4 }, kasko: { muafiyet: false }, ferdi: { teminat: 250000, kisi: 1 } },
      startDate: today(), sel: {}
    };
  }

  const meUser = () => S.user(state, me);
  const isAgency = () => meUser().role === 'acente';
  const dealerName = id => { const d = S.dealer(state, id); return d ? d.name : '—'; };

  /* ---------- gezinme ---------- */
  function navItems() {
    const pending = isAgency() ? state.quotes.filter(q => S.quoteStatus(q, today()) === 'talep').length : 0;
    const items = [
      ['panel', 'Panel'], ['yeni-teklif', 'Yeni teklif'], ['teklifler', 'Teklifler', pending], ['policeler', 'Poliçeler'], ['rapor', 'Rapor']
    ];
    if (isAgency()) items.push(['tarife', 'Tarife'], ['bayiler', 'Bayiler']);
    return items;
  }

  function renderChrome(active) {
    nav.innerHTML = navItems().map(([h, label, n]) =>
      `<a href="#${h}"${active === h ? ' aria-current="page"' : ''}>${esc(label)}${n ? `<span class="count">${n}</span>` : ''}</a>`).join('');
    whoSel.innerHTML = state.users.map(u => `<option value="${esc(u.id)}"${u.id === me ? ' selected' : ''}>${esc(u.name)}</option>`).join('');
  }

  function go(hash) {
    if (location.hash === '#' + hash) render(); else location.hash = hash;
  }

  function render() {
    const h = decodeURIComponent(location.hash.slice(1)) || 'panel';
    let m, active = h, html;
    try {
      if (h === 'panel') html = viewPanel();
      else if (h === 'yeni-teklif') html = viewNewQuote();
      else if (h === 'teklifler') html = viewQuotes();
      else if (h === 'policeler') html = viewPolicies();
      else if (h === 'rapor') html = viewReport();
      else if (h === 'tarife' && isAgency()) html = viewTariff();
      else if (h === 'bayiler' && isAgency()) html = viewDealers();
      else if ((m = /^teklif-(q\d+)$/.exec(h))) { active = 'teklifler'; html = viewQuote(m[1]); }
      else if ((m = /^police-(p\d+)$/.exec(h))) { active = 'policeler'; html = viewPolicy(m[1]); }
      else if ((m = /^belge-teklif-(q\d+)$/.exec(h))) { active = 'teklifler'; html = viewQuoteDoc(m[1]); }
      else if ((m = /^belge-police-(p\d+)$/.exec(h))) { active = 'policeler'; html = viewPolicyDoc(m[1]); }
      else { active = 'panel'; html = notFound('Sayfa bulunamadı veya bu kullanıcıyla erişilemiyor.'); }
    } catch (e) {
      html = notFound(e.message);
    }
    renderChrome(active);
    view.innerHTML = html.html || html;
    if (html.bind) html.bind();
    labelStacks();
  }

  /* Telefonda satır kartına dönüşen tablolarda her hücreye sütun adını yaz. */
  function labelStacks() {
    view.querySelectorAll('table.stack').forEach(t => {
      const heads = [...t.querySelectorAll('thead th')].map(th => th.textContent);
      t.querySelectorAll('tbody tr').forEach(tr => [...tr.cells].forEach((td, i) => { if (heads[i]) td.dataset.l = heads[i]; }));
    });
  }

  function notFound(msg) {
    return `<div class="panel empty"><p>${esc(msg)}</p><a class="btn ghost" href="#panel">Panele dön</a></div>`;
  }

  /* ---------- Panel ---------- */
  function viewPanel() {
    const u = meUser(), t = today(), from = P.addDays(t, -29);
    const rep = S.dealerReport(state, u, from, t);
    const sum = f => P.round2(rep.reduce((a, r) => a + r[f], 0));
    const quotes = S.visibleQuotes(state, u);
    const agency = u.role === 'acente';
    const pending = quotes.filter(q => S.quoteStatus(q, t) === 'talep');
    const mine = quotes.filter(q => ['teklif', 'reddedildi', 'talep'].includes(S.quoteStatus(q, t)));
    const expiring = quotes.filter(q => S.quoteStatus(q, t) === 'teklif' && P.daysBetween(t, q.validUntil) <= 3);
    const maxGross = Math.max(1, ...rep.map(r => r.gross));

    const qRow = q => {
      const sel = S.selectedOffers(q);
      return `<tr class="link" data-go="teklif-${esc(q.id)}"><td class="nowrap"><a href="#teklif-${esc(q.id)}">${esc(q.no)}</a></td>${agency ? `<td>${esc(dealerName(q.dealerId))}</td>` : ''}<td>${esc(q.customer.name)}<br><span class="small muted">${esc(q.vehicle.brand)} ${esc(q.vehicle.model)}</span></td><td class="num">${money(sel.reduce((a, o) => a + o.gross, 0))}</td>${agency ? '' : `<td>${chip(S.quoteStatus(q, t))}</td>`}</tr>`;
    };
    const qTable = (list, emptyText) => list.length
      ? `<div class="scroll"><table class="stack"><thead><tr><th>Teklif</th>${agency ? '<th>Bayi</th>' : ''}<th>Müşteri / araç</th><th class="num">Seçili toplam</th>${agency ? '' : '<th>Durum</th>'}</tr></thead><tbody>${list.map(qRow).join('')}</tbody></table></div>`
      : `<p class="empty">${esc(emptyText)}</p>`;

    const html = `
      <div class="head"><div><h1>${agency ? 'Acente paneli' : esc(dealerName(u.dealerId))}</h1>
        <p>Son 30 gün: ${dateTr(from)} – ${dateTr(t)}${memoryOnly ? ' · Tarayıcı depolaması kapalı, veriler sayfa kapanınca silinir.' : ''}</p></div>
        <a class="btn" href="#yeni-teklif">Yeni teklif</a></div>
      <div class="kpis">
        <div class="kpi"><b>${sum('quotes')}</b><span>Teklif</span></div>
        <div class="kpi"><b>${sum('policies')}</b><span>Poliçe (${sum('cancelled')} iptal)</span></div>
        <div class="kpi"><b>${esc(moneyText(sum('gross')))}</b><span>Brüt prim, iadeler düşülmüş</span></div>
        <div class="kpi"><b>${esc(moneyText(sum(agency ? 'commission' : 'dealerCommission')))}</b><span>${agency ? 'Acente komisyonu' : 'Bayi komisyon payı'}</span></div>
      </div>
      <div class="grid cols-2">
        <section class="panel"><h2>${agency ? `Onay bekleyen talepler (${pending.length})` : 'Açık tekliflerim'}</h2>
          ${agency ? qTable(pending, 'Bekleyen poliçe talebi yok.') : qTable(mine, 'Açık teklif yok.')}
        </section>
        <section class="panel">${agency
          ? `<h2>Bayi üretimi, brüt prim</h2><div class="bars">${rep.map(r => `<div class="bar"><span>${esc(r.dealerName)}</span><div class="track"><div class="fill" style="width:${(r.gross / maxGross * 100).toFixed(1)}%"></div></div><span class="v">${money(r.gross)} · ${r.policies} poliçe</span></div>`).join('')}</div>
             <hr><h3>Son işlemler</h3><ul class="small" style="margin:0;padding-left:18px">${state.log.slice(0, 7).map(l => `<li><span class="muted">${esc(dateTimeTr(l.at))}</span> ${esc(l.userName)}: ${esc(l.action)} ${esc(l.ref)}</li>`).join('')}</ul>`
          : `<h2>Süresi dolmak üzere (3 gün)</h2>${qTable(expiring, 'Yakında süresi dolacak teklif yok.')}
             <hr><p class="small muted">Teklifler ${S.QUOTE_VALID_DAYS} gün geçerlidir. ${S.dealer(state, u.dealerId).directIssue ? 'Bayiniz poliçeyi doğrudan kesebilir.' : 'Poliçe, talebiniz üzerine acente tarafından kesilir.'}</p>`}
        </section>
      </div>
      <div class="row noprint" style="margin-top:24px"><span class="spacer"></span><button class="ghost" id="reset">Demo verisini sıfırla</button></div>`;

    return {
      html, bind() {
        bindRowLinks();
        document.getElementById('reset').onclick = async () => {
          const ok = await ask({ title: 'Demo verisi sıfırlansın mı?', body: '<p>Tüm teklif, poliçe, tarife ve bayi değişiklikleri silinir; örnek kayıtlar yeniden yüklenir.</p>', ok: 'Sıfırla', danger: true });
          if (!ok) return;
          try { S.reset(); } catch (e) { /* depolama yok */ }
          state = seed(); draft = null; persist(); toast('Demo verisi sıfırlandı'); render();
        };
      }
    };
  }

  function bindRowLinks() {
    view.querySelectorAll('tr[data-go]').forEach(tr => {
      tr.onclick = e => { if (e.target.closest('a,button,input,select')) return; go(tr.dataset.go); };
    });
  }

  /* ---------- Yeni teklif ---------- */
  function field(path, label, input, cls) {
    return `<div class="field${cls ? ' ' + cls : ''}" data-f="${path}"><label for="f-${path}">${label}</label>${input}<div class="err" aria-live="polite"></div></div>`;
  }
  const txt = (path, extra) => `<input id="f-${path}" data-k="${path}" value="${esc(getPath(draft, path))}" ${extra || ''}>`;

  function viewNewQuote() {
    if (!draft) draft = blankDraft();
    const d = draft, agency = isAgency(), yearNow = new Date().getFullYear();
    const has = p => d.products.includes(p);
    const html = `
      <div class="head"><div><h1>Yeni teklif</h1><p>Bilgiler girildikçe ${state.tariff.insurers.filter(i => i.active).length} şirketin fiyatı yan tarafta hesaplanır.</p></div>
        <div class="row"><button class="ghost" id="fill">Örnek müşteriyle doldur</button><button class="ghost" id="clear">Formu temizle</button></div></div>
      <div class="quote-layout">
        <form id="qform" novalidate>
          ${agency ? `<div class="panel">${field('dealerId', 'Bayi', `<select id="f-dealerId" data-k="dealerId"><option value="">Seçin</option>${state.dealers.filter(x => x.active).map(x => `<option value="${esc(x.id)}"${d.dealerId === x.id ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</select>`)}</div>` : ''}
          <fieldset class="panel"><legend>Sigortalı</legend>
            ${field('customer.name', 'Ad soyad', txt('customer.name', 'autocomplete="off"'))}
            <div class="f2">
              ${field('customer.tckn', 'T.C. kimlik no', txt('customer.tckn', 'inputmode="numeric" maxlength="11" autocomplete="off"'))}
              ${field('customer.birthDate', 'Doğum tarihi', txt('customer.birthDate', 'type="date"'))}
              ${field('customer.phone', 'Cep telefonu', txt('customer.phone', 'inputmode="tel" placeholder="05XX XXX XX XX"'))}
              ${field('customer.city', 'İl', `<select id="f-customer.city" data-k="customer.city"><option value="">Seçin</option>${CITIES.map(c => `<option${d.customer.city === c ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select>`)}
            </div>
          </fieldset>
          <fieldset class="panel"><legend>Motosiklet</legend>
            <div class="f2">
              ${field('vehicle.brand', 'Marka', txt('vehicle.brand', 'list="brands" autocomplete="off"'))}
              ${field('vehicle.model', 'Model', txt('vehicle.model', 'autocomplete="off"'))}
            </div>
            <datalist id="brands">${BRANDS.map(b => `<option value="${esc(b)}">`).join('')}</datalist>
            <div class="f3">
              ${field('vehicle.year', 'Model yılı', txt('vehicle.year', `type="number" min="1980" max="${yearNow + 1}"`))}
              ${field('vehicle.cc', 'Silindir (cc)', txt('vehicle.cc', 'type="number" min="1" max="3000" placeholder="125"'))}
              ${field('vehicle.value', 'Araç bedeli (TL)', txt('vehicle.value', 'type="number" min="0" step="1000"'))}
            </div>
            <label class="check"><input type="checkbox" id="f-vehicle.newRegistration" data-k="vehicle.newRegistration"${d.vehicle.newRegistration ? ' checked' : ''}> Sıfır araç, plaka henüz yok (yeni tescil)</label>
            <div class="f2">
              ${field('vehicle.plate', 'Plaka', txt('vehicle.plate', `placeholder="34 ABC 123" autocomplete="off"${d.vehicle.newRegistration ? ' disabled' : ''}`))}
              ${field('vehicle.vin', 'Şasi no', txt('vehicle.vin', 'maxlength="17" autocomplete="off" style="text-transform:uppercase"'))}
            </div>
            <p class="small muted" style="margin:0">Elektrikli modellerde ruhsattaki eşdeğer silindir sınıfını girin.</p>
          </fieldset>
          <fieldset class="panel"><legend>Ürünler ve başlangıç</legend>
            <div class="field" data-f="products"><div class="err"></div></div>
            <label class="check"><input type="checkbox" data-prod="trafik"${has('trafik') ? ' checked' : ''}> ${esc(prodName('trafik'))}</label>
            <div class="f2" style="padding-left:30px">${field('options.trafik.basamak', 'Hasarsızlık basamağı', `<select id="f-options.trafik.basamak" data-k="options.trafik.basamak">${Object.keys(state.tariff.trafik.basamak).map(b => `<option value="${b}"${String(d.options.trafik.basamak) === b ? ' selected' : ''}>${b}${b === '4' ? ' (ilk kez)' : ''}</option>`).join('')}</select>`)}</div>
            <label class="check"><input type="checkbox" data-prod="kasko"${has('kasko') ? ' checked' : ''}> ${esc(prodName('kasko'))}</label>
            <div style="padding-left:30px"><label class="check"><input type="checkbox" id="f-options.kasko.muafiyet" data-k="options.kasko.muafiyet"${d.options.kasko.muafiyet ? ' checked' : ''}> %2 muafiyetli (daha düşük prim)</label></div>
            <label class="check"><input type="checkbox" data-prod="ferdi"${has('ferdi') ? ' checked' : ''}> ${esc(prodName('ferdi'))}</label>
            <div class="f2" style="padding-left:30px">
              ${field('options.ferdi.teminat', 'Vefat / sürekli sakatlık teminatı', `<select id="f-options.ferdi.teminat" data-k="options.ferdi.teminat">${Object.keys(state.tariff.ferdi.perPerson).map(k => `<option value="${k}"${String(d.options.ferdi.teminat) === k ? ' selected' : ''}>${esc(moneyText(Number(k)))}</option>`).join('')}</select>`)}
              ${field('options.ferdi.kisi', 'Kişi', `<select id="f-options.ferdi.kisi" data-k="options.ferdi.kisi"><option value="1"${String(d.options.ferdi.kisi) === '1' ? ' selected' : ''}>Sürücü</option><option value="2"${String(d.options.ferdi.kisi) === '2' ? ' selected' : ''}>Sürücü + yolcu</option></select>`)}
            </div>
            ${field('startDate', 'Poliçe başlangıç tarihi', txt('startDate', `type="date" min="${today()}"`))}
          </fieldset>
        </form>
        <aside class="compare panel" id="compare" aria-live="polite"></aside>
      </div>`;

    return {
      html, bind() {
        const form = document.getElementById('qform');
        form.addEventListener('input', onDraftInput);
        form.addEventListener('change', onDraftInput);
        form.addEventListener('submit', e => e.preventDefault());
        document.getElementById('fill').onclick = () => { draft = sampleDraft(); render(); };
        document.getElementById('clear').onclick = () => { draft = blankDraft(); render(); };
        renderCompare();
      }
    };
  }

  function onDraftInput(e) {
    const el = e.target;
    if (el.dataset.prod) {
      const p = el.dataset.prod;
      draft.products = draft.products.filter(x => x !== p);
      if (el.checked) draft.products.push(p);
      draft.products.sort((a, b) => Object.keys(P.PRODUCTS).indexOf(a) - Object.keys(P.PRODUCTS).indexOf(b));
      clearErr('products');
    } else if (el.dataset.k) {
      const k = el.dataset.k;
      setPath(draft, k, el.type === 'checkbox' ? el.checked : el.value);
      if (k === 'vehicle.newRegistration') {
        const plate = document.getElementById('f-vehicle.plate');
        plate.disabled = el.checked;
        if (el.checked) { plate.value = ''; draft.vehicle.plate = ''; clearErr('vehicle.plate'); }
      }
      clearErr(k);
    } else return;
    renderCompare();
  }

  function clearErr(path) {
    const f = view.querySelector(`.field[data-f="${CSS.escape(path)}"]`);
    if (f) { f.classList.remove('bad'); f.querySelector('.err').textContent = ''; }
  }

  function showErrors(fields) {
    view.querySelectorAll('.field.bad').forEach(f => { f.classList.remove('bad'); f.querySelector('.err').textContent = ''; });
    let first = null;
    Object.keys(fields).forEach(k => {
      const f = view.querySelector(`.field[data-f="${CSS.escape(k)}"]`);
      if (!f) return;
      f.classList.add('bad');
      f.querySelector('.err').textContent = fields[k];
      if (!first) first = f;
    });
    if (first) { first.scrollIntoView({ block: 'center', behavior: 'smooth' }); const i = first.querySelector('input,select'); if (i) i.focus({ preventScroll: true }); }
  }

  /* Taslaktan ürün bazında canlı fiyat. Eksik bilgi varsa ürünün neye ihtiyaç duyduğunu söyler. */
  function draftOffers() {
    const d = draft, out = {};
    const cc = Number(d.vehicle.cc);
    d.products.forEach(p => {
      const need = [];
      if (!(cc > 0)) need.push('silindir hacmi');
      if (p === 'kasko') {
        if (!d.customer.birthDate) need.push('doğum tarihi');
        if (!(Number(d.vehicle.year) > 1900)) need.push('model yılı');
        if (!(Number(d.vehicle.value) > 0)) need.push('araç bedeli');
      }
      if (need.length) { out[p] = { need: 'Fiyat için ' + need.join(', ') + ' gerekli.' }; return; }
      try {
        const offers = P.calcOffers(state.tariff, {
          customer: d.customer, startDate: d.startDate || today(),
          vehicle: { cc, year: Number(d.vehicle.year), value: Number(d.vehicle.value) },
          products: [p], options: d.options
        });
        if (offers.length === 1 && offers[0].error) out[p] = { need: offers[0].error };
        else if (!offers.length) out[p] = { need: 'Aktif sigorta şirketi yok.' };
        else {
          if (!offers.some(o => o.insurerId === d.sel[p])) d.sel[p] = offers[0].insurerId;
          out[p] = { offers };
        }
      } catch (e) { out[p] = { need: e.message }; }
    });
    return out;
  }

  function offerRows(list, product, selectedId, name, editable) {
    const max = Math.max(...list.map(o => o.gross));
    return list.map((o, i) => `
      <label class="offer${o.insurerId === selectedId ? ' on' : ''}">
        <input type="radio" name="${esc(name)}" value="${esc(o.insurerId)}" data-product="${esc(product)}"${o.insurerId === selectedId ? ' checked' : ''}${editable ? '' : ' disabled'}>
        <span>${esc(o.insurerName)}${i === 0 && list.length > 1 ? '<br><span class="best">En uygun</span>' : ''}</span>
        <span class="track"><span class="fill" style="display:block;width:${(o.gross / max * 100).toFixed(1)}%"></span></span>
        <span class="p">${money(o.gross)}<small>net ${esc(moneyText(o.net))}</small></span>
      </label>`).join('');
  }

  function renderCompare() {
    const box = document.getElementById('compare');
    if (!box) return;
    const res = draftOffers();
    let total = 0;
    const blocks = draft.products.map(p => {
      const r = res[p];
      if (r.need) return `<div class="prod"><h3>${esc(prodName(p))}</h3><p class="muted small">${esc(r.need)}</p></div>`;
      const sel = r.offers.find(o => o.insurerId === draft.sel[p]);
      total += sel.gross;
      return `<div class="prod"><h3>${esc(prodName(p))}<span class="small muted">${r.offers.length} teklif</span></h3>${offerRows(r.offers, p, draft.sel[p], 'sel-' + p, true)}
        <details><summary>Hesap ayrıntısı</summary><ul class="lines">${sel.lines.map(l => `<li>${esc(l)}</li>`).join('')}</ul></details></div>`;
    }).join('');
    box.innerHTML = `<h2>Fiyat karşılaştırması</h2>
      ${draft.products.length ? blocks : '<p class="muted">Soldan en az bir ürün seçin.</p>'}
      <div class="total"><span>Seçilenlerin toplamı<br><span class="small muted">BSMV dahil, yıllık</span></span><b>${esc(moneyText(total))}</b></div>
      <div class="row" style="margin-top:14px"><button type="button" id="save-quote" style="flex:1">Teklifi kaydet</button></div>
      <p class="small muted" style="margin:8px 0 0">Kayıtta tüm bilgiler kontrol edilir; teklif ${S.QUOTE_VALID_DAYS} gün geçerli olur.</p>`;
    box.querySelectorAll('input[type=radio]').forEach(r => { r.onchange = () => { draft.sel[r.dataset.product] = r.value; renderCompare(); }; });
    document.getElementById('save-quote').onclick = saveDraft;
  }

  function saveDraft() {
    if (isAgency() && !draft.dealerId) { showErrors({ dealerId: 'Teklifin hangi bayi adına alındığını seçin' }); return; }
    try {
      const sel = Object.assign({}, draft.sel);
      const q = S.createQuote(state, draft, me, today(), nowIso());
      Object.keys(sel).forEach(p => { if (q.products.includes(p) && q.offers.some(o => o.product === p && o.insurerId === sel[p] && !o.error)) S.selectOffer(state, q.id, p, sel[p], me); });
      persist();
      draft = null;
      toast(`${q.no} kaydedildi`);
      go('teklif-' + q.id);
    } catch (e) {
      if (e.fields) { showErrors(e.fields); toast(`Formda ${Object.keys(e.fields).length} hata var`, true); }
      else toast(e.message, true);
    }
  }

  /* ---------- Teklif listesi ve detayı ---------- */
  let quoteFilter = { status: '', q: '', dealer: '' };

  function viewQuotes() {
    const t = today(), agency = isAgency();
    const all = S.visibleQuotes(state, meUser());
    const needle = quoteFilter.q.trim().toLocaleLowerCase('tr');
    const list = all.filter(q => (!quoteFilter.status || S.quoteStatus(q, t) === quoteFilter.status)
      && (!quoteFilter.dealer || q.dealerId === quoteFilter.dealer)
      && (!needle || [q.no, q.customer.name, q.customer.tckn, q.vehicle.plate, q.vehicle.vin, q.vehicle.brand + ' ' + q.vehicle.model].join(' ').toLocaleLowerCase('tr').includes(needle)));
    const statuses = ['teklif', 'talep', 'reddedildi', 'police', 'suresi_doldu'];
    const html = `
      <div class="head"><div><h1>Teklifler</h1><p>${all.length} teklif, ${list.length} gösteriliyor</p></div><a class="btn" href="#yeni-teklif">Yeni teklif</a></div>
      <div class="panel" style="margin-bottom:16px"><div class="grid ${agency ? 'cols-3' : 'cols-2'}">
        <div><label for="qf-q">Ara</label><input id="qf-q" value="${esc(quoteFilter.q)}" placeholder="Teklif no, müşteri, plaka, şasi"></div>
        <div><label for="qf-s">Durum</label><select id="qf-s"><option value="">Tümü</option>${statuses.map(s => `<option value="${s}"${quoteFilter.status === s ? ' selected' : ''}>${esc(S.STATUS_LABELS[s])} (${all.filter(q => S.quoteStatus(q, t) === s).length})</option>`).join('')}</select></div>
        ${agency ? `<div><label for="qf-d">Bayi</label><select id="qf-d"><option value="">Tümü</option>${state.dealers.map(d => `<option value="${esc(d.id)}"${quoteFilter.dealer === d.id ? ' selected' : ''}>${esc(d.name)}</option>`).join('')}</select></div>` : ''}
      </div></div>
      ${list.length ? `<div class="scroll"><table class="stack"><thead><tr><th>Teklif</th><th>Tarih</th>${agency ? '<th>Bayi</th>' : ''}<th>Müşteri</th><th>Araç</th><th>Ürünler</th><th class="num">Seçili toplam</th><th>Durum</th></tr></thead><tbody>
        ${list.map(q => `<tr class="link" data-go="teklif-${esc(q.id)}"><td class="nowrap"><a href="#teklif-${esc(q.id)}">${esc(q.no)}</a></td><td class="nowrap">${esc(dateTr(q.createdAt.slice(0, 10)))}</td>${agency ? `<td>${esc(dealerName(q.dealerId))}</td>` : ''}<td>${esc(q.customer.name)}<br><span class="small muted">${esc(maskTckn(q.customer.tckn))}</span></td><td>${esc(q.vehicle.brand)} ${esc(q.vehicle.model)}<br><span class="small muted nowrap">${esc(q.vehicle.plate || 'Yeni tescil')}</span></td><td class="small">${q.products.map(p => esc(prodName(p))).join('<br>')}</td><td class="num">${money(S.selectedOffers(q).reduce((a, o) => a + o.gross, 0))}</td><td>${chip(S.quoteStatus(q, t))}</td></tr>`).join('')}
      </tbody></table></div>` : '<div class="panel empty">Bu filtreye uyan teklif yok.</div>'}`;
    return {
      html, bind() {
        bindRowLinks();
        const qi = document.getElementById('qf-q');
        qi.oninput = () => { quoteFilter.q = qi.value; render(); const n = document.getElementById('qf-q'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); };
        document.getElementById('qf-s').onchange = e => { quoteFilter.status = e.target.value; render(); };
        const qd = document.getElementById('qf-d');
        if (qd) qd.onchange = e => { quoteFilter.dealer = e.target.value; render(); };
      }
    };
  }

  function customerDl(c, full) {
    return `<dl class="dl"><dt>Ad soyad</dt><dd>${esc(c.name)}</dd><dt>T.C. kimlik</dt><dd>${esc(full ? c.tckn : maskTckn(c.tckn))}</dd>
      <dt>Doğum tarihi</dt><dd>${esc(dateTr(c.birthDate))}</dd><dt>Telefon</dt><dd class="nowrap">${esc(phoneTr(c.phone))}</dd><dt>İl</dt><dd>${esc(c.city)}</dd></dl>`;
  }

  function vehicleDl(v) {
    return `<dl class="dl"><dt>Araç</dt><dd>${esc(v.brand)} ${esc(v.model)} (${esc(v.year)})</dd><dt>Silindir</dt><dd>${esc(v.cc)} cc · ${esc(P.bandLabel(P.ccBand(v.cc)))}</dd>
      <dt>Plaka</dt><dd>${esc(v.plate || 'Yeni tescil')}</dd><dt>Şasi no</dt><dd>${esc(v.vin)}</dd>${v.value ? `<dt>Araç bedeli</dt><dd>${money(v.value)}</dd>` : ''}</dl>`;
  }

  function optionText(product, o) {
    if (!o) return '';
    if (product === 'trafik') return `Basamak ${o.basamak}`;
    if (product === 'kasko') return o.muafiyet ? '%2 muafiyetli' : 'Muafiyetsiz';
    if (product === 'ferdi') return `${moneyText(Number(o.teminat))} · ${Number(o.kisi) === 2 ? 'sürücü + yolcu' : 'sürücü'}`;
    return '';
  }

  function viewQuote(id) {
    const q = S.quote(state, id);
    const u = meUser();
    if (!q || !(u.role === 'acente' || u.dealerId === q.dealerId)) return notFound('Teklif bulunamadı veya bu kullanıcıyla erişilemiyor.');
    const t = today(), st = S.quoteStatus(q, t), agency = u.role === 'acente';
    const editable = ['teklif', 'talep', 'reddedildi'].includes(st);
    const sel = S.selectedOffers(q);
    const total = sel.reduce((a, o) => a + o.gross, 0);
    const canIssue = S.canIssue(state, u, q);
    const d = S.dealer(state, q.dealerId);

    const prodBlocks = q.products.map(p => {
      const list = q.offers.filter(o => o.product === p);
      if (list.length === 1 && list[0].error) return `<div class="prod"><h3>${esc(prodName(p))}</h3><p class="warn">${esc(list[0].error)}</p></div>`;
      const chosen = list.find(o => o.insurerId === q.selected[p]);
      const share = o => agency ? `Acente komisyonu ${esc(pct(o.commissionRate))}: ${money(o.commission)}` : `Bayi payı: ${money(P.round2(o.commission * d.share / 100))}`;
      return `<div class="prod"><h3>${esc(prodName(p))}<span class="small muted">${esc(optionText(p, q.options[p]))}</span></h3>
        ${offerRows(list, p, q.selected[p] || '', 'q-' + p, editable)}
        ${editable ? `<label class="check small"><input type="radio" name="q-${esc(p)}" value="" data-product="${esc(p)}"${chosen ? '' : ' checked'}> Bu ürün poliçeleştirilmesin</label>` : ''}
        ${chosen ? `<p class="small muted" style="margin:4px 0 0">Net ${money(chosen.net)} + BSMV ${money(chosen.tax)} · ${share(chosen)}</p>` : ''}</div>`;
    }).join('');

    let actions = '';
    if (st === 'teklif' || st === 'reddedildi') {
      actions = canIssue ? '<button id="issue">Poliçe kes</button>' : '<button id="request">Poliçe talebi gönder</button>';
    } else if (st === 'talep') {
      actions = agency ? '<button id="issue">Poliçe kes</button><button class="ghost" id="reject">Talebi reddet</button>' : '<span class="muted">Acente onayı bekleniyor.</span>';
    } else if (st === 'suresi_doldu') {
      actions = '<button id="recalc">Güncel tarifeyle yeniden hesapla</button>';
    }

    const html = `
      <div class="head"><div><h1>${esc(q.no)} ${chip(st)}</h1>
        <p>${esc(dealerName(q.dealerId))} · ${esc(dateTimeTr(q.createdAt))} · Geçerlilik ${esc(dateTr(q.validUntil))} · Başlangıç ${esc(dateTr(q.startDate))}</p></div>
        <a class="btn ghost" href="#belge-teklif-${esc(q.id)}">Teklif belgesi</a></div>
      ${st === 'reddedildi' && q.note ? `<div class="panel" style="border-color:var(--red);margin-bottom:16px"><b class="warn">Acente talebi reddetti:</b> ${esc(q.note)}<br><span class="small muted">Bilgileri müşteriyle doğruladıktan sonra yeniden talep gönderebilirsiniz.</span></div>` : ''}
      <div class="quote-layout">
        <div><section class="panel"><h2>Sigortalı</h2>${customerDl(q.customer, true)}</section><section class="panel"><h2>Motosiklet</h2>${vehicleDl(q.vehicle)}</section>
          ${st === 'police' ? `<section class="panel"><h2>Kesilen poliçeler</h2><ul style="margin:0;padding-left:18px">${q.policyIds.map(pid => { const p = S.policy(state, pid); return `<li><a href="#police-${esc(p.id)}">${esc(p.no)}</a> · ${esc(prodName(p.product))} · ${chip(p.status)}</li>`; }).join('')}</ul></section>` : ''}
        </div>
        <aside class="compare panel"><h2>Şirket teklifleri</h2>${prodBlocks}
          <div class="total"><span>Seçilenlerin toplamı<br><span class="small muted">${sel.length} ürün, BSMV dahil</span></span><b>${esc(moneyText(total))}</b></div>
          <div class="row" style="margin-top:14px">${actions}</div>
        </aside>
      </div>`;

    return {
      html, bind() {
        view.querySelectorAll('.compare input[type=radio]').forEach(r => {
          r.onchange = () => { try { S.selectOffer(state, q.id, r.dataset.product, r.value || null, me); persist(); render(); } catch (e) { toast(e.message, true); } };
        });
        const on = (id, fn) => { const b = document.getElementById(id); if (b) b.onclick = fn; };
        on('request', () => act(() => S.requestIssue(state, q.id, me, today(), nowIso()), 'Poliçe talebi acenteye gönderildi'));
        on('recalc', () => act(() => S.recalcQuote(state, q.id, me, today(), nowIso()), 'Teklif güncel tarifeyle yeniden hesaplandı'));
        on('reject', async () => {
          const f = await ask({ title: `${q.no} talebi reddedilsin mi?`, body: '<label for="rj">Gerekçe (bayiye gösterilir)</label><textarea id="rj" name="rj" required></textarea>', ok: 'Reddet', danger: true, validate: f => f.rj.value.trim() ? '' : 'Gerekçe girin' });
          if (f) act(() => S.rejectRequest(state, q.id, me, f.rj.value, nowIso()), 'Talep reddedildi');
        });
        on('issue', async () => {
          const items = S.selectedOffers(q);
          if (!items.length) { toast('Poliçeleştirilecek en az bir teklif seçin', true); return; }
          const f = await ask({
            title: 'Poliçe kesilsin mi?',
            body: `<ul style="padding-left:18px;margin-top:0">${items.map(o => `<li>${esc(prodName(o.product))} — ${esc(o.insurerName)}: ${money(o.gross)}</li>`).join('')}</ul>
              <p><b>Toplam ${esc(moneyText(items.reduce((a, o) => a + o.gross, 0)))}</b> · Başlangıç ${esc(dateTr(q.startDate < today() ? today() : q.startDate))}</p>
              <label class="check"><input type="checkbox" name="paid"> Tahsilat / ödeme onayı alındı</label>
              <label class="check"><input type="checkbox" name="info"> Bilgilendirme formu müşteriye verildi</label>`,
            ok: 'Poliçeyi kes',
            validate: f => (f.paid.checked && f.info.checked) ? '' : 'İki onay kutusunu da işaretleyin'
          });
          if (!f) return;
          try {
            const pols = S.issueQuote(state, q.id, me, today(), nowIso());
            persist();
            toast(`${pols.length} poliçe kesildi`);
            render();
          } catch (e) { toast(e.message, true); }
        });
      }
    };
  }

  function act(fn, msg) {
    try { fn(); persist(); toast(msg); render(); } catch (e) { toast(e.message, true); }
  }

  /* ---------- Poliçeler ---------- */
  let polFilter = { status: '', product: '', q: '' };

  function viewPolicies() {
    const agency = isAgency();
    const all = S.visiblePolicies(state, meUser());
    const needle = polFilter.q.trim().toLocaleLowerCase('tr');
    const list = all.filter(p => (!polFilter.status || p.status === polFilter.status) && (!polFilter.product || p.product === polFilter.product)
      && (!needle || [p.no, p.quoteNo, p.customer.name, p.customer.tckn, p.vehicle.plate, p.vehicle.vin].join(' ').toLocaleLowerCase('tr').includes(needle)));
    const html = `
      <div class="head"><div><h1>Poliçeler</h1><p>${all.filter(p => p.status === 'aktif').length} yürürlükte, ${all.filter(p => p.status === 'iptal').length} iptal</p></div></div>
      <div class="panel" style="margin-bottom:16px"><div class="grid cols-3">
        <div><label for="pf-q">Ara</label><input id="pf-q" value="${esc(polFilter.q)}" placeholder="Poliçe no, müşteri, plaka"></div>
        <div><label for="pf-p">Ürün</label><select id="pf-p"><option value="">Tümü</option>${Object.keys(P.PRODUCTS).map(k => `<option value="${k}"${polFilter.product === k ? ' selected' : ''}>${esc(P.PRODUCTS[k])}</option>`).join('')}</select></div>
        <div><label for="pf-s">Durum</label><select id="pf-s"><option value="">Tümü</option><option value="aktif"${polFilter.status === 'aktif' ? ' selected' : ''}>Yürürlükte</option><option value="iptal"${polFilter.status === 'iptal' ? ' selected' : ''}>İptal</option></select></div>
      </div></div>
      ${list.length ? `<div class="scroll"><table class="stack"><thead><tr><th>Poliçe</th>${agency ? '<th>Bayi</th>' : ''}<th>Ürün / şirket</th><th>Sigortalı</th><th>Plaka</th><th>Süre</th><th class="num">Brüt prim</th><th>Durum</th></tr></thead><tbody>
        ${list.map(p => `<tr class="link" data-go="police-${esc(p.id)}"><td class="nowrap"><a href="#police-${esc(p.id)}">${esc(p.no)}</a></td>${agency ? `<td>${esc(dealerName(p.dealerId))}</td>` : ''}<td>${esc(prodName(p.product))}<br><span class="small muted">${esc(p.insurerName)}</span></td><td>${esc(p.customer.name)}</td><td class="nowrap">${esc(p.vehicle.plate || 'Yeni tescil')}</td><td class="nowrap small">${esc(dateTr(p.start))} –<br>${esc(dateTr(p.end))}</td><td class="num">${money(p.gross)}</td><td>${chip(p.status)}</td></tr>`).join('')}
      </tbody></table></div>` : '<div class="panel empty">Bu filtreye uyan poliçe yok.</div>'}`;
    return {
      html, bind() {
        bindRowLinks();
        const qi = document.getElementById('pf-q');
        qi.oninput = () => { polFilter.q = qi.value; render(); const n = document.getElementById('pf-q'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); };
        document.getElementById('pf-p').onchange = e => { polFilter.product = e.target.value; render(); };
        document.getElementById('pf-s').onchange = e => { polFilter.status = e.target.value; render(); };
      }
    };
  }

  function viewPolicy(id) {
    const p = S.policy(state, id), u = meUser();
    if (!p || !(u.role === 'acente' || u.dealerId === p.dealerId)) return notFound('Poliçe bulunamadı veya bu kullanıcıyla erişilemiyor.');
    const agency = u.role === 'acente';
    const html = `
      <div class="head"><div><h1>${esc(p.no)} ${chip(p.status)}</h1><p>${esc(prodName(p.product))} · ${esc(p.insurerName)} · ${esc(dealerName(p.dealerId))} · Teklif <a href="#teklif-${esc(p.quoteId)}">${esc(p.quoteNo)}</a></p></div>
        <a class="btn ghost" href="#belge-police-${esc(p.id)}">Poliçe belgesi</a></div>
      <div class="grid cols-3">
        <section class="panel"><h2>Sigortalı</h2>${customerDl(p.customer, true)}</section>
        <section class="panel"><h2>Motosiklet</h2>${vehicleDl(p.vehicle)}</section>
        <section class="panel"><h2>Prim ve komisyon</h2><dl class="dl">
          <dt>Süre</dt><dd class="nowrap">${esc(dateTr(p.start))} – ${esc(dateTr(p.end))}</dd>
          <dt>Kapsam</dt><dd>${esc(optionText(p.product, p.options))}</dd>
          <dt>Net prim</dt><dd>${money(p.net)}</dd><dt>BSMV</dt><dd>${money(p.tax)}</dd><dt>Brüt prim</dt><dd><b>${money(p.gross)}</b></dd>
          ${agency ? `<dt>Acente kom.</dt><dd>${esc(pct(p.commissionRate))} · ${money(p.commission)}</dd>` : ''}
          <dt>Bayi payı</dt><dd>${esc(pct(p.dealerShare))} · ${money(p.dealerCommission)}</dd>
          <dt>Düzenleyen</dt><dd>${esc((S.user(state, p.issuedBy) || {}).name)} · ${esc(dateTimeTr(p.issuedAt))}</dd></dl></section>
      </div>
      ${p.status === 'iptal' ? `<section class="panel" style="margin-top:16px;border-color:var(--red)"><h2>İptal bilgisi</h2><dl class="dl">
          <dt>İptal tarihi</dt><dd>${esc(dateTr(p.cancel.date))}</dd><dt>Gerekçe</dt><dd>${esc(p.cancel.reason)}</dd>
          <dt>Kullanılan</dt><dd>${p.cancel.usedDays} gün</dd><dt>Müşteriye iade</dt><dd><b>${money(p.cancel.refund)}</b></dd>
          ${agency ? `<dt>Komisyon iadesi</dt><dd>${money(p.cancel.commissionReturn)}</dd>` : ''}<dt>Bayi payı iadesi</dt><dd>${money(p.cancel.dealerCommissionReturn)}</dd></dl></section>`
        : agency ? `<section class="panel" style="margin-top:16px"><h2>Poliçe iptali</h2>
          <div class="grid cols-3"><div><label for="c-date">İptal tarihi</label><input type="date" id="c-date" value="${esc(today() < p.start ? p.start : today())}" min="${esc(p.start)}" max="${esc(p.end)}"></div>
          <div><label for="c-reason">Gerekçe</label><select id="c-reason">${CANCEL_REASONS.map(r => `<option>${esc(r)}</option>`).join('')}</select></div>
          <div><label for="c-note">Not (isteğe bağlı)</label><input id="c-note" autocomplete="off"></div></div>
          <p id="c-calc" style="margin:14px 0"></p><button class="danger" id="c-go">Poliçeyi iptal et</button></section>`
        : '<p class="muted" style="margin-top:16px">İptal için acenteyle iletişime geçin.</p>'}`;
    return {
      html, bind() {
        const dEl = document.getElementById('c-date');
        if (!dEl) return;
        const calc = () => {
          const out = document.getElementById('c-calc');
          if (!dEl.value) { out.textContent = 'Tarih seçin.'; return; }
          const r = P.cancelRefund(p, dEl.value);
          out.innerHTML = `Gün esaslı: ${r.usedDays}/${r.totalDays} gün kullanıldı → müşteriye iade <b>${money(r.refund)}</b>, komisyon iadesi ${money(r.commissionReturn)}.`;
        };
        dEl.oninput = calc; calc();
        document.getElementById('c-go').onclick = async () => {
          const note = document.getElementById('c-note').value.trim();
          const reason = document.getElementById('c-reason').value + (note ? ' — ' + note : '');
          const r = P.cancelRefund(p, dEl.value || today());
          const ok = await ask({ title: `${p.no} iptal edilsin mi?`, body: `<p>${esc(dateTr(dEl.value))} tarihli iptal, gerekçe: ${esc(reason)}.<br>Müşteriye iade: <b>${money(r.refund)}</b>. Bu işlem geri alınamaz.</p>`, ok: 'İptal et', danger: true });
          if (ok) act(() => S.cancelPolicy(state, p.id, me, dEl.value, reason, nowIso()), 'Poliçe iptal edildi');
        };
      }
    };
  }

  /* ---------- Belgeler ---------- */
  function docShell(back, title, sub, body) {
    return `<div class="row noprint" style="margin-bottom:14px"><a class="btn ghost" href="#${esc(back)}">Kayda dön</a><span class="spacer"></span><button id="print">Yazdır / PDF</button></div>
      <article class="doc"><div class="doc-top"><div><h1>${esc(title)}</h1><div>${sub}</div></div><div style="text-align:right"><b>Moto Sigorta Demo Acentesi</b><br><span style="font-size:13px">Örnek belge — geçerli değildir</span></div></div>${body}
      <div class="foot">Bu belge yazılım tanıtımı için üretilmiştir. Gerçek bir sigorta şirketi tarafından düzenlenmemiştir, teminat sağlamaz ve resmî belge olarak kullanılamaz.</div></article>
      <p class="small muted noprint" style="text-align:center">Yazdırma bu önizleme penceresinde kapalı olabilir; program bilgisayarda tarayıcıyla açıldığında çalışır.</p>`;
  }
  const bindPrint = () => { const b = document.getElementById('print'); if (b) b.onclick = tryPrint; };

  function viewQuoteDoc(id) {
    const q = S.quote(state, id), u = meUser();
    if (!q || !(u.role === 'acente' || u.dealerId === q.dealerId)) return notFound('Teklif bulunamadı.');
    const body = `<div class="grid cols-2" style="margin-bottom:18px"><div><h3>Sigortalı</h3>${customerDl(q.customer, false)}</div><div><h3>Motosiklet</h3>${vehicleDl(q.vehicle)}</div></div>
      <div class="scroll"><table><thead><tr><th>Ürün</th><th>Şirket</th><th class="num">Net</th><th class="num">BSMV</th><th class="num">Brüt</th><th>Seçim</th></tr></thead><tbody>
      ${q.offers.map(o => o.error ? `<tr><td>${esc(prodName(o.product))}</td><td colspan="5">${esc(o.error)}</td></tr>` : `<tr><td>${esc(prodName(o.product))}</td><td>${esc(o.insurerName)}</td><td class="num">${money(o.net)}</td><td class="num">${money(o.tax)}</td><td class="num"><b>${money(o.gross)}</b></td><td>${q.selected[o.product] === o.insurerId ? '✓' : ''}</td></tr>`).join('')}
      </tbody></table></div>
      <p style="margin-top:14px">Seçilenlerin toplamı: <b>${money(S.selectedOffers(q).reduce((a, o) => a + o.gross, 0))}</b>. Teklif ${esc(dateTr(q.validUntil))} tarihine kadar geçerlidir; fiyatlar 1 yıllık süre içindir.</p>`;
    return { html: docShell('teklif-' + q.id, 'Sigorta teklifi', `${esc(q.no)} · ${esc(dateTr(q.createdAt.slice(0, 10)))} · ${esc(dealerName(q.dealerId))}`, body), bind: bindPrint };
  }

  function viewPolicyDoc(id) {
    const p = S.policy(state, id), u = meUser();
    if (!p || !(u.role === 'acente' || u.dealerId === p.dealerId)) return notFound('Poliçe bulunamadı.');
    const cover = {
      trafik: 'Karayolları Trafik Kanunu kapsamındaki zorunlu mali sorumluluk teminatı; limitler düzenleme tarihindeki asgari tutarlardır (demo belgede gösterilmez).',
      kasko: `Araç bedeli ${moneyText(p.vehicle.value)} üzerinden çarpma, çalınma, yanma ve doğal afet teminatları. ${p.options.muafiyet ? 'Her hasarda %2 muafiyet uygulanır.' : 'Muafiyet yoktur.'}`,
      ferdi: `Vefat ve sürekli sakatlık: kişi başı ${moneyText(Number(p.options.teminat))}; ${Number(p.options.kisi) === 2 ? 'sürücü ve bir yolcu' : 'yalnızca sürücü'}.`
    }[p.product];
    const body = `<div class="grid cols-2" style="margin-bottom:18px"><div><h3>Sigortalı</h3>${customerDl(p.customer, false)}</div><div><h3>Motosiklet</h3>${vehicleDl(p.vehicle)}</div></div>
      <h3>Teminat</h3><p>${esc(cover)}</p>
      <dl class="dl" style="margin-top:12px"><dt>Sigortacı</dt><dd>${esc(p.insurerName)}</dd><dt>Süre</dt><dd>${esc(dateTr(p.start))} 12:00 – ${esc(dateTr(p.end))} 12:00</dd>
      <dt>Net prim</dt><dd>${money(p.net)}</dd><dt>BSMV</dt><dd>${money(p.tax)}</dd><dt>Ödenecek</dt><dd><b>${money(p.gross)}</b></dd>
      ${p.status === 'iptal' ? `<dt>Durum</dt><dd><b>İPTAL</b> · ${esc(dateTr(p.cancel.date))} · iade ${money(p.cancel.refund)}</dd>` : ''}</dl>`;
    return { html: docShell('police-' + p.id, prodName(p.product) + ' poliçesi', `${esc(p.no)} · Düzenleme ${esc(dateTr(p.issuedAt.slice(0, 10)))}`, body), bind: bindPrint };
  }

  /* ---------- Rapor ---------- */
  let repRange = null;

  function viewReport() {
    const t = today();
    if (!repRange) repRange = { from: t.slice(0, 8) + '01', to: t };
    const u = meUser(), agency = u.role === 'acente';
    const rows = S.dealerReport(state, u, repRange.from, repRange.to);
    const tot = k => P.round2(rows.reduce((a, r) => a + r[k], 0));
    const pols = S.visiblePolicies(state, u).filter(p => { const d = p.issuedAt.slice(0, 10); return d >= repRange.from && d <= repRange.to; });
    const html = `
      <div class="head"><div><h1>Üretim raporu</h1><p>Düzenleme tarihine göre; iptallerde iade edilen prim ve komisyon düşülür.</p></div>
        <div class="row"><button class="ghost" id="csv-copy">CSV kopyala</button><button class="ghost" id="csv-dl">CSV indir</button></div></div>
      <div class="panel" style="margin-bottom:16px"><div class="row">
        <div><label for="r-from">Başlangıç</label><input type="date" id="r-from" value="${esc(repRange.from)}"></div>
        <div><label for="r-to">Bitiş</label><input type="date" id="r-to" value="${esc(repRange.to)}"></div>
        <div style="align-self:end" class="row"><button class="ghost" data-range="month">Bu ay</button><button class="ghost" data-range="30">Son 30 gün</button><button class="ghost" data-range="year">Bu yıl</button></div>
      </div></div>
      <div class="scroll"><table><thead><tr><th>Bayi</th><th class="num">Teklif</th><th class="num">Poliçe</th><th class="num">İptal</th><th class="num">Dönüşüm</th><th class="num">Brüt prim</th>${agency ? '<th class="num">Acente kom.</th>' : ''}<th class="num">Bayi payı</th></tr></thead><tbody>
        ${rows.map(r => `<tr><td>${esc(r.dealerName)}</td><td class="num">${r.quotes}</td><td class="num">${r.policies}</td><td class="num">${r.cancelled}</td><td class="num">%${r.conversion}</td><td class="num">${money(r.gross)}</td>${agency ? `<td class="num">${money(r.commission)}</td>` : ''}<td class="num">${money(r.dealerCommission)}</td></tr>`).join('')}
        ${rows.length > 1 ? `<tr><td><b>Toplam</b></td><td class="num"><b>${tot('quotes')}</b></td><td class="num"><b>${tot('policies')}</b></td><td class="num"><b>${tot('cancelled')}</b></td><td></td><td class="num"><b>${money(tot('gross'))}</b></td>${agency ? `<td class="num"><b>${money(tot('commission'))}</b></td>` : ''}<td class="num"><b>${money(tot('dealerCommission'))}</b></td></tr>` : ''}
      </tbody></table></div>
      <h2 style="margin:28px 0 10px">Dönemdeki poliçeler (${pols.length})</h2>
      ${pols.length ? `<div class="scroll"><table class="stack"><thead><tr><th>Poliçe</th><th>Bayi</th><th>Ürün</th><th>Şirket</th><th>Sigortalı</th><th class="num">Brüt</th><th>Durum</th></tr></thead><tbody>
        ${pols.map(p => `<tr><td class="nowrap"><a href="#police-${esc(p.id)}">${esc(p.no)}</a></td><td>${esc(dealerName(p.dealerId))}</td><td>${esc(prodName(p.product))}</td><td>${esc(p.insurerName)}</td><td>${esc(p.customer.name)}</td><td class="num">${money(p.gross)}</td><td>${chip(p.status)}</td></tr>`).join('')}
      </tbody></table></div>` : '<div class="panel empty">Bu dönemde poliçe yok.</div>'}`;

    const csv = () => {
      const cell = v => { const s = String(v == null ? '' : v); return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
      const n = x => String(x).replace('.', ',');
      const head = ['Poliçe no', 'Bayi', 'Ürün', 'Şirket', 'Sigortalı', 'Plaka', 'Başlangıç', 'Bitiş', 'Net', 'BSMV', 'Brüt', ...(agency ? ['Acente komisyonu'] : []), 'Bayi payı', 'Durum', 'İade'];
      const lines = pols.map(p => [p.no, dealerName(p.dealerId), prodName(p.product), p.insurerName, p.customer.name, p.vehicle.plate, p.start, p.end, n(p.net), n(p.tax), n(p.gross), ...(agency ? [n(p.commission)] : []), n(p.dealerCommission), S.STATUS_LABELS[p.status], p.cancel ? n(p.cancel.refund) : ''].map(cell).join(';'));
      return '﻿' + [head.join(';')].concat(lines).join('\r\n');
    };

    return {
      html, bind() {
        const set = () => { repRange = { from: document.getElementById('r-from').value, to: document.getElementById('r-to').value }; render(); };
        document.getElementById('r-from').onchange = set;
        document.getElementById('r-to').onchange = set;
        view.querySelectorAll('[data-range]').forEach(b => {
          b.onclick = () => {
            const k = b.dataset.range;
            repRange = { from: k === 'month' ? t.slice(0, 8) + '01' : k === 'year' ? t.slice(0, 5) + '01-01' : P.addDays(t, -29), to: t };
            render();
          };
        });
        document.getElementById('csv-copy').onclick = async () => {
          try { await navigator.clipboard.writeText(csv().slice(1)); toast('CSV panoya kopyalandı; Excel\'e yapıştırabilirsiniz'); }
          catch (e) { toast('Pano erişimi kapalı', true); }
        };
        document.getElementById('csv-dl').onclick = () => {
          try {
            const a = document.createElement('a');
            a.href = URL.createObjectURL(new Blob([csv()], { type: 'text/csv;charset=utf-8' }));
            a.download = `uretim-${repRange.from}-${repRange.to}.csv`;
            document.body.appendChild(a); a.click(); a.remove();
            toast('İndirme başlatıldı (önizlemede kapalıysa "CSV kopyala"yı kullanın)');
          } catch (e) { toast('İndirme bu pencerede kapalı; "CSV kopyala"yı kullanın', true); }
        };
      }
    };
  }

  /* ---------- Tarife (acente) ---------- */
  function viewTariff() {
    const t = state.tariff;
    const num = (path, step) => `<input type="number" step="${step || 'any'}" min="0" data-t="${path}" value="${esc(getPath(t, path))}" aria-label="${esc(path)}">`;
    const bandRows = key => P.CC_BANDS.map(b => `<tr><td>${esc(b.label)}</td><td>${num(key + '.' + b.id)}</td></tr>`).join('');
    const html = `
      <div class="head"><div><h1>Tarife</h1><p>Değişiklikler yalnızca yeni ve yeniden hesaplanan tekliflere uygulanır; kaydedilmiş teklif ve poliçelerin primi değişmez.</p></div>
        <div class="row"><button class="ghost" id="t-default">Örnek tarifeye dön</button><button id="t-save">Tarifeyi kaydet</button></div></div>
      <section class="panel"><h2>Sigorta şirketleri</h2><div class="scroll"><table><thead><tr><th>Şirket</th><th>Aktif</th><th>Trafik katsayı</th><th>Kasko katsayı</th><th>Ferdi katsayı</th><th>Trafik kom. %</th><th>Kasko kom. %</th><th>Ferdi kom. %</th></tr></thead><tbody>
        ${t.insurers.map((ins, i) => `<tr><td><input data-t="insurers.${i}.name" value="${esc(ins.name)}" aria-label="Şirket adı" style="min-width:10em"></td><td><input type="checkbox" data-t="insurers.${i}.active"${ins.active ? ' checked' : ''} aria-label="Aktif"></td>
          ${['trafik', 'kasko', 'ferdi'].map(p => `<td>${num(`insurers.${i}.mult.${p}`, '0.01')}</td>`).join('')}${['trafik', 'kasko', 'ferdi'].map(p => `<td>${num(`insurers.${i}.commission.${p}`, '0.5')}</td>`).join('')}</tr>`).join('')}
      </tbody></table></div></section>
      <div class="grid cols-3" style="margin-top:16px">
        <section class="panel"><h2>Zorunlu trafik</h2><table><thead><tr><th>Silindir</th><th>Taban net prim (TL)</th></tr></thead><tbody>${bandRows('trafik.base')}</tbody></table>
          <h3 style="margin-top:16px">Basamak katsayıları</h3><table><tbody>${Object.keys(t.trafik.basamak).map(b => `<tr><td>Basamak ${b}</td><td>${num('trafik.basamak.' + b, '0.01')}</td></tr>`).join('')}</tbody></table></section>
        <section class="panel"><h2>Kasko</h2><table><thead><tr><th>Silindir</th><th>Oran (% bedel)</th></tr></thead><tbody>${bandRows('kasko.rate')}</tbody></table>
          <h3 style="margin-top:16px">Katsayılar</h3><table><tbody>
          ${t.kasko.driverAge.map((r, i) => `<tr><td>Sürücü yaşı ${i === 0 ? '≤' + r.maxAge : i === t.kasko.driverAge.length - 1 ? '>' + t.kasko.driverAge[i - 1].maxAge : (t.kasko.driverAge[i - 1].maxAge + 1) + '–' + r.maxAge}</td><td>${num(`kasko.driverAge.${i}.factor`, '0.01')}</td></tr>`).join('')}
          ${t.kasko.vehicleAge.map((r, i) => `<tr><td>Araç yaşı ${i === 0 ? '≤' + r.maxAge : i === t.kasko.vehicleAge.length - 1 ? '>' + t.kasko.vehicleAge[i - 1].maxAge : (t.kasko.vehicleAge[i - 1].maxAge + 1) + '–' + r.maxAge}</td><td>${num(`kasko.vehicleAge.${i}.factor`, '0.01')}</td></tr>`).join('')}
          <tr><td>%2 muafiyet katsayısı</td><td>${num('kasko.muafiyetFactor', '0.01')}</td></tr>
          <tr><td>Asgari prim (TL)</td><td>${num('kasko.minPremium')}</td></tr>
          <tr><td>Azami araç yaşı</td><td>${num('kasko.maxVehicleAge', '1')}</td></tr></tbody></table></section>
        <section class="panel"><h2>Ferdi kaza ve vergi</h2><table><thead><tr><th>Teminat</th><th>Kişi başı net (TL)</th></tr></thead><tbody>
          ${Object.keys(t.ferdi.perPerson).map(k => `<tr><td>${esc(moneyText(Number(k)))}</td><td>${num('ferdi.perPerson.' + k)}</td></tr>`).join('')}</tbody></table>
          <h3 style="margin-top:16px">Vergi</h3><table><tbody><tr><td>BSMV %</td><td>${num('bsmvRate', '0.5')}</td></tr></tbody></table>
          <p class="small muted">Demo sadeleştirmesi: tüm ürünlere net prim üzerinden tek oran uygulanır.</p></section>
      </div>`;
    return {
      html, bind() {
        document.getElementById('t-save').onclick = () => {
          const nt = JSON.parse(JSON.stringify(state.tariff));
          let bad = null;
          view.querySelectorAll('[data-t]').forEach(el => {
            const path = el.dataset.t;
            if (el.type === 'checkbox') setPath(nt, path, el.checked);
            else if (el.type === 'number') {
              const v = Number(el.value);
              if (el.value === '' || !isFinite(v) || v < 0 || (/mult|base|rate|factor|perPerson|muafiyet/.test(path) && v <= 0)) { bad = bad || el; el.style.borderColor = 'var(--red)'; }
              else { el.style.borderColor = ''; setPath(nt, path, v); }
            } else {
              if (!el.value.trim()) { bad = bad || el; el.style.borderColor = 'var(--red)'; } else setPath(nt, path, el.value.trim());
            }
          });
          if (bad) { bad.focus(); toast('İşaretli alanlara geçerli bir değer girin', true); return; }
          if (!nt.insurers.some(i => i.active)) { toast('En az bir şirket aktif olmalı', true); return; }
          act(() => S.updateTariff(state, me, nt, nowIso()), 'Tarife kaydedildi');
        };
        document.getElementById('t-default').onclick = async () => {
          const ok = await ask({ title: 'Örnek tarifeye dönülsün mü?', body: '<p>Yaptığınız tüm tarife değişiklikleri silinir.</p>', ok: 'Örnek tarifeye dön', danger: true });
          if (ok) act(() => S.updateTariff(state, me, P.defaultTariff(), nowIso()), 'Örnek tarife yüklendi');
        };
      }
    };
  }

  /* ---------- Bayiler (acente) ---------- */
  function viewDealers() {
    const row = d => `<tr data-d="${esc(d.id)}"><td><input data-f="name" value="${esc(d.name)}" aria-label="Bayi adı"></td>
      <td><select data-f="city" aria-label="İl">${CITIES.map(c => `<option${d.city === c ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select></td>
      <td><input type="number" data-f="share" min="0" max="100" step="1" value="${esc(d.share)}" aria-label="Komisyon payı" style="width:6em"></td>
      <td><input type="checkbox" data-f="directIssue"${d.directIssue ? ' checked' : ''} aria-label="Doğrudan kesim"></td>
      <td><input type="checkbox" data-f="active"${d.active ? ' checked' : ''} aria-label="Aktif"></td>
      <td><button class="ghost" data-save>Kaydet</button></td></tr>`;
    const html = `
      <div class="head"><div><h1>Bayiler</h1><p>Komisyon payı, acente komisyonundan bayiye ayrılan yüzdedir. "Doğrudan kesim" açık bayiler poliçeyi onay beklemeden keser.</p></div></div>
      <div class="scroll"><table><thead><tr><th>Bayi</th><th>İl</th><th>Kom. payı %</th><th>Doğrudan kesim</th><th>Aktif</th><th></th></tr></thead><tbody>
        ${state.dealers.map(row).join('')}
        ${row({ id: '', name: '', city: 'İstanbul', share: 40, directIssue: false, active: true }).replace('data-save>Kaydet', 'data-save>Ekle')}
      </tbody></table></div>
      <p class="small muted">Yeni bayi eklendiğinde, kullanıcı listesine o bayi için bir satış kullanıcısı da eklenir.</p>`;
    return {
      html, bind() {
        view.querySelectorAll('[data-save]').forEach(b => {
          b.onclick = () => {
            const tr = b.closest('tr'), g = f => tr.querySelector(`[data-f="${f}"]`);
            const d = { id: tr.dataset.d, name: g('name').value, city: g('city').value, share: g('share').value, directIssue: g('directIssue').checked, active: g('active').checked };
            act(() => S.updateDealer(state, me, d, nowIso()), d.id ? 'Bayi kaydedildi' : 'Bayi eklendi');
          };
        });
      }
    };
  }

  /* ---------- açılış ---------- */
  function boot() {
    let s = null;
    try { s = S.load(); } catch (e) { s = null; }
    state = s || seed();
    persist();
    try { const saved = localStorage.getItem('motor-sigorta-demo-user'); if (saved && S.user(state, saved)) me = saved; } catch (e) { /* yok */ }
    whoSel.onchange = () => {
      me = whoSel.value;
      try { localStorage.setItem('motor-sigorta-demo-user', me); } catch (e) { /* yok */ }
      draft = null; quoteFilter = { status: '', q: '', dealer: '' };
      toast(`${meUser().name} olarak devam ediliyor`);
      go('panel');
    };
    window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); });
    render();
  }

  boot();
}
