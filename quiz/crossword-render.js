/* ============================================================
   크로스워드 렌더러 (window.CrosswordRenderer)
   -------------------------------------------------------------
   CrosswordEngine이 만든 puzzle 데이터를 받아 인터랙티브 격자 +
   가로/세로 단서 목록을 그린다. 책 프레임(page-left/page-right)
   안에 그대로 꽂아 쓸 수 있도록 순수 DOM만 다룬다.

   사용법:
     const puzzle = CrosswordEngine.generateCrossword(words);
     CrosswordRenderer.render(gridContainer, cluesContainer, puzzle, {
       onComplete: () => {...}   // 전부 정답이면 호출(선택)
     });
   ============================================================ */
(function(global){

  function render(gridEl, cluesEl, puzzle, options){
    options = options || {};
    gridEl.innerHTML = '';
    cluesEl.innerHTML = '';

    if(!puzzle || !puzzle.width){
      gridEl.innerHTML = '<div class="cw-empty">퍼즐을 만들 단어가 부족해요.</div>';
      return { reveal(){}, clear(){}, check(){ return {allCorrect:false,filledCount:0,correctCount:0}; } };
    }

    // 셀별 입력창 참조 저장: "r,c" -> input element
    const cellInputs = {};
    // 각 칸이 속한 단어들(교차점은 2개) — 방향 전환/자동이동에 사용
    const cellWords = {}; // "r,c" -> [placement, ...]

    puzzle.placements.forEach(p => {
      for(let i = 0; i < p.answer.length; i++){
        const r = p.dir === 'across' ? p.row : p.row + i;
        const c = p.dir === 'across' ? p.col + i : p.col;
        const key = `${r},${c}`;
        if(!cellWords[key]) cellWords[key] = [];
        cellWords[key].push(p);
      }
    });

    const table = document.createElement('div');
    table.className = 'cw-grid';
    table.style.setProperty('--cw-cols', puzzle.width);
    table.style.setProperty('--cw-rows', puzzle.height);

    const numberAt = {};
    puzzle.placements.forEach(p => { numberAt[`${p.row},${p.col}`] = p.number; });

    let currentDir = 'across';

    for(let r = 0; r < puzzle.height; r++){
      for(let c = 0; c < puzzle.width; c++){
        const cell = puzzle.grid[r][c];
        const wrap = document.createElement('div');
        wrap.className = 'cw-cell';
        if(!cell){
          wrap.classList.add('cw-blocked');
          table.appendChild(wrap);
          continue;
        }

        const num = numberAt[`${r},${c}`];
        if(num){
          const numEl = document.createElement('span');
          numEl.className = 'cw-num';
          numEl.textContent = num;
          wrap.appendChild(numEl);
        }

        const input = document.createElement('input');
        input.className = 'cw-input';
        input.maxLength = 1;
        input.autocomplete = 'off';
        input.dataset.r = r;
        input.dataset.c = c;
        cellInputs[`${r},${c}`] = input;

        if(cell.given){
          input.value = cell.ch;
          input.disabled = true;
          input.classList.add('cw-given');
          wrap.appendChild(input);
          table.appendChild(wrap);
          continue;
        }

        input.addEventListener('focus', () => {
          const words = cellWords[`${r},${c}`];
          // 이미 이 칸에서 쓰던 방향이 가능하면 유지, 아니면 가능한 방향으로
          if(!words.some(w => w.dir === currentDir)){
            currentDir = words[0].dir;
          }
          highlightWord(table, cellWords, r, c, currentDir);
        });

        input.addEventListener('click', () => {
          const words = cellWords[`${r},${c}`];
          if(words.length > 1){
            // 교차점 재클릭 시 방향 토글
            currentDir = currentDir === 'across' ? 'down' : 'across';
            if(!words.some(w => w.dir === currentDir)) currentDir = words[0].dir;
            highlightWord(table, cellWords, r, c, currentDir);
          }
        });

        input.addEventListener('input', (e) => {
          const val = e.target.value.toUpperCase().slice(-1);
          e.target.value = val;
          e.target.classList.remove('cw-correct', 'cw-incorrect');
          if(val){
            moveNext(cellInputs, cellWords, r, c, currentDir, puzzle);
          }
        });

        input.addEventListener('keydown', (e) => {
          if(e.key === 'ArrowRight'){ e.preventDefault(); currentDir='across'; moveDir(cellInputs, r, c, 0, 1); }
          else if(e.key === 'ArrowLeft'){ e.preventDefault(); currentDir='across'; moveDir(cellInputs, r, c, 0, -1); }
          else if(e.key === 'ArrowDown'){ e.preventDefault(); currentDir='down'; moveDir(cellInputs, r, c, 1, 0); }
          else if(e.key === 'ArrowUp'){ e.preventDefault(); currentDir='down'; moveDir(cellInputs, r, c, -1, 0); }
          else if(e.key === 'Backspace' && !e.target.value){
            moveBack(cellInputs, cellWords, r, c, currentDir, puzzle);
          }
        });

        wrap.appendChild(input);
        table.appendChild(wrap);
      }
    }
    gridEl.appendChild(table);

    // 단서 목록 (가로/세로)
    const across = puzzle.placements.filter(p => p.dir === 'across').sort((a,b)=>a.number-b.number);
    const down = puzzle.placements.filter(p => p.dir === 'down').sort((a,b)=>a.number-b.number);
    const lang = options.lang || 'es';

    function buildClueList(title, list){
      const wrap = document.createElement('div');
      wrap.className = 'cw-clue-group';
      const h = document.createElement('div');
      h.className = 'cw-clue-title';
      h.textContent = title;
      wrap.appendChild(h);
      list.forEach(p => {
        const item = document.createElement('div');
        item.className = 'cw-clue-item';
        item.innerHTML = `<span class="cw-clue-num">${p.number}</span><span class="cw-clue-text">${escapeHtml(p.clue)}</span>`;

        // 단서(다른 언어) 텍스트가 아니라 "정답 단어" 자체를 읽어줘야 하므로,
        // textContent를 우선 읽는 TTSModule.bindBlock 특성상 숨은 프록시에 정답만 담아 바인딩한다.
        const speakProxy = document.createElement('span');
        speakProxy.style.display = 'none';
        speakProxy.textContent = p.answer;
        item.appendChild(speakProxy);
        if(global.TTSModule) global.TTSModule.bindBlock(speakProxy, p.answer, lang);

        item.addEventListener('click', () => {
          currentDir = p.dir;
          const input = cellInputs[`${p.row},${p.col}`];
          if(input) input.focus();
          speakProxy.click(); // 정답 발음 재생 (TTS 설정에 따라 켜져있을 때만 실제로 들림)
        });

        if(global.WordPrefs){
          const actions = document.createElement('span');
          actions.className = 'word-actions';
          const favBtn = document.createElement('button');
          favBtn.className = 'word-action-btn fav-btn';
          favBtn.type = 'button';
          favBtn.title = '즐겨찾기';
          const setFav = () => { favBtn.textContent = global.WordPrefs.isFavorite(lang, p.answer) ? '⭐' : '☆'; };
          setFav();
          favBtn.addEventListener('click', (e) => { e.stopPropagation(); global.WordPrefs.toggleFavorite(lang, p.answer); setFav(); });

          const hideBtn = document.createElement('button');
          hideBtn.className = 'word-action-btn hide-btn';
          hideBtn.type = 'button';
          hideBtn.title = '더 이상 안 보기';
          hideBtn.textContent = '🚫';
          hideBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            global.WordPrefs.toggleExcluded(lang, p.answer);
            item.classList.toggle('word-excluded', global.WordPrefs.isExcluded(lang, p.answer));
          });
          if(global.WordPrefs.isExcluded(lang, p.answer)) item.classList.add('word-excluded');

          actions.appendChild(favBtn);
          actions.appendChild(hideBtn);
          item.appendChild(actions);
        }

        wrap.appendChild(item);
      });
      return wrap;
    }
    cluesEl.appendChild(buildClueList('가로 (Across)', across));
    cluesEl.appendChild(buildClueList('세로 (Down)', down));

    // 채점 버튼 + 정답보기 토글(하나로 통일 — 화면에서 켠 상태 그대로가 인쇄 상태가 됨)
    let answerMode = false;
    const controls = document.createElement('div');
    controls.className = 'cw-controls';
    const btnCheck = document.createElement('button');
    btnCheck.className = 'cw-btn';
    btnCheck.textContent = global.I18N ? global.I18N.t('btnCheckAnswers') : '채점하기';
    btnCheck.addEventListener('click', () => checkAnswers(cellInputs, puzzle, options));

    const toggleWrap = document.createElement('div');
    toggleWrap.className = 'cw-answer-toggle-wrap';
    const toggleLabel = document.createElement('span');
    toggleLabel.textContent = global.I18N ? global.I18N.t('answerToggle') : '정답 보기';
    const toggleSwitch = document.createElement('div');
    toggleSwitch.className = 'toggle';
    toggleSwitch.innerHTML = '<div class="knob"></div>';
    toggleSwitch.addEventListener('click', () => setAnswerMode(!answerMode));
    toggleWrap.appendChild(toggleLabel);
    toggleWrap.appendChild(toggleSwitch);

    function setAnswerMode(on){
      answerMode = on;
      toggleSwitch.classList.toggle('on', on);
      if(on) revealAnswers(cellInputs, puzzle);
      else{
        Object.values(cellInputs).forEach(input => {
          if(!input.disabled){ input.value = ''; input.classList.remove('cw-correct', 'cw-incorrect'); }
        });
      }
    }

    controls.appendChild(btnCheck);
    controls.appendChild(toggleWrap);
    cluesEl.appendChild(controls);

    // 외부(인쇄 버튼 등)에서 정답 공개/초기화를 호출할 수 있도록 controller 반환
    return {
      reveal: () => setAnswerMode(true),
      clear: () => setAnswerMode(false),
      check: () => checkAnswers(cellInputs, puzzle, options)
    };
  }

  function highlightWord(table, cellWords, r, c, dir){
    table.querySelectorAll('.cw-cell.cw-active').forEach(el => el.classList.remove('cw-active'));
    const words = cellWords[`${r},${c}`];
    const word = words.find(w => w.dir === dir) || words[0];
    for(let i = 0; i < word.answer.length; i++){
      const rr = word.dir === 'across' ? word.row : word.row + i;
      const cc = word.dir === 'across' ? word.col + i : word.col;
      const input = table.querySelector(`input[data-r="${rr}"][data-c="${cc}"]`);
      if(input) input.parentElement.classList.add('cw-active');
    }
  }

  function moveNext(cellInputs, cellWords, r, c, dir, puzzle){
    const dr = dir === 'down' ? 1 : 0;
    const dc = dir === 'across' ? 1 : 0;
    const next = cellInputs[`${r+dr},${c+dc}`];
    if(next) next.focus();
  }
  function moveBack(cellInputs, cellWords, r, c, dir, puzzle){
    const dr = dir === 'down' ? -1 : 0;
    const dc = dir === 'across' ? -1 : 0;
    const prev = cellInputs[`${r+dr},${c+dc}`];
    if(prev){ prev.focus(); prev.value=''; }
  }
  function moveDir(cellInputs, r, c, dr, dc){
    const next = cellInputs[`${r+dr},${c+dc}`];
    if(next) next.focus();
  }

  function checkAnswers(cellInputs, puzzle, options){
    let allCorrect = true;
    let filledCount = 0, correctCount = 0;
    puzzle.placements.forEach(p => {
      for(let i = 0; i < p.answer.length; i++){
        const r = p.dir === 'across' ? p.row : p.row + i;
        const c = p.dir === 'across' ? p.col + i : p.col;
        const input = cellInputs[`${r},${c}`];
        if(!input) continue;
        if(input.value){
          filledCount++;
          if(input.value === p.answer[i]){
            input.classList.add('cw-correct');
            input.classList.remove('cw-incorrect');
            correctCount++;
          }else{
            input.classList.add('cw-incorrect');
            input.classList.remove('cw-correct');
            allCorrect = false;
          }
        }else{
          allCorrect = false;
        }
      }
    });
    if(allCorrect && options.onComplete) options.onComplete();
    return { allCorrect, filledCount, correctCount };
  }

  function revealAnswers(cellInputs, puzzle){
    puzzle.placements.forEach(p => {
      for(let i = 0; i < p.answer.length; i++){
        const r = p.dir === 'across' ? p.row : p.row + i;
        const c = p.dir === 'across' ? p.col + i : p.col;
        const input = cellInputs[`${r},${c}`];
        if(input){
          input.value = p.answer[i];
          input.classList.remove('cw-incorrect');
          input.classList.add('cw-correct');
        }
      }
    });
  }

  function escapeHtml(s){
    if(s == null) return '';
    return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  }

  global.CrosswordRenderer = { render, checkAnswers, revealAnswers };

})(typeof window !== 'undefined' ? window : globalThis);
