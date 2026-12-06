/* Doğrulamalar (DEMO). Tarayıcıda window.Validation, Node'da require(). */
(function (root) {
  'use strict';

  function digits(s) { return String(s || '').replace(/\D/g, ''); }

  /* T.C. kimlik numarası algoritma kontrolü (numaranın gerçekten var olduğunu kanıtlamaz). */
  function isValidTckn(v) {
    var s = String(v || '').trim();
    if (!/^[1-9][0-9]{10}$/.test(s)) return false;
    var d = s.split('').map(Number);
    var odd = d[0] + d[2] + d[4] + d[6] + d[8];
    var even = d[1] + d[3] + d[5] + d[7];
    if (((odd * 7 - even) % 10 + 10) % 10 !== d[9]) return false;
    var sum10 = 0;
    for (var i = 0; i < 10; i++) sum10 += d[i];
    return sum10 % 10 === d[10];
  }

  function makeTckn(nine) {
    var d = String(nine).split('').map(Number);
    var odd = d[0] + d[2] + d[4] + d[6] + d[8];
    var even = d[1] + d[3] + d[5] + d[7];
    d.push(((odd * 7 - even) % 10 + 10) % 10);
    d.push(d.reduce(function (a, b) { return a + b; }, 0) % 10);
    return d.join('');
  }

  /* Vergi kimlik numarası (10 hane) kontrol basamağı. */
  function vknCheckDigit(nine) {
    var d = String(nine).split('').map(Number);
    var sum = 0;
    for (var i = 0; i < 9; i++) {
      var tmp = (d[i] + 9 - i) % 10;
      var v = (tmp * Math.pow(2, 9 - i)) % 9;
      if (tmp !== 0 && v === 0) v = 9;
      sum += v;
    }
    return (10 - (sum % 10)) % 10;
  }

  function isValidVkn(v) {
    var s = String(v || '').trim();
    if (!/^\d{10}$/.test(s)) return false;
    return vknCheckDigit(s.slice(0, 9)) === Number(s[9]);
  }

  function makeVkn(nine) { return String(nine) + vknCheckDigit(nine); }

  /* 11 hane → bireysel (TCKN), 10 hane → kurumsal (VKN). */
  function insuredTypeOf(idNo) {
    var s = digits(idNo);
    if (s.length === 11) return 'bireysel';
    if (s.length === 10) return 'kurumsal';
    return '';
  }

  function normalizePlate(v) { return String(v || '').toUpperCase().replace(/\s+/g, ''); }

  function isValidPlate(v) {
    var m = /^(\d{2})([A-Z]{1,3})(\d{2,4})$/.exec(normalizePlate(v));
    if (!m) return false;
    var il = Number(m[1]);
    return il >= 1 && il <= 81;
  }

  function formatPlate(v) {
    var m = /^(\d{2})([A-Z]{1,3})(\d{2,4})$/.exec(normalizePlate(v));
    return m ? m[1] + ' ' + m[2] + ' ' + m[3] : String(v || '').trim();
  }

  function isValidPlateCode(v) {
    var s = String(v || '').trim();
    return /^\d{2}$/.test(s) && Number(s) >= 1 && Number(s) <= 81;
  }

  /* 10 haneli Türkiye numarası; başında 0 veya +90 olabilir. */
  function normalizePhone(v) {
    var s = digits(v);
    if (s.indexOf('90') === 0 && s.length === 12) s = s.slice(2);
    if (s.indexOf('0') === 0 && s.length === 11) s = s.slice(1);
    return s;
  }

  function isValidPhone(v) { return /^[2-5]\d{9}$/.test(normalizePhone(v)); }

  /* Şasi (VIN): 17 karakter, I/O/Q içermez. */
  function normalizeVin(v) { return String(v || '').toUpperCase().replace(/\s+/g, ''); }
  function isValidVin(v) { return /^[A-HJ-NPR-Z0-9]{17}$/.test(normalizeVin(v)); }

  /* Motor no: üreticiye göre değişir; 5–20 harf/rakam, tire serbest. */
  function normalizeEngineNo(v) { return String(v || '').toUpperCase().replace(/\s+/g, ''); }
  function isValidEngineNo(v) { return /^[A-Z0-9][A-Z0-9\-]{4,19}$/.test(normalizeEngineNo(v)); }

  /*
   * Poliçe kesim formunu doğrular. Hataları alan adına göre döndürür ({} = geçerli).
   * f: { insured:{idNo,name,phone}, vehicle:{vin,engineNo,brand,model,year,cc,usage,value,plateCode}, products:[] }
   */
  function validateSale(f, today) {
    var e = {};
    var ins = f.insured || {};
    var v = f.vehicle || {};
    var type = insuredTypeOf(ins.idNo);

    if (type === 'bireysel' && !isValidTckn(digits(ins.idNo))) e['insured.idNo'] = 'T.C. kimlik no hatalı';
    else if (type === 'kurumsal' && !isValidVkn(digits(ins.idNo))) e['insured.idNo'] = 'Vergi no hatalı';
    else if (!type) e['insured.idNo'] = 'T.C. kimlik no (11 hane) veya vergi no (10 hane) girin';
    if (!ins.name || String(ins.name).trim().length < 3) e['insured.name'] = type === 'kurumsal' ? 'Şirket unvanını girin' : 'Ad soyad girin';
    if (!isValidPhone(ins.phone)) e['insured.phone'] = 'Telefon 10 hane olmalı (ör. 0532 111 22 33)';

    if (!isValidVin(v.vin)) e['vehicle.vin'] = 'Şasi no 17 karakter olmalı (I, O, Q olmaz)';
    if (!isValidEngineNo(v.engineNo)) e['vehicle.engineNo'] = 'Motor no girin';
    if (!v.brand || !String(v.brand).trim()) e['vehicle.brand'] = 'Marka girin';
    if (!v.model || !String(v.model).trim()) e['vehicle.model'] = 'Model girin';
    var y = Number(v.year), now = Number(today.slice(0, 4));
    if (!(y >= now - 2 && y <= now + 1)) e['vehicle.year'] = 'Sıfır araç için model yılı ' + (now - 2) + '–' + (now + 1) + ' olmalı';
    var cc = Number(v.cc);
    if (!(cc > 0 && cc <= 3000)) e['vehicle.cc'] = 'Silindir hacmini girin (cc)';
    if (v.usage !== 'hususi' && v.usage !== 'ticari') e['vehicle.usage'] = 'Kullanım tarzını seçin';
    if (!isValidPlateCode(v.plateCode)) e['vehicle.plateCode'] = 'İl plaka kodu 01–81';

    var products = f.products || [];
    if (!products.length) e.products = 'En az bir sigorta seçin';
    if (products.indexOf('kasko') >= 0 && !(Number(v.value) > 0)) e['vehicle.value'] = 'Kasko için fatura bedeli gerekli';
    return e;
  }

  var api = {
    digits: digits,
    isValidTckn: isValidTckn, makeTckn: makeTckn,
    isValidVkn: isValidVkn, makeVkn: makeVkn,
    insuredTypeOf: insuredTypeOf,
    isValidPlate: isValidPlate, normalizePlate: normalizePlate, formatPlate: formatPlate,
    isValidPlateCode: isValidPlateCode,
    isValidPhone: isValidPhone, normalizePhone: normalizePhone,
    isValidVin: isValidVin, normalizeVin: normalizeVin,
    isValidEngineNo: isValidEngineNo, normalizeEngineNo: normalizeEngineNo,
    validateSale: validateSale
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Validation = api;
})(this);
