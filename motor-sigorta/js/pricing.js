/*
 * Motosiklet sigortası — prim hesaplama çekirdeği (DEMO).
 * Saf fonksiyonlar: tarayıcıda window.Pricing, Node'da require() ile kullanılır.
 * Tarife değerleri ÖRNEKTİR; gerçek bir sigorta şirketinin tarifesi değildir.
 */
(function (root) {
  'use strict';

  var PRODUCTS = {
    trafik: 'Zorunlu Trafik',
    kasko: 'Motosiklet Kasko',
    ferdi: 'Ferdi Kaza (Sürücü/Yolcu)'
  };

  var CC_BANDS = [
    { id: 'b50', label: '0–50 cc (moped)', max: 50 },
    { id: 'b125', label: '51–125 cc', max: 125 },
    { id: 'b250', label: '126–250 cc', max: 250 },
    { id: 'b600', label: '251–600 cc', max: 600 },
    { id: 'b600p', label: '600 cc üzeri', max: Infinity }
  ];

  function defaultTariff() {
    return {
      version: 1,
      bsmvRate: 5, // %; net prime eklenen vergi (demo sadeleştirmesi)
      trafik: {
        base: { b50: 1450, b125: 2350, b250: 3100, b600: 4300, b600p: 5900 },
        // Hasarsızlık basamağı katsayıları: 4 = başlangıç
        basamak: { 0: 1.35, 1: 1.2, 2: 1.1, 3: 1.05, 4: 1.0, 5: 0.9, 6: 0.8, 7: 0.65 }
      },
      kasko: {
        rate: { b50: 2.2, b125: 2.6, b250: 2.9, b600: 3.2, b600p: 3.6 }, // araç bedelinin %'si
        driverAge: [
          { maxAge: 24, factor: 1.3 },
          { maxAge: 29, factor: 1.1 },
          { maxAge: 200, factor: 1.0 }
        ],
        vehicleAge: [
          { maxAge: 2, factor: 1.0 },
          { maxAge: 5, factor: 1.1 },
          { maxAge: 200, factor: 1.25 }
        ],
        muafiyetFactor: 0.9, // %2 muafiyet seçilirse
        minPremium: 1500,
        maxVehicleAge: 15
      },
      ferdi: {
        // kişi başı net prim, teminat tutarına göre
        perPerson: { 100000: 450, 250000: 950, 500000: 1700 }
      },
      insurers: [
        {
          id: 'A', name: 'Demo Sigorta A', active: true,
          mult: { trafik: 1.0, kasko: 1.0, ferdi: 1.0 },
          commission: { trafik: 8, kasko: 15, ferdi: 20 }
        },
        {
          id: 'B', name: 'Demo Sigorta B', active: true,
          mult: { trafik: 0.96, kasko: 1.08, ferdi: 0.92 },
          commission: { trafik: 7, kasko: 17, ferdi: 22 }
        },
        {
          id: 'C', name: 'Demo Sigorta C', active: true,
          mult: { trafik: 1.04, kasko: 0.93, ferdi: 1.05 },
          commission: { trafik: 9, kasko: 14, ferdi: 18 }
        }
      ]
    };
  }

  function round2(x) {
    return Math.round((x + Number.EPSILON) * 100) / 100;
  }

  function ccBand(cc) {
    var n = Number(cc);
    if (!isFinite(n) || n <= 0) throw new Error('Silindir hacmi geçersiz');
    for (var i = 0; i < CC_BANDS.length; i++) {
      if (n <= CC_BANDS[i].max) return CC_BANDS[i].id;
    }
    return CC_BANDS[CC_BANDS.length - 1].id;
  }

  function bandLabel(id) {
    for (var i = 0; i < CC_BANDS.length; i++) if (CC_BANDS[i].id === id) return CC_BANDS[i].label;
    return id;
  }

  function ageOn(birthDate, onDate) {
    var b = new Date(birthDate + 'T00:00:00');
    var d = new Date(onDate + 'T00:00:00');
    var age = d.getFullYear() - b.getFullYear();
    var m = d.getMonth() - b.getMonth();
    if (m < 0 || (m === 0 && d.getDate() < b.getDate())) age--;
    return age;
  }

  function pickFactor(table, value) {
    for (var i = 0; i < table.length; i++) if (value <= table[i].maxAge) return table[i].factor;
    return table[table.length - 1].factor;
  }

  /*
   * Ürün için sigorta şirketinden bağımsız "baz" net primi ve açıklama satırlarını döndürür.
   * Uygun değilse { error } döner.
   */
  function basePremium(tariff, product, input) {
    var band = ccBand(input.vehicle.cc);
    var lines = [];
    var startDate = input.startDate;

    if (product === 'trafik') {
      var base = tariff.trafik.base[band];
      var bas = String(input.options.trafik.basamak);
      var k = tariff.trafik.basamak[bas];
      if (k === undefined) return { error: 'Basamak geçersiz' };
      lines.push('Taban prim (' + bandLabel(band) + '): ' + base.toFixed(2) + ' TL');
      lines.push('Basamak ' + bas + ' katsayısı: ×' + k);
      return { net: base * k, lines: lines };
    }

    if (product === 'kasko') {
      var value = Number(input.vehicle.value);
      if (!(value > 0)) return { error: 'Kasko için araç bedeli gerekli' };
      var vAge = Number(startDate.slice(0, 4)) - Number(input.vehicle.year);
      if (vAge < 0) vAge = 0;
      if (vAge > tariff.kasko.maxVehicleAge) {
        return { error: 'Araç yaşı ' + vAge + ' — kasko için üst sınır ' + tariff.kasko.maxVehicleAge };
      }
      var dAge = ageOn(input.customer.birthDate, startDate);
      var rate = tariff.kasko.rate[band];
      var fd = pickFactor(tariff.kasko.driverAge, dAge);
      var fv = pickFactor(tariff.kasko.vehicleAge, vAge);
      var net = value * rate / 100 * fd * fv;
      lines.push('Araç bedeli × %' + rate + ' (' + bandLabel(band) + ')');
      lines.push('Sürücü yaşı ' + dAge + ': ×' + fd);
      lines.push('Araç yaşı ' + vAge + ': ×' + fv);
      if (input.options.kasko.muafiyet) {
        net *= tariff.kasko.muafiyetFactor;
        lines.push('%2 muafiyet indirimi: ×' + tariff.kasko.muafiyetFactor);
      }
      if (net < tariff.kasko.minPremium) {
        lines.push('Asgari prim uygulandı: ' + tariff.kasko.minPremium.toFixed(2) + ' TL');
        net = tariff.kasko.minPremium;
      }
      return { net: net, lines: lines };
    }

    if (product === 'ferdi') {
      var teminat = String(input.options.ferdi.teminat);
      var per = tariff.ferdi.perPerson[teminat];
      if (per === undefined) return { error: 'Ferdi kaza teminatı geçersiz' };
      var kisi = Number(input.options.ferdi.kisi) || 1;
      lines.push('Kişi başı ' + per.toFixed(2) + ' TL × ' + kisi + ' kişi');
      return { net: per * kisi, lines: lines };
    }

    return { error: 'Bilinmeyen ürün: ' + product };
  }

  /*
   * input: { customer:{birthDate}, vehicle:{cc, year, value}, startDate:'YYYY-MM-DD',
   *          products:['trafik',...], options:{trafik:{basamak}, kasko:{muafiyet}, ferdi:{teminat,kisi}} }
   * Dönüş: [{ product, insurerId, insurerName, net, tax, gross, commissionRate, commission, lines }]
   *        veya ürün uygun değilse [{ product, error }]. Her ürün içinde brüt prime göre artan sıralı.
   */
  function calcOffers(tariff, input) {
    var out = [];
    input.products.forEach(function (product) {
      var b = basePremium(tariff, product, input);
      if (b.error) {
        out.push({ product: product, error: b.error });
        return;
      }
      var offers = tariff.insurers
        .filter(function (ins) { return ins.active; })
        .map(function (ins) {
          var m = ins.mult[product];
          var net = round2(b.net * m);
          var tax = round2(net * tariff.bsmvRate / 100);
          var cr = ins.commission[product];
          return {
            product: product,
            insurerId: ins.id,
            insurerName: ins.name,
            net: net,
            tax: tax,
            gross: round2(net + tax),
            commissionRate: cr,
            commission: round2(net * cr / 100),
            lines: b.lines.concat(['Şirket katsayısı: ×' + m, 'BSMV %' + tariff.bsmvRate])
          };
        })
        .sort(function (x, y) { return x.gross - y.gross; });
      out = out.concat(offers);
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
    var used = daysBetween(policy.start, cancelDate);
    if (used < 0) used = 0; // başlamadan iptal → tam iade
    if (used > total) used = total;
    var remaining = total - used;
    return {
      totalDays: total,
      usedDays: used,
      remainingDays: remaining,
      refund: round2(policy.gross * remaining / total),
      commissionReturn: round2(policy.commission * remaining / total)
    };
  }

  var api = {
    PRODUCTS: PRODUCTS,
    CC_BANDS: CC_BANDS,
    defaultTariff: defaultTariff,
    ccBand: ccBand,
    bandLabel: bandLabel,
    ageOn: ageOn,
    basePremium: basePremium,
    calcOffers: calcOffers,
    cancelRefund: cancelRefund,
    addDays: addDays,
    addYears: addYears,
    daysBetween: daysBetween,
    round2: round2
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Pricing = api;
})(this);
