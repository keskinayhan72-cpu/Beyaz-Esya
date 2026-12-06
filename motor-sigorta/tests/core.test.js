'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../js/pricing.js');
const V = require('../js/validation.js');
const I = require('../js/invoice.js');
const X = require('../js/samples.js');
const S = require('../js/store.js');

const TODAY = '2026-12-06';
const NOW = '2026-12-06T10:00:00.000Z';

function form(over = {}) {
  return {
    insured: { idNo: X.BUYER_TCKN, name: 'Selin Acar', phone: '0532 404 50 60', ...(over.insured || {}) },
    vehicle: { vin: 'VG5SG4110S0012399', engineNo: 'G3M4E-0123456', brand: 'Yamaha', model: 'XMAX 250', year: 2026,
      cc: 249, usage: 'hususi', value: 345000, plateCode: '64', ...(over.vehicle || {}) },
    products: over.products || ['trafik', 'kasko'],
    ferdiKisi: 1,
    selection: over.selection || {},
    card: over.card !== undefined ? over.card : { holder: 'Selin Acar', number: '4242 4242 4242 4242', exp: '12/28', cvv: '123', installments: 1 }
  };
}

/* Plasiyer talebi + ofisin manuel kesimi (teklif fiyatıyla). */
let polNo = 1000;
function kartState() { const s = S.newState(); s.settings.payMode = 'kart'; return s; }
function issued(s, f, userId = 'u2', today = TODAY, now = NOW) {
  const sl = S.issueSale(s, f, userId, today, now);
  const entries = { paidConfirmed: true };
  if (sl.paymentMode === 'link') {
    const links = {};
    S.linkGroups(s, sl).forEach(g => { links[g.insurerId] = 'https://odeme.demo-sigorta.test/p/' + sl.id + g.insurerId; });
    S.sendPayLinks(s, sl.id, 'u1', links, now);
  }
  S.salePolicies(s, sl).forEach(p => { entries[p.id] = { insurerId: p.insurerId, no: 'POL-' + (++polNo), gross: p.gross }; });
  return S.completeIssue(s, sl.id, 'u1', entries, today, now);
}

test('TCKN ve VKN doğrulama', () => {
  assert.equal(V.isValidTckn(X.BUYER_TCKN), true);
  assert.equal(V.isValidTckn('12345678901'), false);
  assert.equal(V.isValidVkn(X.BUYER_VKN), true);
  assert.equal(V.isValidVkn(X.BUYER_VKN.slice(0, 9) + ((Number(X.BUYER_VKN[9]) + 1) % 10)), false);
  assert.equal(V.insuredTypeOf('123 456 7890'), 'kurumsal');
  assert.equal(V.insuredTypeOf(X.BUYER_TCKN), 'bireysel');
});

test('plaka, il kodu, telefon, şasi, motor no', () => {
  assert.equal(V.isValidPlate('64 abc 123'), true);
  assert.equal(V.formatPlate('64abc123'), '64 ABC 123');
  assert.equal(V.isValidPlateCode('64'), true);
  assert.equal(V.isValidPlateCode('82'), false);
  assert.equal(V.isValidPhone('0212 444 12 34'), true);
  assert.equal(V.isValidPhone('0532 404 50'), false);
  assert.equal(V.isValidVin('VG5SG4110S0012399'), true);
  assert.equal(V.isValidVin('VG5SG4110S001239O'), false);
  assert.equal(V.isValidEngineNo('g3m4e-0123456'), true);
});

test('fatura okuyucu: bireysel proforma', () => {
  const r = I.parseInvoiceText(X.SAMPLES[0].text, { excludeVkn: [X.SELLER_VKN] });
  assert.equal(r.kind, 'proforma');
  assert.equal(r.data.insured.idNo, X.BUYER_TCKN);
  assert.equal(r.data.insured.name, 'Selin Acar');
  assert.equal(r.data.insured.phone, '05324045060');
  assert.equal(r.data.vehicle.vin, 'VG5SG4110S0012399');
  assert.equal(r.data.vehicle.engineNo, 'G3M4E-0123456');
  assert.equal(r.data.vehicle.brand, 'Yamaha');
  assert.equal(r.data.vehicle.model, 'XMAX 250 Tech Max');
  assert.equal(r.data.vehicle.year, '2026');
  assert.equal(r.data.vehicle.cc, '249');
  assert.equal(r.data.vehicle.usage, 'hususi');
  assert.equal(r.data.vehicle.value, '345000');
});

