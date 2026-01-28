# 🕌 Namaz Vakitleri PWA (Progressive Web App)

Modern, gelişmiş ve mobil uygulamaları gibi çalışan namaz vakitleri web uygulaması.

## ✨ Özellikler

### 📱 PWA (Progressive Web App)
- ✅ **Ana Ekrana Eklenebilir** - Uygulama gibi çalışır
- ✅ **Offline Çalışma** - İnternet bağlantısı olmadan da kullanılabilir
- ✅ **Hızlı Yükleme** - Service Worker ile cache
- ✅ **Push Bildirimleri** - Namaz vakti bildirimleri
- ✅ **Tam Ekran Deneyimi** - Tarayıcı barı olmadan

### 🕌 Ana Özellikler
- 📍 Otomatik konum tespiti (Demirtaş, Bursa)
- ⏰ 6 vakit gösterimi (İmsak, Sabah, Güneş, Öğle, İkindi, Akşam, Yatsı)
- 🕐 Anlık dijital saat
- ⏳ Bir sonraki vakte geri sayım
- 📅 Miladi ve Hicri tarih
- ✅ Namaz takibi (kılınan namazları işaretle)
- 📊 İstatistikler (günlük, seri, aylık)
- 🧭 Kıble pusulası (gerçek zamanlı yön)
- 📿 Zikir sayacı
- 🔔 Ezan vaktinde bildirim
- 📍 GPS konum desteği
- ⚙️ Ayarlar (hesaplama metodu, bildirimler)

## 🚀 Kurulum

### Adım 1: Dosyaları Yerleştirme
Tüm dosyaları bir klasöre koyun:
```
namaz-vakitleri/
├── index.html
├── styles.css
├── manifest.json
├── sw.js
├── config.js
├── utils.js
├── storage.js
├── prayerTimes.js
├── qibla.js
├── notifications.js
├── app.js
├── create-icons.html (ikonları oluşturmak için)
└── README.md
```

### Adım 2: İkonları Oluşturma
1. `create-icons.html` dosyasını tarayıcıda açın
2. Otomatik olarak tüm boyutlarda ikonlar indirilecek
3. İndirilen ikonları ana klasöre koyun

### Adım 3: Web Sunucusunda Çalıştırma

**Önemli:** PWA özellikleri için uygulamanın bir web sunucusunda çalışması gerekir!

#### Seçenek A: Python ile Basit Sunucu
```bash
# Python 3
cd namaz-vakitleri
python -m http.server 8000

# Tarayıcıda: http://localhost:8000
```

#### Seçenek B: Node.js ile
```bash
# http-server yükle
npm install -g http-server

# Sunucuyu başlat
cd namaz-vakitleri
http-server -p 8000

# Tarayıcıda: http://localhost:8000
```

#### Seçenek C: Live Server (VS Code Extension)
1. VS Code'da Live Server eklentisini yükleyin
2. index.html'e sağ tıklayın
3. "Open with Live Server" seçin

#### Seçenek D: Ücretsiz Hosting
- **Netlify**: netlify.com (Sürükle-bırak)
- **Vercel**: vercel.com (GitHub entegrasyonu)
- **GitHub Pages**: github.io (Ücretsiz)
- **Firebase Hosting**: firebase.google.com

## 📱 Telefona Kurulum

### Android (Chrome, Edge, Opera)
1. Tarayıcıda uygulamayı açın
2. Ekranda "Ana Ekrana Ekle" butonu çıkacak
3. "Ekle" butonuna tıklayın
4. Ana ekranınızda uygulama ikonu görünecek

### iOS (Safari)
1. Safari'de uygulamayı açın
2. Alt menüden **Paylaş** butonuna (⬆️) basın
3. **"Ana Ekrana Ekle"** seçeneğini seçin
4. İsim verin ve **"Ekle"** deyin
5. Ana ekranınızda uygulama ikonu görünecek

## ⚙️ Yapılandırma

### Konum Değiştirme
`config.js` dosyasında varsayılan konumu değiştirebilirsiniz:
```javascript
defaultLocation: {
    city: 'İstanbul',  // Şehir adı
    country: 'Turkey',
    latitude: 41.0082,
    longitude: 28.9784
}
```

### Hesaplama Metodu
`config.js` içinde:
```javascript
calculationMethod: 13  // 13 = Türkiye Diyanet
```

Diğer metodlar:
- 2: İslami Dünya Birliği
- 3: Mısır Genel Otorite
- 4: Umm Al-Qura

## 🔧 Teknik Detaylar

### Kullanılan Teknolojiler
- **HTML5** - Yapı
- **CSS3** - Stil ve animasyonlar
- **Vanilla JavaScript** - Mantık (framework yok!)
- **Service Worker** - Offline ve cache
- **Web App Manifest** - PWA özellikleri
- **Geolocation API** - Konum
- **Notification API** - Bildirimler
- **DeviceOrientation API** - Pusula

### API
- **Aladhan Prayer Times API**: https://aladhan.com/prayer-times-api
- Ücretsiz ve hızlı
- Hicri takvim desteği
- Çoklu hesaplama metodları

### Tarayıcı Desteği
- ✅ Chrome 80+
- ✅ Edge 80+
- ✅ Firefox 75+
- ✅ Safari 13+
- ✅ Opera 67+

### Offline Çalışma
Service Worker sayesinde:
- İlk yükleme sonrası offline çalışır
- Namaz vakitleri cache'lenir
- Network bağlantısı yoksa önbellekten gösterir

## 🐛 Sorun Giderme

### "Ana Ekrana Ekle" Butonu Çıkmıyor
- HTTPS veya localhost üzerinden çalıştığınızdan emin olun
- Service Worker'ın kayıtlı olup olmadığını kontrol edin (F12 > Application > Service Workers)
- Tarayıcınızın PWA desteklediğinden emin olun

### Bildirimler Çalışmıyor
1. Tarayıcı izinlerini kontrol edin
2. Ayarlar'dan bildirimleri açın
3. Cihazınızın bildirim ayarlarını kontrol edin

### Kıble Pusulası Çalışmıyor
- Konum izni verin
- Cihazınızın pusulası olduğundan emin olun
- Pusulayı kalibre etmek için cihazı 8 şeklinde çevirin

### Offline Çalışmıyor
- İlk kez online olarak yükleyin
- Service Worker'ın başarıyla kayıtlı olduğundan emin olun
- Console'da (F12) hata kontrolü yapın

## 📄 Lisans

Bu proje MIT lisansı altında açık kaynaklıdır.

## 🤝 Katkıda Bulunma

Geliştirmeler için pull request gönderebilirsiniz:
1. Fork yapın
2. Feature branch oluşturun
3. Commit edin
4. Push edin
5. Pull request açın

## 📧 İletişim

Sorularınız için issue açabilirsiniz.

---

**🕌 Allah kabul eylesin** ❤️
