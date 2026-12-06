/*
 * Fotoğraf ve taranmış PDF'ten metin okuma (OCR), tarayıcıda. Tesseract.js + Türkçe dil verisi.
 * Önce programın kendi klasöründeki dosyalar (vendor/tesseract) kullanılır; bulunamazsa jsDelivr'dan yüklenir.
 * İlk kullanımda motor ve dil verisi (~6 MB) bir kez indirilir; sonra tarayıcı önbelleğinden gelir.
 */
(function (root) {
  'use strict';

  var LOCAL = {
    lib: 'vendor/tesseract/tesseract.min.js', worker: 'vendor/tesseract/worker.min.js',
    core: 'vendor/tesseract/core', lang: 'vendor/tesseract/lang'
  };
  var CDN = {
    lib: 'https://cdn.jsdelivr.net/npm/tesseract.js@7.0.0/dist/tesseract.min.js',
    worker: 'https://cdn.jsdelivr.net/npm/tesseract.js@7.0.0/dist/worker.min.js',
    core: 'https://cdn.jsdelivr.net/npm/tesseract.js-core@7.0.0',
    lang: 'https://cdn.jsdelivr.net/npm/@tesseract.js-data/tur@1.0.0/4.0.0_best_int'
  };

  var workerP = null, onProgress = null;

  function abs(u) { return new URL(u, root.location.href).href; }

  function loadScript(src) {
    return new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = src; s.onload = res;
      s.onerror = function () { rej(new Error('OCR yüklenemedi')); };
      document.head.appendChild(s);
    });
  }

  function localAvailable() {
    return fetch(LOCAL.lib, { method: 'HEAD' }).then(function (r) { return r.ok; }, function () { return false; });
  }

  function getWorker() {
    if (workerP) return workerP;
    workerP = localAvailable().then(function (local) {
      var src = local ? LOCAL : CDN;
      return (root.Tesseract ? Promise.resolve() : loadScript(src.lib)).then(function () {
        return root.Tesseract.createWorker('tur', 1, {
          workerPath: abs(src.worker), corePath: abs(src.core), langPath: abs(src.lang), gzip: true,
          logger: function (m) { if (onProgress) onProgress(m); }
        });
      });
    });
    workerP.catch(function () { workerP = null; });
    return workerP;
  }

  /* image: canvas, img veya Blob. Dönüş: { text, confidence } */
  function recognize(image, progress) {
    onProgress = progress || null;
    return getWorker().then(function (w) { return w.recognize(image); }).then(function (r) {
      onProgress = null;
      return { text: r.data.text || '', confidence: r.data.confidence || 0 };
    }, function (e) {
      onProgress = null;
      // Claude önizlemesi dış adreslerden veri indirmeye izin vermez: dil verisi gelmez
      if (/claudeusercontent|claude\.ai/.test(root.location.hostname)) throw new Error('Bu önizlemede fotoğraftan okuma çalışmaz; program kendi adresinde açılınca çalışır');
      throw new Error('Otomatik okuma yapılamadı');
    });
  }

  /* Tesseract ilerleme mesajını Türkçe kısa metne çevirir. */
  function progressText(m) {
    var pct = m && typeof m.progress === 'number' ? Math.round(m.progress * 100) : 0;
    var st = (m && m.status) || '';
    if (/recognizing/.test(st)) return 'Metin okunuyor… %' + pct;
    if (/loading language|loading traineddata/.test(st)) return 'Türkçe dil verisi yükleniyor… %' + pct;
    if (/core|initializ/.test(st)) return 'Okuma motoru hazırlanıyor…';
    return 'Hazırlanıyor…';
  }

  root.Ocr = { recognize: recognize, progressText: progressText };
})(this);
