/* ============================================================
   단어찾기 렌더러 (window.WordFinderRenderer)
   -------------------------------------------------------------
   WordFinderEngine이 만든 puzzle을 격자 + 단어 목록으로 렌더링.
   단어 목록을 클릭하면 그 단어에 해당하는 격자 칸들이 하이라이트되며
   공개(재클릭하면 다시 숨김)된다. TTS 탭도 같이 붙는다.
   ============================================================ */
(function(global){

  function render(gridEl, cluesEl, puzzle, options){
    options = options || {};
    gridEl.innerHTML = '';
    cluesEl.innerHTML = '';

    if(!puzzle || !puzzle.size){
      gridEl.innerHTML = '<div class="cw-empty">퍼즐을 만들 단어가 부족해요.</div>';
      return { revealAll(){}, hideAll(){} };
    }

    const table = document.createElement('div');
    table.className = 'wf-grid';
    table.style.setProperty('--wf-size', puzzle.size);

    for(let r = 0; r < puzzle.size; r++){
      for(let c = 0; c < puzzle.size; c++){
        const cell = document.createElement('div');
        cell.className = 'wf-cell';
        const color = puzzle.wordColorMap[`${r},${c}`];
        if(color){ cell.dataset.color = color; cell.classList.add(color); }
        const belongsTo = puzzle.cellWordMap[`${r},${c}`];
        if(belongsTo) cell.dataset.word = belongsTo;
        cell.textContent = puzzle.grid[r][c];
        table.appendChild(cell);
      }
    }
    gridEl.appendChild(table);

    const list = document.createElement('div');
    list.className = 'wf-list';
    const sorted = [...puzzle.placed].sort((a, b) => a.answer.localeCompare(b.answer));
    const items = [];
    const lang = options.lang || (sorted[0] && /[가-힣]/.test(sorted[0].answer) ? 'ko' : 'es');
    sorted.forEach((w, i) => {
      const item = document.createElement('div');
      item.className = 'wf-item';
      item.dataset.color = w.color;
      item.classList.add(w.color);
      const roman = (lang === 'ko' && global.romanizeWord) ? global.romanizeWord(w.answer) : '';
      item.innerHTML = `
        <span class="wf-item-num">${i + 1}.</span>
        <span class="wf-item-answer">${escapeHtml(w.answer)}${roman ? `<span class="wf-item-roman">${escapeHtml(roman)}</span>` : ''}</span>
        <span class="wf-item-clue">${escapeHtml(w.clue)}</span>
      `;

      // wf-item.textContent엔 번호+정답+단서가 다 섞여있어서 bindBlock이 그대로 읽으면 안 되므로,
      // 정답만 담은 숨은 프록시를 한 번만 바인딩한다(클릭마다 반복 바인딩하면 리스너가 계속 쌓이는 버그였음).
      const speakProxy = document.createElement('span');
      speakProxy.style.display = 'none';
      speakProxy.textContent = w.answer;
      item.appendChild(speakProxy);
      if(global.TTSModule) global.TTSModule.bindBlock(speakProxy, w.answer, lang);

      item.addEventListener('click', () => {
        const revealed = item.classList.toggle('is-revealed');
        table.querySelectorAll(`.wf-cell[data-word="${cssEscape(w.answer)}"]`).forEach(cell => {
          cell.classList.toggle('is-revealed', revealed);
        });
        speakProxy.click(); // 정답 발음 재생 (TTS 설정에 따라 켜져있을 때만 실제로 들림)
      });

      if(global.WordPrefs){
        const actions = document.createElement('span');
        actions.className = 'word-actions';
        const favBtn = document.createElement('button');
        favBtn.className = 'word-action-btn fav-btn';
        favBtn.type = 'button';
        favBtn.title = '즐겨찾기';
        const setFav = () => { favBtn.textContent = global.WordPrefs.isFavorite(lang, w.answer) ? '⭐' : '☆'; };
        setFav();
        favBtn.addEventListener('click', (e) => { e.stopPropagation(); global.WordPrefs.toggleFavorite(lang, w.answer); setFav(); });

        const hideBtn = document.createElement('button');
        hideBtn.className = 'word-action-btn hide-btn';
        hideBtn.type = 'button';
        hideBtn.title = '더 이상 안 보기';
        hideBtn.textContent = '🚫';
        hideBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          global.WordPrefs.toggleExcluded(lang, w.answer);
          item.classList.toggle('word-excluded', global.WordPrefs.isExcluded(lang, w.answer));
        });
        if(global.WordPrefs.isExcluded(lang, w.answer)) item.classList.add('word-excluded');

        actions.appendChild(favBtn);
        actions.appendChild(hideBtn);
        item.appendChild(actions);
      }

      list.appendChild(item);
      items.push(item);
    });
    cluesEl.appendChild(list);

    if(puzzle.unplaced.length){
      const note = document.createElement('div');
      note.className = 'set-hint';
      note.style.marginTop = '10px';
      note.textContent = `참고: ${puzzle.unplaced.length}개 단어는 격자에 다 안 들어가서 이번 퍼즐에서 빠졌어요.`;
      cluesEl.appendChild(note);
    }

    // 정답보기 토글 하나로 통일 (버튼 2개 -> 스위치 1개, 화면 상태 그대로가 인쇄 상태)
    const controls = document.createElement('div');
    controls.className = 'cw-controls';
    const toggleWrap = document.createElement('div');
    toggleWrap.className = 'cw-answer-toggle-wrap';
    const toggleLabel = document.createElement('span');
    toggleLabel.textContent = global.I18N ? global.I18N.t('answerToggle') : '전체 정답보기';
    const toggleSwitch = document.createElement('div');
    toggleSwitch.className = 'toggle';
    toggleSwitch.innerHTML = '<div class="knob"></div>';
    toggleSwitch.addEventListener('click', () => {
      const on = !toggleSwitch.classList.contains('on');
      if(on) revealAll(); else hideAll();
      toggleSwitch.classList.toggle('on', on);
    });
    toggleWrap.appendChild(toggleLabel);
    toggleWrap.appendChild(toggleSwitch);
    controls.appendChild(toggleWrap);
    cluesEl.appendChild(controls);

    function revealAll(){
      table.querySelectorAll('.wf-cell[data-word]').forEach(cell => cell.classList.add('is-revealed'));
      items.forEach(item => item.classList.add('is-revealed'));
      toggleSwitch.classList.add('on');
    }
    function hideAll(){
      table.querySelectorAll('.wf-cell.is-revealed').forEach(cell => cell.classList.remove('is-revealed'));
      items.forEach(item => item.classList.remove('is-revealed'));
      toggleSwitch.classList.remove('on');
    }

    return { revealAll, hideAll };
  }

  function cssEscape(s){
    return String(s).replace(/["\\]/g, '\\$&');
  }
  function escapeHtml(s){
    if(s == null) return '';
    return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  }

  global.WordFinderRenderer = { render };

})(typeof window !== 'undefined' ? window : globalThis);
