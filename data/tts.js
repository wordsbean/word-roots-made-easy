// 공통 TTS 모듈 (Web Speech API 기반, API 키 불필요)
// 사용법: WordrootTTS.speak("hello", "en")
const WordrootTTS = (() => {
  const LANG_TO_BCP47 = {
    ko: 'ko-KR', en: 'en-US', mn: 'mn-MN', ja: 'ja-JP', zh: 'zh-CN',
    es: 'es-ES', vi: 'vi-VN', th: 'th-TH', id: 'id-ID', ru: 'ru-RU', ar: 'ar-SA',
    de: 'de-DE', fr: 'fr-FR', it: 'it-IT', pt: 'pt-PT', nl: 'nl-NL', tl: 'fil-PH',
  };

  let voicesCache = null;
  function loadVoices() {
    return new Promise((resolve) => {
      const v = speechSynthesis.getVoices();
      if (v.length) { voicesCache = v; resolve(v); return; }
      speechSynthesis.onvoiceschanged = () => {
        voicesCache = speechSynthesis.getVoices();
        resolve(voicesCache);
      };
    });
  }

  async function pickVoice(bcp47) {
    const voices = voicesCache || await loadVoices();
    const lang2 = bcp47.split('-')[0];
    return voices.find(v => v.lang === bcp47) ||
           voices.find(v => v.lang && v.lang.startsWith(lang2)) ||
           null;
  }

  async function speak(text, langCode) {
    if (!text || !('speechSynthesis' in window)) return { ok: false, reason: 'unsupported' };
    speechSynthesis.cancel(); // 겹쳐 재생 방지
    const bcp47 = LANG_TO_BCP47[langCode] || 'en-US';
    const voice = await pickVoice(bcp47);
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = bcp47;
    if (voice) utter.voice = voice;
    utter.rate = 0.95;
    speechSynthesis.speak(utter);
    return { ok: true, hadVoice: !!voice };
  }

  function stop() { speechSynthesis.cancel(); }

  return { speak, stop, LANG_TO_BCP47 };
})();
