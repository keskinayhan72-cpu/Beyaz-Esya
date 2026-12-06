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

  /* Ruhsat belge seri: 1–3 harf + 4–8 rakam (ör. "GA 123456"). */
  function formatDocSerial(v) {
    var t = String(v || '').toLocaleUpperCase('tr').replace(/[^A-ZÇĞİÖŞÜ0-9]/g, '');
    var m = /^([A-ZÇĞİÖŞÜ]{1,3})(\d{4,8})$/.exec(t);
    return m ? m[1] + ' ' + m[2] : t;
  }
  function isValidDocSerial(v) { return /^[A-ZÇĞİÖŞÜ]{1,3} \d{4,8}$/.test(formatDocSerial(v)); }

  /* Doğum tarihi: GG.AA.YYYY veya YYYY-AA-GG → YYYY-AA-GG ('' = geçersiz). */
  function parseBirthDate(v) {
    var t = String(v || '').trim(), m;
    if ((m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(t))) t = [m[1], m[2], m[3]];
    else if ((m = /^(\d{1,2})[.\/\- ](\d{1,2})[.\/\- ](\d{4})$/.exec(t))) t = [m[3], m[2], m[1]];
    else return '';
    var y = Number(t[0]), mo = Number(t[1]), d = Number(t[2]);
    var dt = new Date(Date.UTC(y, mo - 1, d));
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return '';
    return y + '-' + (mo < 10 ? '0' : '') + mo + '-' + (d < 10 ? '0' : '') + d;
  }
  function ageOn(birth, today) {
    var b = parseBirthDate(birth); if (!b) return -1;
    var a = Number(today.slice(0, 4)) - Number(b.slice(0, 4));
    if (today.slice(5) < b.slice(5)) a--;
    return a;
  }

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
    if (type !== 'kurumsal' && ins.birthDate && String(ins.birthDate).trim()) {
      var age = ageOn(ins.birthDate, today);
      if (age < 0) e['insured.birthDate'] = 'Tarih hatalı (ör. 14.03.1990)';
      else if (age < 16 || age > 100) e['insured.birthDate'] = 'Doğum tarihini kontrol edin (yaş ' + age + ')';
    }
    if (v.docSerial && String(v.docSerial).trim() && !isValidDocSerial(v.docSerial)) e['vehicle.docSerial'] = 'Belge seri hatalı (ör. GA 123456)';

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

  /* ---------- Kart (demo ödeme) ---------- */
  function luhn(n) {
    var sum = 0, dbl = false;
    for (var i = n.length - 1; i >= 0; i--) {
      var d = Number(n[i]);
      if (dbl) { d *= 2; if (d > 9) d -= 9; }
      sum += d; dbl = !dbl;
    }
    return sum % 10 === 0;
  }
  function isValidCardNo(v) { var n = digits(v); return n.length >= 15 && n.length <= 19 && luhn(n); }
  function cardBrand(v) {
    var n = digits(v);
    if (/^9792/.test(n)) return 'Troy';
    if (/^4/.test(n)) return 'Visa';
    if (/^(5[1-5]|2[2-7])/.test(n)) return 'Mastercard';
    if (/^3[47]/.test(n)) return 'Amex';
    return 'Kart';
  }
  function formatCardNo(v) { return digits(v).slice(0, 19).replace(/(\d{4})(?=\d)/g, '$1 '); }
  /* "AA/YY" biçiminde; bu ay dahil geçerli. */
  function isValidExpiry(v, today) {
    var m = /^(\d{2})\s*\/?\s*(\d{2})$/.exec(String(v || '').trim());
    if (!m) return false;
    var mm = Number(m[1]), yy = 2000 + Number(m[2]);
    if (mm < 1 || mm > 12) return false;
    var ty = Number(today.slice(0, 4)), tm = Number(today.slice(5, 7));
    return (yy > ty || (yy === ty && mm >= tm)) && yy <= ty + 20;
  }
  function validateCard(c, today) {
    var e = {};
    c = c || {};
    if (!c.holder || String(c.holder).trim().length < 3) e.holder = 'Kart üzerindeki adı girin';
    if (!isValidCardNo(c.number)) e.number = 'Kart numarası hatalı';
    if (!isValidExpiry(c.exp, today)) e.exp = 'Son kullanma tarihi hatalı (AA/YY)';
    var cvvLen = cardBrand(c.number) === 'Amex' ? 4 : 3;
    if (digits(c.cvv).length !== cvvLen || String(c.cvv).trim().length !== cvvLen) e.cvv = 'CVV ' + cvvLen + ' haneli olmalı';
    return e;
  }

  var api = {
    digits: digits,
    isValidCardNo: isValidCardNo, cardBrand: cardBrand, formatCardNo: formatCardNo,
    isValidExpiry: isValidExpiry, validateCard: validateCard,
    isValidTckn: isValidTckn, makeTckn: makeTckn,
    isValidVkn: isValidVkn, makeVkn: makeVkn,
    insuredTypeOf: insuredTypeOf,
    isValidPlate: isValidPlate, normalizePlate: normalizePlate, formatPlate: formatPlate,
    isValidPlateCode: isValidPlateCode,
    isValidPhone: isValidPhone, normalizePhone: normalizePhone,
    isValidVin: isValidVin, normalizeVin: normalizeVin,
    isValidEngineNo: isValidEngineNo, normalizeEngineNo: normalizeEngineNo,
    formatDocSerial: formatDocSerial, isValidDocSerial: isValidDocSerial,
    parseBirthDate: parseBirthDate, ageOn: ageOn,
    validateSale: validateSale
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Validation = api;
})(this);
