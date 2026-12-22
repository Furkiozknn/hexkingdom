# Hexkingdom

Gündüz üç altıgen arazi kartı çekip adanı büyüt, gece mezarlardan çıkan iskeletlere karşı kaleni savun.
Tarayıcıda oynanan 3D ada kurma ve savunma oyunu. 15 gece dayanırsan kazanırsın. Türkçe ve İngilizce.

A low-poly 3D island builder and tower defense for the browser: by day, draw three hex cards, grow your island
and place buildings that live off their neighbours; by night, skeletons climb out of their graves. Survive 15 nights.
Free, one HTML file, three.js, plays in English and Turkish.

**Oyna / Play:** https://furkiozknn.github.io/hexkingdom/ · [itch.io](https://furkiozknn.itch.io/hexkingdom)

![Hexkingdom](yayin-gorsel/afis.png)

Tanıtım videosu (30 sn): [yayin-gorsel/tanitim.mp4](yayin-gorsel/tanitim.mp4)

| | |
|---|---|
| ![Gündüz: kartlar, binalar ve denizde bir sal](yayin-gorsel/ekran-1.png) | ![Gece: yıldırım](yayin-gorsel/ekran-3.png) |
| ![İskelet Kral](yayin-gorsel/ekran-4.png) | ![Puan ekranı](yayin-gorsel/ekran-6.png) |

## Nasıl oynanır

- **Kartlar:** her gün orman, çayır, tepe, dağ veya nehirden üç kart gelir, üçünü de kıyıya koyabilirsin. Aynı
  araziye değen kart daha çok malzeme verir, çevresi dolan karo altın kazandırır.
- **Binalar komşusuyla yaşar:** oduncu ormana, maden dağa, su değirmeni nehre komşu olmak ister. Okçu kulesi
  tepede daha uzağa atar. Bir binaya dokununca uygun yerler ve kazancı görünür.
- **Gece:** iskeletler mezarlıklardan kalkıp kırmızı oklarla gösterilen yoldan kaleye yürür. Kuleler ve
  kışladan çıkan askerler savunur; yıldırımı ve toplanma bayrağını sen kullanırsın.
- **Büyük canavarlar:** 5, 10 ve 15. gecelerde. 8 ve 13. gecelerde kanlı ay doğar: düşman hızlıdır, ödül büyüktür.
- **Şafak:** her sabah üç armağandan birini seçersin. Kale üç kez büyütülür, mezarlıklar mühürlenebilir.

- **Denizde buluntular:** iki günde bir açıkta sürüklenen bir sal, kazazedeler ya da eski bir sunak belirir. Adanı
  oraya doğru büyütüp üstüne karo koyarsan yükü, iki okçuyu veya fazladan bir armağanı alırsın. Üç gün sonra giderler.
- **Günün adası:** o gün oynayan herkese aynı kartlar, düşmanlar ve armağanlar gelir; puanını paylaşabilirsin.
- **İkinci şans:** Kolay ve Normal'de kale düşünce oyunda bir kez o günün sabahına dönebilirsin (puan beşte bir azalır).

Kolay, Normal ve Zor; oyun kendiliğinden kaydedilir. 12 nişan ve 15. geceden sonra canavarların birlikte geldiği sonsuz mod var.

## Kontroller

| Eylem | Klavye ve fare | Dokunmatik |
|---|---|---|
| Kart, bina ve yer seç | Tıkla (kartlar için 1, 2, 3) | Dokun |
| Kamerayı kaydır | Sürükle, W A S D veya oklar | Tek parmak |
| Yakınlaştır, döndür | Tekerlek, sağ tuşla sürükle | İki parmak |
| Adayı ortala | H | Üstteki düğme |
| Geceyi başlat | Boşluk | Düğme |
| Yıldırım, toplan (gece) | 1, 2 | Düğmeler |
| Geri al | Ctrl + Z | Düğme |
| Hız, ses | F, M | Üstteki düğmeler |

## Yerelde çalıştırma

`index.html` dosyasına çift tıkla; internet gerekmez. Kaynaktan derlemek için:

```
npm install
npm run build
npm test
```

`npm run dokun` bir oyunu baştan sona yalnızca dokunuşlarla oynar ve işe yaramayan dokunuşu ya da sayfa hatasını bildirir.
`npm run gezi` geri kalan düğmeleri ve klavye kısayollarını dener (dil, hız, ses, geri al, takas, mühür, günün adası, paylaş).
İkisi de Chrome ister; yolu `CHROME` ortam değişkeniyle verilebilir.

## Yapı

- `index.html`: derlenmiş oyun (modeller, yazı tipleri ve kod tek dosyada)
- `src/data.js`: bütün sayılar ve kurallar · `src/sim.js`: oyun mantığı (görüntüden bağımsız)
- `src/world.js`, `actors.js`, `fx.js`: 3D görüntü · `src/ui.js`, `i18n.js`, `style.css`: arayüz ve diller · `src/audio.js`, `music.js`: kodla üretilen sesler ve müzik
- `tools/`: derleme, model paketleme, bot oyuncularla denge ölçümü ve dokunma denetimi · `test/`: mantık testleri
- `DURUM.md`: durum

## Bilinen eksikler

Prototip. Gerçek cihazda yalnızca bir tablette (Galaxy Tab A7) ilk gün denendi, gerçek telefonda denenmedi. Tuş atama yok. Intel UHD ekran kartında 1. günde 56, 13. gecede 43-47 kare/sn ölçüldü.

## Sürüm

- `v0.1.0`: ilk oynanabilir sürüm (yayımlanmadı).
- `v0.2.0`: ilk yayın. Zorluk yeniden ayarlandı, kale geliştirme, zırhlı iskelet, kanlı ay geceleri, İngilizce,
  üç kademeli ses, en iyi skor ve sonucu kopyalama, yatay telefon düzeni, daha az çizim yükü.
- `v0.2.1`: okçu kulesi, mancınık ya da büyücü kulesi seçilince adada boş tepe varsa oyun hata veriyordu; uygun
  yerler parlamıyor, kule tepeye konamıyordu. Düzeltildi.
- `v0.3.0`: denizdeki buluntular, günün adası, puan, nişanlar, ikinci şans, kodla üretilen yeni müzik (gündüz 7/8 ut ve
  kaval, gece davul), gece ışıkları, canavar gelişinde kamera, kalenin yıkılışı. İlk yıldırımdaki takılma giderildi.
  Telefonda nişan bildirimleri başlıkların üstünü kapatmıyor, yardım ekranı dokunma hareketlerini anlatıyor, dokunulan
  kart kalkık kalmıyor.
  Kule seçilince adada boş tepe varsa çıkan hata giderildi (v0.2'de de vardı): uygun yerler parlıyor, kule tepeye konuyor.
  Bozuk kayıt ya da ayar oyunun açılmasını engellemiyor. Canavar sahnesi sırasında dokunmak yalnızca sahneyi kesiyor.
  Canavar gecesinde "Kale saldırı altında" uyarısı canavarın adını örtmüyor.

## Lisans

Kod MIT. Bkz. [LICENSE](LICENSE).

3D modeller ve animasyonlar: [Kay Lousberg (KayKit)](https://kaylousberg.itch.io/), CC0. Ayrıntı: `assets/KAYNAK.txt`.
Yazı tipleri: Alegreya Sans ve Grenze Gotisch (SIL OFL). 3D motoru: three.js (MIT). Sesler ve müzik kodla üretilir.
