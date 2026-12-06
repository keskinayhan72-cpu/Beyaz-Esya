# MotoSigortam — bayi poliçe programı (DEMO)

Motosiklet mağazalarındaki **plasiyerler** için sade bir sigorta ekranı: proforma veya faturayı yükle,
teklifi gör, **Poliçeyi kes**. Ruhsat gelince plakayı girip bilgileri karşılaştır.

> **Bu bir demodur.** Gerçek sigorta şirketine veya SBM'ye bağlanmaz, gerçek poliçe üretmez.
> Şirketler (Demo Sigorta A/B/C), tarife, basamak sorgusu ve kayıtlar örnektir. Belgelerde
> "DEMO – GEÇERSİZ" filigranı ve poliçe numaralarında `DEMO-` öneki vardır.

## Çalıştırma

Klasörü bir web sunucusundan açın (fotoğraftan okuma için gerekir), ör. bu klasörde:
`python3 -m http.server 8080` → http://localhost:8080 . Veriler tarayıcıda (localStorage) tutulur.
`index.html` dosyaya çift tıklanarak da açılır; o zaman PDF ve fotoğraf okuma çalışmayabilir.
Sağ üstteki kullanıcı düğmesinden plasiyer ve acente arasında geçilir; demo verisi de buradan sıfırlanır.

**Telefonda:** ekran telefona göre tasarlandı. Menü altta sekme çubuğudur; kontrol ekranında toplam tutar ve
**Poliçeyi kes** düğmesi alta sabitlenir. **Fotoğraf çek** düğmesi doğrudan arka kamerayı açar. Tarayıcının
"Ana ekrana ekle" seçeneğiyle MotoSigortam uygulama gibi tam ekran açılır (`manifest.webmanifest`).

Testler (Node 20+): `npm test`

## Plasiyer: üç adım

1. **Faturayı yükle** — PDF, JPG veya PNG; telefonda **Fotoğraf çek** ile doğrudan kamera. Şunlar otomatik okunur:
   - Sigortalı: T.C. kimlik no (bireysel) veya vergi no (kurumsal), ad soyad / unvan, telefon
   - Araç: şasi no, motor no, marka, model, model yılı, silindir, kullanım tarzı (hususi/ticari),
     fatura bedeli (KDV dahil genel toplam)
   Metinli PDF doğrudan okunur. **Fotoğraf ve taranmış PDF'te yazı OCR ile okunur** (Tesseract.js, Türkçe; tarayıcıda,
   belge hiçbir yere gönderilmez). Program Claude içinde açıldığında belge, kullanıcının izniyle Claude'a okutulur
   (önizleme dış dosya indirmeye izin vermez). Okuma 30 saniye ilerlemezse bırakılır, ekran takılı kalmaz. İlk okumada okuma motoru indirilir (~6 MB), sonrakiler birkaç saniyedir. Fotoğraftan
   okunan alanlar "Fotoğraftan okundu, kontrol edin" diye işaretlenir; bulunamayanlar **sarı**dır. OCR'ın sık hataları
   düzeltilir (şasi noda O→0, I→1; "530,000,00" gibi tutarlar). Bayinin kendi vergi numarası satıcı olarak tanınır,
   alıcı sanılmaz. Fatura yerine ruhsat yüklenirse ruhsattaki bilgiler kullanılır.
   **Ruhsat karekodu** okunur (sırasıyla belge seri, plaka, T.C. kimlik / vergi no); bu bilgiler fotoğraftan
   okunandan önceliklidir ve "Karekoddan okundu" diye işaretlenir. Ayraç (| ; , satır, boşluk) fark etmez.
   **Doğum tarihi** (bireysel) ve **ruhsat belge seri** alanları isteğe bağlıdır; girilirse doğrulanır, ofis
   metnine ve dosyaya yazılır (entegre şirketlerin teklif servisleri için).
2. **Teklifi gör** — Zorunlu Trafik ve Kasko seçili gelir, Ferdi Kaza isteğe bağlıdır. Her ürün için en uygun
   şirket ve fiyat gösterilir, istenirse şirket değiştirilir. Hasarsızlık basamağı **beyan edilmez**, sigortalının
   kimliğinden sorgulanır (demoda taklit edilir: kayıt yoksa 4. basamak).
