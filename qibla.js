// Kıble Yönü Modülü

const Qibla = {
    // Kıble açısı
    angle: null,
    
    // Cihaz oryantasyonu
    deviceOrientation: 0,
    
    // Pusulayı başlat
    init() {
        const location = Storage.getLocation();
        this.calculateQibla(location.latitude, location.longitude);
        this.setupCompass();
    },

    /**
     * Kıble açısını hesapla
     */
    calculateQibla(latitude, longitude) {
        this.angle = Utils.calculateQiblaDirection(latitude, longitude);
        this.updateDisplay();
        return this.angle;
    },

    /**
     * Pusulanın görsel güncellemesi
     */
    updateDisplay() {
        const qiblaInfo = document.getElementById('qiblaInfo');
        
        if (!qiblaInfo) return;
        
        const direction = Utils.getDirectionName(this.angle);
        
        qiblaInfo.innerHTML = `
            <div class="qibla-degree">${this.angle}°</div>
            <div class="qibla-text">Kıble yönü ${direction} yönünde</div>
        `;
    },

    /**
     * Cihaz pusulasını ayarla
     */
    setupCompass() {
        // DeviceOrientation API desteği kontrolü
        if (!window.DeviceOrientationEvent) {
            console.warn('Cihaz oryantasyonu desteklenmiyor');
            this.showStaticCompass();
            return;
        }

        // iOS 13+ için izin kontrolü
        if (typeof DeviceOrientationEvent.requestPermission === 'function') {
            this.requestOrientationPermission();
        } else {
            // Android ve eski iOS için doğrudan dinle
            this.startListening();
        }
    },

    /**
     * iOS için oryantasyon izni iste
     */
    async requestOrientationPermission() {
        try {
            const permission = await DeviceOrientationEvent.requestPermission();
            
            if (permission === 'granted') {
                this.startListening();
            } else {
                console.warn('Oryantasyon izni reddedildi');
                this.showStaticCompass();
            }
        } catch (error) {
            console.error('İzin hatası:', error);
            this.showStaticCompass();
        }
    },

    /**
     * Oryantasyon dinlemeyi başlat
     */
    startListening() {
        if (window.DeviceOrientationEvent) {
            window.addEventListener('deviceorientation', (event) => {
                this.handleOrientation(event);
            }, true);
        }
        
        // Compass API desteği (bazı tarayıcılarda)
        if ('ondeviceorientationabsolute' in window) {
            window.addEventListener('deviceorientationabsolute', (event) => {
                this.handleOrientation(event);
            }, true);
        }
    },

    /**
     * Oryantasyon değişikliklerini işle
     */
    handleOrientation(event) {
        let compass = event.webkitCompassHeading || event.alpha;
        
        if (compass === null) {
            this.showStaticCompass();
            return;
        }
        
        // Android için düzeltme
        if (event.absolute && event.alpha !== null) {
            compass = 360 - event.alpha;
        }
        
        this.deviceOrientation = compass;
        this.rotateCompass(compass);
    },

    /**
     * Pusulayı döndür
     */
    rotateCompass(deviceHeading) {
        const compass = document.getElementById('compass');
        
        if (!compass) return;
        
        // Kıble açısı - cihaz yönü = gösterilecek açı
        const rotation = this.angle - deviceHeading;
        
        // Pusulayı döndür (ters yönde çünkü iğne sabit, pusula döner)
        compass.style.transform = `rotate(${-deviceHeading}deg)`;
        
        // İğneyi kıble yönüne göre ayarla
        const needle = compass.querySelector('.compass-needle');
        if (needle) {
            needle.style.transform = `translate(-50%, -100%) rotate(${rotation}deg)`;
        }
        
        // Kıble yönünde miyiz kontrolü (±5 derece tolerans)
        if (Math.abs(rotation) < 5 || Math.abs(rotation) > 355) {
            compass.style.borderColor = '#2ecc71'; // Yeşil - doğru yön
            if (navigator.vibrate) {
                navigator.vibrate(100); // Titreşim
            }
        } else {
            compass.style.borderColor = '#1a7a7a'; // Normal renk
        }
    },

    /**
     * Statik pusula göster (cihaz desteği yoksa)
     */
    showStaticCompass() {
        const compass = document.getElementById('compass');
        
        if (!compass) return;
        
        // İğneyi kıble yönüne sabitle
        const needle = compass.querySelector('.compass-needle');
        if (needle) {
            needle.style.transform = `translate(-50%, -100%) rotate(${this.angle}deg)`;
        }
        
        // Bilgi mesajı ekle
        const qiblaInfo = document.getElementById('qiblaInfo');
        if (qiblaInfo) {
            const existingText = qiblaInfo.querySelector('.qibla-text');
            if (existingText) {
                existingText.innerHTML += '<br><small>(Cihaz pusulası kullanılamıyor)</small>';
            }
        }
    },

    /**
     * Konum değiştiğinde kıbleyi güncelle
     */
    updateLocation(latitude, longitude) {
        this.calculateQibla(latitude, longitude);
    },

    /**
     * Pusulayı kalibrasyon uyarısı
     */
    showCalibrationHint() {
        const hint = document.createElement('div');
        hint.style.cssText = `
            position: fixed;
            bottom: 20px;
            left: 50%;
            transform: translateX(-50%);
            background: rgba(26, 122, 122, 0.9);
            color: white;
            padding: 1rem 2rem;
            border-radius: 10px;
            z-index: 1000;
            text-align: center;
            animation: fadeIn 0.3s ease-out;
        `;
        hint.innerHTML = `
            <strong>📱 Pusula Kalibrasyonu</strong><br>
            <small>Cihazınızı 8 şeklinde hareket ettirin</small>
        `;
        
        document.body.appendChild(hint);
        
        setTimeout(() => {
            hint.style.animation = 'fadeOut 0.3s ease-out';
            setTimeout(() => hint.remove(), 300);
        }, 5000);
    },

    /**
     * Doğruluk kontrolü
     */
    checkAccuracy() {
        if (this.deviceOrientation === 0) {
            console.warn('Pusula verisi alınamıyor');
            return false;
        }
        return true;
    },

    /**
     * Manuel kıble yönü ayarlama
     */
    setManualDirection(angle) {
        this.angle = angle;
        this.updateDisplay();
        
        const compass = document.getElementById('compass');
        const needle = compass?.querySelector('.compass-needle');
        
        if (needle) {
            needle.style.transform = `translate(-50%, -100%) rotate(${angle}deg)`;
        }
    },

    /**
     * Anlık konum al ve kıbleyi hesapla
     */
    async getCurrentLocationAndCalculate() {
        return new Promise((resolve, reject) => {
            if (!navigator.geolocation) {
                reject(new Error('Konum servisi desteklenmiyor'));
                return;
            }

            navigator.geolocation.getCurrentPosition(
                (position) => {
                    const lat = position.coords.latitude;
                    const lng = position.coords.longitude;
                    
                    this.calculateQibla(lat, lng);
                    
                    // Konumu kaydet
                    Storage.saveLocation({
                        latitude: lat,
                        longitude: lng,
                        city: 'Geçerli Konum',
                        country: 'Turkey'
                    });
                    
                    resolve({ lat, lng, angle: this.angle });
                },
                (error) => {
                    console.error('Konum alma hatası:', error);
                    reject(error);
                },
                {
                    enableHighAccuracy: true,
                    timeout: 10000,
                    maximumAge: 0
                }
            );
        });
    }
};

// Dışa aktarma
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Qibla;
}
