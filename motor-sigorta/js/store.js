/*
 * İş kuralları ve veri deposu (DEMO).
 * Durum tek bir JS nesnesidir; tarayıcıda localStorage'a yazılır, testlerde bellekte kalır.
 */
(function (root) {
  'use strict';

  var P = (typeof module !== 'undefined' && module.exports) ? require('./pricing.js') : root.Pricing;
  var V = (typeof module !== 'undefined' && module.exports) ? require('./validation.js') : root.Validation;

  var STORAGE_KEY = 'motor-sigorta-demo-v1';
  var QUOTE_VALID_DAYS = 15;
  var POLICY_PREFIX = { trafik: 'TRF', kasko: 'KSK', ferdi: 'FKZ' };

  function clone(x) { return JSON.parse(JSON.stringify(x)); }

  function fail(msg) { throw new Error(msg); }

  function newState() {
    return {
      version: 1,
      seq: { quote: 0, policy: 0 },
      dealers: [
        { id: 'd1', name: 'Hız Motor (Demo)', city: 'İstanbul', share: 40, directIssue: false, active: true },
        { id: 'd2', name: 'Yol Motosiklet (Demo)', city: 'İzmir', share: 35, directIssue: true, active: true },
        { id: 'd3', name: 'Rüzgar Moto (Demo)', city: 'Ankara', share: 40, directIssue: false, active: true }
      ],
      users: [
        { id: 'u1', name: 'Acente Yöneticisi', role: 'acente', dealerId: null },
        { id: 'u2', name: 'Hız Motor — Satış', role: 'bayi', dealerId: 'd1' },
        { id: 'u3', name: 'Yol Motosiklet — Satış', role: 'bayi', dealerId: 'd2' },
        { id: 'u4', name: 'Rüzgar Moto — Satış', role: 'bayi', dealerId: 'd3' }
      ],
      tariff: P.defaultTariff(),
      quotes: [],
      policies: [],
      log: []
    };
  }

  function byId(list, id) {
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  function user(state, id) { return byId(state.users, id); }
  function dealer(state, id) { return byId(state.dealers, id); }
  function quote(state, id) { return byId(state.quotes, id); }
  function policy(state, id) { return byId(state.policies, id); }

  function pad(n, w) { var s = String(n); while (s.length < w) s = '0' + s; return s; }

  function addLog(state, u, action, ref, at) {
    state.log.unshift({ at: at, userId: u.id, userName: u.name, action: action, ref: ref });
    if (state.log.length > 500) state.log.length = 500;
  }

  function canSeeDealer(u, dealerId) {
    return u.role === 'acente' || u.dealerId === dealerId;
  }

  function canIssue(state, u, q) {
    if (u.role === 'acente') return true;
    var d = dealer(state, q.dealerId);
    return !!(d && d.directIssue && u.dealerId === q.dealerId);
  }

  /* Teklifin güncel durumu: teklif | talep | reddedildi | police | suresi_doldu */
  function quoteStatus(q, today) {
    if (q.status === 'police') return 'police';
    if (q.validUntil < today) return 'suresi_doldu';
    return q.status;
  }

  var STATUS_LABELS = {
    teklif: 'Teklif',
    talep: 'Poliçe talebi',
    reddedildi: 'Talep reddedildi',
    police: 'Poliçeleşti',
    suresi_doldu: 'Süresi doldu',
    aktif: 'Yürürlükte',
    iptal: 'İptal'
  };

  function visibleQuotes(state, u) {
    return state.quotes.filter(function (q) { return canSeeDealer(u, q.dealerId); });
  }

  function visiblePolicies(state, u) {
    return state.policies.filter(function (p) { return canSeeDealer(u, p.dealerId); });
  }

  function normalizeForm(form) {
    var f = clone(form);
    f.customer.phone = V.normalizePhone(f.customer.phone);
    f.customer.name = f.customer.name.trim().replace(/\s+/g, ' ');
    f.vehicle.vin = String(f.vehicle.vin || '').toUpperCase().trim();
    f.vehicle.plate = f.vehicle.newRegistration ? '' : V.formatPlate(f.vehicle.plate);
    f.vehicle.cc = Number(f.vehicle.cc);
    f.vehicle.year = Number(f.vehicle.year);
    f.vehicle.value = Number(f.vehicle.value) || 0;
    return f;
  }

  /* Varsayılan seçim: her ürün için en ucuz teklif. */
  function cheapestSelection(offers) {
    var sel = {};
    offers.forEach(function (o) {
      if (o.error) return;
      if (!sel[o.product]) sel[o.product] = o.insurerId; // offers zaten artan sıralı
    });
    return sel;
  }

  function createQuote(state, form, userId, today, nowIso) {
    var u = user(state, userId) || fail('Kullanıcı bulunamadı');
    var dealerId = u.role === 'bayi' ? u.dealerId : form.dealerId;
    var d = dealer(state, dealerId) || fail('Bayi seçin');
    if (!d.active) fail('Bayi pasif durumda');
    var errors = V.validateQuoteForm(form, today);
    if (Object.keys(errors).length) {
      var err = new Error('Formda hatalar var');
      err.fields = errors;
      throw err;
    }
    var f = normalizeForm(form);
    var offers = P.calcOffers(state.tariff, f);
    state.seq.quote += 1;
    var q = {
      id: 'q' + state.seq.quote,
      no: 'T-' + today.slice(0, 4) + '-' + pad(state.seq.quote, 5),
      dealerId: d.id,
      createdBy: u.id,
      createdAt: nowIso,
      validUntil: P.addDays(today, QUOTE_VALID_DAYS),
      status: 'teklif',
      customer: f.customer,
      vehicle: f.vehicle,
      startDate: f.startDate,
      products: f.products,
      options: f.options,
      offers: offers,
      selected: cheapestSelection(offers),
      note: '',
      policyIds: []
    };
    state.quotes.unshift(q);
    addLog(state, u, 'Teklif oluşturdu', q.no, nowIso);
    return q;
  }

  /* Süresi dolmuş teklifi güncel tarifeyle yeniden hesaplar (aynı müşteri/araç). */
  function recalcQuote(state, quoteId, userId, today, nowIso) {
    var u = user(state, userId) || fail('Kullanıcı bulunamadı');
    var q = quote(state, quoteId) || fail('Teklif bulunamadı');
    if (!canSeeDealer(u, q.dealerId)) fail('Bu teklife erişim yetkiniz yok');
    if (q.status === 'police') fail('Poliçeleşmiş teklif yeniden hesaplanamaz');
    if (q.startDate < today) q.startDate = today;
    q.offers = P.calcOffers(state.tariff, q);
    q.selected = cheapestSelection(q.offers);
    q.validUntil = P.addDays(today, QUOTE_VALID_DAYS);
    q.status = 'teklif';
    q.note = '';
    addLog(state, u, 'Teklifi yeniden hesapladı', q.no, nowIso);
    return q;
  }

  function selectOffer(state, quoteId, product, insurerId, userId) {
    var u = user(state, userId) || fail('Kullanıcı bulunamadı');
    var q = quote(state, quoteId) || fail('Teklif bulunamadı');
    if (!canSeeDealer(u, q.dealerId)) fail('Bu teklife erişim yetkiniz yok');
    if (q.status === 'police') fail('Poliçeleşmiş teklif değiştirilemez');
    if (insurerId === null) {
      delete q.selected[product];
      return q;
    }
    var ok = q.offers.some(function (o) { return o.product === product && o.insurerId === insurerId && !o.error; });
    if (!ok) fail('Geçersiz teklif seçimi');
    q.selected[product] = insurerId;
    return q;
  }

  function selectedOffers(q) {
    return q.offers.filter(function (o) { return !o.error && q.selected[o.product] === o.insurerId; });
  }

  function assertIssuable(q, today) {
    var st = quoteStatus(q, today);
    if (st === 'police') fail('Bu teklif zaten poliçeleşmiş');
    if (st === 'suresi_doldu') fail('Teklifin süresi dolmuş; önce yeniden hesaplayın');
    if (!selectedOffers(q).length) fail('Poliçeleştirilecek en az bir teklif seçin');
  }

  function requestIssue(state, quoteId, userId, today, nowIso) {
    var u = user(state, userId) || fail('Kullanıcı bulunamadı');
    var q = quote(state, quoteId) || fail('Teklif bulunamadı');
    if (!canSeeDealer(u, q.dealerId)) fail('Bu teklife erişim yetkiniz yok');
    assertIssuable(q, today);
    q.status = 'talep';
    q.note = '';
    q.requestedAt = nowIso;
    addLog(state, u, 'Poliçe talebi gönderdi', q.no, nowIso);
    return q;
  }

  function rejectRequest(state, quoteId, userId, reason, nowIso) {
    var u = user(state, userId) || fail('Kullanıcı bulunamadı');
    if (u.role !== 'acente') fail('Talebi yalnızca acente reddedebilir');
    var q = quote(state, quoteId) || fail('Teklif bulunamadı');
    if (q.status !== 'talep') fail('Bekleyen bir talep yok');
    if (!reason || !reason.trim()) fail('Red gerekçesi girin');
    q.status = 'reddedildi';
    q.note = reason.trim();
    addLog(state, u, 'Talebi reddetti', q.no, nowIso);
    return q;
  }

  function issueQuote(state, quoteId, userId, today, nowIso) {
    var u = user(state, userId) || fail('Kullanıcı bulunamadı');
    var q = quote(state, quoteId) || fail('Teklif bulunamadı');
    if (!canSeeDealer(u, q.dealerId)) fail('Bu teklife erişim yetkiniz yok');
    if (!canIssue(state, u, q)) fail('Poliçe kesme yetkiniz yok; acenteye talep gönderin');
    assertIssuable(q, today);
    var d = dealer(state, q.dealerId);
    var start = q.startDate < today ? today : q.startDate;
    var created = selectedOffers(q).map(function (o) {
      state.seq.policy += 1;
      var p = {
        id: 'p' + state.seq.policy,
        no: 'DEMO-' + POLICY_PREFIX[o.product] + '-' + today.slice(0, 4) + '-' + pad(state.seq.policy, 6),
        quoteId: q.id,
        quoteNo: q.no,
        dealerId: q.dealerId,
        product: o.product,
        insurerId: o.insurerId,
        insurerName: o.insurerName,
        customer: clone(q.customer),
        vehicle: clone(q.vehicle),
        options: clone(q.options[o.product] || {}),
        start: start,
        end: P.addYears(start, 1),
        net: o.net,
        tax: o.tax,
        gross: o.gross,
        commissionRate: o.commissionRate,
        commission: o.commission,
        dealerShare: d.share,
        dealerCommission: P.round2(o.commission * d.share / 100),
        status: 'aktif',
        issuedBy: u.id,
        issuedAt: nowIso
      };
      state.policies.unshift(p);
      return p;
    });
    q.status = 'police';
    q.note = '';
    q.policyIds = created.map(function (p) { return p.id; });
    addLog(state, u, 'Poliçe kesti (' + created.map(function (p) { return p.no; }).join(', ') + ')', q.no, nowIso);
    return created;
  }

  function cancelPolicy(state, policyId, userId, cancelDate, reason, nowIso) {
    var u = user(state, userId) || fail('Kullanıcı bulunamadı');
    if (u.role !== 'acente') fail('Poliçeyi yalnızca acente iptal edebilir');
    var p = policy(state, policyId) || fail('Poliçe bulunamadı');
    if (p.status === 'iptal') fail('Poliçe zaten iptal');
    if (!reason || !reason.trim()) fail('İptal gerekçesi girin');
    if (!cancelDate) fail('İptal tarihi girin');
    if (cancelDate > p.end) fail('İptal tarihi poliçe bitişinden sonra olamaz');
    var r = P.cancelRefund(p, cancelDate);
    p.status = 'iptal';
    p.cancel = {
      date: cancelDate,
      reason: reason.trim(),
      refund: r.refund,
      commissionReturn: r.commissionReturn,
      dealerCommissionReturn: P.round2(r.commissionReturn * p.dealerShare / 100),
      usedDays: r.usedDays,
      by: u.id,
      at: nowIso
    };
    addLog(state, u, 'Poliçe iptal etti', p.no, nowIso);
    return p;
  }

  /* Bayi bazında üretim özeti. from/to: 'YYYY-MM-DD' (dahil), düzenleme tarihine göre. */
  function dealerReport(state, u, from, to) {
    var rows = {};
    state.dealers.forEach(function (d) {
      if (!canSeeDealer(u, d.id)) return;
      rows[d.id] = { dealerId: d.id, dealerName: d.name, quotes: 0, policies: 0, cancelled: 0,
        gross: 0, net: 0, commission: 0, dealerCommission: 0 };
    });
    function inRange(iso) { var day = iso.slice(0, 10); return (!from || day >= from) && (!to || day <= to); }
    state.quotes.forEach(function (q) { if (rows[q.dealerId] && inRange(q.createdAt)) rows[q.dealerId].quotes++; });
    state.policies.forEach(function (p) {
      var r = rows[p.dealerId];
      if (!r || !inRange(p.issuedAt)) return;
      r.policies++;
      r.gross += p.gross;
      r.net += p.net;
      r.commission += p.commission;
      r.dealerCommission += p.dealerCommission;
      if (p.status === 'iptal') {
        r.cancelled++;
        r.gross -= p.cancel.refund;
        r.net -= P.round2(p.net * (p.cancel.refund / p.gross));
        r.commission -= p.cancel.commissionReturn;
        r.dealerCommission -= p.cancel.dealerCommissionReturn;
      }
    });
    return Object.keys(rows).map(function (k) {
      var r = rows[k];
      ['gross', 'net', 'commission', 'dealerCommission'].forEach(function (f) { r[f] = P.round2(r[f]); });
      r.conversion = r.quotes ? Math.round(r.policies / r.quotes * 100) : 0;
      return r;
    });
  }

  function updateTariff(state, userId, tariff, nowIso) {
    var u = user(state, userId) || fail('Kullanıcı bulunamadı');
    if (u.role !== 'acente') fail('Tarifeyi yalnızca acente değiştirebilir');
    state.tariff = clone(tariff);
    addLog(state, u, 'Tarifeyi güncelledi', '', nowIso);
  }

  function updateDealer(state, userId, d, nowIso) {
    var u = user(state, userId) || fail('Kullanıcı bulunamadı');
    if (u.role !== 'acente') fail('Bayi bilgilerini yalnızca acente değiştirebilir');
    if (!d.name || !d.name.trim()) fail('Bayi adı girin');
    var share = Number(d.share);
    if (!(share >= 0 && share <= 100)) fail('Komisyon payı 0–100 arası olmalı');
    var existing = dealer(state, d.id);
    if (existing) {
      existing.name = d.name.trim();
      existing.city = d.city;
      existing.share = share;
      existing.directIssue = !!d.directIssue;
      existing.active = !!d.active;
      addLog(state, u, 'Bayi güncelledi', existing.name, nowIso);
      return existing;
    }
    var n = state.dealers.length + 1;
    while (dealer(state, 'd' + n)) n++;
    var nd = { id: 'd' + n, name: d.name.trim(), city: d.city, share: share, directIssue: !!d.directIssue, active: true };
    state.dealers.push(nd);
    state.users.push({ id: 'u' + (state.users.length + 1) + '_' + nd.id, name: nd.name + ' — Satış', role: 'bayi', dealerId: nd.id });
    addLog(state, u, 'Bayi ekledi', nd.name, nowIso);
    return nd;
  }

  /* Tarayıcı kalıcılığı */
  function load() {
    try {
      var raw = root.localStorage && root.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var s = JSON.parse(raw);
        if (s && s.version === 1) return s;
      }
    } catch (e) { /* bozuk veri → yeni demo */ }
    return null;
  }

  function save(state) {
    root.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function reset() {
    root.localStorage.removeItem(STORAGE_KEY);
  }

  var api = {
    STATUS_LABELS: STATUS_LABELS,
    QUOTE_VALID_DAYS: QUOTE_VALID_DAYS,
    newState: newState,
    user: user, dealer: dealer, quote: quote, policy: policy,
    canIssue: canIssue,
    quoteStatus: quoteStatus,
    visibleQuotes: visibleQuotes,
    visiblePolicies: visiblePolicies,
    createQuote: createQuote,
    recalcQuote: recalcQuote,
    selectOffer: selectOffer,
    selectedOffers: selectedOffers,
    requestIssue: requestIssue,
    rejectRequest: rejectRequest,
    issueQuote: issueQuote,
    cancelPolicy: cancelPolicy,
    dealerReport: dealerReport,
    updateTariff: updateTariff,
    updateDealer: updateDealer,
    load: load, save: save, reset: reset
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Store = api;
})(this);