3. **Poliçeyi kes** — Tahsilat yöntemine göre (acente Ayarlar → Tahsilat'tan seçer):
   - **Şirket ödeme linki** (varsayılan): plasiyer kart almaz. Müşterinin telefonunu onaylayıp talebi ofise gönderir.
     Ofis poliçeyi şirkette hazırlar, şirketin ödeme linkini müşteriye SMS ile gönderir; müşteri kartını şirketin
     kendi sayfasında girer. Link plasiyerin dosyasında da görünür: müşteri mağazadaysa **Ödeme sayfasını aç**,
     **WhatsApp**, **SMS** veya **Kopyala** ile ona iletilir. Linkte şirketin adresi kilit simgesiyle gösterilir.
   - **Bayide kartla (acente sanal POS)**: müşteri kartını MotoSigortam ödeme penceresine girer (kart adı, numara,
     son kullanma, CVV, taksit). Kart numarası ve CVV kaydedilmez, ofise gitmez; yalnızca marka, son 4 hane,
     taksit, tutar ve referans tutulur. Demo test kartı `4242 4242 4242 4242`, `4000 0000 0000 0002` reddedilir.
4. **Ofiste kesim** — Sigorta şirketlerinin servisi (API) bağlanana kadar poliçeyi ofis elle keser. Plasiyer
   dosyayı "Ödeme linki hazırlanıyor", "Müşteri ödemesi bekleniyor" veya "Ofiste kesiliyor" olarak görür.
   Poliçe numaraları gelince belgeleri yazdırır.

**Ofis (acente) kesim ekranı** — İşler → **Kesilecek poliçeler**, en eskisi üstte. Dosyayı açınca:
- Şirket sistemine girilecek bütün bilgiler tek metinde (sigortalı, TCKN/VKN, telefon, araç, şasi, motor, il kodu,
  fatura bedeli, basamak, ürün ve teklif) **Kopyala** ile alınır.
- Link yönteminde: her sigorta şirketi için bir ödeme linki yapıştırılır (aynı şirketin ürünleri tek linkle ödenir;
  yalnızca `https://` kabul edilir) ve **Linki müşteriye gönder** ile SMS gider. Gönderilen SMS metni dosyada görünür,
  link değiştirilip tekrar gönderilebilir.
- Ödeme şirket sisteminde görülünce her ürün için şirket, **poliçe numarası** ve kesilen **brüt prim** girilir,
  "Müşteri ödemeyi şirketin sayfasında yaptı" işaretlenir, **Ödendi, kesildi** ile dosya "Plaka bekleniyor"a geçer.
  Şirket farklı fiyat verdiyse prim değiştirilir; komisyon ve bayi kazancı kesilen primden yeniden hesaplanır.
- Şirket kesmezse **Kesilemedi**: neden yazılır, bayi görür; bayide kartla alınmış ödeme varsa iade tutarı
  gösterilir. Şasi yeniden teklif için serbest kalır.

**Bayi kazancı** — Bayi, kestiği her poliçeden komisyon kazanır: acentenin şirketten aldığı komisyonun bayi payı
kadarı (payı acente Ayarlar → Bayiler'den belirler, demoda %35–40). Plasiyer kazancı şuralarda görür:
- Teklifte her ürünün altında "Kazancınız", alt çubukta seçili ürünlerin toplam kazancı; şirket listesinde her
  şirketin fiyatı ve kazancı yan yana.
- Kesimden sonra "Bu satıştan kazancınız"; Poliçelerim'in üstünde bu ayın ve toplam kazanç; her dosyada kazanç.
- Müşteri ekranı görüyorsa **Kazancı gizle** ile tüm kazançlar tek dokunuşla gizlenir (tercih hatırlanır). Ödeme
  penceresinde kazanç hiç gösterilmez. İptal edilen poliçede kullanılmayan günlerin kazancı düşülür.

**Ruhsat gelince** — Poliçelerim → **Ruhsat geldi**. **Ruhsatı okut** ile ruhsatın fotoğrafı (veya JPG/PNG/PDF)
yüklenirse plaka doldurulur; şasi no, motor no ve ad-soyad / unvan poliçeyle karşılaştırılır. Birebir aynı olanlar
kendiliğinden "Aynı" işaretlenir; karekoddan belge seri yazılır ve plakayla aynı zeyilnamede işlenir,
ruhsattaki kimlik no poliçedekinden farklıysa uyarı çıkar; farklı görünenler sarı uyarıyla gösterilir ve karar plasiyerindir (OCR hatası
olabilir), **Farklı, okunanı yaz** ile okunan değer düzeltme olarak yazılır. Okutmadan elle de girilebilir.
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
js/invoice.js         Fatura/proforma ve ruhsat metninden bilgi okuma
js/pricing.js         Prim hesabı, gün esaslı iade
js/validation.js      TCKN, VKN, plaka, şasi, motor no, telefon doğrulamaları
js/store.js           İş kuralları: kesim, ruhsat kontrolü, düzeltme, zeyilname, iptal, rapor, yetkiler
js/samples.js         Örnek proforma metinleri
js/app.js             Ekranlar
ornek/                Denemek için örnek proforma ve e-fatura PDF'leri
vendor/pdfjs/         pdf.js 3.11.174 (Mozilla, Apache-2.0): PDF metnini tarayıcıda okur
vendor/tesseract/     Tesseract.js 7 + Türkçe dil verisi (Apache-2.0): fotoğraf ve taranmış PDF'te OCR
js/ocr.js             OCR yükleyici: önce vendor/tesseract, yoksa jsDelivr
js/qr.js              Karekod okuma: BarcodeDetector, yoksa jsQR (vendor/jsqr, yoksa jsDelivr)
vendor/jsqr/          jsQR 1.4.0 (Apache-2.0)
tests/                Çekirdek testleri (node:test)
```

## Gerçek kullanıma geçiş için gerekenler

- SMS için bir SMS sağlayıcısı (İYS kaydı ile); demoda SMS gönderilmez, metni dosyaya yazılır.
- Talebin ofise gerçekten "gönderilmesi" için sunucu: demoda veriler aynı tarayıcıda tutulur, ofis ekranı
  aynı cihazda açılır. Gerçekte talepler sunucuda toplanır, ofise anlık bildirim (e-posta/SMS/panel) gider.
- Sigorta şirketlerinin teklif/poliçe/zeyilname web servisleri ve acente yetkisi (gelince ofiste elle kesim kalkar). Basamak, hasar geçmişi ve
  kimlik bilgisi şirket servisleri üzerinden SBM'den gelir.
- Daha yüksek OCR doğruluğu gerekirse sunucu tarafı belge okuma servisi, ya da bayi yazılımından e-fatura (UBL) aktarımı.
- Gerçek tarife ve vergi kalemleri; sunucu tarafı veritabanı, parolalı giriş, KVKK aydınlatma ve rıza kayıtları.
- Tahsilat için lisanslı bir ödeme kuruluşunun sanal POS'u ve 3D Secure. Kart bilgisi yalnızca ödeme
  kuruluşunun güvenli alanına (iframe/hosted form) girilmeli, bu uygulamanın sunucusundan geçmemeli (PCI DSS).
- Resmî poliçe PDF'i şirket sisteminden alınmalı.
