/*
 * İş kuralları ve veri deposu (DEMO).
 * Birim "dosya"dır: bir sıfır motosikletin satışı. Dosyada bir veya birkaç poliçe (trafik, kasko, ferdi kaza) olur.
 * Akış: fatura → kart ile ödeme + kesim talebi → ofis poliçeyi şirket sisteminde elle keser, numarayı girer
 *       (plaka yok, il kodu ile) → ruhsat gelince plaka + kontrol → zeyilname.
 */
(function (root) {
  'use strict';

  var node = typeof module !== 'undefined' && module.exports;
  var P = node ? require('./pricing.js') : root.Pricing;
  var V = node ? require('./validation.js') : root.Validation;

  var STORAGE_KEY = 'motosigortam-demo-v3';
  var PLATE_LATE_DAYS = 30; // ruhsat bu kadar günde gelmediyse acenteye uyarı

  var STATUS = {
    kesim_bekliyor: 'Ofiste kesiliyor',
    link_bekliyor: 'Ödeme linki hazırlanıyor',
    odeme_bekliyor: 'Müşteri ödemesi bekleniyor',
    red: 'Kesilemedi',
    talep: 'Kesim bekliyor',
    plaka_bekliyor: 'Plaka bekleniyor',
    duzeltme: 'Düzeltme acentede',
    tamam: 'Tamamlandı',
    iptal: 'İptal',
    aktif: 'Yürürlükte'
  };

  var CHECK_FIELDS = [
    { key: 'vin', label: 'Şasi no', path: 'vehicle.vin' },
    { key: 'engineNo', label: 'Motor no', path: 'vehicle.engineNo' },
    { key: 'name', label: 'Ad soyad / unvan', path: 'insured.name' }
  ];

  function clone(x) { return JSON.parse(JSON.stringify(x)); }
  function fail(msg) { throw new Error(msg); }
  function pad(n, w) { var s = String(n); while (s.length < w) s = '0' + s; return s; }
  function byId(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
  function getPath(o, p) { return p.split('.').reduce(function (a, k) { return a == null ? a : a[k]; }, o); }
  function setPath(o, p, v) { var ks = p.split('.'), last = ks.pop(); ks.reduce(function (a, k) { return a[k]; }, o)[last] = v; }

  function newState() {
    return {
      version: 3,
      seq: { sale: 0, policy: 0, payment: 0 },
      dealers: [
        { id: 'd1', name: 'Uşak Motor (Demo)', plateCode: '64', vkn: V.makeVkn('876543210'), share: 40, active: true },
        { id: 'd2', name: 'Hız Motor (Demo)', plateCode: '34', vkn: V.makeVkn('765432109'), share: 35, active: true },
        { id: 'd3', name: 'Yol Motosiklet (Demo)', plateCode: '35', vkn: V.makeVkn('654321098'), share: 40, active: true }
      ],
      users: [
        { id: 'u1', name: 'Acente', role: 'acente', dealerId: null },
        { id: 'u2', name: 'Ali — Uşak Motor', role: 'plasiyer', dealerId: 'd1' },
        { id: 'u3', name: 'Burak — Hız Motor', role: 'plasiyer', dealerId: 'd2' },
        { id: 'u4', name: 'Ceren — Yol Motosiklet', role: 'plasiyer', dealerId: 'd3' }
      ],
      tariff: P.defaultTariff(),
      // Tahsilat: 'link' = sigorta şirketinin ödeme linki (müşteri kartını şirketin sayfasında girer),
      //           'kart' = bayide acentenin sanal POS'u ile kartla ödeme.
      settings: { payMode: 'link' },
      // Demo SBM kayıtları: daha önce poliçesi olan kişilerin basamağı. Listede olmayan → 4 (başlangıç).
      sbm: {},
      sales: [],
      policies: [],
      log: []
    };
  }

  function user(s, id) { return byId(s.users, id); }
  function dealer(s, id) { return byId(s.dealers, id); }
  function sale(s, id) { return byId(s.sales, id); }
  function insurer(s, id) { return byId(s.tariff.insurers, id); }
  function policy(s, id) { return byId(s.policies, id); }
  function salePolicies(s, sl) { return sl.policyIds.map(function (id) { return policy(s, id); }); }

  function canSee(u, dealerId) { return u.role === 'acente' || u.dealerId === dealerId; }

  function addLog(s, u, action, ref, at) {
    s.log.unshift({ at: at, userName: u.name, action: action, ref: ref });
    if (s.log.length > 300) s.log.length = 300;
  }

  /* Demo SBM sorgusu: sıfır araçta basamak beyan edilmez, sigortalının kimliğinden sorgulanır. */
  function sbmBasamak(s, idNo) {
    var k = V.digits(idNo);
    if (Object.prototype.hasOwnProperty.call(s.sbm, k)) return { basamak: s.sbm[k], source: 'Önceki poliçesinden devir (SBM, demo)' };
    return { basamak: 4, source: 'İlk kez sigortalanıyor, başlangıç basamağı (SBM, demo)' };
  }

  function normalize(form) {
    var f = clone(form);
    f.insured.idNo = V.digits(f.insured.idNo);
    f.insured.type = V.insuredTypeOf(f.insured.idNo);
    f.insured.name = String(f.insured.name || '').trim().replace(/\s+/g, ' ');
    f.insured.phone = V.normalizePhone(f.insured.phone);
    f.insured.birthDate = f.insured.type === 'kurumsal' ? '' : V.parseBirthDate(f.insured.birthDate);
    f.vehicle.docSerial = f.vehicle.docSerial ? V.formatDocSerial(f.vehicle.docSerial) : '';
    f.vehicle.vin = V.normalizeVin(f.vehicle.vin);
    f.vehicle.engineNo = V.normalizeEngineNo(f.vehicle.engineNo);
    f.vehicle.brand = String(f.vehicle.brand || '').trim();
    f.vehicle.model = String(f.vehicle.model || '').trim();
    f.vehicle.year = Number(f.vehicle.year);
    f.vehicle.cc = Number(f.vehicle.cc);
    f.vehicle.value = Number(f.vehicle.value) || 0;
    f.vehicle.plateCode = pad(Number(f.vehicle.plateCode) || 0, 2);
    f.vehicle.plate = '';
    return f;
  }

  /* Teklif: fiyatlar ve basamak. Eksik bilgide { error } döner (kesmeye engel değil, ekranda gösterilir). */
  function quote(s, form) {
    var b = sbmBasamak(s, form.insured.idNo);
    var cc = Number(form.vehicle.cc);
    if (!(cc > 0)) return { basamak: b, offers: {}, need: 'Fiyat için silindir hacmi gerekli' };
    return {
      basamak: b,
      offers: P.calcOffers(s.tariff, {
        vehicle: { cc: cc, value: Number(form.vehicle.value) || 0, usage: form.vehicle.usage },
        basamak: b.basamak, ferdiKisi: form.ferdiKisi, products: form.products
      })
    };
  }

  /* Aynı şasi için yürürlükte aynı ürün varsa engel. */
  function duplicateFor(s, vin, products) {
    var v = V.normalizeVin(vin);
    return s.policies.filter(function (p) {
      return (p.status === 'aktif' || p.status === 'talep') && p.vehicleVin === v && products.indexOf(p.product) >= 0;
    });
  }

  /* Kesim öncesi denetim (ödeme hariç): kullanıcı, bayi, alanlar, aynı şasiye yürürlükte poliçe. */
  function checkSale(s, form, userId, today) {
    var u = user(s, userId) || fail('Kullanıcı bulunamadı');
    var dealerId = u.role === 'plasiyer' ? u.dealerId : form.dealerId;
    var d = dealer(s, dealerId) || fail('Bayi seçin');
    if (!d.active) fail('Bayi pasif');
    var errors = V.validateSale(form, today);
    if (Object.keys(errors).length) { var err = new Error('Eksik veya hatalı bilgi var'); err.fields = errors; throw err; }
    var dup = duplicateFor(s, form.vehicle.vin, form.products);
    if (dup.length) fail('Bu şasi için yürürlükte poliçe var: ' + dup.map(function (p) { return p.no; }).join(', '));
    return { user: u, dealer: d };
  }

  /* Demo tahsilat: gerçek çekim yapmaz. Kart numarası saklanmaz, yalnızca son 4 hane tutulur. */
  var DECLINE_CARD = '4000000000000002';
  function chargeCard(s, card, amount, today, nowIso) {
    if (!card) fail('Ödeme için kart bilgisi gerekli');
    var errors = V.validateCard(card, today);
    if (Object.keys(errors).length) { var err = new Error('Kart bilgisi hatalı'); err.cardFields = errors; throw err; }
    var n = V.digits(card.number);
    if (n === DECLINE_CARD) fail('Kart reddedildi: yetersiz bakiye (demo test kartı)');
    var inst = [1, 2, 3, 6].indexOf(Number(card.installments)) >= 0 ? Number(card.installments) : 1;
    s.seq.payment = (s.seq.payment || 0) + 1;
    return {
      method: 'kart', brand: V.cardBrand(n), last4: n.slice(-4),
      holder: String(card.holder).trim().toLocaleUpperCase('tr'),
      installments: inst, amount: P.round2(amount), at: nowIso,
      ref: 'DEMO-ODM-' + today.slice(0, 4) + '-' + pad(s.seq.payment, 6)
    };
  }

  /**
   * Poliçeyi kes. form: { dealerId?, insured, vehicle, products, ferdiKisi, selection:{product:insurerId},
   *   card:{holder, number, exp, cvv, installments}, doc }
   * Toplam prim karttan (demo) tahsil edilir; ödeme onaylanmazsa poliçe kesilmez.
   */
  function issueSale(s, form, userId, today, nowIso) {
    var chk = checkSale(s, form, userId, today), u = chk.user, d = chk.dealer;
    var mode = payMode(s);
    if (mode === 'kart' && !form.card) fail('Ödeme için kart bilgisi gerekli');

    var f = normalize(form);
    var q = quote(s, f);
    var chosen = [];
    f.products.forEach(function (p) {
      var r = q.offers[p];
      if (!r || r.error) fail(P.PRODUCTS[p] + ': ' + (r ? r.error : 'fiyat yok'));
      var want = form.selection && form.selection[p];
      var o = r.offers.filter(function (x) { return x.insurerId === want; })[0] || r.offers[0];
      chosen.push(o);
    });
    var payment = mode === 'kart' ? chargeCard(s, form.card, chosen.reduce(function (a, o) { return a + o.gross; }, 0), today, nowIso) : null;

    s.seq.sale += 1;
    var sl = {
      id: 's' + s.seq.sale,
      no: 'D-' + today.slice(0, 4) + '-' + pad(s.seq.sale, 5),
      dealerId: d.id, createdBy: u.id, createdAt: nowIso,
      insured: f.insured, vehicle: f.vehicle,
      basamak: q.basamak.basamak, basamakSource: q.basamak.source,
      ferdiKisi: f.products.indexOf('ferdi') >= 0 ? (Number(f.ferdiKisi) === 2 ? 2 : 1) : 0,
      doc: form.doc ? { name: form.doc.name, kind: form.doc.kind || '', thumb: form.doc.thumb || '' } : null,
      status: 'kesim_bekliyor', note: '', correction: null, endorsements: [], policyIds: [],
      payment: payment, paymentMode: mode, payStage: mode === 'link' ? 'link_bekliyor' : '', payLinks: [], messages: [],
      requestedAt: nowIso, issuedAt: null
    };
    chosen.forEach(function (o) {
      s.seq.policy += 1;
      var p = {
        id: 'p' + s.seq.policy, no: '',
        saleId: sl.id, dealerId: d.id, product: o.product, insurerId: o.insurerId, insurerName: o.insurerName,
        vehicleVin: sl.vehicle.vin, start: '', end: '',
        net: o.net, tax: o.tax, gross: o.gross, commissionRate: o.commissionRate, commission: o.commission,
        dealerShare: d.share, dealerCommission: dealerEarning(s, d.id, o.commission),
        status: 'talep', requestedBy: u.id, issuedBy: '', issuedAt: ''
      };
      s.policies.unshift(p);
      sl.policyIds.push(p.id);
    });
    s.sales.unshift(sl);
    addLog(s, u, 'Kesim talebi gönderdi', sl.no, nowIso);
    return sl;
  }

  /*
   * Ofis, talebi sigorta şirketinin sisteminde elle keser ve sonucu girer.
   * entries: { [policyId]: { insurerId, no, gross } }. Prim, şirketin kestiği tutardır (tekliften farklı olabilir).
   */
  var POLICY_NO_RE = /^[A-Za-z0-9][A-Za-z0-9\-\/.]{3,29}$/;
  function completeIssue(s, saleId, userId, entries, today, nowIso) {
    var u = user(s, userId) || fail('Kullanıcı bulunamadı');
    if (u.role !== 'acente') fail('Poliçeyi ofis keser');
    var sl = sale(s, saleId) || fail('Dosya bulunamadı');
    if (sl.status !== 'kesim_bekliyor') fail('Bu dosyada kesim beklenmiyor');
    var linkMode = sl.paymentMode === 'link';
    if (linkMode && sl.payStage !== 'odeme_bekliyor') fail('Önce ödeme linkini müşteriye gönderin');
    var pols = salePolicies(s, sl).filter(function (p) { return p.status === 'talep'; });
    var errors = {};
    if (linkMode && !(entries && entries.paidConfirmed)) errors.paidConfirmed = 'Müşterinin şirket sayfasında ödediğini kontrol edip işaretleyin';
    pols.forEach(function (p) {
      var e = (entries || {})[p.id] || {};
      if (!POLICY_NO_RE.test(String(e.no || '').trim())) errors[p.id + '.no'] = 'Şirketin verdiği poliçe numarasını girin';
      if (!insurer(s, e.insurerId)) errors[p.id + '.insurerId'] = 'Şirket seçin';
      if (!(Number(e.gross) > 0)) errors[p.id + '.gross'] = 'Brüt primi girin';
    });
    if (Object.keys(errors).length) { var err = new Error('Kesim bilgileri eksik'); err.fields = errors; throw err; }
    var bsmv = Number(s.tariff.bsmvRate) || 0;
    pols.forEach(function (p) {
      var e = entries[p.id], ins = insurer(s, e.insurerId);
      var gross = P.round2(Number(e.gross)), net = P.round2(gross / (1 + bsmv / 100));
      var rate = Number(ins.commission[p.product]) || 0, commission = P.round2(net * rate / 100);
      p.no = String(e.no).trim().toUpperCase();
      p.insurerId = ins.id; p.insurerName = ins.name;
      p.gross = gross; p.net = net; p.tax = P.round2(gross - net);
      p.commissionRate = rate; p.commission = commission;
      p.dealerCommission = P.round2(commission * p.dealerShare / 100);
      p.start = today; p.end = P.addYears(today, 1);
      p.status = 'aktif'; p.issuedBy = u.id; p.issuedAt = nowIso;
    });
    if (linkMode) {
      s.seq.payment = (s.seq.payment || 0) + 1;
      sl.payment = {
        method: 'sirket_linki', amount: P.round2(pols.reduce(function (a, p) { return a + p.gross; }, 0)), at: nowIso,
        insurers: sl.payLinks.map(function (l) { return l.insurerName; }).join(', '),
        ref: 'DEMO-ODM-' + today.slice(0, 4) + '-' + pad(s.seq.payment, 6)
      };
      sl.payStage = 'odendi';
    }
    sl.status = 'plaka_bekliyor'; sl.issuedAt = nowIso; sl.note = '';
    addLog(s, u, 'Poliçeyi kesti (manuel)', sl.no, nowIso);
    return sl;
  }

  /* Ofis kesemedi: talep kapanır, tahsil edilen tutarın iadesi gerekir. */
  function rejectIssue(s, saleId, userId, note, nowIso) {
    var u = user(s, userId) || fail('Kullanıcı bulunamadı');
    if (u.role !== 'acente') fail('Bu işlemi ofis yapar');
    var sl = sale(s, saleId) || fail('Dosya bulunamadı');
    if (sl.status !== 'kesim_bekliyor') fail('Bu dosyada kesim beklenmiyor');
    if (!note || !String(note).trim()) fail('Nedenini yazın');
    salePolicies(s, sl).forEach(function (p) { if (p.status === 'talep') p.status = 'red'; });
    sl.status = 'red'; sl.note = String(note).trim();
    if (sl.payment) sl.payment.refundNeeded = true;
    addLog(s, u, 'Kesilemedi', sl.no, nowIso);
    return sl;
  }

  function payMode(s) { return (s.settings && s.settings.payMode) === 'kart' ? 'kart' : 'link'; }

  function setPayMode(s, userId, mode, nowIso) {
    var u = user(s, userId) || fail('Kullanıcı bulunamadı');
    if (u.role !== 'acente') fail('Ayarları acente değiştirir');
    if (mode !== 'link' && mode !== 'kart') fail('Tahsilat yöntemi hatalı');
    s.settings = s.settings || {};
    s.settings.payMode = mode;
    addLog(s, u, 'Tahsilat yöntemi: ' + mode, '', nowIso);
  }

  /* Ödeme linki yalnızca https olabilir; müşteri alan adını görsün diye ayrıca saklanır. */
  function parseLink(url) {
    var m = /^https:\/\/([a-z0-9.-]+\.[a-z]{2,})(?::\d+)?(\/[^\s<>"']*)?$/i.exec(String(url || '').trim());
    return m ? { url: String(url).trim(), host: m[1].toLowerCase() } : null;
  }

  /* Sigorta şirketi başına tutar: aynı şirketten birden çok ürün tek linkle ödenir. */
  function linkGroups(s, sl) {
    var g = {};
    salePolicies(s, sl).forEach(function (p) {
      if (p.status !== 'talep') return;
      g[p.insurerId] = g[p.insurerId] || { insurerId: p.insurerId, insurerName: p.insurerName, amount: 0, products: [] };
      g[p.insurerId].amount = P.round2(g[p.insurerId].amount + p.gross);
      g[p.insurerId].products.push(P.PRODUCTS[p.product]);
    });
    return Object.keys(g).map(function (k) { return g[k]; });
  }

  function payMessage(s, sl, l) {
    var d = dealer(s, sl.dealerId);
    return 'Sayın ' + sl.insured.name + ', ' + sl.vehicle.brand + ' ' + sl.vehicle.model + ' için ' + l.insurerName + ' ' +
      l.products.join(' + ') + ' poliçenizin ödeme sayfası: ' + l.url + ' Tutar: ' + l.amount.toFixed(2).replace('.', ',') +
      ' TL. Kart bilgilerinizi yalnızca ' + l.host + ' sayfasına girin. ' + (d ? d.name : '') + ' / MotoSigortam';
  }

  /*
   * Ofis, şirket sisteminde hazırladığı poliçenin ödeme linklerini girer; linkler müşteriye SMS ile gider (demoda kayda yazılır).
   * links: { [insurerId]: url }. Tekrar çağrılırsa linkler güncellenir ve yeniden gönderilir.
   */
  function sendPayLinks(s, saleId, userId, links, nowIso) {
    var u = user(s, userId) || fail('Kullanıcı bulunamadı');
    if (u.role !== 'acente') fail('Ödeme linkini ofis gönderir');
    var sl = sale(s, saleId) || fail('Dosya bulunamadı');
    if (sl.status !== 'kesim_bekliyor' || sl.paymentMode !== 'link') fail('Bu dosyada ödeme linki beklenmiyor');
    var groups = linkGroups(s, sl), errors = {};
    groups.forEach(function (g) { if (!parseLink((links || {})[g.insurerId])) errors[g.insurerId] = 'https:// ile başlayan ödeme linkini yapıştırın'; });
    if (Object.keys(errors).length) { var err = new Error('Ödeme linki hatalı'); err.fields = errors; throw err; }
    sl.payLinks = groups.map(function (g) {
      var pl = parseLink(links[g.insurerId]);
      return { insurerId: g.insurerId, insurerName: g.insurerName, products: g.products, amount: g.amount, url: pl.url, host: pl.host, sentAt: nowIso };
    });
    sl.messages = sl.messages || [];
    sl.payLinks.forEach(function (l) { sl.messages.push({ channel: 'sms', to: sl.insured.phone, text: payMessage(s, sl, l), at: nowIso }); });
    sl.payStage = 'odeme_bekliyor';
    addLog(s, u, 'Ödeme linki gönderdi', sl.no, nowIso);
    return sl;
  }

  function pendingIssues(s, u) {
    return s.sales.filter(function (x) { return x.status === 'kesim_bekliyor' && canSee(u, x.dealerId); })
      .sort(function (a, b) { return a.requestedAt < b.requestedAt ? -1 : 1; });
  }

  /* Bayinin bir poliçeden kazancı: acente komisyonunun bayi payı kadarı. */
  function dealerEarning(s, dealerId, commission) {
    var d = dealer(s, dealerId);
    return d ? P.round2(Number(commission || 0) * Number(d.share || 0) / 100) : 0;
  }

  function saleEarning(s, sl) {
    return P.round2(salePolicies(s, sl).reduce(function (a, p) {
      if (p.status === 'red') return a;
      return a + (p.status === 'iptal' ? p.dealerCommission - ((p.cancel && p.cancel.dealerCommissionReturn) || 0) : p.dealerCommission);
    }, 0));
  }

  function saleTotal(s, sl) {
    return P.round2(salePolicies(s, sl).reduce(function (a, p) { return a + (p.status === 'aktif' || p.status === 'talep' ? p.gross : 0); }, 0));
  }

  function applyEndorsement(s, sl, u, type, changes, nowIso) {
    changes.forEach(function (c) { setPath(sl, c.path, c.value); });
    salePolicies(s, sl).forEach(function (p) { p.vehicleVin = sl.vehicle.vin; });
    sl.endorsements.push({
      no: sl.endorsements.length + 1, type: type, at: nowIso, by: u.name,
      changes: changes.map(function (c) { return { label: c.label, old: c.old, value: c.value }; })
    });
  }

  /*
   * Ruhsat geldi. check: { plate, items:{ vin:{same:true} | {same:false, value}, engineNo:..., name:... } }
   * Hepsi aynıysa plaka zeyilnamesi hemen işlenir; farklılık varsa düzeltme acenteye gider.
   */
  function registerPlate(s, saleId, userId, check, nowIso) {
    var u = user(s, userId) || fail('Kullanıcı bulunamadı');
    var sl = sale(s, saleId) || fail('Dosya bulunamadı');
    if (!canSee(u, sl.dealerId)) fail('Bu dosyaya erişim yetkiniz yok');
    if (sl.status !== 'plaka_bekliyor') fail('Bu dosyada plaka beklenmiyor');
    if (!V.isValidPlate(check.plate)) fail('Plaka hatalı (ör. 64 ABC 123)');
    var plate = V.formatPlate(check.plate);
    var diffs = [];
    CHECK_FIELDS.forEach(function (fd) {
      var it = (check.items || {})[fd.key];
      if (!it || (it.same !== true && it.same !== false)) fail(fd.label + ' için ruhsatla karşılaştırın');
      if (it.same) return;
      var val = fd.key === 'vin' ? V.normalizeVin(it.value) : fd.key === 'engineNo' ? V.normalizeEngineNo(it.value) : String(it.value || '').trim().replace(/\s+/g, ' ');
      if (!val) fail(fd.label + ': ruhsattaki doğru değeri yazın');
      if (fd.key === 'vin' && !V.isValidVin(val)) fail('Şasi no 17 karakter olmalı');
      var old = getPath(sl, fd.path);
      if (val !== old) diffs.push({ path: fd.path, label: fd.label, old: old, value: val });
    });
    var plateChange = { path: 'vehicle.plate', label: 'Plaka', old: sl.vehicle.plateCode + ' (il kodu)', value: plate };
    // Ruhsat belge seri (isteğe bağlı): plakayla birlikte işlenir
    var serial = check.docSerial && String(check.docSerial).trim() ? V.formatDocSerial(check.docSerial) : '';
    if (serial && !V.isValidDocSerial(serial)) fail('Belge seri hatalı (ör. GA 123456)');
    var serialChange = serial && serial !== sl.vehicle.docSerial ? [{ path: 'vehicle.docSerial', label: 'Belge seri', old: sl.vehicle.docSerial || '-', value: serial }] : [];
    sl.note = '';
    if (!diffs.length) {
      applyEndorsement(s, sl, u, 'Plaka eklendi', [plateChange].concat(serialChange), nowIso);
      sl.status = 'tamam';
      addLog(s, u, 'Plaka girdi ' + plate, sl.no, nowIso);
      return { done: true, sale: sl };
    }
    sl.correction = { plate: plate, docSerial: serial, changes: diffs, requestedBy: u.name, at: nowIso };
    sl.status = 'duzeltme';
    addLog(s, u, 'Düzeltme istedi', sl.no, nowIso);
    return { done: false, sale: sl };
  }

  /* Acente: düzeltmeyi onayla (plaka + düzeltmeler tek zeyilname) veya geri çevir. */
  function resolveCorrection(s, saleId, userId, approve, note, nowIso) {
    var u = user(s, userId) || fail('Kullanıcı bulunamadı');
    if (u.role !== 'acente') fail('Düzeltmeyi yalnızca acente işler');
    var sl = sale(s, saleId) || fail('Dosya bulunamadı');
    if (sl.status !== 'duzeltme' || !sl.correction) fail('Bekleyen düzeltme yok');
    var c = sl.correction;
    if (approve) {
      var extra = [{ path: 'vehicle.plate', label: 'Plaka', old: sl.vehicle.plateCode + ' (il kodu)', value: c.plate }];
      if (c.docSerial && c.docSerial !== sl.vehicle.docSerial) extra.push({ path: 'vehicle.docSerial', label: 'Belge seri', old: sl.vehicle.docSerial || '-', value: c.docSerial });
      applyEndorsement(s, sl, u, 'Düzeltme ve plaka', c.changes.concat(extra), nowIso);
      sl.status = 'tamam';
      sl.note = '';
      addLog(s, u, 'Düzeltme zeyilnamesi kesti', sl.no, nowIso);
    } else {
      if (!note || !String(note).trim()) fail('Geri çevirme gerekçesini yazın');
      sl.status = 'plaka_bekliyor';
      sl.note = String(note).trim();
      addLog(s, u, 'Düzeltmeyi geri çevirdi', sl.no, nowIso);
    }
    sl.correction = null;
    return sl;
  }

  function cancelPolicy(s, policyId, userId, date, reason, nowIso) {
    var u = user(s, userId) || fail('Kullanıcı bulunamadı');
    if (u.role !== 'acente') fail('İptali yalnızca acente yapar');
    var p = policy(s, policyId) || fail('Poliçe bulunamadı');
    if (p.status !== 'aktif') fail(p.status === 'iptal' ? 'Poliçe zaten iptal' : 'Yalnız yürürlükteki poliçe iptal edilir');
    if (!reason || !String(reason).trim()) fail('İptal gerekçesi seçin');
    if (!date || date > p.end) fail('İptal tarihi hatalı');
    var r = P.cancelRefund(p, date);
    p.status = 'iptal';
    p.cancel = { date: date, reason: String(reason).trim(), refund: r.refund, usedDays: r.usedDays,
      commissionReturn: r.commissionReturn, dealerCommissionReturn: P.round2(r.commissionReturn * p.dealerShare / 100) };
    var sl = sale(s, p.saleId);
    if (salePolicies(s, sl).every(function (x) { return x.status === 'iptal'; })) sl.status = 'iptal';
    addLog(s, u, 'Poliçe iptal etti', p.no, nowIso);
    return p;
  }

  function visibleSales(s, u) { return s.sales.filter(function (x) { return canSee(u, x.dealerId); }); }

  function daysWaiting(sl, today) { return P.daysBetween(sl.createdAt.slice(0, 10), today); }

  /* Bayi bazında üretim. Tarihler dahil, düzenleme tarihine göre. */
  function report(s, u, from, to) {
    var rows = {};
    s.dealers.forEach(function (d) {
      if (canSee(u, d.id)) rows[d.id] = { dealerId: d.id, dealerName: d.name, sales: 0, policies: 0, cancelled: 0, gross: 0, commission: 0, dealerCommission: 0, waitingPlate: 0, pendingIssue: 0 };
    });
    var inR = function (iso) { var d = iso.slice(0, 10); return (!from || d >= from) && (!to || d <= to); };
    s.sales.forEach(function (sl) {
      var r = rows[sl.dealerId];
      if (!r) return;
      if (sl.status === 'plaka_bekliyor' || sl.status === 'duzeltme') r.waitingPlate++;
      if (sl.status === 'kesim_bekliyor') r.pendingIssue++;
      if (sl.status !== 'red' && inR(sl.createdAt)) r.sales++;
    });
    s.policies.forEach(function (p) {
      var r = rows[p.dealerId];
      if (!r || (p.status !== 'aktif' && p.status !== 'iptal') || !inR(p.issuedAt)) return;
      r.policies++; r.gross += p.gross; r.commission += p.commission; r.dealerCommission += p.dealerCommission;
      if (p.status === 'iptal') {
        r.cancelled++; r.gross -= p.cancel.refund; r.commission -= p.cancel.commissionReturn; r.dealerCommission -= p.cancel.dealerCommissionReturn;
      }
    });
    return Object.keys(rows).map(function (k) {
      var r = rows[k];
      r.gross = P.round2(r.gross); r.commission = P.round2(r.commission); r.dealerCommission = P.round2(r.dealerCommission);
      return r;
    });
  }

  function updateInsurer(s, userId, ins, nowIso) {
    var u = user(s, userId) || fail('Kullanıcı bulunamadı');
    if (u.role !== 'acente') fail('Yetkiniz yok');
    var t = byId(s.tariff.insurers, ins.id) || fail('Şirket bulunamadı');
    ['trafik', 'kasko', 'ferdi'].forEach(function (p) {
      var m = Number(ins.mult[p]), c = Number(ins.commission[p]);
      if (!(m > 0 && m < 5)) fail('Fiyat katsayısı 0–5 arası olmalı');
      if (!(c >= 0 && c <= 50)) fail('Komisyon %0–50 arası olmalı');
      t.mult[p] = m; t.commission[p] = c;
    });
    t.active = !!ins.active;
    if (!s.tariff.insurers.some(function (i) { return i.active; })) { t.active = true; fail('En az bir şirket aktif kalmalı'); }
    addLog(s, u, 'Şirket ayarını değiştirdi', t.name, nowIso);
  }

  function updateDealer(s, userId, d, nowIso) {
    var u = user(s, userId) || fail('Kullanıcı bulunamadı');
    if (u.role !== 'acente') fail('Yetkiniz yok');
    if (!d.name || !String(d.name).trim()) fail('Bayi adını girin');
    var code = pad(Number(d.plateCode) || 0, 2);
    if (!V.isValidPlateCode(code)) fail('İl plaka kodu 01–81');
    if (d.vkn && !V.isValidVkn(d.vkn)) fail('Bayi vergi no hatalı');
    var share = Number(d.share);
    if (!(share >= 0 && share <= 100)) fail('Komisyon payı %0–100');
    var x = d.id ? dealer(s, d.id) : null;
    if (!x) {
      var n = s.dealers.length + 1;
      while (dealer(s, 'd' + n)) n++;
      x = { id: 'd' + n };
      s.dealers.push(x);
      s.users.push({ id: 'u' + x.id, name: 'Plasiyer — ' + String(d.name).trim(), role: 'plasiyer', dealerId: x.id });
    }
    x.name = String(d.name).trim(); x.plateCode = code; x.vkn = d.vkn || ''; x.share = share;
    x.active = d.active !== false;
    addLog(s, u, 'Bayi kaydetti', x.name, nowIso);
    return x;
  }

  function load() {
    try {
      var raw = root.localStorage && root.localStorage.getItem(STORAGE_KEY);
      var st = raw && JSON.parse(raw);
      if (st && st.version === 3) return st;
    } catch (e) { /* bozuk veri → yeni demo */ }
    return null;
  }
  function save(st) { root.localStorage.setItem(STORAGE_KEY, JSON.stringify(st)); }
  function reset() { root.localStorage.removeItem(STORAGE_KEY); }

  var api = {
    STATUS: STATUS, CHECK_FIELDS: CHECK_FIELDS, PLATE_LATE_DAYS: PLATE_LATE_DAYS,
    newState: newState, user: user, dealer: dealer, sale: sale, policy: policy, salePolicies: salePolicies,
    sbmBasamak: sbmBasamak, quote: quote, duplicateFor: duplicateFor, checkSale: checkSale, issueSale: issueSale, completeIssue: completeIssue, sendPayLinks: sendPayLinks, linkGroups: linkGroups, parseLink: parseLink, payMessage: payMessage,
    payMode: payMode, setPayMode: setPayMode, rejectIssue: rejectIssue, pendingIssues: pendingIssues, DECLINE_CARD: DECLINE_CARD, saleTotal: saleTotal, dealerEarning: dealerEarning, saleEarning: saleEarning,
    registerPlate: registerPlate, resolveCorrection: resolveCorrection, cancelPolicy: cancelPolicy,
    visibleSales: visibleSales, daysWaiting: daysWaiting, report: report,
    updateInsurer: updateInsurer, updateDealer: updateDealer,
    getPath: getPath, load: load, save: save, reset: reset
  };
  if (node) module.exports = api;
  else root.Store = api;
})(this);
