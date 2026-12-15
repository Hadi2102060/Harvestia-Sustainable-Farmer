import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

const resources = {
  en: {
    translation: {
      nav: {
        dashboard: 'Dashboard',
        storyJourney: 'Story Journey',
        simulation: 'Simulation',
        fieldMapping: 'Field Mapping',
        courses: 'Courses',
        miniGames: 'Mini Games',
        quizzes: 'Quizzes',
        profile: 'Profile',
        facts: 'Facts',
        diseaseScanner: 'Disease Scanner',
        cropCalendar: 'Crop Calendar',
        communityForum: 'Community Forum',
        certificates: 'Certificates',
        myResults: 'My Results',
      },
      common: {
        loading: 'Loading...',
        darkMode: 'Dark Mode',
        lightMode: 'Light Mode',
        language: 'বাংলা',
      },
      dashboard: {
        welcomeBack: 'Welcome back',
        guestExplorer: 'Sustainable Farming Explorer',
        heroSubtitle: 'Your intelligent gateway to data-driven sustainable agriculture using cutting-edge NASA satellite insights and precision farming technology',
        systemActive: 'System Active',
        weatherTitle: 'NASA Conditions & Advice',
        weatherDesc: 'Recent NASA observations, not forecasts',
        scannerTitle: 'Disease & Pest Scanner',
        scannerDesc: 'Upload leaf photo for remedies',
        calendarTitle: 'Seasonal Crop Calendar',
        calendarDesc: 'Sowing, fertilizer & irrigation',
        learningRecords: 'Learning Records',
        activeCourses: 'Active Courses',
        quizzesCompleted: 'Quizzes Completed',
        certificatesEarned: 'Certificates Earned',
      },
      advisor: {
        title: 'NASA Crop & Weather Advisor',
        subtitle: 'Rule-based guidance from recent NASA observations, not forecasts',
        temp: 'Temperature',
        rain: 'Precipitation',
        humidity: 'Humidity (Air)',
        soilMoisture: 'Soil Moisture',
      },
    },
  },
  bn: {
    translation: {
      nav: {
        dashboard: 'ড্যাশবোর্ড',
        storyJourney: 'গল্পের যাত্রা',
        simulation: 'সিমুলেশন',
        fieldMapping: 'জমি ম্যাপিং',
        courses: 'কোর্সসমূহ',
        miniGames: 'মিনি গেমস',
        quizzes: 'কুইজ',
        profile: 'প্রোফাইল',
        facts: 'কৃষি তথ্য',
        diseaseScanner: 'রোগ শনাক্তকরণ',
        cropCalendar: 'ফসল ক্যালেন্ডার',
        communityForum: 'কমিউনিটি ফোরাম',
        certificates: 'সার্টিফিকেট',
        myResults: 'আমার ফলাফল',
      },
      common: {
        loading: 'লোড হচ্ছে...',
        darkMode: 'ডার্ক মোড',
        lightMode: 'লাইট মোড',
        language: 'EN',
      },
      dashboard: {
        welcomeBack: 'স্বাগতম',
        guestExplorer: 'টেকসই কৃষি অন্বেষণকারী',
        heroSubtitle: 'NASA স্যাটেলাইট ডেটা ও আধুনিক কৃষি প্রযুক্তির মাধ্যমে টেকসই ও স্মার্ট চাষাবাদের আপনার ডিজিটাল সহায়ক',
        systemActive: 'সিস্টেম সচল',
        weatherTitle: 'NASA পরিবেশ ও কৃষি পরামর্শ',
        weatherDesc: 'সাম্প্রতিক NASA পর্যবেক্ষণ, পূর্বাভাস নয়',
        scannerTitle: 'রোগ ও পোকা শনাক্তকরণ',
        scannerDesc: 'পাতার ছবি থেকে প্রতিকার জানুন',
        calendarTitle: 'মৌসুমি ফসল ক্যালেন্ডার',
        calendarDesc: 'রোপণ, সার ও সেচের সময়সূচি',
        learningRecords: 'শেখার রেকর্ড',
        activeCourses: 'চলমান কোর্স',
        quizzesCompleted: 'সম্পন্ন কুইজ',
        certificatesEarned: 'অর্জিত সার্টিফিকেট',
      },
      advisor: {
        title: 'NASA কৃষি ও আবহাওয়া পরামর্শ',
        subtitle: 'সাম্প্রতিক NASA পর্যবেক্ষণভিত্তিক নিয়ম, পূর্বাভাস নয়',
        temp: 'তাপমাত্রা',
        rain: 'বৃষ্টিপাত',
        humidity: 'আর্দ্রতা (বাতাস)',
        soilMoisture: 'মাটির আর্দ্রতা',
      },
    },
  },
};

const savedLang = typeof window !== 'undefined' ? localStorage.getItem('harvestia_lang') || 'bn' : 'bn';

i18n.use(initReactI18next).init({
  resources,
  lng: savedLang,
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false,
  },
});

export default i18n;