test('fatura okuyucu: kurumsal e-fatura, satıcı vergi no alıcı sanılmaz', () => {
  const r = I.parseInvoiceText(X.SAMPLES[1].text, { excludeVkn: [X.SELLER_VKN] });
  assert.equal(r.kind, 'fatura');
  assert.equal(r.data.insured.idNo, X.BUYER_VKN);
  assert.equal(r.data.insured.name, 'Hızlı Kurye Lojistik A.Ş. (Demo)');
  assert.equal(r.data.insured.phone, '02124441234');
  assert.equal(r.data.vehicle.brand, 'Honda');
  assert.equal(r.data.vehicle.model, 'PCX 125');
  assert.equal(r.data.vehicle.cc, '125');
  assert.equal(r.data.vehicle.vin, 'MLHJF8811R5100231');
  assert.equal(r.data.vehicle.engineNo, 'JF81E-5100231');
  assert.equal(r.data.vehicle.usage, 'ticari');
  assert.equal(r.data.vehicle.value, '162000');
});

test('fatura okuyucu: okunamayan alanlar boş ve "found" dışında kalır', () => {
  const r = I.parseInvoiceText('Sayın: Deniz Kara\nHonda CB 650R motosiklet\nToplam Tutar: 520.000,00', {});
  assert.equal(r.data.insured.name, 'Deniz Kara');
  assert.equal(r.data.vehicle.brand, 'Honda');
  assert.equal(r.data.vehicle.model, 'CB 650R motosiklet');
  assert.equal(r.data.vehicle.value, '520000');
  assert.equal(r.data.vehicle.vin, '');
  assert.ok(!r.found.includes('vehicle.vin'));
  assert.ok(!r.found.includes('insured.idNo'));
});

test('tutar biçimleri', () => {
  assert.equal(I.parseAmount('345.000,00'), 345000);
  assert.equal(I.parseAmount('345,000.00'), 345000);
  assert.equal(I.parseAmount('162000'), 162000);
  assert.equal(I.parseAmount('1.250.500,5'), 1250500.5);
});

test('prim: trafik basamak ve ticari katsayı, kasko asgari prim', () => {
  const t = P.defaultTariff();
  const base = { vehicle: { cc: 125, value: 100000, usage: 'hususi' }, basamak: 4, products: ['trafik', 'kasko', 'ferdi'], ferdiKisi: 2 };
  const r = P.calcOffers(t, base);
  const a = r.trafik.offers.find(o => o.insurerId === 'A');
  assert.equal(a.net, 2350);
  assert.equal(a.gross, 2467.5);
  assert.equal(r.kasko.offers.find(o => o.insurerId === 'A').net, 2600);
  assert.equal(r.ferdi.offers.find(o => o.insurerId === 'A').net, 1900);
  const tic = P.calcOffers(t, { ...base, vehicle: { cc: 125, value: 10000, usage: 'ticari' }, basamak: 6 });
  assert.equal(tic.trafik.offers.find(o => o.insurerId === 'A').net, 2444); // 2350 × 0.8 × 1.3
  assert.equal(tic.kasko.offers.find(o => o.insurerId === 'A').net, 1500); // asgari
  const g = r.kasko.offers.map(o => o.gross);
  assert.deepEqual(g, [...g].sort((x, y) => x - y));
});

test('SBM basamağı: kayıt yoksa 4, varsa devir', () => {
  const s = S.newState();
  assert.equal(S.sbmBasamak(s, X.BUYER_TCKN).basamak, 4);
  s.sbm[X.BUYER_TCKN] = 6;
  assert.equal(S.sbmBasamak(s, X.BUYER_TCKN).basamak, 6);
});

test('poliçe kesme: plasiyer kendi bayisi için, il kodu ile, plaka bekler', () => {
  const s = S.newState();
  const sl = issued(s, form({ selection: { kasko: 'B' } }));
  assert.equal(sl.dealerId, 'd1');
  assert.equal(sl.status, 'plaka_bekliyor');
  assert.equal(sl.vehicle.plate, '');
  assert.equal(sl.vehicle.plateCode, '64');
  assert.equal(sl.insured.type, 'bireysel');
  assert.equal(sl.basamak, 4);
  const pols = S.salePolicies(s, sl);
  assert.deepEqual(pols.map(p => p.product).sort(), ['kasko', 'trafik']);
  assert.equal(pols.find(p => p.product === 'kasko').insurerId, 'B');
  assert.equal(pols[0].end, '2027-12-06');
  assert.match(pols[0].no, /^POL-\d+$/);
});

