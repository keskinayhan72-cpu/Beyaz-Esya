/*
 * Prim hesabı (DEMO). Saf fonksiyonlar: tarayıcıda window.Pricing, Node'da require().
 * Tarife değerleri ÖRNEKTİR; gerçek bir sigorta şirketinin tarifesi değildir.
 * Sıfır araçta hasarsızlık basamağı beyan edilmez; sistemden (SBM) gelir ve buraya parametre olarak verilir.
 */
(function (root) {
  'use strict';

  var PRODUCTS = { trafik: 'Zorunlu Trafik', kasko: 'Kasko', ferdi: 'Ferdi Kaza' };
  var PRODUCT_ORDER = ['trafik', 'kasko', 'ferdi'];
  var USAGE = { hususi: 'Hususi', ticari: 'Ticari' };

  var CC_BANDS = [
    { id: 'b50', label: '0–50 cc', max: 50 },
    { id: 'b125', label: '51–125 cc', max: 125 },
    { id: 'b250', label: '126–250 cc', max: 250 },
    { id: 'b600', label: '251–600 cc', max: 600 },
    { id: 'b600p', label: '600 cc üzeri', max: Infinity }
  ];

  function defaultTariff() {
    return {
      bsmvRate: 5,
      trafik: {
        base: { b50: 1450, b125: 2350, b250: 3100, b600: 4300, b600p: 5900 },
        basamak: { 0: 1.35, 1: 1.2, 2: 1.1, 3: 1.05, 4: 1.0, 5: 0.9, 6: 0.8, 7: 0.65 },
        usage: { hususi: 1.0, ticari: 1.3 }
      },
      kasko: {
        rate: { b50: 2.2, b125: 2.6, b250: 2.9, b600: 3.2, b600p: 3.6 }, // fatura bedelinin %'si
        usage: { hususi: 1.0, ticari: 1.25 },
        minPremium: 1500
      },
      ferdi: { teminat: 250000, perPerson: 950 },
      insurers: [
        { id: 'A', name: 'Demo Sigorta A', active: true, mult: { trafik: 1.0, kasko: 1.0, ferdi: 1.0 }, commission: { trafik: 8, kasko: 15, ferdi: 20 } },
        { id: 'B', name: 'Demo Sigorta B', active: true, mult: { trafik: 0.96, kasko: 1.08, ferdi: 0.92 }, commission: { trafik: 7, kasko: 17, ferdi: 22 } },
        { id: 'C', name: 'Demo Sigorta C', active: true, mult: { trafik: 1.04, kasko: 0.93, ferdi: 1.05 }, commission: { trafik: 9, kasko: 14, ferdi: 18 } }
      ]
    };
  }

  function round2(x) { return Math.round((x + Number.EPSILON) * 100) / 100; }

  function ccBand(cc) {
    var n = Number(cc);
    if (!isFinite(n) || n <= 0) throw new Error('Silindir hacmi geçersiz');
    for (var i = 0; i < CC_BANDS.length; i++) if (n <= CC_BANDS[i].max) return CC_BANDS[i].id;
    return 'b600p';
  }

  function bandLabel(id) {
    for (var i = 0; i < CC_BANDS.length; i++) if (CC_BANDS[i].id === id) return CC_BANDS[i].label;
    return id;
  }

  /* Şirketten bağımsız baz net prim. Uygun değilse { error }. */
  function basePremium(t, product, input) {
    var v = input.vehicle;
    var band = ccBand(v.cc);
    var usage = v.usage === 'ticari' ? 'ticari' : 'hususi';
    if (product === 'trafik') {
      var k = t.trafik.basamak[String(input.basamak)];
      if (k === undefined) return { error: 'Hasarsızlık basamağı bulunamadı' };
      return { net: t.trafik.base[band] * k * t.trafik.usage[usage] };
    }
    if (product === 'kasko') {
      var value = Number(v.value);
      if (!(value > 0)) return { error: 'Kasko için fatura bedeli gerekli' };
      return { net: Math.max(value * t.kasko.rate[band] / 100 * t.kasko.usage[usage], t.kasko.minPremium) };
    }
    if (product === 'ferdi') {
      var kisi = Number(input.ferdiKisi) === 2 ? 2 : 1;
      return { net: t.ferdi.perPerson * kisi };
    }
    return { error: 'Bilinmeyen ürün' };
  }

  /*
   * input: { vehicle:{cc,value,usage}, basamak, ferdiKisi, products:[...] }
   * Dönüş: { trafik: { offers:[...] } | { error }, ... } — teklifler brüt prime göre artan sıralı.
   */
  function calcOffers(t, input) {
    var out = {};
    PRODUCT_ORDER.forEach(function (product) {
      if (input.products.indexOf(product) < 0) return;
      var b = basePremium(t, product, input);
      if (b.error) { out[product] = { error: b.error }; return; }
      var offers = t.insurers.filter(function (i) { return i.active; }).map(function (ins) {
        var net = round2(b.net * ins.mult[product]);
        var tax = round2(net * t.bsmvRate / 100);
        return {
          product: product, insurerId: ins.id, insurerName: ins.name,
          net: net, tax: tax, gross: round2(net + tax),
          commissionRate: ins.commission[product],
          commission: round2(net * ins.commission[product] / 100)
        };
      }).sort(function (a, c) { return a.gross - c.gross; });
      out[product] = offers.length ? { offers: offers } : { error: 'Aktif sigorta şirketi yok' };
    });
    return out;
  }

  function addDays(iso, n) {
    var d = new Date(iso + 'T00:00:00Z');
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  }

  function addYears(iso, n) {
    var d = new Date(iso + 'T00:00:00Z');
    d.setUTCFullYear(d.getUTCFullYear() + n);
    return d.toISOString().slice(0, 10);
  }

  function daysBetween(a, b) {
    return Math.round((new Date(b + 'T00:00:00Z') - new Date(a + 'T00:00:00Z')) / 86400000);
  }

  /* Gün esaslı iptal iadesi (brüt prim üzerinden). */
  function cancelRefund(policy, cancelDate) {
    var total = daysBetween(policy.start, policy.end);
    var used = Math.min(Math.max(daysBetween(policy.start, cancelDate), 0), total);
    var remaining = total - used;
    return {
      totalDays: total, usedDays: used,
      refund: round2(policy.gross * remaining / total),
      commissionReturn: round2(policy.commission * remaining / total)
    };
  }

  var api = {
    PRODUCTS: PRODUCTS, PRODUCT_ORDER: PRODUCT_ORDER, USAGE: USAGE, CC_BANDS: CC_BANDS,
    defaultTariff: defaultTariff, ccBand: ccBand, bandLabel: bandLabel,
    basePremium: basePremium, calcOffers: calcOffers, cancelRefund: cancelRefund,
    addDays: addDays, addYears: addYears, daysBetween: daysBetween, round2: round2
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Pricing = api;
})(this);
