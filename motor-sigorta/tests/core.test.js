'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../js/pricing.js');
const V = require('../js/validation.js');
const S = require('../js/store.js');

const TODAY = '2026-12-06';
const NOW = '2026-12-06T10:00:00.000Z';

// İlk 9 haneden algoritmaya uygun T.C. kimlik numarası üretir (test amaçlı).
function makeTckn(nine) {
  const d = nine.split('').map(Number);
  const odd = d[0] + d[2] + d[4] + d[6] + d[8];
  const even = d[1] + d[3] + d[5] + d[7];
  d.push(((odd * 7 - even) % 10 + 10) % 10);
  d.push(d.reduce((a, b) => a + b, 0) % 10);
  return d.join('');
}

function form(over = {}) {
  return {
    customer: { name: 'Deneme Müşteri', tckn: makeTckn('123456789'), birthDate: '1990-05-10',
      phone: '0532 111 22 33', city: 'İstanbul', ...(over.customer || {}) },
    vehicle: { brand: 'Örnek', model: 'X 125', year: 2026, cc: 125, plate: '34 abc 123',
      newRegistration: false, vin: 'ABCDEFGH123456789', value: 150000, ...(over.vehicle || {}) },
    products: over.products || ['trafik', 'kasko', 'ferdi'],
    options: { trafik: { basamak: 4 }, kasko: { muafiyet: false }, ferdi: { teminat: 250000, kisi: 1 } },
    startDate: over.startDate || TODAY
  };
}

test('TCKN doğrulama', () => {
  assert.equal(V.isValidTckn(makeTckn('123456789')), true);
  assert.equal(V.isValidTckn('12345678901'), false);
  assert.equal(V.isValidTckn('02345678901'), false);
  assert.equal(V.isValidTckn('123'), false);
});

test('plaka, telefon, şasi', () => {
  assert.equal(V.isValidPlate('34 ABC 123'), true);
  assert.equal(V.isValidPlate('82 A 1234'), false);
  assert.equal(V.formatPlate('06ab1234'), '06 AB 1234');
  assert.equal(V.isValidPhone('+90 532 111 22 33'), true);
  assert.equal(V.isValidPhone('0212 111 22 33'), false);
  assert.equal(V.isValidVin('ABCDEFGH123456789'), true);
  assert.equal(V.isValidVin('ABCDEFGHI23456789'), false); // I içerir
});

test('silindir bandı', () => {
  assert.equal(P.ccBand(50), 'b50');
  assert.equal(P.ccBand(51), 'b125');
  assert.equal(P.ccBand(600), 'b600');
  assert.equal(P.ccBand(1200), 'b600p');
});

test('trafik primi: taban × basamak × şirket, +BSMV', () => {
  const t = P.defaultTariff();
  const offers = P.calcOffers(t, { ...form({ products: ['trafik'] }), options: { trafik: { basamak: 7 } } });
  const a = offers.find(o => o.insurerId === 'A');
  assert.equal(a.net, 1527.5); // 2350 × 0.65
  assert.equal(a.tax, 76.38);
  assert.equal(a.gross, 1603.88);
  assert.equal(a.commission, 122.2); // %8
  const grosses = offers.map(o => o.gross);
  assert.deepEqual(grosses, [...grosses].sort((x, y) => x - y)); // ucuzdan pahalıya
});

test('kasko: genç sürücü ve muafiyet katsayıları', () => {
  const t = P.defaultTariff();
  const f = form({ products: ['kasko'], customer: { birthDate: '2004-01-01' } });
  f.options.kasko.muafiyet = true;
  const a = P.calcOffers(t, f).find(o => o.insurerId === 'A');
  // 150000 × %2.6 × 1.3 (22 yaş) × 1.0 (araç yaşı 0) × 0.9
  assert.equal(a.net, 4563);
});

test('kasko: asgari prim ve araç yaşı sınırı', () => {
  const t = P.defaultTariff();
  const low = P.calcOffers(t, form({ products: ['kasko'], vehicle: { value: 10000 } }));
  assert.equal(low.find(o => o.insurerId === 'A').net, 1500);
  const old = P.calcOffers(t, form({ products: ['kasko'], vehicle: { year: 2005 } }));
  assert.equal(old.length, 1);
  assert.match(old[0].error, /Araç yaşı/);
});

test('ferdi kaza: kişi başı × kişi sayısı', () => {
  const t = P.defaultTariff();
  const f = form({ products: ['ferdi'] });
  f.options.ferdi = { teminat: 500000, kisi: 2 };
  assert.equal(P.calcOffers(t, f).find(o => o.insurerId === 'A').net, 3400);
});

test('pasif şirket teklif vermez', () => {
  const t = P.defaultTariff();
  t.insurers[1].active = false;
  const offers = P.calcOffers(t, form({ products: ['trafik'] }));
  assert.deepEqual(offers.map(o => o.insurerId).sort(), ['A', 'C']);
});

test('gün esaslı iptal iadesi', () => {
  const r = P.cancelRefund({ start: '2026-01-01', end: '2027-01-01', gross: 3650, commission: 365 }, '2026-04-11');
  assert.equal(r.totalDays, 365);
  assert.equal(r.usedDays, 100);
  assert.equal(r.refund, 2650);
  assert.equal(r.commissionReturn, 265);
  const before = P.cancelRefund({ start: '2026-12-10', end: '2027-12-10', gross: 1000, commission: 100 }, '2026-12-06');
  assert.equal(before.refund, 1000);
});

