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
    if (/,\d{1,2}$/.test(t)) t = t.replace(/\./g, '').replace(',', '.');
    else if (/\.\d{1,2}$/.test(t) && /,/.test(t)) t = t.replace(/,/g, '');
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
    m = /(?:[şs]as[iıe]|vin|[şs]ase)\s*(?:no|numaras[ıi])?\s*[:\-]?\s*([A-HJ-NPR-Z0-9]{17})(?![A-Z0-9])/i.exec(flat);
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

  var api = { BRANDS: BRANDS, parseInvoiceText: parseInvoiceText, parseAmount: parseAmount, itemsToText: itemsToText };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Invoice = api;
})(this);
