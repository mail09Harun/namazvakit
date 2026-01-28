// Yapılandırma sabitleri
const CONFIG = {
    // Varsayılan konum (Demirtaş, Bursa)
    defaultLocation: {
        city: 'Bursa',
        country: 'Turkey',
        latitude: 40.1826,
        longitude: 29.0661
    },
    
    // API ayarları
    api: {
        baseUrl: 'https://api.aladhan.com/v1',
        calculationMethod: 13, // Türkiye Diyanet İşleri Başkanlığı
        timeout: 10000
    },
    
    // Namaz vakitleri
    prayers: {
        Imsak: { 
            name: 'İmsak', 
            nameAr: 'الإمساك',
            icon: '🌙',
            description: 'Sahur sonu' 
        },
        Fajr: { 
            name: 'Sabah', 
            nameAr: 'الفجر',
            icon: '🌅',
            description: 'Sabah namazı' 
        },
        Sunrise: { 
            name: 'Güneş', 
            nameAr: 'الشروق',
            icon: '🌄',
            description: 'Güneş doğuşu' 
        },
        Dhuhr: { 
            name: 'Öğle', 
            nameAr: 'الظهر',
            icon: '☀️',
            description: 'Öğle namazı' 
        },
        Asr: { 
            name: 'İkindi', 
            nameAr: 'العصر',
            icon: '🌤️',
            description: 'İkindi namazı' 
        },
        Maghrib: { 
            name: 'Akşam', 
            nameAr: 'المغرب',
            icon: '🌆',
            description: 'Akşam namazı' 
        },
        Isha: { 
            name: 'Yatsı', 
            nameAr: 'العشاء',
            icon: '🌃',
            description: 'Yatsı namazı' 
        }
    },
    
    // Namaz vakitleri sırası (gün boyunca)
    prayerOrder: ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'],
    
    // Günlük zikirler
    dhikrs: [
        {
            arabic: 'سُبْحَانَ اللهِ وَبِحَمْدِهِ',
            turkish: 'Sübhanallahi ve bihamdih',
            meaning: 'Allah\'ı hamd ile tesbih ederim',
            reward: 'Günde 100 defa söyleyene cennette bir hurma ağacı dikilir'
        },
        {
            arabic: 'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ',
            turkish: 'La ilahe illallahu vahdahu la şerike leh',
            meaning: 'Allah\'tan başka ilah yoktur, birdir, ortağı yoktur',
            reward: 'En büyük zikir'
        },
        {
            arabic: 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ',
            turkish: 'Allahumme salli ala Muhammed ve ala ali Muhammed',
            meaning: 'Allah\'ım, Muhammed\'e ve ailesine salat eyle',
            reward: 'Peygamber Efendimize salavat getirmenin fazileti'
        },
        {
            arabic: 'أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ',
            turkish: 'Estağfirullah ve etubu ileyh',
            meaning: 'Allah\'tan bağışlanma dilerim ve O\'na tevbe ederim',
            reward: 'İstiğfar kapısı'
        },
        {
            arabic: 'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ',
            turkish: 'Elhamdulillahi rabbil alemin',
            meaning: 'Hamd, alemlerin Rabbi Allah\'a mahsustur',
            reward: 'Şükür ifadesi'
        }
    ],
    
    // Bildirim ayarları
    notifications: {
        enabled: false,
        beforeMinutes: 15, // Namaz vaktinden kaç dakika önce bildirim
        sound: true
    },
    
    // Local storage keys
    storage: {
        prayerStats: 'namaz_vakitleri_stats',
        settings: 'namaz_vakitleri_settings',
        location: 'namaz_vakitleri_location',
        dhikrCount: 'namaz_vakitleri_dhikr_count',
        lastUpdate: 'namaz_vakitleri_last_update'
    }
};

// Dışa aktarma (diğer dosyalar için)
if (typeof module !== 'undefined' && module.exports) {
    module.exports = CONFIG;
}
