/* Form doğrulamaları (DEMO). Tarayıcıda window.Validation, Node'da require(). */
(function (root) {
  'use strict';

  /* T.C. kimlik numarası algoritma kontrolü (numaranın gerçekten var olduğunu kanıtlamaz). */
  function isValidTckn(v) {
    var s = String(v || '').trim();
    if (!/^[1-9][0-9]{10}$/.test(s)) return false;
    var d = s.split('').map(Number);
    var odd = d[0] + d[2] + d[4] + d[6] + d[8];
    var even = d[1] + d[3] + d[5] + d[7];
    var d10 = ((odd * 7 - even) % 10 + 10) % 10;
    if (d10 !== d[9]) return false;
    var sum10 = 0;
    for (var i = 0; i < 10; i++) sum10 += d[i];
    return sum10 % 10 === d[10];
  }

  /* Türk plakası: 01–81 il kodu + 1–3 harf + 2–4 rakam (boşluklar serbest). */
  function normalizePlate(v) {
    return String(v || '').toUpperCase().replace(/\s+/g, '');
  }

  function isValidPlate(v) {
    var p = normalizePlate(v);
    var m = /^(\d{2})([A-Z]{1,3})(\d{2,4})$/.exec(p);
    if (!m) return false;
    var il = Number(m[1]);
    return il >= 1 && il <= 81;
  }

  function formatPlate(v) {
    var m = /^(\d{2})([A-Z]{1,3})(\d{2,4})$/.exec(normalizePlate(v));
    return m ? m[1] + ' ' + m[2] + ' ' + m[3] : String(v || '');
  }

  /* 05XX XXX XX XX — 10 haneli cep numarası (başında 0 veya +90 olabilir). */
  function normalizePhone(v) {
    var s = String(v || '').replace(/[^\d]/g, '');
    if (s.indexOf('90') === 0 && s.length === 12) s = s.slice(2);
    if (s.indexOf('0') === 0 && s.length === 11) s = s.slice(1);
    return s;
  }

  function isValidPhone(v) {
    return /^5\d{9}$/.test(normalizePhone(v));
  }

  /* Şasi (VIN): 17 karakter, I/O/Q içermez. */
  function isValidVin(v) {
    return /^[A-HJ-NPR-Z0-9]{17}$/.test(String(v || '').toUpperCase().trim());
  }

  /*
   * Teklif formunu doğrular. Hata mesajlarını alan adına göre döndürür ({} = geçerli).
   * today: 'YYYY-MM-DD'
   */
  function validateQuoteForm(f, today) {
    var e = {};
    var c = f.customer || {};
    var v = f.vehicle || {};

    if (!c.name || c.name.trim().length < 3) e['customer.name'] = 'Ad soyad girin';
    if (!isValidTckn(c.tckn)) e['customer.tckn'] = 'T.C. kimlik no geçersiz';
    if (!c.birthDate) e['customer.birthDate'] = 'Doğum tarihi girin';
    else {
      var age = Number(today.slice(0, 4)) - Number(c.birthDate.slice(0, 4));
      if (c.birthDate > today || age > 100) e['customer.birthDate'] = 'Doğum tarihi geçersiz';
      else if (age < 16) e['customer.birthDate'] = 'Sigortalı en az 16 yaşında olmalı';
    }
    if (!isValidPhone(c.phone)) e['customer.phone'] = 'Cep telefonu 5XX XXX XX XX biçiminde olmalı';
    if (!c.city) e['customer.city'] = 'İl seçin';

    if (!v.brand) e['vehicle.brand'] = 'Marka girin';
    if (!v.model) e['vehicle.model'] = 'Model girin';
    var y = Number(v.year);
    var thisYear = Number(today.slice(0, 4));
    if (!(y >= 1980 && y <= thisYear + 1)) e['vehicle.year'] = 'Model yılı geçersiz';
    var cc = Number(v.cc);
    if (!(cc > 0 && cc <= 3000)) e['vehicle.cc'] = 'Silindir hacmi 1–3000 cc olmalı';
    if (!v.newRegistration && !isValidPlate(v.plate)) e['vehicle.plate'] = 'Plaka geçersiz (ör. 34 ABC 123)';
    if (!isValidVin(v.vin)) e['vehicle.vin'] = 'Şasi no 17 karakter olmalı (I, O, Q kullanılmaz)';

    var products = f.products || [];
    if (!products.length) e.products = 'En az bir ürün seçin';
    if (products.indexOf('kasko') >= 0 && !(Number(v.value) > 0)) e['vehicle.value'] = 'Kasko için araç bedeli girin';

    if (!f.startDate) e.startDate = 'Başlangıç tarihi girin';
    else if (f.startDate < today) e.startDate = 'Başlangıç tarihi geçmişte olamaz';

    return e;
  }

  var api = {
    isValidTckn: isValidTckn,
    isValidPlate: isValidPlate,
    normalizePlate: normalizePlate,
    formatPlate: formatPlate,
    isValidPhone: isValidPhone,
    normalizePhone: normalizePhone,
    isValidVin: isValidVin,
    validateQuoteForm: validateQuoteForm
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Validation = api;
})(this);
