/* ============================================================
   단어찾기(워드서치) 생성 엔진 (window.WordFinderEngine)
   -------------------------------------------------------------
   TOPIK Made Easy 1탄 wordfinder.html의 격자 배치 로직을 그대로
   포팅해서 언어에 상관없이 쓸 수 있게 범용화한 버전.
   (8방향 랜덤 배치 + 재시도, 크로스워드처럼 교차 제약이 없어서
   훨씬 단순하고 스페인어/한글 모두 그대로 잘 동작함)

   generateWordSearch(words, options) -> {
     grid: string[][],           // size x size, 빈칸도 다 채워진 완성 격자
     placed: [{answer, clue, color}...],
     unplaced: [{answer, clue}...],
     cellWordMap: { "r,c": answer },
     wordColorMap: { "r,c": colorClass },
     size
   }

   words: [{answer, clue}, ...]
   ============================================================ */
(function(global){

  const DIRECTIONS = [
    [0, 1], [1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1], [0, -1], [-1, 0]
  ];
  const COLOR_CLASSES = ['wf-color-1','wf-color-2','wf-color-3','wf-color-4','wf-color-5',
    'wf-color-6','wf-color-7','wf-color-8','wf-color-9','wf-color-10'];

  const KOREAN_FALLBACK_CHARS = '가나다라마바사아자차카타파하'.split('');
  const LATIN_FALLBACK_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

  function shuffle(arr){
    const a = arr.slice();
    for(let i = a.length - 1; i > 0; i--){
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function canPlace(grid, size, word, r, c, dr, dc){
    for(let i = 0; i < word.length; i++){
      const rr = r + dr * i, cc = c + dc * i;
      if(rr < 0 || rr >= size || cc < 0 || cc >= size) return false;
      if(grid[rr][cc] !== '' && grid[rr][cc] !== word[i]) return false;
    }
    return true;
  }

  function placeWord(grid, size, cellWordMap, wordColorMap, word, colorClass, maxAttempts){
    let attempts = 0;
    while(attempts < maxAttempts){
      const [dr, dc] = DIRECTIONS[Math.floor(Math.random() * DIRECTIONS.length)];
      const r = Math.floor(Math.random() * size);
      const c = Math.floor(Math.random() * size);
      const endR = dr * (word.length - 1) + r;
      const endC = dc * (word.length - 1) + c;
      if(endR >= size || endC >= size || endR < 0 || endC < 0){ attempts++; continue; }
      if(canPlace(grid, size, word, r, c, dr, dc)){
        for(let i = 0; i < word.length; i++){
          const rr = r + dr * i, cc = c + dc * i;
          grid[rr][cc] = word[i];
          cellWordMap[rr + ',' + cc] = word;
          wordColorMap[rr + ',' + cc] = colorClass;
        }
        return true;
      }
      attempts++;
    }
    return false;
  }

  function fillEmptyCells(grid, size, fallbackLang){
    const usedChars = new Set();
    for(let r = 0; r < size; r++) for(let c = 0; c < size; c++) if(grid[r][c]) usedChars.add(grid[r][c]);
    const letters = usedChars.size > 0
      ? Array.from(usedChars)
      : (fallbackLang === 'ko' ? KOREAN_FALLBACK_CHARS : LATIN_FALLBACK_CHARS);
    for(let r = 0; r < size; r++){
      for(let c = 0; c < size; c++){
        if(grid[r][c] === '') grid[r][c] = letters[Math.floor(Math.random() * letters.length)];
      }
    }
  }

  function tryGenerate(words, size, maxAttemptsPerWord, fallbackLang){
    const grid = Array.from({ length: size }, () => Array(size).fill(''));
    const cellWordMap = {}, wordColorMap = {};
    const placed = [], unplaced = [];
    words.forEach((w, i) => {
      const color = COLOR_CLASSES[i % COLOR_CLASSES.length];
      const ok = placeWord(grid, size, cellWordMap, wordColorMap, w.answer, color, maxAttemptsPerWord);
      if(ok) placed.push({ ...w, color }); else unplaced.push(w);
    });
    fillEmptyCells(grid, size, fallbackLang);
    return { grid, cellWordMap, wordColorMap, placed, unplaced, size };
  }

  function generateWordSearch(words, options){
    options = options || {};
    const size = options.size || 15;
    const retries = options.retries || 5;
    const maxAttemptsPerWord = options.maxAttemptsPerWord || 500;
    const fallbackLang = options.fallbackLang || 'es';

    // 격자 크기보다 긴 단어는 애초에 배치 불가하므로 제외
    const candidates = words.filter(w => w.answer && w.answer.length <= size && w.answer.length >= 1);

    let best = null;
    for(let attempt = 0; attempt < retries; attempt++){
      const order = shuffle(candidates);
      const result = tryGenerate(order, size, maxAttemptsPerWord, fallbackLang);
      if(!best || result.placed.length > best.placed.length) best = result;
      if(best.unplaced.length === 0) break;
    }
    return best || { grid: [], cellWordMap: {}, wordColorMap: {}, placed: [], unplaced: [], size };
  }

  global.WordFinderEngine = { generateWordSearch };

})(typeof window !== 'undefined' ? window : globalThis);
