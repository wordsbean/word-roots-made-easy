const { JSDOM } = require('jsdom');
const fs = require('fs');
const wait = ms => new Promise(r => setTimeout(r, ms));
const dom = new JSDOM(fs.readFileSync('index.html', 'utf-8'), {
  url: 'http://localhost:8791/index.html',
  runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true,
  beforeParse(window) {
    window.onerror = (msg, src, line, col, err) => { console.log('ERROR:', msg, line+':'+col); if(err&&err.stack) console.log(err.stack); };
  }
});
const { window } = dom;
(async () => {
  await wait(500);
  const input = window.document.getElementById('searchBox');
  input.value = 'h';
  input.dispatchEvent(new window.Event('input', {bubbles:true}));
  await wait(200);
  const box = window.document.getElementById('searchSuggest');
  console.log('한 글자 "h" 검색 - 제안창 표시:', box.classList.contains('show'));
  console.log('결과 항목 수:', box.querySelectorAll('.item').length);
  process.exit(0);
})();
