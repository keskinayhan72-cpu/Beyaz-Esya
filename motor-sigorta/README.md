# MotoSigortam — bayi poliçe programı (DEMO)

Motosiklet mağazalarındaki **plasiyerler** için sade bir sigorta ekranı: proforma veya faturayı yükle,
teklifi gör, **Poliçeyi kes**. Ruhsat gelince plakayı girip bilgileri karşılaştır.

> **Bu bir demodur.** Gerçek sigorta şirketine veya SBM'ye bağlanmaz, gerçek poliçe üretmez.
> Şirketler (Demo Sigorta A/B/C), tarife, basamak sorgusu ve kayıtlar örnektir. Belgelerde
> "DEMO – GEÇERSİZ" filigranı ve poliçe numaralarında `DEMO-` öneki vardır.

## Çalıştırma

Kurulum gerekmez: `index.html` dosyasını tarayıcıda açın. Veriler tarayıcıda (localStorage) tutulur.
Sağ üstteki kullanıcı düğmesinden plasiyer ve acente arasında geçilir; demo verisi de buradan sıfırlanır.

**Telefonda:** ekran telefona göre tasarlandı. Menü altta sekme çubuğudur; kontrol ekranında toplam tutar ve
**Poliçeyi kes** düğmesi alta sabitlenir. **Fotoğraf çek** düğmesi doğrudan arka kamerayı açar. Tarayıcının
"Ana ekrana ekle" seçeneğiyle MotoSigortam uygulama gibi tam ekran açılır (`manifest.webmanifest`).

Testler (Node 20+): `npm test`

## Plasiyer: üç adım

1. **Faturayı yükle** — PDF ya da fotoğraf. PDF'teki metinden şunlar otomatik okunur:
   - Sigortalı: T.C. kimlik no (bireysel) veya vergi no (kurumsal), ad soyad / unvan, telefon
   - Araç: şasi no, motor no, marka, model, model yılı, silindir, kullanım tarzı (hususi/ticari),
     fatura bedeli (KDV dahil genel toplam)
   Faturada bulunamayan alanlar **sarı** işaretlenir. Bayinin kendi vergi numarası satıcı olarak tanınır,
   alıcı sanılmaz. Fotoğraf ve taranmış PDF'te otomatik okuma yoktur; belge yanda gösterilir, bilgiler elle girilir.
2. **Teklifi gör** — Zorunlu Trafik ve Kasko seçili gelir, Ferdi Kaza isteğe bağlıdır. Her ürün için en uygun
   şirket ve fiyat gösterilir, istenirse şirket değiştirilir. Hasarsızlık basamağı **beyan edilmez**, sigortalının
   kimliğinden sorgulanır (demoda taklit edilir: kayıt yoksa 4. basamak).
3. **Ödeme al ve poliçeyi kes** — Düğmeye basınca ödeme penceresi açılır; müşteri kart üzerindeki adı, kart
   numarasını, son kullanma tarihini ve CVV'yi girer, gerekirse taksit seçer (tek çekim, 2, 3, 6). Ödeme
   onaylanınca talep **ofise** düşer; kart reddedilirse talep oluşmaz. Kart numarası ve CVV kaydedilmez, ofise de
   gitmez; dosyada yalnızca kart markası, son 4 hane, taksit, tutar ve ödeme referansı tutulur. Demoda gerçek
   çekim yoktur: test kartı `4242 4242 4242 4242` (ileri bir tarih, herhangi 3 hane), `4000 0000 0000 0002` reddedilir.
4. **Ofiste kesim** — Sigorta şirketlerinin servisi (API) bağlanana kadar poliçeyi ofis elle keser. Plasiyer
   dosyayı "Ofiste kesiliyor" olarak görür. Poliçe numaraları gelince belgeleri yazdırır.

**Ofis (acente) kesim ekranı** — İşler → **Kesilecek poliçeler**: ödemesi alınmış talepler, en eskisi üstte.
**Kes**'e basınca:
- Şirket sistemine girilecek bütün bilgiler tek metinde (sigortalı, TCKN/VKN, telefon, araç, şasi, motor, il kodu,
  fatura bedeli, basamak, ürün ve teklif, tahsilat) **Kopyala** ile alınır.
- Her ürün için şirket, şirketin verdiği **poliçe numarası** ve kesilen **brüt prim** girilir (teklif primi hazır
  gelir; şirket farklı fiyat verdiyse değiştirilir, komisyon ve bayi kazancı kesilen primden yeniden hesaplanır).
  **Kesildi, kaydet** ile dosya "Plaka bekleniyor"a geçer.
- Şirket kesmezse **Kesilemedi**: neden yazılır, bayi görür, müşteriye iade edilecek tutar gösterilir; şasi yeniden
  teklif için serbest kalır.

