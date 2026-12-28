export const LANGUAGES = [
  { code: 'en', label: 'English', htmlLang: 'en-IN', speechLang: 'en-IN' },
  { code: 'ta', label: 'தமிழ் (Tamil)', htmlLang: 'ta-IN', speechLang: 'ta-IN' },
  { code: 'hi', label: 'हिंदी (Hindi)', htmlLang: 'hi-IN', speechLang: 'hi-IN' },
];

const NAV_LABELS = {
  home: {
    en: 'Home / Discovery',
    ta: 'முகப்பு / ஆய்வு',
    hi: 'होम / खोज',
  },
  schemes: {
    en: 'All Government Schemes',
    ta: 'அனைத்து அரசுத் திட்டங்கள்',
    hi: 'सभी सरकारी योजनाएँ',
  },
  emi: {
    en: 'Loan & EMI Calculator',
    ta: 'கடன் மற்றும் EMI கணக்கீடு',
    hi: 'ऋण और EMI कैलकुलेटर',
  },
  partners: {
    en: 'Channel Partner Locator',
    ta: 'சேனல் பங்குதாரர் தேடல்',
    hi: 'चैनल पार्टनर लोकेटर',
  },
  assistance: {
    en: 'Get Scheme Assistance',
    ta: 'திட்ட உதவி பெறுங்கள்',
    hi: 'योजना सहायता प्राप्त करें',
  },
  ask: {
    en: 'AI Scheme Assistant',
    ta: 'AI திட்ட உதவியாளர்',
    hi: 'AI योजना सहायक',
  },
  login: {
    en: 'Login',
    ta: 'உள்நுழைய',
    hi: 'लॉगिन',
  },
  createAccount: {
    en: 'Create Account',
    ta: 'கணக்கு உருவாக்க',
    hi: 'खाता बनाएँ',
  },
};

export function translateNavLabel(key, language) {
  return NAV_LABELS[key]?.[language] ?? NAV_LABELS[key]?.en ?? key;
}