test('kesim talebi: ödeme alınır, ofis kuyruğuna düşer, ofis numara ve primi girer', () => {
  const s = kartState();
  const sl = S.issueSale(s, form(), 'u2', TODAY, NOW);
  assert.equal(sl.status, 'kesim_bekliyor');
  assert.ok(sl.payment && sl.payment.last4 === '4242');
  const pols = S.salePolicies(s, sl);
  pols.forEach(p => { assert.equal(p.status, 'talep'); assert.equal(p.no, ''); });
  assert.deepEqual(S.pendingIssues(s, S.user(s, 'u1')).map(x => x.id), [sl.id]);
  assert.deepEqual(S.pendingIssues(s, S.user(s, 'u3')).map(x => x.id), []);
  // talep varken aynı şasiye ikinci talep olmaz
  assert.throws(() => S.issueSale(s, form({ products: ['trafik'] }), 'u2', TODAY, NOW), /yürürlükte poliçe var/);
  // plasiyer kesemez, eksik bilgi reddedilir
  assert.throws(() => S.completeIssue(s, sl.id, 'u2', {}, TODAY, NOW), /ofis/);
  try { S.completeIssue(s, sl.id, 'u1', {}, TODAY, NOW); assert.fail(); }
  catch (e) { assert.equal(Object.keys(e.fields).length, pols.length * 3); }
  // ofis şirketi değiştirip farklı primle keser: komisyon yeniden hesaplanır
  const k = pols.find(p => p.product === 'kasko'), t = pols.find(p => p.product === 'trafik');
  S.completeIssue(s, sl.id, 'u1', {
    [k.id]: { insurerId: 'A', no: 'ka-778899', gross: 10500 },
    [t.id]: { insurerId: t.insurerId, no: 'TR-112233', gross: t.gross }
  }, TODAY, NOW);
  assert.equal(sl.status, 'plaka_bekliyor');
  assert.equal(k.no, 'KA-778899');
  assert.equal(k.insurerName, 'Demo Sigorta A');
  assert.equal(k.net, P.round2(10500 / 1.05));
  assert.equal(k.commission, P.round2(k.net * 15 / 100));
  assert.equal(k.dealerCommission, P.round2(k.commission * 40 / 100));
  assert.equal(k.end, '2027-12-06');
  assert.equal(S.pendingIssues(s, S.user(s, 'u1')).length, 0);
});

test('kesilemedi: gerekçe ister, dosya kapanır, iade gerekir, kazanç ve rapora girmez', () => {
  const s = kartState();
  const sl = S.issueSale(s, form(), 'u2', TODAY, NOW);
  assert.throws(() => S.rejectIssue(s, sl.id, 'u1', ' ', NOW), /Nedenini/);
  S.rejectIssue(s, sl.id, 'u1', 'Şirket riski kabul etmedi', NOW);
  assert.equal(sl.status, 'red');
  assert.equal(sl.payment.refundNeeded, true);
  assert.ok(S.salePolicies(s, sl).every(p => p.status === 'red'));
  assert.equal(S.saleEarning(s, sl), 0);
  const r = S.report(s, S.user(s, 'u1'), TODAY, TODAY).find(x => x.dealerId === 'd1');
  assert.equal(r.policies, 0); assert.equal(r.sales, 0);
  // şasi serbest kalır
  assert.doesNotThrow(() => S.issueSale(s, form(), 'u2', TODAY, NOW));
});

test('poliçe kesme engelleri: ödeme onayı, hatalı alan, aynı şasiye ikinci poliçe', () => {
  const s = kartState();
  assert.throws(() => S.issueSale(s, form({ card: null }), 'u2', TODAY, NOW), /kart/);
  try { S.issueSale(s, form({ vehicle: { vin: 'KISA', engineNo: '' } }), 'u2', TODAY, NOW); assert.fail(); }
  catch (e) { assert.ok(e.fields['vehicle.vin']); assert.ok(e.fields['vehicle.engineNo']); }
  try { S.issueSale(s, form({ vehicle: { year: 2019 } }), 'u2', TODAY, NOW); assert.fail(); }
  catch (e) { assert.ok(e.fields['vehicle.year']); }
  S.issueSale(s, form(), 'u2', TODAY, NOW);
  assert.throws(() => S.issueSale(s, form({ products: ['trafik'] }), 'u2', TODAY, NOW), /yürürlükte poliçe var/);
  assert.doesNotThrow(() => S.issueSale(s, form({ products: ['ferdi'] }), 'u2', TODAY, NOW));
});

