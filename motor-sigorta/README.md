# Moto Sigorta — bayi teklif ve poliçe programı (DEMO)

Motosiklet bayileri için basit sigorta teklif ve poliçe kesme programının **tanıtım sürümü**.
Bir acente merkezi ve ona bağlı birden çok bayi aynı ekrandan çalışır.

> **Bu bir demodur.** Gerçek bir sigorta şirketine bağlanmaz, gerçek poliçe üretmez.
> Şirket adları (Demo Sigorta A/B/C), tarife, müşteri ve araç kayıtları örnektir. Tüm belgelerde
> "DEMO – GEÇERSİZ" filigranı ve poliçe numaralarında `DEMO-` öneki vardır.

## Çalıştırma

Kurulum gerekmez: `index.html` dosyasını tarayıcıda açın. Veriler tarayıcının yerel deposunda
(localStorage) tutulur; **Panel → Demo verisini sıfırla** örnek kayıtları yeniden yükler.

Testler (Node 20+): `npm test` veya `node --test tests/*.test.js`

## Ürünler

| Ürün | Demo fiyatlama |
|---|---|
| Zorunlu Trafik | Silindir sınıfına göre taban prim × hasarsızlık basamağı (0–7) katsayısı |
| Motosiklet Kasko | Araç bedeli × silindir sınıfı oranı × sürücü yaşı × araç yaşı katsayısı, %2 muafiyet indirimi, asgari prim, azami araç yaşı |
| Ferdi Kaza | Teminat tutarına göre kişi başı prim × kişi (sürücü / sürücü + yolcu) |

Her şirketin ürün bazında fiyat katsayısı ve komisyon oranı vardır. Brüt prim = net + BSMV (demo: tek oran %5).
Tüm değerler **Tarife** ekranından acente tarafından değiştirilebilir. Değişiklik kaydedilmiş teklifleri etkilemez.

## İş akışı

1. **Teklif:** Bayi (veya bayi adına acente) müşteri ve motosiklet bilgilerini girer. Fiyatlar yazdıkça tüm
   aktif şirketler için hesaplanır, her ürün için en ucuzu önceden seçilir. Teklif 15 gün geçerlidir.
2. **Poliçe talebi:** Doğrudan kesim yetkisi olmayan bayi teklifi acenteye gönderir. Acente
   **poliçeyi keser** ya da gerekçe yazarak **reddeder**. Bayi düzeltip yeniden talep gönderebilir.
3. **Poliçe kesme:** Tahsilat ve bilgilendirme onayı işaretlenmeden poliçe kesilmez. Seçilen her ürün
   için ayrı poliçe numarası üretilir (`DEMO-TRF/KSK/FKZ-yıl-sıra`), süre 1 yıldır.
4. **İptal:** Yalnızca acente yapar. Gün esaslı iade hesaplanır, prim ve komisyon iadeleri rapordan düşülür.
5. **Süresi dolan teklif** güncel tarifeyle yeniden hesaplanınca tekrar kullanılabilir.

## Roller

| | Acente | Bayi |
|---|---|---|
| Teklif alma | Tüm bayiler adına | Yalnız kendi adına |
| Görülen kayıtlar | Hepsi | Yalnız kendi bayisinin |
| Poliçe kesme | Evet | Yalnız "doğrudan kesim" açıksa |
| Talep reddetme, iptal, tarife, bayi yönetimi | Evet | Hayır |
| Komisyon görünümü | Acente komisyonu + bayi payı | Yalnız bayi payı |

Üst şeritteki **Kullanıcı** listesinden roller arasında geçilir (demo: parola yok).

## Doğrulamalar

T.C. kimlik no algoritma kontrolü, cep telefonu (5XX…), plaka (01–81 il kodu), 17 karakterli şasi no
(I/O/Q yok), en az 16 yaş, model yılı, geçmiş başlangıç tarihi engeli, kasko için araç bedeli.
Listelerde T.C. kimlik no maskelenir.

## Dosyalar

```
index.html        Uygulama kabuğu
css/app.css       Görünüm (masaüstü, 720px, telefon, yazdırma)
js/pricing.js     Prim hesabı ve gün esaslı iade (saf fonksiyonlar)
js/validation.js  Form doğrulamaları
js/store.js       İş kuralları: teklif, talep, red, kesim, iptal, rapor, yetkiler, localStorage
js/app.js         Ekranlar
tests/            Node test runner ile çekirdek testleri
```

## Gerçek kullanıma geçiş için gerekenler

- Sigorta şirketlerinin web servis (teklif/poliçe) entegrasyonu ve acente yetki belgesi; trafik ve kasko için
  SBM sorguları (basamak, hasar geçmişi, araç bilgisi) şirket servisleri üzerinden gelir.
- Gerçek tarife ve vergi kalemleri (BSMV, THGF vb.) şirketten alınmalı; demo tarife yalnızca örnektir.
- Sunucu tarafı veritabanı, parolalı giriş ve KVKK kapsamında aydınlatma/açık rıza kayıtları.
- Tahsilat (kredi kartı / POS) entegrasyonu ve resmî poliçe PDF'i şirket sisteminden alınmalı.
