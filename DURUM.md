# Hexkingdom: durum (22 Ara 2026, v0.2.0)

Tek `index.html` (4,5 MB), three.js + esbuild. Gündüz ada kur, gece kaleyi savun, 15 gece dayan.

## Testler
- `npm test`: kart, komşuluk, kayıt, gece ve mühür kuralları.
- `npm run denge`: normal malzemeyle oynayan bot oyuncular. Son ölçüm (24'er oyun, kazanma):
  - Kolay: acemi %63, orta %100
  - Normal: acemi %8, orta %58, usta %83
  - Zor: orta %25, usta %50
- Tarayıcıda (başsız): 15 gecenin tamamı, kayıt ve devam, kaybetme ekranı, dışa kapalı çerçeve.
- Dokunma: 360x640, 390x800, 640x360, 844x390, 768x1024, 1280x720. Kart ve bina koyma, iki parmakla yakınlaştırma, yıldırım.
- 13. gecede 254 çizim çağrısı, 336 bin üçgen.

## Bilinen eksikler
- Gerçek telefonda denenmedi. Intel UHD: 1. gün 56,5 kare/sn (Chrome, 1150x734); son geceler ölçülmedi.
- Tuş atama yok.
- Sesler başsız tarayıcıda dinlenemedi.