test('kurumsal alım vergi no ile kesilir', () => {
  const s = S.newState();
  const sl = issued(s, form({ insured: { idNo: X.BUYER_VKN, name: 'Hızlı Kurye A.Ş.', phone: '02124441234' }, vehicle: { usage: 'ticari' } }));
  assert.equal(sl.insured.type, 'kurumsal');
});

test('ruhsat: bilgiler aynıysa plaka zeyilnamesi hemen işlenir', () => {
  const s = S.newState();
  const sl = issued(s, form());
  const same = { vin: { same: true }, engineNo: { same: true }, name: { same: true } };
  assert.throws(() => S.registerPlate(s, sl.id, 'u3', { plate: '64 ABC 123', items: same }, NOW), /erişim/);
  assert.throws(() => S.registerPlate(s, sl.id, 'u2', { plate: '64 ABC 123', items: { vin: { same: true } } }, NOW), /karşılaştırın/);
  assert.throws(() => S.registerPlate(s, sl.id, 'u2', { plate: 'XX', items: same }, NOW), /Plaka/);
  const r = S.registerPlate(s, sl.id, 'u2', { plate: '64abc123', items: same }, NOW);
  assert.equal(r.done, true);
  assert.equal(sl.status, 'tamam');
  assert.equal(sl.vehicle.plate, '64 ABC 123');
  assert.equal(sl.endorsements.length, 1);
  assert.equal(sl.endorsements[0].type, 'Plaka eklendi');
});

test('ruhsat: farklılık acenteye gider, onaylanınca tek zeyilnameyle işlenir', () => {
  const s = S.newState();
  const sl = issued(s, form());
  const r = S.registerPlate(s, sl.id, 'u2', { plate: '64 ABC 123', items: {
    vin: { same: true }, engineNo: { same: false, value: 'G3M4E-0123465' }, name: { same: false, value: 'Selin  Acar Yıldız' } } }, NOW);
  assert.equal(r.done, false);
  assert.equal(sl.status, 'duzeltme');
  assert.equal(sl.correction.changes.length, 2);
  assert.throws(() => S.resolveCorrection(s, sl.id, 'u2', true, '', NOW), /acente/);
  S.resolveCorrection(s, sl.id, 'u1', true, '', NOW);
  assert.equal(sl.status, 'tamam');
  assert.equal(sl.vehicle.engineNo, 'G3M4E-0123465');
  assert.equal(sl.insured.name, 'Selin Acar Yıldız');
  assert.equal(sl.vehicle.plate, '64 ABC 123');
  assert.equal(sl.endorsements[0].changes.length, 3);
});

test('ruhsat: şasi düzeltmesi poliçelerin şasisini de günceller; geri çevirme gerekçe ister', () => {
  const s = S.newState();
  const sl = issued(s, form());
  S.registerPlate(s, sl.id, 'u2', { plate: '64 ABC 123', items: { vin: { same: false, value: 'VG5SG4110S0012398' }, engineNo: { same: true }, name: { same: true } } }, NOW);
  assert.throws(() => S.resolveCorrection(s, sl.id, 'u1', false, ' ', NOW), /gerekçe/);
  S.resolveCorrection(s, sl.id, 'u1', false, 'Ruhsat fotoğrafını ekleyin', NOW);
  assert.equal(sl.status, 'plaka_bekliyor');
  assert.equal(sl.note, 'Ruhsat fotoğrafını ekleyin');
  S.registerPlate(s, sl.id, 'u2', { plate: '64 ABC 123', items: { vin: { same: false, value: 'VG5SG4110S0012398' }, engineNo: { same: true }, name: { same: true } } }, NOW);
  S.resolveCorrection(s, sl.id, 'u1', true, '', NOW);
  assert.ok(S.salePolicies(s, sl).every(p => p.vehicleVin === 'VG5SG4110S0012398'));
});

