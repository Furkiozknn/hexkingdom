# Hexkingdom

Gündüz üç altıgen arazi kartı çekip adanı büyüt, gece mezarlardan çıkan iskeletlere karşı kaleni savun.
Tarayıcıda oynanan 3D ada kurma ve savunma oyunu. 15 gece dayanırsan kazanırsın. Türkçe ve İngilizce.

A low-poly 3D island builder and tower defense for the browser: by day, draw three hex cards, grow your island
and place buildings that live off their neighbours; by night, skeletons climb out of their graves. Survive 15 nights.
Free, one HTML file, three.js, plays in English and Turkish.

**Oyna / Play:** https://furkiozknn.github.io/hexkingdom/ · [itch.io](https://furkiozknn.itch.io/hexkingdom)

![Hexkingdom](yayin-gorsel/afis.png)

Tanıtım videosu (30 sn): [yayin-gorsel/tanitim.mp4](yayin-gorsel/tanitim.mp4)

## Nasıl oynanır

- **Kartlar:** her gün orman, çayır, tepe, dağ veya nehirden üç kart gelir, üçünü de kıyıya koyabilirsin. Aynı
  araziye değen kart daha çok malzeme verir, çevresi dolan karo altın kazandırır.
- **Binalar komşusuyla yaşar:** oduncu ormana, maden dağa, su değirmeni nehre komşu olmak ister. Okçu kulesi
  tepede daha uzağa atar. Bir binaya dokununca uygun yerler ve kazancı görünür.
- **Gece:** iskeletler mezarlıklardan kalkıp kırmızı oklarla gösterilen yoldan kaleye yürür. Kuleler ve
  kışladan çıkan askerler savunur; yıldırımı ve toplanma bayrağını sen kullanırsın.
- **Büyük canavarlar:** 5, 10 ve 15. gecelerde. 8 ve 13. gecelerde kanlı ay doğar: düşman hızlıdır, ödül büyüktür.
- **Şafak:** her sabah üç armağandan birini seçersin. Kale üç kez büyütülür, mezarlıklar mühürlenebilir.

Kolay, Normal ve Zor; oyun her sabah kendiliğinden kaydedilir.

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

## Yapı

- `index.html`: derlenmiş oyun (modeller, yazı tipleri ve kod tek dosyada)
- `src/data.js`: bütün sayılar ve kurallar · `src/sim.js`: oyun mantığı (görüntüden bağımsız)
- `src/world.js`, `actors.js`, `fx.js`: 3D görüntü · `src/ui.js`, `i18n.js`, `style.css`: arayüz ve diller · `src/audio.js`: kodla üretilen sesler
- `tools/`: derleme, model paketleme ve bot oyuncularla denge ölçümü · `test/`: mantık testleri
- `DURUM.md`: durum

## Bilinen eksikler

Prototip. Gerçek telefonda denenmedi. Tuş atama yok. Intel UHD ekran kartında 1. günde 56 kare/sn ölçüldü, son geceler ölçülmedi.

## Sürüm

- `v0.1.0`: ilk oynanabilir sürüm (yayımlanmadı).
- `v0.2.0`: ilk yayın. Zorluk yeniden ayarlandı, kale geliştirme, zırhlı iskelet, kanlı ay geceleri, İngilizce,
  üç kademeli ses, en iyi skor ve sonucu kopyalama, yatay telefon düzeni, daha az çizim yükü.
- `v0.2.1`: okçu kulesi, mancınık ya da büyücü kulesi seçilince adada boş tepe varsa oyun hata veriyordu; uygun
  yerler parlamıyor, kule tepeye konamıyordu. Düzeltildi.

## Lisans

Kod MIT. Bkz. [LICENSE](LICENSE).

3D modeller ve animasyonlar: [Kay Lousberg (KayKit)](https://kaylousberg.itch.io/), CC0. Ayrıntı: `assets/KAYNAK.txt`.
Yazı tipleri: Alegreya Sans ve Grenze Gotisch (SIL OFL). 3D motoru: three.js (MIT). Sesler ve müzik kodla üretilir.
