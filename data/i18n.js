/* ============================================================
   UI 현지화 (한국어 / 영어 전용)
   -------------------------------------------------------------
   콘텐츠 번역(어근/단어 뜻, tgt-lang)과는 별개로, 앱 자체의
   메뉴·버튼·안내문구를 바꾸는 모듈. TOPIK2의 data-i18n 패턴 재사용.

   사용법:
     HTML: <span data-i18n="backToAllTrees">← 전체 나무로</span>
     JS:   WordrootI18N.t('backToAllTrees') -> 현재 UI 언어 문자열
           WordrootI18N.applyUILang('en') -> 문서 전체 [data-i18n] 갱신 + 저장
   ============================================================ */
(function (global) {
  const UI_LANG_KEY = 'wordroot_ui_lang';

  const DICT = {
    // ---- 공통 네비게이션 ----
    backToAllTrees: { ko: '← 전체 나무로', en: '← All Trees' },
    settingsGear: { ko: '설정', en: 'Settings' },
    searchPlaceholder: { ko: '🔍 어근 또는 단어 검색', en: '🔍 Search root or word' },
    quizNav: { ko: '🧩 문제풀기', en: '🧩 Quiz' },
    progressNav: { ko: '📊 진행상황', en: '📊 Progress' },
    completeBtn: { ko: '학습완료 ✓', en: 'Done ✓' },

    // ---- index.html (전체 나무) ----
    fruitCountSuffix: { ko: '어근 수확', en: 'roots harvested' },
    roundLabel: { ko: 'Round', en: 'Round' },
    demoRandomBtn: { ko: '데모: 랜덤으로 수확하기', en: 'Demo: Harvest Randomly' },
    demoNextDayBtn: { ko: '데모: 다음날로', en: 'Demo: Next Day' },
    resetBtn: { ko: '진행상황 초기화', en: 'Reset Progress' },
    progressPageBtn: { ko: '📊 학습 진행상황', en: '📊 Study Progress' },
    searchNotFound: { ko: '를 찾을 수 없어요', en: ' not found' },
    searchGroupRoot: { ko: '어근', en: 'Roots' },
    searchGroupWord: { ko: '단어', en: 'Words' },
    searchEmpty: { ko: '일치하는 어근/단어가 없어요', en: 'No matching root or word' },

    // ---- detail.html (작은 나무) ----
    quizMenuTitle: { ko: '학습 퀴즈 — 유형을 골라보세요', en: 'Study Quiz — Pick a Type' },
    quizNotEnough: { ko: '이 어근은 단어 수가 적어 퀴즈를 만들기 어려워요.', en: 'Not enough words in this root to build a quiz.' },
    etymologyTreeLabel: { ko: '어원계통도', en: 'Etymology Tree' },
    quizTypeMatch: { ko: '짝맞추기', en: 'Matching' },
    quizTypeWordcross: { ko: '십자말풀이', en: 'Crossword' },
    quizTypeWordfinder: { ko: '단어찾기', en: 'Word Search' },
    quizTypeRootfinder: { ko: '어근찾기', en: 'Root Search' },
    quizTypeFillblank: { ko: '빈칸채우기', en: 'Fill in the Blank' },
    quizTypeEtymc: { ko: '어원 객관식', en: 'Root Meaning Quiz' },
    quizTypeComprehensive: { ko: '종합문제', en: 'Comprehensive Quiz' },
    backToQuizMenu: { ko: '‹ 퀴즈 메뉴', en: '‹ Quiz Menu' },
    regenerateBtn: { ko: '🔄 새 문제 생성', en: '🔄 New Question Set' },
    printProblemBtn: { ko: '📄 문제지 인쇄/PDF', en: '📄 Print Worksheet/PDF' },
    printAnswerBtn: { ko: '📄 답+해설 인쇄/PDF', en: '📄 Print Answer Key/PDF' },
    examplesLabel: { ko: '예문', en: 'Examples' },
    analysisLabel: { ko: '형태소 분석 (클릭하면 해당 어근으로 이동)', en: 'Morpheme Breakdown (click to jump to that root)' },
    morphLabel: { ko: '어원 풀이', en: 'Etymology' },
    noExample: { ko: '(이 단어는 아직 예문 데이터가 준비되지 않았습니다)', en: '(Examples not ready for this word yet)' },
    rootStoryLabel: { ko: '어근 이야기', en: 'Root Story' },
    uiLangLabel: { ko: '화면 언어 (UI)', en: 'UI Language' },
    tgtLangLabel: { ko: '번역/학습 언어 (tgt-lang)', en: 'Translation / Study Language (tgt-lang)' },
    settingsModalTitle: { ko: '⚙️ 언어 설정', en: '⚙️ Language Settings' },

    // ---- progress.html (진행상황) ----
    progressPageTitle: { ko: '📊 학습 진행상황', en: '📊 Study Progress' },
    calResetBtn: { ko: '학습 이력 초기화', en: 'Reset Study History' },
    calLegend: { ko: '학습한 날 (숫자 = 방문한 어근 수)', en: 'Days studied (number = roots visited)' },
    statVisited: { ko: '방문한 어근', en: 'Roots Visited' },
    statDone: { ko: '학습완료', en: 'Completed' },
    statPercent: { ko: '전체 진행률', en: 'Overall Progress' },
    statTotal: { ko: '전체 어근', en: 'Total Roots' },
    sectionTitleList: { ko: '어근별 진행 현황', en: 'Progress by Root' },
    filterAll: { ko: '전체', en: 'All' },
    filterDone: { ko: '학습완료', en: 'Completed' },
    filterProgress: { ko: '학습중', en: 'In Progress' },
    filterNone: { ko: '미학습', en: 'Not Started' },
    listSearchPlaceholder: { ko: '어근 검색…', en: 'Search roots…' },
    statusDone: { ko: '✓ 완료', en: '✓ Done' },
    statusProgress: { ko: '학습중', en: 'In Progress' },
    statusNone: { ko: '미학습', en: 'Not Started' },
    printAllBtn: { ko: '👁 전체 목록 미리보기 생성', en: '👁 Generate Full List Preview' },
    printDoneBtn: { ko: '👁 학습완료만 미리보기 생성', en: '👁 Generate Completed-Only Preview' },
    printNoneBtn: { ko: '👁 미학습만 미리보기 생성', en: '👁 Generate Not-Started Preview' },
    printNowBtn: { ko: '🖨 위 내용 확인했어요 - 지금 인쇄/PDF', en: '🖨 Reviewed — Print/PDF Now' },
    printHelperNote: {
      ko: '⚠ 예문은 "학습완료만"에서만 포함돼요. 영어 외 언어를 선택하면 단어뜻 번역 때문에 특히 "전체 목록"은 시간이 오래 걸릴 수 있어요 (한 번 번역된 내용은 캐시에 저장돼서 다음부턴 빨라집니다).',
      en: '⚠ Examples are only included in "Completed Only". Choosing a non-English language may take a while for "Full List" due to word-meaning translation (cached results are much faster next time).'
    },
    listEmpty: { ko: '해당하는 어근이 없어요', en: 'No matching roots' },
  };

  function t(key, params) {
    const lang = getUILang();
    const entry = DICT[key];
    let str = entry ? (entry[lang] || entry.ko || key) : key;
    if (params) {
      Object.keys(params).forEach(k => {
        str = str.replace(new RegExp(`\\{${k}\\}`, 'g'), params[k]);
      });
    }
    return str;
  }

  function getUILang() {
    try { return localStorage.getItem(UI_LANG_KEY) || 'ko'; } catch (e) { return 'ko'; }
  }

  function applyUILang(lang) {
    if (lang !== 'ko' && lang !== 'en') lang = 'ko';
    try { localStorage.setItem(UI_LANG_KEY, lang); } catch (e) { /* ignore */ }
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.dataset.i18n;
      if (DICT[key]) el.textContent = DICT[key][lang] || DICT[key].ko;
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
      const key = el.dataset.i18nPlaceholder;
      if (DICT[key]) el.setAttribute('placeholder', DICT[key][lang] || DICT[key].ko);
    });
    document.querySelectorAll('[data-i18n-title]').forEach(el => {
      const key = el.dataset.i18nTitle;
      if (DICT[key]) el.setAttribute('title', DICT[key][lang] || DICT[key].ko);
    });
    document.documentElement.lang = lang;
    document.dispatchEvent(new CustomEvent('uilangchange', { detail: { lang } }));
  }

  global.WordrootI18N = { t, getUILang, applyUILang, DICT };
})(typeof window !== 'undefined' ? window : globalThis);
