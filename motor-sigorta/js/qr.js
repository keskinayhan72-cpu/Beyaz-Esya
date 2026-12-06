/*
 * Karekod (QR) okuma, tarayıcıda. Önce tarayıcının kendi okuyucusu (BarcodeDetector), yoksa jsQR.
 * jsQR önce programın klasöründen (vendor/jsqr), bulunamazsa jsDelivr'dan yüklenir.
 */
(function (root) {
  'use strict';

  var LOCAL = 'vendor/jsqr/jsQR.js';
  var CDN = 'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js';
  var libP = null;

  function loadScript(src) {
    return new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = src; s.onload = res; s.onerror = function () { s.remove(); rej(new Error('yüklenemedi')); };
      document.head.appendChild(s);
    });
  }

  function lib() {
    if (root.jsQR) return Promise.resolve(root.jsQR);
    if (!libP) {
      libP = loadScript(LOCAL).catch(function () { return loadScript(CDN); })
        .then(function () { return root.jsQR || null; }, function () { libP = null; return null; });
    }
    return libP;
  }

  /* Tuvali en uzun kenarı `max` olacak şekilde küçültür (jsQR büyük görselde yavaştır). */
  function scaled(canvas, max) {
    var long = Math.max(canvas.width, canvas.height);
    if (long <= max) return canvas;
    var k = max / long, c = document.createElement('canvas');
    c.width = Math.round(canvas.width * k); c.height = Math.round(canvas.height * k);
    c.getContext('2d').drawImage(canvas, 0, 0, c.width, c.height);
    return c;
  }

  function withNative(canvas) {
    if (!root.BarcodeDetector) return Promise.resolve(null);
    return Promise.resolve(root.BarcodeDetector.getSupportedFormats ? root.BarcodeDetector.getSupportedFormats() : ['qr_code'])
      .then(function (f) {
        if (f.indexOf('qr_code') < 0) return null;
        return new root.BarcodeDetector({ formats: ['qr_code'] }).detect(canvas).then(function (r) {
          return r && r.length ? r[0].rawValue : null;
        });
      }).catch(function () { return null; });
  }

  function withJsQr(canvas) {
    return lib().then(function (jsQR) {
      if (!jsQR) return null;
      // Farklı boyutlarda dene: küçük karekod büyük görselde, büyük karekod küçültülmüş görselde daha iyi çıkar
      var sizes = [1600, 1100, 2400, 800], tried = {};
      for (var i = 0; i < sizes.length; i++) {
        var c = scaled(canvas, sizes[i]);
        if (tried[c.width]) continue;
        tried[c.width] = 1;
        var d = c.getContext('2d').getImageData(0, 0, c.width, c.height);
        var r = jsQR(d.data, d.width, d.height, { inversionAttempts: 'attemptBoth' });
        if (r && r.data) return r.data;
      }
      return null;
    });
  }

  /* canvas → karekod metni ya da null. Hata fırlatmaz. */
  function read(canvas) {
    return withNative(canvas).then(function (t) { return t || withJsQr(canvas); }).catch(function () { return null; });
  }

  root.Qr = { read: read };
})(this);
