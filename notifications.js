// Bildirimler Modülü

const Notifications = {
    // Bildirim izni durumu
    permission: 'default',
    
    // Zamanlanmış bildirimler
    scheduledNotifications: [],

    /**
     * Modülü başlat
     */
    init() {
        this.checkPermission();
        this.loadSettings();
    },

    /**
     * Bildirim iznini kontrol et
     */
    checkPermission() {
        if (!('Notification' in window)) {
            console.warn('Bu tarayıcı bildirimleri desteklemiyor');
            return;
        }
        
        this.permission = Notification.permission;
    },

    /**
     * Bildirim izni iste
     */
    async requestPermission() {
        if (!('Notification' in window)) {
            Utils.showError('Tarayıcınız bildirimleri desteklemiyor');
            return false;
        }

        try {
            const permission = await Notification.requestPermission();
            this.permission = permission;
            
            if (permission === 'granted') {
                Utils.showSuccess('Bildirimler açıldı');
                this.scheduleAllPrayers();
                return true;
            } else if (permission === 'denied') {
                Utils.showError('Bildirim izni reddedildi');
                return false;
            }
            
            return false;
        } catch (error) {
            console.error('İzin hatası:', error);
            Utils.showError('Bildirim izni alınamadı');
            return false;
        }
    },

    /**
     * Bildirim gönder
     */
    send(title, body, icon = '🕌') {
        if (this.permission !== 'granted') {
            console.warn('Bildirim izni yok');
            return;
        }

        try {
            const notification = new Notification(title, {
                body: body,
                icon: icon,
                badge: icon,
                tag: 'prayer-time',
                requireInteraction: false,
                silent: false
            });

            notification.onclick = () => {
                window.focus();
                notification.close();
            };

            // 10 saniye sonra otomatik kapat
            setTimeout(() => notification.close(), 10000);
            
        } catch (error) {
            console.error('Bildirim hatası:', error);
        }
    },

    /**
     * Test bildirimi gönder
     */
    sendTest() {
        this.send(
            '🕌 Test Bildirimi',
            'Bildirimler başarıyla çalışıyor!',
            '✅'
        );
    },

    /**
     * Namaz vakti bildirimi
     */
    notifyPrayerTime(prayerName, prayerIcon) {
        const messages = [
            `${prayerName} vakti girdi`,
            `${prayerName} namazı vakti`,
            `${prayerName} vakti geldi`
        ];
        
        const message = Utils.randomElement(messages);
        
        this.send(
            `${prayerIcon} ${prayerName} Vakti`,
            message,
            prayerIcon
        );
        
        // Titreşim (mobil cihazlarda)
        if (navigator.vibrate) {
            navigator.vibrate([200, 100, 200]);
        }
        
        // Ses (isteğe bağlı)
        this.playSound();
    },

    /**
     * Namaz vakti yaklaştı bildirimi
     */
    notifyUpcoming(prayerName, minutesLeft) {
        this.send(
            '⏰ Yaklaşan Namaz Vakti',
            `${prayerName} vaktine ${minutesLeft} dakika kaldı`,
            '⏰'
        );
    },

    /**
     * Tüm namaz vakitleri için bildirimleri planla
     */
    async scheduleAllPrayers() {
        try {
            const data = await PrayerTimes.get();
            
            if (!data || !data.timings) {
                console.error('Namaz vakitleri verisi yok');
                return;
            }

            // Önceki bildirimleri temizle
            this.clearScheduled();

            const settings = Storage.getSettings();
            const beforeMinutes = CONFIG.notifications.beforeMinutes;

            // Her namaz vakti için bildirim planla
            CONFIG.prayerOrder.forEach(prayerKey => {
                const prayer = CONFIG.prayers[prayerKey];
                const time = Utils.formatTime(data.timings[prayerKey]);
                
                if (!time) return;

                // Vakit girdiğinde bildirim
                this.scheduleNotification(time, () => {
                    this.notifyPrayerTime(prayer.name, prayer.icon);
                });

                // X dakika önce bildirim (ayarlarda açıksa)
                if (settings.notificationsEnabled && beforeMinutes > 0) {
                    const [hours, minutes] = time.split(':').map(Number);
                    const notifyTime = new Date();
                    notifyTime.setHours(hours, minutes - beforeMinutes, 0, 0);
                    
                    const notifyTimeStr = `${notifyTime.getHours().toString().padStart(2, '0')}:${notifyTime.getMinutes().toString().padStart(2, '0')}`;
                    
                    this.scheduleNotification(notifyTimeStr, () => {
                        this.notifyUpcoming(prayer.name, beforeMinutes);
                    });
                }
            });

        } catch (error) {
            console.error('Bildirim planlama hatası:', error);
        }
    },

    /**
     * Belirli bir saat için bildirim planla
     */
    scheduleNotification(time, callback) {
        const [hours, minutes] = time.split(':').map(Number);
        const now = new Date();
        const scheduledTime = new Date();
        scheduledTime.setHours(hours, minutes, 0, 0);

        // Eğer saat geçmişse yarına ayarla
        if (scheduledTime < now) {
            scheduledTime.setDate(scheduledTime.getDate() + 1);
        }

        const delay = scheduledTime - now;

        if (delay > 0) {
            const timeoutId = setTimeout(() => {
                callback();
            }, delay);

            this.scheduledNotifications.push(timeoutId);
        }
    },

    /**
     * Planlanmış bildirimleri temizle
     */
    clearScheduled() {
        this.scheduledNotifications.forEach(id => clearTimeout(id));
        this.scheduledNotifications = [];
    },

    /**
     * Ayarları yükle
     */
    loadSettings() {
        const settings = Storage.getSettings();
        
        if (settings.notificationsEnabled && this.permission === 'granted') {
            this.scheduleAllPrayers();
        }
    },

    /**
     * Bildirim sesini çal (isteğe bağlı)
     */
    playSound() {
        const settings = Storage.getSettings();
        
        if (!CONFIG.notifications.sound || !settings.notificationsEnabled) {
            return;
        }

        // Basit bip sesi (AudioContext kullanarak)
        try {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();

            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);

            oscillator.frequency.value = 800;
            oscillator.type = 'sine';

            gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);

            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.5);
        } catch (error) {
            console.error('Ses çalma hatası:', error);
        }
    },

    /**
     * Günlük hatırlatma (sabah bildirimi)
     */
    scheduleDailyReminder() {
        // Her gün sabah 6'da günlük hatırlatma
        const now = new Date();
        const tomorrow = new Date(now);
        tomorrow.setDate(tomorrow.getDate() + 1);
        tomorrow.setHours(6, 0, 0, 0);

        const delay = tomorrow - now;

        setTimeout(() => {
            this.send(
                '🌅 Günaydın!',
                'Bugünün namaz vakitleri güncellendi',
                '🌅'
            );
            
            // Bir sonraki gün için tekrar planla
            this.scheduleDailyReminder();
        }, delay);
    },

    /**
     * Bildirimleri aç/kapa
     */
    async toggle(enabled) {
        if (enabled) {
            // Bildirimler açılıyor
            if (this.permission !== 'granted') {
                const granted = await this.requestPermission();
                if (!granted) return false;
            }
            
            await this.scheduleAllPrayers();
            Utils.showSuccess('Bildirimler açıldı');
            return true;
            
        } else {
            // Bildirimler kapatılıyor
            this.clearScheduled();
            Utils.showSuccess('Bildirimler kapatıldı');
            return true;
        }
    },

    /**
     * Service Worker kaydı (Progressive Web App için)
     */
    async registerServiceWorker() {
        if (!('serviceWorker' in navigator)) {
            console.warn('Service Worker desteklenmiyor');
            return;
        }

        try {
            const registration = await navigator.serviceWorker.register('/sw.js');
            console.log('Service Worker kaydedildi:', registration);
            return registration;
        } catch (error) {
            console.error('Service Worker kayıt hatası:', error);
        }
    }
};

// Dışa aktarma
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Notifications;
}