**Bayi kazancı** — Bayi, kestiği her poliçeden komisyon kazanır: acentenin şirketten aldığı komisyonun bayi payı
kadarı (payı acente Ayarlar → Bayiler'den belirler, demoda %35–40). Plasiyer kazancı şuralarda görür:
- Teklifte her ürünün altında "Kazancınız", alt çubukta seçili ürünlerin toplam kazancı; şirket listesinde her
  şirketin fiyatı ve kazancı yan yana.
- Kesimden sonra "Bu satıştan kazancınız"; Poliçelerim'in üstünde bu ayın ve toplam kazanç; her dosyada kazanç.
- Müşteri ekranı görüyorsa **Kazancı gizle** ile tüm kazançlar tek dokunuşla gizlenir (tercih hatırlanır). Ödeme
  penceresinde kazanç hiç gösterilmez. İptal edilen poliçede kullanılmayan günlerin kazancı düşülür.

**Ruhsat gelince** — Poliçelerim → **Ruhsat geldi**: plakayı girin; şasi no, motor no ve ad-soyad / unvan için
"Aynı / Farklı" seçin.
- Hepsi aynıysa plaka **zeyilnameyle** tüm poliçelere hemen işlenir.
- Farklılık varsa doğru değer yazılır ve düzeltme **acenteye** gider.

## Acente

| Ekran | Ne yapar |
|---|---|
| İşler | Düzeltme taleplerini onaylar (plaka + düzeltmeler tek zeyilname) veya notla geri çevirir; plakası 30 günü geçen dosyaları görür |
| Dosyalar | Tüm bayilerin dosyaları; poliçe iptali (gün esaslı iade) |
| Rapor | Aylık, bayi bazında dosya, poliçe, iptal, plaka bekleyen, prim ve komisyon; CSV kopyalama |
| Ayarlar | Şirketleri açıp kapatma, fiyat katsayısı ve komisyon; bayiler (il kodu, vergi no, komisyon payı) |

## Demo fiyatlama

- **Trafik:** silindir sınıfı taban primi × basamak katsayısı × kullanım (ticari ×1,3)
- **Kasko:** fatura bedeli × silindir sınıfı oranı × kullanım (ticari ×1,25), asgari prim
- **Ferdi Kaza:** 250.000 TL teminat, kişi başı sabit prim (sürücü veya sürücü + yolcu)

Şirket katsayısı uygulanır, net prime %5 BSMV eklenir (demo sadeleştirmesi). Taban tarife `js/pricing.js` içindedir.

## Dosyalar

```
index.html            Uygulama kabuğu
manifest.webmanifest  Ana ekrana ekleme (PWA) bilgisi
img/                  Logo ve uygulama ikonları
css/app.css           Görünüm (telefon öncelikli, yazdırma)
js/invoice.js         Fatura/proforma metninden bilgi okuma
js/pricing.js         Prim hesabı, gün esaslı iade
js/validation.js      TCKN, VKN, plaka, şasi, motor no, telefon doğrulamaları
js/store.js           İş kuralları: kesim, ruhsat kontrolü, düzeltme, zeyilname, iptal, rapor, yetkiler
js/samples.js         Örnek proforma metinleri
js/app.js             Ekranlar
ornek/                Denemek için örnek proforma ve e-fatura PDF'leri
vendor/pdfjs/         pdf.js 3.11.174 (Mozilla, Apache-2.0): PDF metnini tarayıcıda okur
tests/                Çekirdek testleri (node:test)
```

## Gerçek kullanıma geçiş için gerekenler

- Talebin ofise gerçekten "gönderilmesi" için sunucu: demoda veriler aynı tarayıcıda tutulur, ofis ekranı
  aynı cihazda açılır. Gerçekte talepler sunucuda toplanır, ofise anlık bildirim (e-posta/SMS/panel) gider.
- Sigorta şirketlerinin teklif/poliçe/zeyilname web servisleri ve acente yetkisi (gelince ofiste elle kesim kalkar). Basamak, hasar geçmişi ve
  kimlik bilgisi şirket servisleri üzerinden SBM'den gelir.
- Fotoğraf ve taranmış faturalar için OCR, ya da bayi yazılımından e-fatura (UBL) aktarımı.
- Gerçek tarife ve vergi kalemleri; sunucu tarafı veritabanı, parolalı giriş, KVKK aydınlatma ve rıza kayıtları.
- Tahsilat için lisanslı bir ödeme kuruluşunun sanal POS'u ve 3D Secure. Kart bilgisi yalnızca ödeme
  kuruluşunun güvenli alanına (iframe/hosted form) girilmeli, bu uygulamanın sunucusundan geçmemeli (PCI DSS).
- Resmî poliçe PDF'i şirket sisteminden alınmalı.
