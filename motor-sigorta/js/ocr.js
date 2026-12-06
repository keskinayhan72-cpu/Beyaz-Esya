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

  var workerP = null, onProgress = null, lastTick = 0;
  var STALL_MS = 30000;   // bu kadar süre ilerleme olmazsa okuma bırakılır (ekran takılı kalmaz)

  function inClaude() { return /claudeusercontent|claude\.ai/.test(root.location.hostname); }

  /* Claude içinde açıldıysa belge Claude'a okutulur (önizleme dış dosya indirmeye izin vermez). */
  var claudeP = null;
  function claudeSample() {
    if (claudeP) return claudeP;
    claudeP = (!root.claude || typeof root.claude.use !== 'function') ? Promise.resolve(null)
      : Promise.resolve(root.claude.use('sample')).then(function (sample) {
        if (!sample) return null;
        return sample.limits().then(function (l) { return l && l.images ? sample : null; }, function () { return null; });
      }, function () { return null; });
    return claudeP;
  }

  var PROMPT = [
    'Ekteki görsel Türkiye\'de bir motosiklet satış faturası, proforma faturası ya da araç ruhsatıdır (tescil belgesi).',
    'Belgedeki bilgileri aşağıdaki biçimde, her satıra bir "Etiket: Değer" olacak şekilde yaz. Sadece belgede gerçekten',
    'okunan değerleri yaz; okunamayan ya da belgede olmayan satırı hiç yazma, tahmin etme. Harf ve rakamları tek tek,',
    'belgedeki gibi aktar (şasi numarası 17 karakterdir). Açıklama ekleme, başka metin yazma.',
    '',
    'İlk satır: "BELGE: RUHSAT" ya da "BELGE: FATURA" ya da "BELGE: PROFORMA".',
    'Ruhsat ise bu etiketleri kullan:',
    '(A) PLAKA: ', '(D.1) MARKASI: ', '(D.2) TİPİ: ', '(D.4) MODEL YILI: ', '(D.5) CİNSİ: ', '(P.5) MOTOR NO: ',
    '(E) ŞASE NO: ', '(P.1) SİLİNDİR HACMİ: ', '(Y.2) KULLANIM AMACI: ', '(C.1.1) SOYADI / TİCARİ ÜNVANI: ',
    '(C.1.2) ADI: ', '(Y.4) T.C. KİMLİK NO / VERGİ NO: ', 'BELGE SERİ: (belgenin seri harfleri ve numarası, ör. GA 123456)',
    'Fatura ya da proforma ise bu etiketleri kullan (alıcı = sigortalı; satıcının bilgilerini alıcı diye yazma):',
    'Satıcı Vergi No: ', 'Alıcı: (ad soyad ya da unvan)', 'T.C. Kimlik No: (alıcının, bireyse)', 'Vergi No: (alıcının, şirketse)',
    'Cep Tel: (alıcının)', 'Marka: ', 'Model: ', 'Model Yılı: ', 'Silindir Hacmi: (sayı) cc', 'Şasi No: ', 'Motor No: ',
    'Kullanım Tarzı: (Hususi ya da Ticari, yazıyorsa)', 'Genel Toplam: (KDV dahil toplam, belgedeki gibi) TL'
  ].join('\n');

  function toJpeg(image) {
    if (root.Blob && image instanceof root.Blob) return Promise.resolve(image);
    return new Promise(function (res, rej) {
      image.toBlob(function (b) { b ? res(b) : rej(new Error('Görsel hazırlanamadı')); }, 'image/jpeg', 0.9);
    });
  }

  var CLAUDE_ERR = {
    not_granted: 'Claude ile okumaya izin verilmedi', sampling_disabled: 'Claude bu hesapta kullanılamıyor',
    rate_limited: 'Claude şu an yoğun ya da kullanım sınırı doldu, biraz sonra tekrar deneyin',
    image_rejected: 'Fotoğraf okunamadı, başka bir fotoğraf deneyin', refused: 'Belge okunamadı'
  };

  function recognizeWithClaude(sample, image) {
    if (onProgress) onProgress({ status: 'claude', progress: 0 });
    return toJpeg(image).then(function (blob) {
      return sample(PROMPT, { images: [blob], onText: function () { if (onProgress) onProgress({ status: 'claude-writing', progress: 0 }); } });
    }).then(function (r) { return { text: r.text || '', confidence: 90, by: 'claude' }; }, function (e) {
      throw new Error((e && CLAUDE_ERR[e.code]) || (e && e.message && !e.code ? e.message : 'Claude ile okuma yapılamadı'));
    });
  }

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
          logger: function (m) { lastTick = Date.now(); if (onProgress) onProgress(m); }
        });
      });
    });
    workerP.catch(function () { workerP = null; });
    return workerP;
  }

  /* image: canvas, img veya Blob. Dönüş: { text, confidence } */
  /* Takılmaya karşı: STALL_MS boyunca ilerleme gelmezse hata verir, motor yeniden kurulmak üzere bırakılır. */
  function withWatchdog(p) {
    lastTick = Date.now();
    return new Promise(function (res, rej) {
      var t = setInterval(function () {
        if (Date.now() - lastTick > STALL_MS) {
          clearInterval(t);
          var w = workerP; workerP = null;
          if (w) w.then(function (x) { x.terminate(); }, function () {});
          rej(new Error('stall'));
        }
      }, 1000);
      p.then(function (v) { clearInterval(t); res(v); }, function (e) { clearInterval(t); rej(e); });
    });
  }

  function recognizeWithTesseract(image) {
    return withWatchdog(getWorker().then(function (w) { return w.recognize(image); })).then(function (r) {
      return { text: r.data.text || '', confidence: r.data.confidence || 0, by: 'tesseract' };
    }, function () {
      if (inClaude()) throw new Error('Bu önizlemede fotoğraftan okuma için Claude izni gerekir');
      throw new Error('Otomatik okuma yapılamadı');
    });
  }

  function recognize(image, progress) {
    onProgress = progress || null;
    var done = function (r) { onProgress = null; return r; }, fail = function (e) { onProgress = null; throw e; };
    return claudeSample().then(function (sample) {
      if (sample) return recognizeWithClaude(sample, image);
      return recognizeWithTesseract(image);
    }).then(done, fail);
  }

  /* Tesseract ilerleme mesajını Türkçe kısa metne çevirir. */
  function progressText(m) {
    var pct = m && typeof m.progress === 'number' ? Math.round(m.progress * 100) : 0;
    var st = (m && m.status) || '';
    if (st === 'claude') return 'Claude belgeyi okuyor… (10–60 sn)';
    if (st === 'claude-writing') return 'Bilgiler yazılıyor…';
    if (/recognizing/.test(st)) return 'Metin okunuyor… %' + pct;
    if (/loading language|loading traineddata/.test(st)) return 'Türkçe dil verisi yükleniyor… %' + pct;
    if (/core|initializ/.test(st)) return 'Okuma motoru hazırlanıyor…';
    return 'Hazırlanıyor…';
  }

  root.Ocr = { recognize: recognize, progressText: progressText };
})(this);
