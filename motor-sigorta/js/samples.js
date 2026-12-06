/* Örnek proforma / fatura metinleri (DEMO). Kişi, şirket ve numaralar örnektir. */
(function (root) {
  'use strict';
  var V = (typeof module !== 'undefined' && module.exports) ? require('./validation.js') : root.Validation;

  var SELLER_VKN = V.makeVkn('876543210'); // Uşak Motor (Demo) — bayinin kendi vergi no'su
  var BUYER_TCKN = V.makeTckn('452819367');
  var BUYER_VKN = V.makeVkn('123498765');

  var SAMPLES = [
    {
      id: 'bireysel',
      title: 'Bireysel proforma',
      fileName: 'ornek-proforma-bireysel.pdf',
      text: [
        'UŞAK MOTOR LTD. ŞTİ. (DEMO)',
        'İzmir Yolu 5. km, Merkez / Uşak   Tel: 0276 555 01 01',
        'Uşak V.D.  Vergi No: ' + SELLER_VKN,
        'PROFORMA FATURA',
        'Belge No: PRF-2026-0142   Tarih: 06.12.2026',
        'Sayın: Selin Acar',
        'T.C. Kimlik No: ' + BUYER_TCKN,
        'Cep Tel: 0532 404 50 60',
        'Adres: Kurtuluş Mah. 12. Sok. No: 4 Uşak',
        'Marka: Yamaha',
        'Model: XMAX 250 Tech Max',
        'Model Yılı: 2026',
        'Silindir Hacmi: 249 cc',
        'Renk: Gri',
        'Şasi No: VG5SG4110S0012399',
        'Motor No: G3M4E-0123456',
        'Kullanım Tarzı: Hususi',
        'Ara Toplam: 287.500,00 TL',
        'KDV %20: 57.500,00 TL',
        'Genel Toplam: 345.000,00 TL'
      ].join('\n')
    },
    {
      id: 'kurumsal',
      title: 'Kurumsal e-fatura (kurye)',
      fileName: 'ornek-efatura-kurumsal.pdf',
      text: [
        'UŞAK MOTOR LTD. ŞTİ. (DEMO)',
        'Vergi Dairesi: Uşak   Vergi No: ' + SELLER_VKN,
        'e-FATURA',
        'Fatura No: UMT2026000000871   Fatura Tarihi: 06.12.2026',
        'Alıcı Unvanı: Hızlı Kurye Lojistik A.Ş. (Demo)',
        'Vergi Dairesi: Ufuktepe   Vergi No: ' + BUYER_VKN,
        'Telefon: 0212 444 12 34',
        'Mal/Hizmet: Honda PCX 125 - Beyaz',
        'Model Yılı: 2026',
        'Motor Hacmi: 125',
        'Şasi Numarası: MLHJF8811R5100231',
        'Motor Numarası: JF81E-5100231',
        'Kullanım: Ticari (kurye)',
        'Mal Hizmet Toplam Tutarı: 135.000,00',
        'Hesaplanan KDV (%20): 27.000,00',
        'Vergiler Dahil Toplam Tutar: 162.000,00',
        'Ödenecek Tutar: 162.000,00 TL'
      ].join('\n')
    }
  ];

  var api = { SAMPLES: SAMPLES, SELLER_VKN: SELLER_VKN, BUYER_TCKN: BUYER_TCKN, BUYER_VKN: BUYER_VKN };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Samples = api;
})(this);
