// Exact 20 Indian language greetings in order (no state names).
export const GREETINGS_2027 = [
  { id: 1, language: 'English', text: 'Happy New Year', lang: 'en' },
  { id: 2, language: 'Hindi', text: 'नव वर्ष की हार्दिक शुभकामनाएँ', lang: 'hi' },
  { id: 3, language: 'Odia', text: 'ନୂତନ ବର୍ଷର ଶୁଭେଚ୍ଛା', lang: 'or' },
  { id: 4, language: 'Bengali', text: 'শুভ নববর্ষ', lang: 'bn' },
  { id: 5, language: 'Assamese', text: 'শুভ নৱবৰ্ষ', lang: 'as' },
  { id: 6, language: 'Telugu', text: 'నూతన సంవత్సర శుభాకాంక్షలు', lang: 'te' },
  { id: 7, language: 'Tamil', text: 'இனிய புத்தாண்டு நல்வாழ்த்துக்கள்', lang: 'ta' },
  { id: 8, language: 'Kannada', text: 'ಹೊಸ ವರ್ಷದ ಶುಭಾಶಯಗಳು', lang: 'kn' },
  { id: 9, language: 'Malayalam', text: 'പുതുവത്സരാശംസകൾ', lang: 'ml' },
  { id: 10, language: 'Marathi', text: 'नवीन वर्षाच्या हार्दिक शुभेच्छा', lang: 'mr' },
  { id: 11, language: 'Gujarati', text: 'નૂતન વર્ષાભિનંદન', lang: 'gu' },
  { id: 12, language: 'Punjabi', text: 'ਨਵਾਂ ਸਾਲ ਮੁਬਾਰਕ', lang: 'pa' },
  { id: 13, language: 'Konkani', text: 'नव्या वर्साचीं परबीं', lang: 'kok' },
  { id: 14, language: 'Nepali', text: 'नयाँ वर्षको शुभकामना', lang: 'ne' },
  { id: 15, language: 'Manipuri', text: 'ꯑꯅꯧꯕ ꯆꯍꯤ ꯅꯨꯡꯉꯥꯏꯕ ꯑꯣꯏꯔꯁꯅꯨ', lang: 'mni' },
  { id: 16, language: 'Mizo', text: 'Kum Thar Chibai', lang: 'lus' },
  { id: 17, language: 'Khasi', text: 'Khublei Snem Thymmai', lang: 'kha' },
  { id: 18, language: 'Kashmiri', text: 'نٔو ؤری مُبارَک', lang: 'ks', rtl: true },
  { id: 19, language: 'Urdu', text: 'نیا سال مبارک', lang: 'ur', rtl: true },
  { id: 20, language: 'Bhoti', text: 'ལོ་གསར་ལ་བཀྲ་ཤིས་བདེ་ལེགས།', lang: 'bo' },
];

// 75-second timeline choreography (seconds)
export const TIMELINE = {
  TOTAL: 75,
  GIFT_END: 4.0,          // Gift box wiggles -> opens at 3.2s -> bursts into fireworks
  GIFT_OPEN_AT: 3.1,
  GREETING_START: 4.2,
  GREETING_STEP: 3.1,     // 20 × 3.1s = 62.0s (4.2 -> 66.2s)
  FINALE_START: 66.2,     // 66.2s -> 75.0s (8.8s finale)
};

export function getTimelineState(time) {
  const t = Math.max(0, Math.min(TIMELINE.TOTAL, time));
  if (t < TIMELINE.GREETING_START) {
    return {
      phase: 'opening',
      giftOpened: t >= TIMELINE.GIFT_OPEN_AT,
      giftOpenProgress:
        t >= TIMELINE.GIFT_OPEN_AT
          ? Math.min(1, (t - TIMELINE.GIFT_OPEN_AT) / 0.9)
          : 0,
      greetingIndex: -1,
      greetingLocal: 0,
      finaleProgress: 0,
    };
  }
  if (t < TIMELINE.FINALE_START) {
    const raw = (t - TIMELINE.GREETING_START) / TIMELINE.GREETING_STEP;
    const idx = Math.min(GREETINGS_2027.length - 1, Math.floor(raw));
    const local = (t - TIMELINE.GREETING_START) - idx * TIMELINE.GREETING_STEP;
    return {
      phase: 'greetings',
      giftOpened: true,
      giftOpenProgress: 1,
      greetingIndex: idx,
      greetingLocal: local,
      greetingProgress: Math.min(1, local / TIMELINE.GREETING_STEP),
      finaleProgress: 0,
    };
  }
  return {
    phase: 'finale',
    giftOpened: true,
    giftOpenProgress: 1,
    greetingIndex: GREETINGS_2027.length - 1,
    greetingLocal: 0,
    finaleProgress: Math.min(1, (t - TIMELINE.FINALE_START) / (TIMELINE.TOTAL - TIMELINE.FINALE_START)),
  };
}
