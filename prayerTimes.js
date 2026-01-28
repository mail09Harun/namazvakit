// Namaz Vakitleri API Modülü

const PrayerTimes = {
    // Mevcut namaz vakitleri verisi
    currentData: null,
    
    /**
     * Namaz vakitlerini API'den al
     */
    async fetch(location = null) {
        try {
            const loc = location || Storage.getLocation();
            const settings = Storage.getSettings();
            
            const today = new Date();
            const dateStr = `${today.getDate()}-${today.getMonth() + 1}-${today.getFullYear()}`;
            
            const params = new URLSearchParams({
                city: loc.city,
                country: loc.country,
                method: settings.calculationMethod
            });
            
            const url = `${CONFIG.api.baseUrl}/timingsByCity/${dateStr}?${params}`;
            
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), CONFIG.api.timeout);
            
            const response = await fetch(url, {
                signal: controller.signal
            });
            
            clearTimeout(timeoutId);
            
            if (!response.ok) {
                throw new Error(`API Hatası: ${response.status}`);
            }
            
            const data = await response.json();
            
            if (data.code !== 200) {
                throw new Error('API geçersiz yanıt döndü');
            }
            
            this.currentData = data.data;
            Storage.saveLastUpdate(Date.now());
            
            return this.currentData;
        } catch (error) {
            console.error('Namaz vakitleri alma hatası:', error);
            
            if (error.name === 'AbortError') {
                throw new Error('İstek zaman aşımına uğradı');
            }
            
            throw error;
        }
    },

    /**
     * Alternatif API (yedek)
     */
    async fetchFromBackup(location = null) {
        try {
            const loc = location || Storage.getLocation();
            
            // Koordinatlara göre veri al
            const today = new Date();
            const timestamp = Math.floor(today.getTime() / 1000);
            
            const url = `${CONFIG.api.baseUrl}/timings/${timestamp}?latitude=${loc.latitude}&longitude=${loc.longitude}&method=13`;
            
            const response = await fetch(url);
            const data = await response.json();
            
            if (data.code === 200) {
                this.currentData = data.data;
                Storage.saveLastUpdate(Date.now());
                return this.currentData;
            }
            
            throw new Error('Yedek API hatası');
        } catch (error) {
            console.error('Yedek API hatası:', error);
            throw error;
        }
    },

    /**
     * Namaz vakitlerini al (önbellekle)
     */
    async get(forceUpdate = false) {
        // Önbellekte var mı ve güncel mi?
        if (!forceUpdate && this.currentData && !Storage.needsUpdate(6)) {
            return this.currentData;
        }
        
        try {
            // Ana API'den al
            return await this.fetch();
        } catch (error) {
            console.warn('Ana API başarısız, yedek API deneniyor...');
            
            try {
                // Yedek API'den al
                return await this.fetchFromBackup();
            } catch (backupError) {
                // Her iki API de başarısızsa, önbellekteki veriyi kullan
                if (this.currentData) {
                    console.warn('API\'ler başarısız, önbellek kullanılıyor');
                    return this.currentData;
                }
                
                throw new Error('Namaz vakitleri alınamadı');
            }
        }
    },

    /**
     * Namaz vakitlerini formatla ve göster
     */
    format(data) {
        if (!data || !data.timings) return null;
        
        const timings = data.timings;
        const formatted = {};
        
        // Her vakit için formatlama
        Object.keys(CONFIG.prayers).forEach(key => {
            if (timings[key]) {
                formatted[key] = {
                    ...CONFIG.prayers[key],
                    time: Utils.formatTime(timings[key]),
                    rawTime: timings[key]
                };
            }
        });
        
        return {
            timings: formatted,
            date: data.date,
            meta: data.meta
        };
    },

    /**
     * Bir sonraki namaz vaktini bul
     */
    getNextPrayer(data) {
        if (!data || !data.timings) return null;
        
        const currentInfo = Utils.getCurrentPrayer(data.timings);
        
        if (!currentInfo) return null;
        
        const nextPrayer = CONFIG.prayers[currentInfo.next];
        
        return {
            name: nextPrayer.name,
            nameAr: nextPrayer.nameAr,
            icon: nextPrayer.icon,
            time: currentInfo.nextTime,
            key: currentInfo.next
        };
    },

    /**
     * Şu anki vakti bul
     */
    getCurrentPrayerInfo(data) {
        if (!data || !data.timings) return null;
        
        const currentInfo = Utils.getCurrentPrayer(data.timings);
        
        if (!currentInfo) return null;
        
        const currentPrayer = CONFIG.prayers[currentInfo.current];
        
        return {
            name: currentPrayer.name,
            nameAr: currentPrayer.nameAr,
            icon: currentPrayer.icon,
            key: currentInfo.current
        };
    },

    /**
     * Tüm günün vakitlerini listele
     */
    getAllPrayers(data) {
        if (!data || !data.timings) return [];
        
        return CONFIG.prayerOrder.map(key => {
            const prayer = CONFIG.prayers[key];
            const time = Utils.formatTime(data.timings[key]);
            
            return {
                key,
                name: prayer.name,
                nameAr: prayer.nameAr,
                icon: prayer.icon,
                description: prayer.description,
                time
            };
        });
    },

    /**
     * Aylık takvim al
     */
    async getMonthlyCalendar(month, year) {
        try {
            const loc = Storage.getLocation();
            const settings = Storage.getSettings();
            
            const url = `${CONFIG.api.baseUrl}/calendar/${year}/${month}?city=${loc.city}&country=${loc.country}&method=${settings.calculationMethod}`;
            
            const response = await fetch(url);
            const data = await response.json();
            
            if (data.code === 200) {
                return data.data;
            }
            
            throw new Error('Aylık takvim alınamadı');
        } catch (error) {
            console.error('Aylık takvim hatası:', error);
            throw error;
        }
    },

    /**
     * Hicri tarihi al
     */
    getHijriDate(data) {
        if (!data || !data.date || !data.date.hijri) return null;
        
        return Utils.formatHijriDate(data.date.hijri);
    },

    /**
     * Miladi tarihi al
     */
    getGregorianDate(data) {
        if (!data || !data.date || !data.date.gregorian) return null;
        
        return Utils.formatDate(data.date.gregorian.date);
    },

    /**
     * Namaz vakti geçti mi?
     */
    hasPassed(prayerTime) {
        const now = new Date();
        const [hours, minutes] = prayerTime.split(':').map(Number);
        
        const prayerDate = new Date();
        prayerDate.setHours(hours, minutes, 0, 0);
        
        return now > prayerDate;
    },

    /**
     * Namaz vaktine kalan süre
     */
    getTimeUntilPrayer(prayerTime) {
        return Utils.calculateTimeRemaining(prayerTime);
    },

    /**
     * Günün yüzde kaçı geçti
     */
    getDayProgress(data) {
        if (!data || !data.timings) return 0;
        
        const sunrise = Utils.formatTime(data.timings.Sunrise);
        const sunset = Utils.formatTime(data.timings.Maghrib);
        
        const now = new Date();
        const currentMinutes = now.getHours() * 60 + now.getMinutes();
        
        const [sunriseH, sunriseM] = sunrise.split(':').map(Number);
        const sunriseMinutes = sunriseH * 60 + sunriseM;
        
        const [sunsetH, sunsetM] = sunset.split(':').map(Number);
        const sunsetMinutes = sunsetH * 60 + sunsetM;
        
        if (currentMinutes < sunriseMinutes) return 0;
        if (currentMinutes > sunsetMinutes) return 100;
        
        const dayLength = sunsetMinutes - sunriseMinutes;
        const elapsed = currentMinutes - sunriseMinutes;
        
        return Math.round((elapsed / dayLength) * 100);
    }
};

// Dışa aktarma
if (typeof module !== 'undefined' && module.exports) {
    module.exports = PrayerTimes;
}