test('form doğrulama hataları alan bazında döner', () => {
  const f = form({ customer: { tckn: '11111111111', phone: '123' }, vehicle: { plate: 'XX' }, products: [] });
  const e = V.validateQuoteForm(f, TODAY);
  assert.ok(e['customer.tckn']);
  assert.ok(e['customer.phone']);
  assert.ok(e['vehicle.plate']);
  assert.ok(e.products);
  const ok = V.validateQuoteForm(form(), TODAY);
  assert.deepEqual(ok, {});
  const yeni = V.validateQuoteForm(form({ vehicle: { plate: '', newRegistration: true } }), TODAY);
  assert.deepEqual(yeni, {});
});

test('akış: bayi teklif → talep → acente poliçe keser → iptal', () => {
  const s = S.newState();
  const q = S.createQuote(s, form(), 'u2', TODAY, NOW);
  assert.equal(q.dealerId, 'd1');
  assert.equal(q.validUntil, '2026-12-21');
  assert.equal(q.customer.phone, '5321112233');
  assert.equal(q.vehicle.plate, '34 ABC 123');
  assert.equal(Object.keys(q.selected).length, 3); // her ürün için en ucuz seçili

  // d1 bayisinin doğrudan kesim yetkisi yok
  assert.throws(() => S.issueQuote(s, q.id, 'u2', TODAY, NOW), /yetkiniz yok/);
  // başka bayi göremez
  assert.throws(() => S.requestIssue(s, q.id, 'u3', TODAY, NOW), /erişim/);
  assert.equal(S.visibleQuotes(s, S.user(s, 'u3')).length, 0);

  S.selectOffer(s, q.id, 'ferdi', null, 'u2'); // ferdi kazayı almıyor
  S.requestIssue(s, q.id, 'u2', TODAY, NOW);
  assert.equal(S.quoteStatus(q, TODAY), 'talep');

  const pols = S.issueQuote(s, q.id, 'u1', TODAY, NOW);
  assert.equal(pols.length, 2);
  assert.match(pols[0].no, /^DEMO-(TRF|KSK)-2026-\d{6}$/);
  assert.equal(pols[0].end, '2027-12-06');
  const trf = pols.find(p => p.product === 'trafik');
  assert.equal(trf.dealerCommission, Math.round(trf.commission * 40) / 100);
  assert.equal(S.quoteStatus(q, TODAY), 'police');
  assert.throws(() => S.issueQuote(s, q.id, 'u1', TODAY, NOW), /zaten/);

  assert.throws(() => S.cancelPolicy(s, trf.id, 'u2', TODAY, 'satış', NOW), /yalnızca acente/);
  assert.throws(() => S.cancelPolicy(s, trf.id, 'u1', TODAY, ' ', NOW), /gerekçe/);
  S.cancelPolicy(s, trf.id, 'u1', TODAY, 'Araç satıldı', NOW);
  assert.equal(trf.status, 'iptal');
  assert.equal(trf.cancel.refund, trf.gross); // aynı gün iptal → tam iade

  const rep = S.dealerReport(s, S.user(s, 'u1'), '', '');
  const d1 = rep.find(r => r.dealerId === 'd1');
  assert.equal(d1.policies, 2);
  assert.equal(d1.cancelled, 1);
  const ksk = pols.find(p => p.product === 'kasko');
  assert.equal(d1.gross, ksk.gross);
  assert.equal(S.dealerReport(s, S.user(s, 'u3'), '', '').length, 1); // bayi yalnızca kendini görür
});

test('doğrudan kesim yetkili bayi kendisi keser', () => {
  const s = S.newState();
  const q = S.createQuote(s, form({ products: ['trafik'] }), 'u3', TODAY, NOW);
  const pols = S.issueQuote(s, q.id, 'u3', TODAY, NOW);
  assert.equal(pols.length, 1);
  assert.equal(pols[0].dealerShare, 35);
});

test('süresi dolan teklif kesilemez, yeniden hesaplanınca kesilir', () => {
  const s = S.newState();
  const q = S.createQuote(s, form({ products: ['trafik'] }), 'u2', TODAY, NOW);
  const later = '2027-01-10';
  assert.equal(S.quoteStatus(q, later), 'suresi_doldu');
  assert.throws(() => S.issueQuote(s, q.id, 'u1', later, NOW), /süresi dolmuş/);
  S.recalcQuote(s, q.id, 'u2', later, NOW);
  assert.equal(q.startDate, later);
  assert.equal(S.issueQuote(s, q.id, 'u1', later, NOW)[0].start, later);
});

test('red: gerekçe zorunlu, yalnızca acente', () => {
  const s = S.newState();
  const q = S.createQuote(s, form({ products: ['trafik'] }), 'u2', TODAY, NOW);
  S.requestIssue(s, q.id, 'u2', TODAY, NOW);
  assert.throws(() => S.rejectRequest(s, q.id, 'u2', 'x', NOW), /yalnızca acente/);
  assert.throws(() => S.rejectRequest(s, q.id, 'u1', '', NOW), /gerekçe/);
  S.rejectRequest(s, q.id, 'u1', 'Şasi no ruhsatla uyuşmuyor', NOW);
  assert.equal(q.status, 'reddedildi');
  S.requestIssue(s, q.id, 'u2', TODAY, NOW); // düzeltip yeniden talep
  assert.equal(q.status, 'talep');
});

test('geçersiz formla teklif oluşmaz, alan hataları döner', () => {
  const s = S.newState();
  try {
    S.createQuote(s, form({ customer: { tckn: '1' } }), 'u2', TODAY, NOW);
    assert.fail('hata bekleniyordu');
  } catch (e) {
    assert.ok(e.fields['customer.tckn']);
  }
  assert.equal(s.quotes.length, 0);
});
