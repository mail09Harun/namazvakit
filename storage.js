// Local Storage Yönetimi Modülü

const Storage = {
    /**
     * Veri kaydet
     */
    set(key, value) {
        if (!Utils.isLocalStorageAvailable()) {
            console.warn('Local storage kullanılamıyor');
            return false;
        }
        
        try {
            const data = JSON.stringify(value);
            localStorage.setItem(key, data);
            return true;
        } catch (error) {
            console.error('Storage kayıt hatası:', error);
            return false;
        }
    },

    /**
     * Veri al
     */
    get(key, defaultValue = null) {
        if (!Utils.isLocalStorageAvailable()) {
            return defaultValue;
        }
        
        try {
            const data = localStorage.getItem(key);
            return data ? JSON.parse(data) : defaultValue;
        } catch (error) {
            console.error('Storage okuma hatası:', error);
            return defaultValue;
        }
    },

    /**
     * Veri sil
     */
    remove(key) {
        if (!Utils.isLocalStorageAvailable()) {
            return false;
        }
        
        try {
            localStorage.removeItem(key);
            return true;
        } catch (error) {
            console.error('Storage silme hatası:', error);
            return false;
        }
    },

    /**
     * Tüm verileri temizle
     */
    clear() {
        if (!Utils.isLocalStorageAvailable()) {
            return false;
        }
        
        try {
            localStorage.clear();
            return true;
        } catch (error) {
            console.error('Storage temizleme hatası:', error);
            return false;
        }
    },

    /**
     * Namaz istatistikleri kaydet
     */
    savePrayerStats(stats) {
        return this.set(CONFIG.storage.prayerStats, stats);
    },

    /**
     * Namaz istatistikleri al
     */
    getPrayerStats() {
        const defaultStats = {
            today: {
                date: new Date().toDateString(),
                prayed: [],
                total: 5
            },
            streak: 0,
            monthly: {
                prayed: 0,
                total: 0
            },
            history: []
        };
        
        return this.get(CONFIG.storage.prayerStats, defaultStats);
    },

    /**
     * Namaz kılındı olarak işaretle
     */
    markPrayerAsPrayed(prayerName) {
        const stats = this.getPrayerStats();
        const today = new Date().toDateString();
        
        // Yeni gün kontrolü
        if (stats.today.date !== today) {
            // Önceki günü geçmişe ekle
            if (stats.today.prayed.length > 0) {
                stats.history.push({
                    date: stats.today.date,
                    prayed: stats.today.prayed,
                    total: stats.today.total
                });
            }
            
            // Yeni gün için sıfırla
            stats.today = {
                date: today,
                prayed: [],
                total: 5
            };
            
            // Seri hesapla
            if (stats.today.prayed.length === 5) {
                stats.streak++;
            } else {
                stats.streak = 0;
            }
        }
        
        // Namaz ekle (tekrar eklemeyi önle)
        if (!stats.today.prayed.includes(prayerName)) {
            stats.today.prayed.push(prayerName);
        }
        
        // Aylık istatistikleri güncelle
        const currentMonth = new Date().getMonth();
        const monthlyHistory = stats.history.filter(h => {
            const historyDate = new Date(h.date);
            return historyDate.getMonth() === currentMonth;
        });
        
        let monthlyPrayed = stats.today.prayed.length;
        let monthlyTotal = stats.today.total;
        
        monthlyHistory.forEach(h => {
            monthlyPrayed += h.prayed.length;
            monthlyTotal += h.total;
        });
        
        stats.monthly = {
            prayed: monthlyPrayed,
            total: monthlyTotal
        };
        
        this.savePrayerStats(stats);
        return stats;
    },

    /**
     * Ayarları kaydet
     */
    saveSettings(settings) {
        return this.set(CONFIG.storage.settings, settings);
    },

    /**
     * Ayarları al
     */
    getSettings() {
        const defaultSettings = {
            notificationsEnabled: false,
            darkMode: true,
            autoLocationUpdate: false,
            calculationMethod: CONFIG.api.calculationMethod,
            language: 'tr'
        };
        
        return this.get(CONFIG.storage.settings, defaultSettings);
    },

    /**
     * Konum kaydet
     */
    saveLocation(location) {
        return this.set(CONFIG.storage.location, location);
    },

    /**
     * Konum al
     */
    getLocation() {
        return this.get(CONFIG.storage.location, CONFIG.defaultLocation);
    },

    /**
     * Zikir sayacını kaydet
     */
    saveDhikrCount(count) {
        return this.set(CONFIG.storage.dhikrCount, count);
    },

    /**
     * Zikir sayacını al
     */
    getDhikrCount() {
        return this.get(CONFIG.storage.dhikrCount, 0);
    },

    /**
     * Son güncelleme zamanını kaydet
     */
    saveLastUpdate(timestamp) {
        return this.set(CONFIG.storage.lastUpdate, timestamp);
    },

    /**
     * Son güncelleme zamanını al
     */
    getLastUpdate() {
        return this.get(CONFIG.storage.lastUpdate, null);
    },

    /**
     * Güncelleme gerekli mi kontrolü
     */
    needsUpdate(hours = 24) {
        const lastUpdate = this.getLastUpdate();
        if (!lastUpdate) return true;
        
        const now = Date.now();
        const diff = now - lastUpdate;
        const hoursPassed = diff / (1000 * 60 * 60);
        
        return hoursPassed >= hours;
    },

    /**
     * Verileri dışa aktar (JSON)
     */
    exportData() {
        const data = {
            stats: this.getPrayerStats(),
            settings: this.getSettings(),
            location: this.getLocation(),
            dhikrCount: this.getDhikrCount(),
            exportDate: new Date().toISOString()
        };
        
        return JSON.stringify(data, null, 2);
    },

    /**
     * Verileri içe aktar
     */
    importData(jsonString) {
        try {
            const data = JSON.parse(jsonString);
            
            if (data.stats) this.savePrayerStats(data.stats);
            if (data.settings) this.saveSettings(data.settings);
            if (data.location) this.saveLocation(data.location);
            if (data.dhikrCount) this.saveDhikrCount(data.dhikrCount);
            
            return true;
        } catch (error) {
            console.error('İçe aktarma hatası:', error);
            return false;
        }
    }
};

// Dışa aktarma
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Storage;
}
