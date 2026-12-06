/*
 * Proforma / fatura metninden poliçe bilgilerini okur (DEMO).
 * Girdi, PDF'in metin katmanıdır (tarayıcıda pdf.js ile çıkarılır). Fotoğraflar için OCR yoktur.
 * Okunan her alan plasiyere onaylatılır; okunamayan alanlar boş döner ve ekranda işaretlenir.
 */
(function (root) {
  'use strict';

  var V = (typeof module !== 'undefined' && module.exports) ? require('./validation.js') : root.Validation;

  var BRANDS = ['Arora', 'Bajaj', 'Benelli', 'BMW Motorrad', 'BMW', 'CFMoto', 'Ducati', 'Harley-Davidson', 'Hero',
    'Honda', 'Kawasaki', 'Kuba', 'KTM', 'Kymco', 'Mondial', 'Peugeot', 'Piaggio', 'RKS', 'Royal Enfield', 'Suzuki',
    'SYM', 'Triumph', 'TVS', 'Vespa', 'Volta', 'Voge', 'Yamaha', 'Yuki', 'Zontes'];

  function escRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

  /* "345.000,00" / "345,000.00" / "345000" → 345000 */
  function parseAmount(s) {
    var t = String(s).replace(/\s|TL|₺/gi, '');
    // Son ayraçtan sonra 1–2 hane varsa o kuruştur; diğer ayraçlar binliktir ("530,000,00" OCR hatası da olur)
    var m = /^(.*\d)[.,](\d{1,2})$/.exec(t);
    if (m) t = m[1].replace(/[.,]/g, '') + '.' + m[2];
    else t = t.replace(/[.,](?=\d{3}(\D|$))/g, '');
    var n = Number(t);
    return isFinite(n) ? n : 0;
  }

  function cleanName(s) {
    return String(s || '').replace(/\s{2,}.*$/, '').replace(/[,;:]+$/, '').trim();
  }

  /*
   * text: faturanın düz metni. opts.excludeVkn: bayinin kendi vergi no'ları (satıcı) — alıcı sanılmasın.
   * Dönüş: { data:{...}, found:['insured.idNo', ...], kind:'proforma'|'fatura'|'' }
   */
  function parseInvoiceText(text, opts) {
    opts = opts || {};
    var exclude = (opts.excludeVkn || []).map(String);
    var src = String(text || '').replace(/\r/g, '');
    var lines = src.split('\n').map(function (l) { return l.trim(); }).filter(Boolean);
    var flat = lines.join('\n');
    var data = {
      insured: { idNo: '', name: '', phone: '' },
      vehicle: { vin: '', engineNo: '', brand: '', model: '', year: '', cc: '', usage: 'hususi', value: '' }
    };
    var found = [];
    var m;

    // Belge türü
    var kind = /proforma/i.test(flat) ? 'proforma' : (/fatura|e-?ar[sş]iv/i.test(flat) ? 'fatura' : '');

    // Alıcı kimliği: önce T.C. kimlik (bireysel), yoksa etiketli vergi no (kurumsal, satıcınınki hariç)
    var tckn = '';
    var reT = /(?:t\.?\s*c\.?\s*(?:kimlik)?\s*(?:no|numaras[ıi])?|tckn)\s*[:\-]?\s*([1-9]\d{10})/gi;
    while ((m = reT.exec(flat))) { if (V.isValidTckn(m[1])) { tckn = m[1]; break; } }
    if (!tckn) {
      var any = flat.match(/(?:^|\D)([1-9]\d{10})(?!\d)/g) || [];
      for (var i = 0; i < any.length; i++) {
        var cand = any[i].replace(/\D/g, '');
        if (V.isValidTckn(cand)) { tckn = cand; break; }
      }
    }
    if (tckn) { data.insured.idNo = tckn; found.push('insured.idNo'); }
    else {
      var reV = /(?:vergi\s*(?:kimlik)?\s*(?:no|numaras[ıi])|vkn)\s*[:\-]?\s*(\d{10})(?!\d)/gi;
      while ((m = reV.exec(flat))) {
        if (V.isValidVkn(m[1]) && exclude.indexOf(m[1]) < 0) { data.insured.idNo = m[1]; found.push('insured.idNo'); break; }
      }
    }

    // Alıcı adı / unvanı
    var buyerAt = -1;
    var reName = /^(?:say[ıi]n|al[ıi]c[ıi](?:\s*(?:ad[ıi]\s*soyad[ıi]|unvan[ıi]))?|m[üu][şs]teri(?:\s*ad[ıi])?|ad[ıi]\s*soyad[ıi]|ad\s*soyad|unvan[ıi]?)\s*[:\-]?\s*(.*)$/i;
    for (var j = 0; j < lines.length; j++) {
      var nm = reName.exec(lines[j]);
      if (!nm) continue;
      var val = cleanName(nm[1]) || cleanName(lines[j + 1] || '');
      if (val && !/\d{5,}/.test(val) && val.length >= 3) { data.insured.name = val; found.push('insured.name'); buyerAt = flat.indexOf(lines[j]); break; }
    }

    // Telefon: alıcı bölümünden (satıcının telefonu alınmasın); önce cep, sonra etiketli sabit hat
    if (buyerAt < 0 && data.insured.idNo) buyerAt = flat.indexOf(data.insured.idNo);
    var buyerPart = buyerAt >= 0 ? flat.slice(buyerAt) : flat;
    var PH = '((?:\\+?90|0)?\\s*[2-5]\\d{2}[\\s\\-]?\\d{3}[\\s\\-]?\\d{2}[\\s\\-]?\\d{2})(?!\\d)';
    var mob = /(?:^|[^\d])((?:\+?90|0)?\s*5\d{2}[\s\-]?\d{3}[\s\-]?\d{2}[\s\-]?\d{2})(?!\d)/;
    m = mob.exec(buyerPart) || new RegExp('(?:cep|gsm|tel(?:efon)?)\\s*(?:no)?\\s*[:\\-.]?\\s*' + PH, 'i').exec(buyerPart) || mob.exec(flat);
    if (m) { data.insured.phone = '0' + V.normalizePhone(m[1]); found.push('insured.phone'); }

    // Şasi
    m = /(?:[şs]as[iıe]|vin|[şs]ase)\s*(?:no|numaras[ıi])?\s*[:\-]?\s*([A-Z0-9İ]{17})(?![A-Z0-9])/i.exec(flat);
    if (m) m = V.isValidVin(fixVin(m[1])) ? [null, fixVin(m[1])] : null;
    if (!m) {
      var vins = flat.toUpperCase().match(/\b[A-HJ-NPR-Z0-9]{17}\b/g) || [];
      vins = vins.filter(function (x) { return /[A-Z]/.test(x) && /\d/.test(x); });
      if (vins.length) m = [null, vins[0]];
    }
    if (m) { data.vehicle.vin = m[1].toUpperCase(); found.push('vehicle.vin'); }

    // Motor no
    m = /motor\s*(?:no|numaras[ıi]|seri\s*no)\s*[:\-]?\s*([A-Z0-9][A-Z0-9\-]{4,19})/i.exec(flat);
    if (m) { data.vehicle.engineNo = m[1].toUpperCase(); found.push('vehicle.engineNo'); }

    // Marka (en uzun eşleşme önce: "BMW Motorrad" > "BMW")
    var sorted = BRANDS.slice().sort(function (a, b) { return b.length - a.length; });
    for (var k = 0; k < sorted.length; k++) {
      if (new RegExp('(^|[^A-Za-zÇĞİÖŞÜçğıöşü])' + escRe(sorted[k]) + '(?![A-Za-zÇĞİÖŞÜçğıöşü])', 'i').test(flat)) {
        data.vehicle.brand = sorted[k]; found.push('vehicle.brand'); break;
      }
    }

    // Model: etiketli satır ("Model: ..."), "Model Yılı" hariç
    m = /(?:^|\n)\s*model(?!\s*y[ıi]l)\s*(?:ad[ıi])?\s*[:\-]\s*([^\n]+)/i.exec(flat);
    var model = m ? cleanName(m[1]) : '';
    if (!model && data.vehicle.brand) {
      var lineRe = new RegExp(escRe(data.vehicle.brand) + '\\s+([^\\n]{2,40})', 'i');
      var lm = lineRe.exec(flat);
      if (lm) model = cleanName(lm[1].split(/\s[-–|]\s|\s{2,}|,/)[0]);
    }
    if (model && data.vehicle.brand) model = model.replace(new RegExp('^' + escRe(data.vehicle.brand) + '\\s+', 'i'), '');
    if (model) { data.vehicle.model = model; found.push('vehicle.model'); }

    // Model yılı
    m = /model\s*y[ıi]l[ıi]\s*[:\-]?\s*((?:19|20)\d{2})/i.exec(flat);
    if (m) { data.vehicle.year = m[1]; found.push('vehicle.year'); }

    // Silindir
    m = /(?:silindir(?:\s*hacmi)?|motor\s*hacmi)\s*[:\-]?\s*(\d{2,4})/i.exec(flat) || /(\d{2,4})\s*(?:cc|cm3|cm³)(?![a-z])/i.exec(flat);
    if (m) { data.vehicle.cc = m[1]; found.push('vehicle.cc'); }

    // Kullanım tarzı
    if (/ticari/i.test(flat)) { data.vehicle.usage = 'ticari'; found.push('vehicle.usage'); }
    else if (/hususi/i.test(flat)) { data.vehicle.usage = 'hususi'; found.push('vehicle.usage'); }

    // Fatura bedeli: KDV dahil genel toplam (eşleşenlerin en büyüğü)
    var reAmt = /(genel\s*toplam|[öo]denecek\s*tutar|vergiler\s*dahil\s*toplam|kdv\s*dahil\s*(?:toplam|tutar)|toplam\s*tutar)[^\d\n]{0,25}(\d{1,3}(?:[.,\s]\d{3})*(?:[.,]\d{1,2})?|\d+(?:[.,]\d{1,2})?)/gi;
    var best = 0;
    while ((m = reAmt.exec(flat))) best = Math.max(best, parseAmount(m[2]));
    if (best > 0) { data.vehicle.value = String(Math.round(best)); found.push('vehicle.value'); }

    return { data: data, found: found, kind: kind };
  }

  /* OCR çıktısını temizler: tablo çizgileri (| ¦), fazla boşluk, satır başı/sonu gürültüsü. */
  function cleanOcrText(text) {
    return String(text || '').replace(/\r/g, '').split('\n').map(function (l) {
      return l.replace(/[|¦¡«»“”"]/g, ' ').replace(/[ \t]{2,}/g, ' ').replace(/^[\s.,:;_\-—]+|[\s_—]+$/g, '').trim();
    }).filter(Boolean).join('\n');
  }

  function looksLikeRuhsat(text) {
    var t = trUp(text);
    var n = 0;
    ['TESC', 'ŞASE', 'MARKASI', 'TİPİ', 'SOYADI', 'ARAÇ SINIFI', 'KULLANIM AMACI', 'CİNSİ'].forEach(function (k) { if (t.indexOf(k) >= 0) n++; });
    return n >= 3;
  }

  function trUp(s) { return String(s || '').toLocaleUpperCase('tr'); }

  /* OCR'ın sık karıştırdığı harfleri şasi no kurallarına göre düzeltir (şasi noda I, O, Q yoktur). */
  function fixVin(s) { return trUp(s).replace(/[^A-Z0-9İ]/g, '').replace(/İ|I/g, '1').replace(/[OQ]/g, '0'); }

  /*
   * Ruhsat (araç tescil belgesi) metni. Etiketler: (A) PLAKA, (D.1) MARKASI, (D.2) TİPİ, (D.4) MODEL YILI,
   * (P.5) MOTOR NO, (E) ŞASE NO, (P.1) SİLİNDİR HACMİ, (Y.2) KULLANIM AMACI, (C.1.1) SOYADI / TİCARİ ÜNVANI,
   * (C.1.2) ADI, (Y.4) T.C. KİMLİK NO / VERGİ NO. OCR'da kodlar bozulabildiği için etiket kelimelerine bakılır.
   * Dönüş: { data:{ plate, vin, engineNo, name, idNo, brand, model, year, cc, usage }, found:[...] }
   */
  function parseRuhsatText(text) {
    var lines = cleanOcrText(text).split('\n');
    var U = lines.map(trUp);
    var data = { plate: '', vin: '', engineNo: '', name: '', idNo: '', brand: '', model: '', year: '', cc: '', usage: '', docSerial: '' };
    var found = [];
    // Etiketten sonraki değer: aynı satırda, yoksa sonraki satırda
    function after(re) {
      for (var i = 0; i < U.length; i++) {
        var m = re.exec(U[i]);
        if (!m) continue;
        var v = lines[i].slice(m.index + m[0].length).replace(/^[\s:.\-]+/, '').trim();
        if (!v && lines[i + 1]) v = lines[i + 1].trim();
        if (v) return v;
      }
      return '';
    }
    var set = function (k, v) { if (v) { data[k] = v; found.push(k); } };

    // Plaka
    var PLATE = /\b(0[1-9]|[1-7]\d|8[01])\s?([A-ZÇĞİÖŞÜ]{1,3})\s?(\d{2,4})\b/;
    var pv = trUp(after(/PLAKA(?:SI)?/)), pm = PLATE.exec(pv) || PLATE.exec(U.join('\n'));
    if (pm) set('plate', pm[1] + ' ' + pm[2] + ' ' + pm[3]);

    // Şasi
    var sv = after(/[ŞS]AS[EİI]\s*(?:NO|NUMARASI)?/);
    var vm = /[A-Z0-9İ]{17}/.exec(fixVin(sv).slice(0, 20));
    if (!vm) {
      var all = U.join(' ').match(/\b[A-Z0-9]{17}\b/g) || [];
      vm = all.map(fixVin).filter(function (x) { return /[A-Z]/.test(x) && /\d/.test(x); });
      vm = vm.length ? [vm[0]] : null;
    }
    if (vm) set('vin', vm[0]);

    // Motor no
    var mv = /^[A-Z0-9][A-Z0-9\-]{4,19}/.exec(trUp(after(/MOTOR\s*(?:NO|NUMARASI)/)).replace(/\s+/g, ''));
    if (mv) set('engineNo', mv[0]);

    // Ad soyad / unvan
    var sur = after(/SOYADI(?:\s*\/?\s*T[İI]CAR[İI]\s*[ÜU]NVANI)?/);
    var ad = '';
    for (var i = 0; i < U.length; i++) {
      var am = /(^|[\s)])ADI(?![A-ZÇĞİÖŞÜ])/.exec(U[i]);
      if (am && !/SOYADI/.test(U[i].slice(Math.max(0, am.index - 3), am.index + am[0].length + 1))) {
        ad = lines[i].slice(am.index + am[0].length).replace(/^[\s:.\-]+/, '').trim() || (lines[i + 1] || '').trim();
        break;
      }
    }
    var name = [ad, sur].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
    if (name.length >= 3) set('name', name);

    // Kimlik / vergi no
    var flat = U.join('\n'), m;
    var ids = flat.match(/\d{10,11}/g) || [];
    for (var j = 0; j < ids.length && !data.idNo; j++) {
      if (ids[j].length === 11 && V.isValidTckn(ids[j])) set('idNo', ids[j]);
      else if (ids[j].length === 10 && V.isValidVkn(ids[j]) && /VERG[İI]/.test(flat)) set('idNo', ids[j]);
    }

    // Marka, tip, model yılı, silindir, kullanım
    var bv = trUp(after(/MARKASI/));
    for (var k = 0; k < BRANDS.length && bv; k++) if (bv.indexOf(trUp(BRANDS[k])) === 0) { set('brand', BRANDS[k]); break; }
    if (!data.brand && bv) set('brand', bv.split(/\s+/)[0]);
    set('model', after(/T[İI]P[İI]/));
    m = /((?:19|20)\d{2})/.exec(after(/MODEL\s*YILI/)); if (m) set('year', m[1]);
    m = /(\d{2,4})/.exec(after(/S[İI]L[İI]ND[İI]R\s*HACM[İI]/)); if (m) set('cc', m[1]);
    var uv = trUp(after(/KULLANIM\s*AMACI/));
    if (/T[İI]CAR/.test(uv)) set('usage', 'ticari'); else if (/HUSUS/.test(uv)) set('usage', 'hususi');
    // Belge seri: "BELGE SERİ: GA 123456" ya da "SERİ: GA  NO: 123456"
    var bs = trUp(after(/BELGE\s*SER[İI](?:\s*NO)?/)).replace(/\bNO\b|[:.]/g, ' ');
    var bm = /([A-ZÇĞİÖŞÜ]{1,3})\s*(\d{4,8})/.exec(bs);
    if (bm) set('docSerial', bm[1] + ' ' + bm[2]);
    return { data: data, found: found };
  }

  /*
   * Ruhsat karekodu. İçerik sırasıyla: belge seri, plaka, T.C. kimlik no (şirketse vergi no).
   * Ayraç bilinmediği için önce ayraçla (| ; , satır, sekme) bölünür; olmazsa kalıplarla aranır.
   * Dönüş: { docSerial, plate, idNo, raw } — bulunamayan alan ''. Hiçbiri yoksa null.
   */
  function parseRuhsatQr(text) {
    var raw = String(text || '').trim();
    if (!raw) return null;
    var t = trUp(raw);
    var out = { docSerial: '', plate: '', idNo: '', raw: raw };
    var okSerial = function (s) { var f = V.formatDocSerial(s); return V.isValidDocSerial(f) ? f : ''; };
    var okPlate = function (s) { return V.isValidPlate(s) ? V.formatPlate(s) : ''; };
    var okId = function (s) { var d = String(s).replace(/\D/g, ''); return (d.length === 11 && V.isValidTckn(d)) || (d.length === 10 && V.isValidVkn(d)) ? d : ''; };
    var parts = t.split(/[|;,\t\r\n#*\/]+|\s{2,}/).map(function (x) { return x.trim(); }).filter(Boolean);
    if (parts.length >= 3) {
      out.docSerial = okSerial(parts[0]); out.plate = okPlate(parts[1]); out.idNo = okId(parts[2]);
    }
    if (!out.idNo) { var im = /(\d{10,11})\D*$/.exec(t); if (im) out.idNo = okId(im[1]); }
    // Seri genelde 2 harf + 6 rakamdır; ayraçsız yazılmışsa önce 6 rakam denenir
    var serRe = /^\s*([A-ZÇĞİÖŞÜ]{1,3})\s*[-:]?\s*(\d{6}(?=\D|$|(?:0[1-9]|[1-7]\d|8[01])\s*[A-ZÇĞİÖŞÜ])|\d{4,8})/;
    if (!out.docSerial) {
      var sm = serRe.exec(t);
      if (sm) out.docSerial = okSerial(sm[1] + sm[2]);
    }
    if (!out.plate) {
      // Seri ve kimlik çıkarıldıktan sonra kalan kısım plakadır
      var rest = t.replace(serRe, ' ').replace(/\d{10,11}\D*$/, ' ');
      var pm = /(0[1-9]|[1-7]\d|8[01])\s*([A-ZÇĞİÖŞÜ]{1,3})\s*(\d{2,4})/.exec(rest);
      if (pm) out.plate = okPlate(pm[1] + ' ' + pm[2] + ' ' + pm[3]);
    }
    return out.docSerial || out.plate || out.idNo ? out : null;
  }

  /* Ruhsattan gelen bilgileri fatura formuna çevirir (fatura yerine ruhsat yüklenirse). */
  function ruhsatToInvoice(r) {
    var d = r.data, map = { docSerial: 'vehicle.docSerial', idNo: 'insured.idNo', name: 'insured.name', vin: 'vehicle.vin', engineNo: 'vehicle.engineNo',
      brand: 'vehicle.brand', model: 'vehicle.model', year: 'vehicle.year', cc: 'vehicle.cc', usage: 'vehicle.usage' };
    var out = { insured: { idNo: d.idNo, name: d.name, phone: '' },
      vehicle: { vin: d.vin, engineNo: d.engineNo, brand: d.brand, model: d.model, year: d.year, cc: d.cc, usage: d.usage || 'hususi', value: '', docSerial: d.docSerial || '' } };
    return { data: out, found: r.found.filter(function (k) { return map[k]; }).map(function (k) { return map[k]; }), kind: 'ruhsat' };
  }

  /* Karşılaştırma için sade biçim: büyük harf, boşluk ve işaretsiz. */
  function compareKey(s) { return trUp(s).replace(/[^A-Z0-9ÇĞİÖŞÜ]/g, ''); }

  /* pdf.js metin parçalarını satırlara dizer (aynı y → aynı satır). */
  function itemsToText(items) {
    var rows = [];
    items.forEach(function (it) {
      if (!it.str || !it.str.trim()) return;
      var y = it.transform[5], x = it.transform[4];
      var row = null;
      for (var i = 0; i < rows.length; i++) if (Math.abs(rows[i].y - y) < 3) { row = rows[i]; break; }
      if (!row) { row = { y: y, parts: [] }; rows.push(row); }
      row.parts.push({ x: x, s: it.str });
    });
    rows.sort(function (a, b) { return b.y - a.y; });
    return rows.map(function (r) {
      r.parts.sort(function (a, b) { return a.x - b.x; });
      return r.parts.map(function (p) { return p.s; }).join(' ').replace(/\s+/g, ' ');
    }).join('\n');
  }

  var api = { BRANDS: BRANDS, parseInvoiceText: parseInvoiceText, parseAmount: parseAmount, itemsToText: itemsToText,
    cleanOcrText: cleanOcrText, looksLikeRuhsat: looksLikeRuhsat, parseRuhsatText: parseRuhsatText, ruhsatToInvoice: ruhsatToInvoice, parseRuhsatQr: parseRuhsatQr, compareKey: compareKey };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Invoice = api;
})(this);
