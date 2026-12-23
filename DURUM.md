# Hexkingdom: durum (22 Ara 2026, v0.3.0)

Tek `index.html` (4,5 MB), three.js + esbuild. Gündüz ada kur, gece kaleyi savun, 15 gece dayan.

## Testler
- `npm test` (17 test): kart, komşuluk, kayıt, gece, buluntular, günün adası, ikinci şans, v0.2 kaydının açılması.
- `npm run dokun`: bir oyunu yalnızca gerçek dokunuşlarla oynayan bot (kart, bina, kale, yıldırım, bayrak, armağan, onarım, ikinci şans, sonsuz mod, ana menü ve devam). Son ölçüm: 390x844 Kolay Türkçe 18. güne kadar 406 dokunuş, 844x390 Normal İngilizce 358 dokunuş, sorun yok. Bu bot, kule seçilince çıkan hatayı buldu.
- `npm run gezi`: botun kullanmadığı düğmeler ve kısayollar, dikey telefon, yatay telefon ve masaüstünde (dil, hız, ses, kart geri alma, yeniden çekme, 1 2 3 Esc Boşluk F M H Ctrl+Z, pazar takası, mühür, yıkma ve geri alınmaları, günün adası, paylaş, ana menü, devam). Ardından arayüzün bütün dallarını dolaşır: her bina seçimi, her karo ve buluntu bilgisi, gündüz, gece, yıkık ve mühürlü hâller, iki dilde. Sonra üç şeye bakar: bir düğmenin 6 piksel yanındaki haritaya dokunuş haritada kalıyor mu (Chrome dokunuşu yakındaki düğmeye yöneltir; tuvaldeki boş click dinleyicisi bunu önler, silinmemeli), sonsuz modda düşen kalenin bitiş yazısı doğru mu, ana menü, armağan ve bitiş pencereleri 568x320, 844x390, 320x568 ve 390x844 boyutlarında kaydırmadan sığıyor mu. Son olarak gerçek tabletten (Galaxy Tab A7, Adreno 610) gelen sonuçların denetimi: görüntü kademesinin hatırlanması, kayan bina çubuğunun solan kenarı, geniş ekranda yardımın sığması. Son ölçüm: 1.008 denetim, sorun yok.
- Sağlamlık: bozuk ya da tanınmayan kayıt, ses, zorluk, en iyi skor, nişan, günün adası ve dil değerleriyle (8 durum) oyun açılıyor ve bir gece oynanıyor. `npm run dokun` açılışta bunu da dener.
- Canavar sahnesi: sahne sürerken dokunuş yalnızca sahneyi keser; aynı dokunuş yıldırım ya da bayrak sayılmaz, gece düğmeleri sahne boyunca dokunulmaz.
- `npm run denge`: normal malzemeyle oynayan bot oyuncular. Son ölçüm (40'ar oyun, kazanma):
  - Kolay: acemi %85, orta %98
  - Normal: acemi %28, orta %60, usta %88
  - Zor: orta %50, usta %68
- Tarayıcıda (başsız): 15 gecenin tamamı, kayıt ve devam, kaybetme ekranı, dışa kapalı çerçeve.
- Dokunma: 360x640, 390x800, 640x360, 844x390, 768x1024, 1280x720. Kart ve bina koyma, iki parmakla yakınlaştırma, yıldırım.
- Arayüz çakışma denetimi: 360x640, 390x800, 412x915, 768x1024, 1000x640, 1280x720, 640x360, 844x390 boyutlarında gündüz, bina seçili, canavar gecesi, kazanma ve şafak ekranları iki bildirimle birlikte ölçüldü. Bildirimler sağ üstte durur; başlık, canavar çubuğu ve ipucuyla çakışmaz. Yatay telefonda bitiş penceresinin boş sağ üst köşesine değer.
- Yeni oyuncu gibi baştan oynama (dikey ve yatay telefon): ilk gün, ilk gece, ilk şafak armağanı. Dokunmatikte üzerine gelme etkisi kapalı, yardım metni dokunma hareketlerini anlatır.
- Ekran gezme denetimi: Türkçe ve İngilizce, 320x568, 360x640, 390x844, 412x915, 568x320, 640x360, 844x390 boyutlarında 17 ekran (ana menü, yardım, nişanlar, ilk gün, kart ve bina seçimi, buluntu, kale, mezarlık, şafak armağanı, canavar gecesi, yıldırım, kaybetme, kazanma, kayıtlı menü). Taşan ya da sığmayan yazı ve çakışan kutu yok. İngilizce kart adları dar ekranda küçülür; kısa ekranda bilgi kutusu açıkken ipucu gizlenir ve kutu kendi içinde kayar.
- 13. gecede 173 çizim çağrısı (gölgeler iki karede bir yenilenir). Işık sayısı sabit; yıldırım ve canavar artık yeni gölgelendirici derletmez.
- Sonsuz mod: 15-31. geceler tarayıcıda oynandı (güçlendirilmiş hileli oyunla), hata ve nesne birikmesi yok. 15. geceden sonra kalabalık yerine güçlü düşman artar; 31. gece 218 yerine 104 düşman.
- Müzik sayısal olarak denetlendi: ut ve kaval notaları 2 sent içinde doğru, tepe seviye 0,50; üretimi en yoğun gecede bir çekirdeğin yaklaşık %12'si.

## Bilinen eksikler
- Gerçek cihaz: yalnızca bir tablette (Samsung Galaxy Tab A7, Adreno 610, Android 12, 800x1333) Android paketiyle 1. gün denendi: 1333x800'de 32-34 kare/sn, açılıştaki menüde 17-24 kare/sn (kademe hatırlanmadan önce). Çökme ve konsol hatası yok; gece savaşı ölçülmedi. Bunun üzerine kademe hatırlama, hafif deniz ve 3. kademe eklendi; yeni sayılar henüz ölçülmedi. Gerçek telefonda denenmedi. Intel UHD (i5-10210U, Chrome 159): v0.2'de 1. gün 56,5 kare/sn; v0.3'te 13. gece 43-47 kare/sn (1522x722, arkada başka programlar çalışırken).
- Tuş atama yok.
- Sesler ve müzik kulakla dinlenemedi, yalnızca ölçüldü.
