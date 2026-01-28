// Ana Uygulama Modülü

const App = {
    // Uygulama durumu
    state: {
        prayerData: null,
        currentPrayer: null,
        nextPrayer: null,
        countdownInterval: null,
        clockInterval: null,
        deferredPrompt: null
    },

    /**
     * Uygulamayı başlat
     */
    async init() {
        console.log('🕌 Namaz Vakitleri Uygulaması başlatılıyor...');
        
        try {
            // Service Worker'ı kaydet
            this.registerServiceWorker();
            
            // PWA yükleme prompt'unu ayarla
            this.setupInstallPrompt();
            
            // Modülleri başlat
            Notifications.init();
            Qibla.init();
            
            // Event listener'ları ekle
            this.setupEventListeners();
            
            // Namaz vakitlerini yükle
            await this.loadPrayerTimes();
            
            // Saat ve geri sayımı başlat
            this.startClock();
            this.startCountdown();
            
            // Zikir sayacını yükle
            this.loadDhikrCounter();
            
            // İstatistikleri güncelle
            this.updateStatistics();
            
            // Günlük zikri göster
            this.showDailyDhikr();
            
            console.log('✅ Uygulama başarıyla başlatıldı');
            
        } catch (error) {
            console.error('❌ Başlatma hatası:', error);
            Utils.showError('Uygulama başlatılamadı: ' + error.message);
        }
    },

    /**
     * Service Worker'ı kaydet
     */
    async registerServiceWorker() {
        if ('serviceWorker' in navigator) {
            try {
                const registration = await navigator.serviceWorker.register('/sw.js');
                console.log('✅ Service Worker kaydedildi:', registration.scope);
                
                // Güncelleme kontrolü
                registration.addEventListener('updatefound', () => {
                    const newWorker = registration.installing;
                    newWorker.addEventListener('statechange', () => {
                        if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                            // Yeni versiyon mevcut
                            Utils.showSuccess('Yeni versiyon mevcut! Sayfayı yenileyin.');
                        }
                    });
                });
            } catch (error) {
                console.error('❌ Service Worker kayıt hatası:', error);
            }
        }
    },

    /**
     * PWA yükleme prompt'unu ayarla
     */
    setupInstallPrompt() {
        // beforeinstallprompt olayını dinle
        window.addEventListener('beforeinstallprompt', (e) => {
            // Otomatik prompt'u engelle
            e.preventDefault();
            
            // Daha sonra kullanmak üzere sakla
            this.state.deferredPrompt = e;
            
            // Kendi prompt'umuzu göster
            this.showInstallPrompt();
        });

        // Yükleme butonuna tıklama
        const installBtn = document.getElementById('installBtn');
        installBtn?.addEventListener('click', () => this.installApp());

        // Reddetme butonuna tıklama
        const dismissBtn = document.getElementById('dismissBtn');
        dismissBtn?.addEventListener('click', () => this.dismissInstallPrompt());

        // Uygulama yüklendikten sonra
        window.addEventListener('appinstalled', () => {
            console.log('✅ Uygulama yüklendi');
            this.state.deferredPrompt = null;
            this.hideInstallPrompt();
            Utils.showSuccess('🎉 Uygulama ana ekrana eklendi!');
        });

        // iOS Safari için manuel talimat
        if (this.isIOS() && !this.isInStandaloneMode()) {
            setTimeout(() => {
                this.showIOSInstallInstructions();
            }, 3000);
        }
    },

    /**
     * Yükleme prompt'unu göster
     */
    showInstallPrompt() {
        const prompt = document.getElementById('installPrompt');
        if (prompt) {
            prompt.style.display = 'block';
        }
    },

    /**
     * Yükleme prompt'unu gizle
     */
    hideInstallPrompt() {
        const prompt = document.getElementById('installPrompt');
        if (prompt) {
            prompt.style.display = 'none';
        }
    },

    /**
     * Prompt'u reddet
     */
    dismissInstallPrompt() {
        this.hideInstallPrompt();
        // 7 gün sonra tekrar göster
        localStorage.setItem('installPromptDismissed', Date.now().toString());
    },

    /**
     * Uygulamayı yükle
     */
    async installApp() {
        if (!this.state.deferredPrompt) {
            console.warn('Yükleme prompt\'u mevcut değil');
            return;
        }

        // Prompt'u göster
        this.state.deferredPrompt.prompt();

        // Kullanıcının seçimini bekle
        const { outcome } = await this.state.deferredPrompt.userChoice;
        console.log(`Kullanıcı seçimi: ${outcome}`);

        if (outcome === 'accepted') {
            this.hideInstallPrompt();
        }

        // Prompt'u temizle
        this.state.deferredPrompt = null;
    },

    /**
     * iOS cihaz kontrolü
     */
    isIOS() {
        return /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
    },

    /**
     * Standalone mode kontrolü
     */
    isInStandaloneMode() {
        return window.matchMedia('(display-mode: standalone)').matches || 
               window.navigator.standalone === true;
    },

    /**
     * iOS için kurulum talimatları
     */
    showIOSInstallInstructions() {
        const prompt = document.getElementById('installPrompt');
        if (prompt && !this.isInStandaloneMode()) {
            const content = prompt.querySelector('.install-prompt-content');
            if (content) {
                content.innerHTML = `
                    <div class="install-icon">🍎</div>
                    <div class="install-text">
                        <h4>Ana Ekrana Ekle</h4>
                        <p>Safari'de <strong>Paylaş</strong> butonuna basın ve <strong>"Ana Ekrana Ekle"</strong> seçeneğini seçin</p>
                    </div>
                    <div class="install-actions">
                        <button id="dismissBtn" class="dismiss-btn" onclick="App.dismissInstallPrompt()" style="width: 100%;">Anladım</button>
                    </div>
                `;
                prompt.style.display = 'block';
            }
        }
    },

    /**
     * Event listener'ları ayarla
     */
    setupEventListeners() {
        // Ayarlar butonu
        const settingsBtn = document.getElementById('settingsBtn');
        settingsBtn?.addEventListener('click', () => this.openSettings());

        // Konum butonu
        const locationBtn = document.getElementById('locationBtn');
        locationBtn?.addEventListener('click', () => this.updateLocation());

        // Bildirim butonu
        const notificationBtn = document.getElementById('notificationBtn');
        notificationBtn?.addEventListener('click', () => this.toggleNotifications());

        // Modal kapatma
        const closeSettings = document.getElementById('closeSettings');
        closeSettings?.addEventListener('click', () => this.closeSettings());

        // Modal dışı tıklama
        const modal = document.getElementById('settingsModal');
        modal?.addEventListener('click', (e) => {
            if (e.target === modal) this.closeSettings();
        });

        // Ayar değişiklikleri
        this.setupSettingsListeners();

        // Zikir sayacı
        const dhikrCounter = document.getElementById('dhikrCounter');
        dhikrCounter?.addEventListener('click', () => this.incrementDhikr());

        // Namaz checkbox'ları için event delegation
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('prayer-check')) {
                const prayerKey = e.target.dataset.prayer;
                this.togglePrayerCheck(prayerKey);
            }
        });

        // Sayfa yeniden odaklandığında güncelle
        document.addEventListener('visibilitychange', () => {
            if (!document.hidden) {
                this.refreshData();
            }
        });

        // Offline/Online durumu
        window.addEventListener('online', () => {
            Utils.showSuccess('İnternet bağlantısı geri geldi');
            this.loadPrayerTimes();
        });

        window.addEventListener('offline', () => {
            Utils.showError('İnternet bağlantısı yok. Önbellek kullanılıyor.');
        });
    },

    /**
     * Ayar değişikliklerini dinle
     */
    setupSettingsListeners() {
        // Bildirimler
        const notifToggle = document.getElementById('notificationsEnabled');
        notifToggle?.addEventListener('change', async (e) => {
            const settings = Storage.getSettings();
            settings.notificationsEnabled = e.target.checked;
            Storage.saveSettings(settings);
            
            await Notifications.toggle(e.target.checked);
        });

        // Karanlık mod
        const darkModeToggle = document.getElementById('darkModeToggle');
        darkModeToggle?.addEventListener('change', (e) => {
            const settings = Storage.getSettings();
            settings.darkMode = e.target.checked;
            Storage.saveSettings(settings);
            // Karanlık mod zaten varsayılan olarak aktif
        });

        // Hesaplama metodu
        const calcMethod = document.getElementById('calculationMethod');
        calcMethod?.addEventListener('change', async (e) => {
            const settings = Storage.getSettings();
            settings.calculationMethod = parseInt(e.target.value);
            Storage.saveSettings(settings);
            
            Utils.showSuccess('Hesaplama metodu güncellendi');
            await this.loadPrayerTimes(true);
        });
    },

    /**
     * Namaz vakitlerini yükle
     */
    async loadPrayerTimes(forceUpdate = false) {
        const container = document.getElementById('prayerTimesGrid');
        
        if (!container) return;

        try {
            // Veri al
            const data = await PrayerTimes.get(forceUpdate);
            this.state.prayerData = data;

            // Tarihleri güncelle
            this.updateDates(data);

            // Namaz vakitlerini göster
            this.displayPrayerTimes(data);

            // Şu anki ve sonraki vakti bul
            this.updateCurrentPrayer(data);

        } catch (error) {
            console.error('Namaz vakitleri yükleme hatası:', error);
            Utils.showError('Namaz vakitleri yüklenemedi');
            
            // Hata durumunda göster
            container.innerHTML = `
                <div style="grid-column: 1/-1; text-align: center; padding: 3rem;">
                    <p style="color: var(--accent-gold); font-size: 1.2rem;">
                        Namaz vakitleri yüklenirken bir hata oluştu.
                    </p>
                    <button onclick="App.loadPrayerTimes(true)" style="
                        margin-top: 1rem;
                        padding: 0.8rem 2rem;
                        background: var(--accent-teal);
                        border: none;
                        border-radius: 10px;
                        color: white;
                        cursor: pointer;
                        font-size: 1rem;
                    ">Tekrar Dene</button>
                </div>
            `;
        }
    },

    /**
     * Tarihleri güncelle
     */
    updateDates(data) {
        const gregorianDate = document.getElementById('gregorianDate');
        const hijriDate = document.getElementById('hijriDate');

        if (gregorianDate) {
            gregorianDate.textContent = PrayerTimes.getGregorianDate(data);
        }

        if (hijriDate) {
            hijriDate.textContent = PrayerTimes.getHijriDate(data);
        }
    },

    /**
     * Namaz vakitlerini görüntüle
     */
    displayPrayerTimes(data) {
        const container = document.getElementById('prayerTimesGrid');
        
        if (!container) return;

        const prayers = PrayerTimes.getAllPrayers(data);
        const stats = Storage.getPrayerStats();
        const currentInfo = Utils.getCurrentPrayer(data.timings);

        container.innerHTML = '';

        prayers.forEach((prayer, index) => {
            const card = document.createElement('div');
            card.className = 'prayer-card';
            card.style.animationDelay = `${index * 0.1}s`;

            // Geçmiş vakit kontrolü
            const isPassed = PrayerTimes.hasPassed(prayer.time);
            if (isPassed) {
                card.classList.add('passed');
            }

            // Şu anki vakit kontrolü
            const isCurrent = currentInfo && currentInfo.current === prayer.key;
            if (isCurrent) {
                card.classList.add('current');
            }

            // Kılındı mı kontrolü
            const isPrayed = stats.today.prayed.includes(prayer.key);

            card.innerHTML = `
                <div class="prayer-header">
                    <div class="prayer-name">
                        <span class="prayer-icon">${prayer.icon}</span>
                        ${prayer.name}
                    </div>
                    ${prayer.key !== 'Sunrise' && prayer.key !== 'Imsak' ? `
                        <div class="prayer-check ${isPrayed ? 'checked' : ''}" data-prayer="${prayer.key}">
                            ${isPrayed ? '✓' : ''}
                        </div>
                    ` : ''}
                </div>
                <div class="prayer-time">${prayer.time}</div>
                <div class="prayer-description">${prayer.description}</div>
                ${isCurrent ? '<div class="current-badge">Şu Anki Vakit</div>' : ''}
            `;

            container.appendChild(card);
        });
    },

    /**
     * Şu anki ve sonraki vakti güncelle
     */
    updateCurrentPrayer(data) {
        const nextPrayerNameEl = document.getElementById('nextPrayerName');
        
        const nextPrayer = PrayerTimes.getNextPrayer(data);
        
        if (nextPrayer && nextPrayerNameEl) {
            this.state.nextPrayer = nextPrayer;
            nextPrayerNameEl.textContent = `${nextPrayer.icon} ${nextPrayer.name}`;
        }
    },

    /**
     * Dijital saati başlat
     */
    startClock() {
        const updateClock = () => {
            const now = new Date();
            const hours = now.getHours().toString().padStart(2, '0');
            const minutes = now.getMinutes().toString().padStart(2, '0');
            const seconds = now.getSeconds().toString().padStart(2, '0');

            const clockEl = document.getElementById('digitalClock');
            if (clockEl) {
                clockEl.textContent = `${hours}:${minutes}:${seconds}`;
            }
        };

        updateClock();
        this.state.clockInterval = setInterval(updateClock, 1000);
    },

    /**
     * Geri sayımı başlat
     */
    startCountdown() {
        const updateCountdown = () => {
            if (!this.state.nextPrayer) return;

            const remaining = Utils.calculateTimeRemaining(this.state.nextPrayer.time);
            
            const countdownEl = document.getElementById('countdown');
            if (countdownEl) {
                countdownEl.textContent = Utils.formatCountdown(
                    remaining.hours,
                    remaining.minutes,
                    remaining.seconds
                );
            }

            // Vakit girdiğinde yenile
            if (remaining.total <= 0) {
                this.refreshData();
            }
        };

        updateCountdown();
        this.state.countdownInterval = setInterval(updateCountdown, 1000);
    },

    /**
     * Verileri yenile
     */
    async refreshData() {
        await this.loadPrayerTimes();
        this.updateStatistics();
    },

    /**
     * İstatistikleri güncelle
     */
    updateStatistics() {
        const stats = Storage.getPrayerStats();

        // Bugün kılınan
        const prayedTodayEl = document.getElementById('prayedToday');
        if (prayedTodayEl) {
            prayedTodayEl.textContent = `${stats.today.prayed.length}/${stats.today.total}`;
        }

        // Seri
        const streakEl = document.getElementById('streak');
        if (streakEl) {
            streakEl.textContent = stats.streak;
        }

        // Aylık
        const monthlyEl = document.getElementById('monthlyStats');
        if (monthlyEl) {
            const percentage = Utils.calculatePercentage(stats.monthly.prayed, stats.monthly.total);
            monthlyEl.textContent = `${percentage}%`;
        }
    },

    /**
     * Namaz kılındı işaretle
     */
    togglePrayerCheck(prayerKey) {
        const stats = Storage.markPrayerAsPrayed(prayerKey);
        
        // Görünümü güncelle
        this.displayPrayerTimes(this.state.prayerData);
        this.updateStatistics();
        
        Utils.showSuccess('Namaz kaydedildi');
    },

    /**
     * Zikir sayacını yükle
     */
    loadDhikrCounter() {
        const count = Storage.getDhikrCount();
        const counterEl = document.getElementById('counterValue');
        
        if (counterEl) {
            counterEl.textContent = count;
        }
    },

    /**
     * Zikir sayacını artır
     */
    incrementDhikr() {
        let count = Storage.getDhikrCount();
        count++;
        Storage.saveDhikrCount(count);
        
        const counterEl = document.getElementById('counterValue');
        if (counterEl) {
            counterEl.textContent = count;
            
            // Animasyon
            counterEl.style.transform = 'scale(1.2)';
            setTimeout(() => {
                counterEl.style.transform = 'scale(1)';
            }, 200);
        }

        // 33 ve 100'ün katlarında tebrik
        if (count % 100 === 0) {
            Utils.showSuccess(`🎉 ${count} zikir tamamlandı! Maşallah`);
        } else if (count % 33 === 0) {
            Utils.showSuccess(`✨ ${count} zikir!`);
        }
    },

    /**
     * Günlük zikri göster
     */
    showDailyDhikr() {
        const dhikr = Utils.randomElement(CONFIG.dhikrs);
        
        const arabicEl = document.getElementById('dhikrArabic');
        const turkishEl = document.getElementById('dhikrTurkish');
        const meaningEl = document.getElementById('dhikrMeaning');

        if (arabicEl) arabicEl.textContent = dhikr.arabic;
        if (turkishEl) turkishEl.textContent = dhikr.turkish;
        if (meaningEl) meaningEl.textContent = dhikr.meaning;
    },

    /**
     * Ayarları aç
     */
    openSettings() {
        const modal = document.getElementById('settingsModal');
        if (modal) {
            modal.classList.add('active');
            
            // Mevcut ayarları yükle
            const settings = Storage.getSettings();
            
            const notifToggle = document.getElementById('notificationsEnabled');
            const darkModeToggle = document.getElementById('darkModeToggle');
            const calcMethod = document.getElementById('calculationMethod');
            
            if (notifToggle) notifToggle.checked = settings.notificationsEnabled;
            if (darkModeToggle) darkModeToggle.checked = settings.darkMode;
            if (calcMethod) calcMethod.value = settings.calculationMethod;
        }
    },

    /**
     * Ayarları kapat
     */
    closeSettings() {
        const modal = document.getElementById('settingsModal');
        if (modal) {
            modal.classList.remove('active');
        }
    },

    /**
     * Konumu güncelle
     */
    async updateLocation() {
        try {
            Utils.showSuccess('Konum alınıyor...');
            
            const result = await Qibla.getCurrentLocationAndCalculate();
            
            await this.loadPrayerTimes(true);
            
            Utils.showSuccess('Konum güncellendi');
            
        } catch (error) {
            console.error('Konum güncelleme hatası:', error);
            Utils.showError('Konum alınamadı. Lütfen konum izinlerini kontrol edin.');
        }
    },

    /**
     * Bildirimleri aç/kapa
     */
    async toggleNotifications() {
        const settings = Storage.getSettings();
        const newState = !settings.notificationsEnabled;
        
        const success = await Notifications.toggle(newState);
        
        if (success) {
            settings.notificationsEnabled = newState;
            Storage.saveSettings(settings);
        }
    }
};

// Sayfa yüklendiğinde uygulamayı başlat
document.addEventListener('DOMContentLoaded', () => {
    App.init();
});

// Global erişim için
window.App = App;