test('iptal: yalnız acente, gün esaslı iade; hepsi iptalse dosya iptal', () => {
  const s = S.newState();
  const sl = issued(s, form(), 'u2', '2026-01-01', '2026-01-01T10:00:00Z');
  const [p1, p2] = S.salePolicies(s, sl);
  assert.throws(() => S.cancelPolicy(s, p1.id, 'u2', '2026-04-11', 'Araç satıldı', NOW), /acente/);
  const c = S.cancelPolicy(s, p1.id, 'u1', '2026-04-11', 'Araç satıldı', NOW);
  assert.equal(c.cancel.usedDays, 100);
  assert.equal(c.cancel.refund, P.round2(p1.gross * 265 / 365));
  assert.equal(sl.status, 'plaka_bekliyor');
  S.cancelPolicy(s, p2.id, 'u1', '2026-04-11', 'Araç satıldı', NOW);
  assert.equal(sl.status, 'iptal');
});

test('rapor ve görünürlük', () => {
  const s = S.newState();
  issued(s, form());
  issued(s, form({ vehicle: { vin: 'MLHJF8811R5100231', plateCode: '34' } }), 'u3');
  assert.equal(S.visibleSales(s, S.user(s, 'u2')).length, 1);
  assert.equal(S.visibleSales(s, S.user(s, 'u1')).length, 2);
  const rep = S.report(s, S.user(s, 'u1'), '', '');
  assert.equal(rep.find(r => r.dealerId === 'd1').policies, 2);
  assert.equal(rep.find(r => r.dealerId === 'd2').waitingPlate, 1);
  assert.equal(S.report(s, S.user(s, 'u2'), '', '').length, 1);
});

test('ayarlar: son aktif şirket kapatılamaz, bayi eklenince plasiyer kullanıcısı açılır', () => {
  const s = S.newState();
  const ins = id => JSON.parse(JSON.stringify(s.tariff.insurers.find(i => i.id === id)));
  S.updateInsurer(s, 'u1', { ...ins('A'), active: false }, NOW);
  S.updateInsurer(s, 'u1', { ...ins('B'), active: false }, NOW);
  assert.throws(() => S.updateInsurer(s, 'u1', { ...ins('C'), active: false }, NOW), /aktif/);
  assert.equal(s.tariff.insurers.find(i => i.id === 'C').active, true);
  const d = S.updateDealer(s, 'u1', { name: 'Yeni Moto', plateCode: '6', share: 30 }, NOW);
  assert.equal(d.plateCode, '06');
  assert.ok(s.users.some(u => u.dealerId === d.id && u.role === 'plasiyer'));
});

test('kart doğrulama: Luhn, son kullanma, CVV, marka', () => {
  assert.ok(V.isValidCardNo('4242 4242 4242 4242'));
  assert.ok(!V.isValidCardNo('4242 4242 4242 4241'));
  assert.ok(!V.isValidCardNo('4242'));
  assert.equal(V.cardBrand('5555555555554444'), 'Mastercard');
  assert.equal(V.cardBrand('9792030000000000'), 'Troy');
  assert.equal(V.formatCardNo('4242424242424242'), '4242 4242 4242 4242');
  assert.ok(V.isValidExpiry('12/26', '2026-12-06'));
  assert.ok(!V.isValidExpiry('11/26', '2026-12-06'));
  assert.ok(!V.isValidExpiry('13/27', '2026-12-06'));
  const e = V.validateCard({ holder: 'A', number: '1234', exp: '01/20', cvv: '12' }, '2026-12-06');
  assert.deepEqual(Object.keys(e).sort(), ['cvv', 'exp', 'holder', 'number']);
  assert.deepEqual(V.validateCard({ holder: 'Ali Veli', number: '4242424242424242', exp: '05/29', cvv: '123' }, '2026-12-06'), {});
});

test('kartla ödeme: tutar toplam prim, yalnız son 4 hane saklanır, ret ve hatalı kart kesimi engeller', () => {
  const s = kartState();
  try { S.issueSale(s, form({ card: { holder: 'Selin Acar', number: '4242', exp: '12/28', cvv: '1' } }), 'u2', TODAY, NOW); assert.fail(); }
  catch (e) { assert.ok(e.cardFields.number); assert.ok(e.cardFields.cvv); }
  assert.throws(() => S.issueSale(s, form({ card: { holder: 'Selin Acar', number: S.DECLINE_CARD, exp: '12/28', cvv: '123' } }), 'u2', TODAY, NOW), /reddedildi/);
  assert.equal(s.sales.length, 0);
  assert.equal(s.policies.length, 0);
  const sl = S.issueSale(s, form({ card: { holder: 'selin acar', number: '4242 4242 4242 4242', exp: '12/28', cvv: '123', installments: 3 } }), 'u2', TODAY, NOW);
  assert.equal(sl.payment.last4, '4242');
  assert.equal(sl.payment.brand, 'Visa');
  assert.equal(sl.payment.installments, 3);
  assert.equal(sl.payment.holder, 'SELİN ACAR');
  assert.equal(sl.payment.amount, S.saleTotal(s, sl));
  const json = JSON.stringify(s);
  assert.ok(!json.includes('4242424242424242') && !json.includes('4242 4242 4242 4242'));
  assert.ok(!/"cvv"/.test(json));
});

