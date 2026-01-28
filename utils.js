// Yardımcı Fonksiyonlar Modülü

const Utils = {
    /**
     * Tarih formatlama
     */
    formatDate(date, locale = 'tr-TR') {
        return new Date(date).toLocaleDateString(locale, {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    },

    /**
     * Saat formatlama (24 saat formatı)
     */
    formatTime(time) {
        if (!time) return '--:--';
        // API'den gelen formatı temizle (HH:MM (TRT) formatından HH:MM al)
        return time.split(' ')[0];
    },

    /**
     * İki saat arasındaki farkı hesapla
     */
    getTimeDifference(time1, time2) {
        const [hours1, minutes1] = time1.split(':').map(Number);
        const [hours2, minutes2] = time2.split(':').map(Number);
        
        const totalMinutes1 = hours1 * 60 + minutes1;
        const totalMinutes2 = hours2 * 60 + minutes2;
        
        let diff = totalMinutes2 - totalMinutes1;
        if (diff < 0) diff += 24 * 60; // Gece yarısı geçişi için
        
        return {
            hours: Math.floor(diff / 60),
            minutes: diff % 60
        };
    },

    /**
     * Geri sayım formatı (HH:MM:SS)
     */
    formatCountdown(hours, minutes, seconds) {
        const h = hours.toString().padStart(2, '0');
        const m = minutes.toString().padStart(2, '0');
        const s = seconds.toString().padStart(2, '0');
        return `${h}:${m}:${s}`;
    },

    /**
     * Şu anki vakti bul
     */
    getCurrentPrayer(timings) {
        const now = new Date();
        const currentMinutes = now.getHours() * 60 + now.getMinutes();
        
        const prayerTimes = CONFIG.prayerOrder.map(prayer => {
            const time = this.formatTime(timings[prayer]);
            const [hours, minutes] = time.split(':').map(Number);
            return {
                name: prayer,
                minutes: hours * 60 + minutes,
                time: time
            };
        });
        
        // Şu anki vakti bul
        for (let i = 0; i < prayerTimes.length; i++) {
            const current = prayerTimes[i];
            const next = prayerTimes[i + 1] || prayerTimes[0]; // Son vakit ise bir sonraki sabah
            
            if (currentMinutes >= current.minutes && 
                (i === prayerTimes.length - 1 || currentMinutes < next.minutes)) {
                return {
                    current: current.name,
                    next: next.name,
                    nextTime: next.time
                };
            }
        }
        
        // Gece yarısından önce (yatsıdan sonra)
        return {
            current: 'Isha',
            next: prayerTimes[0].name,
            nextTime: prayerTimes[0].time
        };
    },

    /**
     * Bir sonraki namaz vaktine kalan süreyi hesapla
     */
    calculateTimeRemaining(nextPrayerTime) {
        const now = new Date();
        const [hours, minutes] = nextPrayerTime.split(':').map(Number);
        
        const next = new Date();
        next.setHours(hours, minutes, 0, 0);
        
        // Eğer hedef saat geçmişse yarına ayarla
        if (next < now) {
            next.setDate(next.getDate() + 1);
        }
        
        const diff = next - now;
        
        return {
            hours: Math.floor(diff / (1000 * 60 * 60)),
            minutes: Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60)),
            seconds: Math.floor((diff % (1000 * 60)) / 1000),
            total: diff
        };
    },

    /**
     * Hicri tarihi Miladi tarihe çevir
     */
    formatHijriDate(hijriDate) {
        if (!hijriDate) return '';
        return `${hijriDate.day} ${hijriDate.month.tr || hijriDate.month.en} ${hijriDate.year}`;
    },

    /**
     * Kıble açısını hesapla (formül: arctan)
     */
    calculateQiblaDirection(latitude, longitude) {
        // Kabe koordinatları
        const kabaLat = 21.4225;
        const kabaLng = 39.8262;
        
        const lat1 = latitude * Math.PI / 180;
        const lat2 = kabaLat * Math.PI / 180;
        const dLng = (kabaLng - longitude) * Math.PI / 180;
        
        const y = Math.sin(dLng);
        const x = Math.cos(lat1) * Math.tan(lat2) - Math.sin(lat1) * Math.cos(dLng);
        
        let qibla = Math.atan2(y, x) * 180 / Math.PI;
        qibla = (qibla + 360) % 360; // 0-360 arası değer
        
        return Math.round(qibla);
    },

    /**
     * Derece ile yön ismi (Kuzey, Güney vb.)
     */
    getDirectionName(degree) {
        const directions = [
            { name: 'Kuzey', range: [0, 22.5] },
            { name: 'Kuzeydoğu', range: [22.5, 67.5] },
            { name: 'Doğu', range: [67.5, 112.5] },
            { name: 'Güneydoğu', range: [112.5, 157.5] },
            { name: 'Güney', range: [157.5, 202.5] },
            { name: 'Güneybatı', range: [202.5, 247.5] },
            { name: 'Batı', range: [247.5, 292.5] },
            { name: 'Kuzeybatı', range: [292.5, 337.5] },
            { name: 'Kuzey', range: [337.5, 360] }
        ];
        
        for (let dir of directions) {
            if (degree >= dir.range[0] && degree < dir.range[1]) {
                return dir.name;
            }
        }
        return 'Kuzey';
    },

    /**
     * Animasyon gecikmeleri oluştur
     */
    setAnimationDelays(elements, baseDelay = 100) {
        elements.forEach((element, index) => {
            element.style.animationDelay = `${index * baseDelay}ms`;
        });
    },

    /**
     * Local storage kontrolü
     */
    isLocalStorageAvailable() {
        try {
            const test = '__test__';
            localStorage.setItem(test, test);
            localStorage.removeItem(test);
            return true;
        } catch (e) {
            return false;
        }
    },

    /**
     * Hata mesajı göster
     */
    showError(message, duration = 5000) {
        const errorDiv = document.createElement('div');
        errorDiv.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: rgba(231, 76, 60, 0.9);
            color: white;
            padding: 1rem 1.5rem;
            border-radius: 10px;
            z-index: 10000;
            animation: slideInRight 0.3s ease-out;
            box-shadow: 0 5px 15px rgba(0,0,0,0.3);
        `;
        errorDiv.textContent = message;
        document.body.appendChild(errorDiv);
        
        setTimeout(() => {
            errorDiv.style.animation = 'fadeOut 0.3s ease-out';
            setTimeout(() => errorDiv.remove(), 300);
        }, duration);
    },

    /**
     * Başarı mesajı göster
     */
    showSuccess(message, duration = 3000) {
        const successDiv = document.createElement('div');
        successDiv.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: rgba(46, 204, 113, 0.9);
            color: white;
            padding: 1rem 1.5rem;
            border-radius: 10px;
            z-index: 10000;
            animation: slideInRight 0.3s ease-out;
            box-shadow: 0 5px 15px rgba(0,0,0,0.3);
        `;
        successDiv.textContent = message;
        document.body.appendChild(successDiv);
        
        setTimeout(() => {
            successDiv.style.animation = 'fadeOut 0.3s ease-out';
            setTimeout(() => successDiv.remove(), 300);
        }, duration);
    },

    /**
     * Debounce fonksiyonu
     */
    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    },

    /**
     * Rastgele eleman seç
     */
    randomElement(array) {
        return array[Math.floor(Math.random() * array.length)];
    },

    /**
     * Yüzde hesapla
     */
    calculatePercentage(part, total) {
        if (total === 0) return 0;
        return Math.round((part / total) * 100);
    }
};

// Dışa aktarma
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Utils;
}
