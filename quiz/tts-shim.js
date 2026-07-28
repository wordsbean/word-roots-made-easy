/* TOPIK 크로스워드/워드파인더 렌더러가 기대하는 window.TTSModule.bindBlock(el, text, lang)
   API를, 이미 만들어둔 WordrootTTS.speak(text, lang)에 연결하는 얇은 브릿지. */
window.TTSModule = {
  bindBlock(el, text, lang) {
    el.addEventListener('click', () => {
      if (window.WordrootTTS) WordrootTTS.speak(text, lang || 'en');
    });
  }
};