test('bayi kazancı: komisyonun bayi payı, poliçeye yazılır, iptalde düşer', () => {
  const s = S.newState();
  const sl = issued(s, form());
  const pols = S.salePolicies(s, sl);
  pols.forEach(p => assert.equal(p.dealerCommission, P.round2(p.commission * 40 / 100)));
  const sum = P.round2(pols.reduce((a, p) => a + p.dealerCommission, 0));
  assert.equal(S.saleEarning(s, sl), sum);
  assert.equal(S.dealerEarning(s, 'd1', 1000), 400);
  assert.equal(S.dealerEarning(s, 'd2', 1000), 350);
  const rep = S.report(s, S.user(s, 'u2'), TODAY, TODAY);
  assert.equal(rep.length, 1);
  assert.equal(rep[0].dealerCommission, sum);
});

test('ödeme linki: talep, link gönderimi (SMS), ödeme onayıyla kesim', () => {
  const s = S.newState();
  assert.equal(S.payMode(s), 'link');
  const sl = S.issueSale(s, form({ card: null, products: ['trafik', 'kasko', 'ferdi'], selection: { trafik: 'B', kasko: 'B', ferdi: 'A' } }), 'u2', TODAY, NOW);
  assert.equal(sl.status, 'kesim_bekliyor');
  assert.equal(sl.payStage, 'link_bekliyor');
  assert.equal(sl.payment, null);
  const groups = S.linkGroups(s, sl);
  assert.deepEqual(groups.map(g => g.insurerId).sort(), ['A', 'B']);
  assert.deepEqual(groups.find(g => g.insurerId === 'B').products, ['Zorunlu Trafik', 'Kasko']);
  // link gönderilmeden kesilmez; plasiyer link gönderemez; http ve bozuk link reddedilir
  assert.throws(() => S.completeIssue(s, sl.id, 'u1', { paidConfirmed: true }, TODAY, NOW), /linkini/);
  assert.throws(() => S.sendPayLinks(s, sl.id, 'u2', {}, NOW), /ofis/);
  try { S.sendPayLinks(s, sl.id, 'u1', { A: 'http://odeme.a.test/x', B: 'javascript:alert(1)' }, NOW); assert.fail(); }
  catch (e) { assert.deepEqual(Object.keys(e.fields).sort(), ['A', 'B']); }
  S.sendPayLinks(s, sl.id, 'u1', { A: 'https://odeme.sigorta-a.test/pay/123', B: 'https://pay.sigorta-b.test/x?y=1' }, NOW);
  assert.equal(sl.payStage, 'odeme_bekliyor');
  assert.equal(sl.messages.length, 2);
  assert.match(sl.messages[0].text, /https:\/\//);
  assert.equal(sl.payLinks.find(l => l.insurerId === 'B').host, 'pay.sigorta-b.test');
  // ödeme onayı olmadan kesilmez
  const entries = {};
  S.salePolicies(s, sl).forEach(p => { entries[p.id] = { insurerId: p.insurerId, no: 'POL-' + p.id, gross: p.gross }; });
  try { S.completeIssue(s, sl.id, 'u1', entries, TODAY, NOW); assert.fail(); } catch (e) { assert.ok(e.fields.paidConfirmed); }
  S.completeIssue(s, sl.id, 'u1', { ...entries, paidConfirmed: true }, TODAY, NOW);
  assert.equal(sl.status, 'plaka_bekliyor');
  assert.equal(sl.payment.method, 'sirket_linki');
  assert.equal(sl.payment.amount, S.saleTotal(s, sl));
  // link modunda kesilemedi: alınmış ödeme yok, iade gerekmez
  const sl2 = S.issueSale(s, form({ card: null, vehicle: { vin: 'MLHJF8811R5100231' } }), 'u2', TODAY, NOW);
  S.rejectIssue(s, sl2.id, 'u1', 'Şirket kabul etmedi', NOW);
  assert.equal(sl2.payment, null);
  // ayar yalnız acentede
  assert.throws(() => S.setPayMode(s, 'u2', 'kart', NOW), /acente/);
  S.setPayMode(s, 'u1', 'kart', NOW);
  assert.equal(S.payMode(s), 'kart');
});

test('OCR: fotoğraf faturası (tablo çizgili OCR çıktısı) temizlenip okunur', () => {
  const raw = require('fs').readFileSync(__dirname + '/fixtures/ocr-fatura-foto.txt', 'utf8');
  const c = I.cleanOcrText(raw);
  assert.ok(!c.includes('|'));
  assert.equal(I.looksLikeRuhsat(c), false);
  const r = I.parseInvoiceText(c, { excludeVkn: [X.SELLER_VKN] });
  assert.equal(r.data.insured.name, 'Deniz Arslan');
  assert.equal(r.data.insured.idNo, '64195370836');
  assert.equal(r.data.insured.phone, '05329051463');
  assert.equal(r.data.vehicle.vin, 'JH2RC9000SK102938');
  assert.equal(r.data.vehicle.engineNo, 'RC90E-2102938');
  assert.equal(r.data.vehicle.model, 'NC750X DCT');
  assert.equal(r.data.vehicle.cc, '745');
  assert.equal(r.data.vehicle.value, '530000');
});

test('OCR: ruhsat metni (bozuk alan kodlarıyla) okunur', () => {
  const raw = require('fs').readFileSync(__dirname + '/fixtures/ocr-ruhsat.txt', 'utf8');
  assert.equal(I.looksLikeRuhsat(raw), true);
  const r = I.parseRuhsatText(raw).data;
  assert.equal(r.plate, '64 MD 390');
  assert.equal(r.vin, 'VBKJPJ403SC218745');
  assert.equal(r.engineNo, '3JPJ40-218745'); // OCR başa "3" eklemiş: birebir eşleşmez, insan kontrolüne kalır
  assert.equal(r.name, 'MURAT DEMİR');
  assert.equal(r.idNo, '31860475240');
  assert.equal(r.brand, 'KTM'); assert.equal(r.model, '390 DUKE'); assert.equal(r.year, '2026'); assert.equal(r.cc, '399');
  assert.equal(r.usage, 'hususi');
  // şasi noda O/I/Q olmaz: OCR karışıklığı düzeltilir
  assert.equal(I.parseRuhsatText('(E) ŞASE NO VBKJPJ4O3SC2I8745').data.vin, 'VBKJPJ403SC218745');
  // kurumsal: yalnız unvan
  assert.equal(I.parseRuhsatText('SOYADI / TİCARİ ÜNVANI HIZLI KURYE A.Ş.\nMARKASI HONDA').data.name, 'HIZLI KURYE A.Ş.');
  assert.equal(I.compareKey('Murat  Demir'), I.compareKey('MURAT DEMİR'));
  const inv = I.ruhsatToInvoice(I.parseRuhsatText(raw));
  assert.equal(inv.data.vehicle.vin, 'VBKJPJ403SC218745');
  assert.ok(inv.found.includes('insured.name'));
});

test('OCR hataları: şasi noda O/0 karışıklığı, tutarda virgül binlik', () => {
  assert.equal(I.parseAmount('530,000,00'), 530000);
  assert.equal(I.parseAmount('530.000,00'), 530000);
  assert.equal(I.parseAmount('530,000.00'), 530000);
  assert.equal(I.parseAmount('1.250.000'), 1250000);
  assert.equal(I.parseAmount('4334,4'), 4334.4);
  const r = I.parseInvoiceText('Şasi No: JH2RC9OOOSK102938\nGenel Toplam: 530,000,00 TL');
  assert.equal(r.data.vehicle.vin, 'JH2RC9000SK102938');
  assert.equal(r.data.vehicle.value, '530000');
});

test('Claude okuma biçimi: fatura ve ruhsat etiket satırları tam okunur, satıcı alıcı sanılmaz', () => {
  const fat = 'BELGE: FATURA\nSatıcı Vergi No: 8765432107\nAlıcı: Deniz Arslan\nT.C. Kimlik No: 64195370836\nCep Tel: 0532 905 14 63\n'
    + 'Marka: Honda\nModel: NC750X DCT\nModel Yılı: 2026\nSilindir Hacmi: 745 cc\nŞasi No: JH2RC9000SK102938\n'
    + 'Motor No: RC90E-2102938\nKullanım Tarzı: Hususi\nGenel Toplam: 530.000,00 TL';
  const r = I.parseInvoiceText(fat, { excludeVkn: ['8765432107'] });
  assert.deepEqual(r.data.insured, { idNo: '64195370836', name: 'Deniz Arslan', phone: '05329051463' });
  assert.equal(r.data.vehicle.vin, 'JH2RC9000SK102938');
  assert.equal(r.data.vehicle.value, '530000');
  const ruh = 'BELGE: RUHSAT\n(A) PLAKA: 64 BC 066\n(D.1) MARKASI: KTM\n(D.2) TİPİ: 390 DUKE\n(D.4) MODEL YILI: 2026\n'
    + '(P.5) MOTOR NO: JPJ40-218745\n(E) ŞASE NO: VBKJPJ403SC218745\n(Y.2) KULLANIM AMACI: HUSUSİ\n'
    + '(C.1.1) SOYADI / TİCARİ ÜNVANI: DEMİR\n(C.1.2) ADI: MURAT\n(Y.4) T.C. KİMLİK NO / VERGİ NO: 31860475240';
  assert.ok(I.looksLikeRuhsat(ruh));
  const d = I.parseRuhsatText(ruh).data;
  assert.equal(d.plate, '64 BC 066'); assert.equal(d.vin, 'VBKJPJ403SC218745'); assert.equal(d.name, 'MURAT DEMİR');
});

test('ruhsat karekodu: belge seri, plaka, kimlik no sırası; farklı ayraçlar', () => {
  const want = { docSerial: 'GA 123456', plate: '64 MD 390', idNo: '31860475240' };
  ['GA123456|64MD390|31860475240', 'GA 123456 64 MD 390 31860475240', 'GA123456;64 MD 390;31860475240',
    'GA-123456\n64 MD 390\n31860475240', 'GA12345664MD39031860475240'].forEach(q => {
    const r = I.parseRuhsatQr(q);
    assert.deepEqual({ docSerial: r.docSerial, plate: r.plate, idNo: r.idNo }, want, q);
  });
  assert.equal(I.parseRuhsatQr('AB 654321|34 ABC 12|' + X.BUYER_VKN).idNo, X.BUYER_VKN);
  assert.equal(I.parseRuhsatQr('merhaba'), null);
  assert.equal(I.parseRuhsatText('BELGE SERİ: GA 123456').data.docSerial, 'GA 123456');
});

test('doğum tarihi ve belge seri: isteğe bağlı, girilirse doğrulanır ve kaydedilir', () => {
  assert.equal(V.parseBirthDate('14.03.1990'), '1990-03-14');
  assert.equal(V.parseBirthDate('31.02.1990'), '');
  let e = V.validateSale(form({ insured: { birthDate: '31.02.1990' } }), TODAY);
  assert.ok(e['insured.birthDate']);
  e = V.validateSale(form({ insured: { birthDate: '01.01.2015' } }), TODAY);
  assert.match(e['insured.birthDate'], /yaş 11/);
  e = V.validateSale(form({ vehicle: { docSerial: '12' } }), TODAY);
  assert.ok(e['vehicle.docSerial']);
  assert.deepEqual(V.validateSale(form(), TODAY), {});
  const s = S.newState();
  const sl = issued(s, form({ insured: { birthDate: '14.03.1990' }, vehicle: { docSerial: 'ga123456' } }));
  assert.equal(sl.insured.birthDate, '1990-03-14');
  assert.equal(sl.vehicle.docSerial, 'GA 123456');
});

test('ruhsat geldi: belge seri plakayla aynı zeyilnamede işlenir', () => {
  const s = S.newState();
  const sl = issued(s, form());
  const same = { vin: { same: true }, engineNo: { same: true }, name: { same: true } };
  assert.throws(() => S.registerPlate(s, sl.id, 'u2', { plate: '64 ABC 123', docSerial: 'X1', items: same }, NOW), /Belge seri/);
  S.registerPlate(s, sl.id, 'u2', { plate: '64 ABC 123', docSerial: 'GA123456', items: same }, NOW);
  assert.equal(sl.vehicle.docSerial, 'GA 123456');
  assert.deepEqual(sl.endorsements[0].changes.map(c => c.label), ['Plaka', 'Belge seri']);
});
