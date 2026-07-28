/* ============================================================
   크로스워드 생성 엔진 (window.CrosswordEngine)
   -------------------------------------------------------------
   단어 목록(answer + clue)을 받아서 서로 교차하는 격자를 만든다.
   외부 의존성 없음 — 순수 로직만 담당, 렌더링은 별도 모듈에서.

   generateCrossword(words, options) -> {
     grid: [[{ch, blocked, wordIds:[...]}...]...],
     placements: [{ id, answer, clue, row, col, dir: 'across'|'down', number }],
     width, height
   }
   ============================================================ */
(function(global){

  function normalizeLetters(word){
    // 격자 매칭용 — 발음부호 유지(스페인어 표기 그대로), 대문자로 통일
    return word.toUpperCase();
  }

  function canPlace(grid, word, row, col, dir, width, height){
    const len = word.length;
    if(dir === 'across'){
      if(col < 0 || col + len > width || row < 0 || row >= height) return false;
      // 시작 바로 앞 칸이 막혀있지 않아야(단어 경계 보장)
      if(col - 1 >= 0 && grid[row][col - 1]) return false;
      if(col + len < width && grid[row][col + len]) return false;
      for(let i = 0; i < len; i++){
        const cell = grid[row][col + i];
        if(cell && cell.ch !== word[i]) return false;
        // 교차가 아닌 칸에서 위아래 칸이 이미 차있으면(불필요한 인접 단어 생성) 배치 실패로 처리
        if(!cell){
          if(row - 1 >= 0 && grid[row - 1][col + i]) return false;
          if(row + 1 < height && grid[row + 1][col + i]) return false;
        }
      }
      return true;
    }else{
      if(row < 0 || row + len > height || col < 0 || col >= width) return false;
      if(row - 1 >= 0 && grid[row - 1][col]) return false;
      if(row + len < height && grid[row + len][col]) return false;
      for(let i = 0; i < len; i++){
        const cell = grid[row + i][col];
        if(cell && cell.ch !== word[i]) return false;
        if(!cell){
          if(col - 1 >= 0 && grid[row + i][col - 1]) return false;
          if(col + 1 < width && grid[row + i][col + 1]) return false;
        }
      }
      return true;
    }
  }

  function placeWord(grid, word, row, col, dir, id){
    for(let i = 0; i < word.length; i++){
      const r = dir === 'across' ? row : row + i;
      const c = dir === 'across' ? col + i : col;
      if(!grid[r][c]){
        grid[r][c] = { ch: word[i], wordIds: [] };
      }
      grid[r][c].wordIds.push(id);
    }
  }

  function generateCrossword(inputWords, options){
    options = options || {};
    const maxSize = options.maxSize || 30; // 작업용 넉넉한 가상 격자 크기(이후 트리밍)

    // 유효한 단어만: 2글자 이상, 공백/특수문자 제거된 순수 알파벳(스페인어 문자 포함)
    const words = inputWords
      .map(w => ({ ...w, letters: normalizeLetters(w.answer.replace(/[^A-Za-zÁÉÍÓÚÑÜáéíóúñü]/g, '')) }))
      .filter(w => w.letters.length >= 2)
      .sort((a, b) => b.letters.length - a.letters.length); // 긴 단어부터 배치(교차 기회 ↑)

    if(!words.length) return { grid: [], placements: [], width: 0, height: 0 };

    const size = maxSize;
    const grid = Array.from({ length: size }, () => Array(size).fill(null));
    const placements = [];

    // 첫 단어는 중앙에 가로로 배치
    const first = words[0];
    const startRow = Math.floor(size / 2);
    const startCol = Math.floor((size - first.letters.length) / 2);
    placeWord(grid, first.letters, startRow, startCol, 'across', 0);
    placements.push({ id: 0, answer: first.letters, clue: first.clue, row: startRow, col: startCol, dir: 'across' });

    // 나머지 단어들: 이미 배치된 격자에서 같은 글자를 찾아 교차 배치 시도
    for(let idx = 1; idx < words.length; idx++){
      const w = words[idx];
      let placed = false;

      // 현재까지 배치된 모든 글자 칸을 훑으며 교차 가능한 위치 탐색
      outer:
      for(let r = 0; r < size && !placed; r++){
        for(let c = 0; c < size && !placed; c++){
          const cell = grid[r][c];
          if(!cell) continue;
          for(let li = 0; li < w.letters.length; li++){
            if(w.letters[li] !== cell.ch) continue;
            // across로 배치 시도 (li번째 글자가 (r,c)에 오도록)
            const acRow = r, acCol = c - li;
            if(canPlace(grid, w.letters, acRow, acCol, 'across', size, size)){
              placeWord(grid, w.letters, acRow, acCol, 'across', idx);
              placements.push({ id: idx, answer: w.letters, clue: w.clue, row: acRow, col: acCol, dir: 'across' });
              placed = true;
              break outer;
            }
            // down으로 배치 시도
            const dnRow = r - li, dnCol = c;
            if(canPlace(grid, w.letters, dnRow, dnCol, 'down', size, size)){
              placeWord(grid, w.letters, dnRow, dnCol, 'down', idx);
              placements.push({ id: idx, answer: w.letters, clue: w.clue, row: dnRow, col: dnCol, dir: 'down' });
              placed = true;
              break outer;
            }
          }
        }
      }
      // 교차 위치를 못 찾은 단어는 이번 퍼즐에서 제외(빈 셀만 남기는 것보다 깔끔함)
    }

    // 실제 사용된 영역만 남기고 트리밍
    let minR = size, maxR = -1, minC = size, maxC = -1;
    for(let r = 0; r < size; r++){
      for(let c = 0; c < size; c++){
        if(grid[r][c]){
          if(r < minR) minR = r;
          if(r > maxR) maxR = r;
          if(c < minC) minC = c;
          if(c > maxC) maxC = c;
        }
      }
    }
    if(maxR < 0) return { grid: [], placements: [], width: 0, height: 0 };

    const width = maxC - minC + 1;
    const height = maxR - minR + 1;
    const trimmed = Array.from({ length: height }, (_, r) =>
      Array.from({ length: width }, (_, c) => grid[minR + r][minC + c])
    );
    placements.forEach(p => { p.row -= minR; p.col -= minC; });

    // 크로스워드 번호 매기기 (좌→우, 위→아래 순서로, 단어 시작 칸에만)
    let counter = 1;
    const numberOf = {}; // "r,c" -> number
    for(let r = 0; r < height; r++){
      for(let c = 0; c < width; c++){
        if(!trimmed[r][c]) continue;
        const startsAcross = (c === 0 || !trimmed[r][c - 1]) && (c + 1 < width && trimmed[r][c + 1]);
        const startsDown = (r === 0 || !trimmed[r - 1][c]) && (r + 1 < height && trimmed[r + 1][c]);
        if(startsAcross || startsDown){
          numberOf[`${r},${c}`] = counter++;
        }
      }
    }
    placements.forEach(p => { p.number = numberOf[`${p.row},${p.col}`]; });
    placements.sort((a, b) => a.number - b.number || (a.dir === 'across' ? -1 : 1));

    return { grid: trimmed, placements, width, height };
  }

  global.CrosswordEngine = { generateCrossword };

})(typeof window !== 'undefined' ? window : globalThis);
