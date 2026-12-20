// script.js 전체 코드
(function () {
  'use strict';

  var KEY = 'ideaPromptMaker.v2';

  function freshState() {
    return {
      step: 1,
      idea: '',
      who: '',
      mood: '',
      level: '',
      features: [],
      extra: '',
      edited: null
    };
  }

  var state = freshState();

  var baseFeatures = [
    '버튼을 누르면 화면이 바뀌는 기능',
    '움직이는 애니메이션 효과',
    '내 기록을 저장하는 기능',
    '폰에서도 예쁘게 보이는 화면'
  ];

  var keywordFeatures = [
    { words: ['게임', '퀴즈', '문제', '맞히', '맞추'],
      list: ['점수 계산과 최고 기록', '제한 시간 타이머', '레벨이 올라가는 기능', '정답일 때 축하 효과'] },
    { words: ['일기', '기록', '기분', '감정', '메모'],
      list: ['날짜별로 저장하기', '기분을 이모지로 고르기', '쓴 글 수정·삭제하기'] },
    { words: ['할 일', '할일', '계획', '목록', '투두', '시간표'],
      list: ['완료하면 줄이 그어지는 기능', '완료하면 칭찬 메시지', '할 일 삭제하기'] },
    { words: ['소개', '포트폴리오', '프로필', '자기'],
      list: ['내 사진과 자기소개 카드', '좋아하는 것 모아보기', '연락처·SNS 링크 버튼'] },
    { words: ['계산', '변환', '점수', '환율', '단위'],
      list: ['결과를 바로 보여주는 계산 버튼', '계산 기록 보기', '잘못 입력하면 알려주기'] },
    { words: ['음악', '소리', '노래', '악기'],
      list: ['버튼을 누르면 소리 재생', '키보드로 연주하기', '좋아하는 곡 목록'] },
    { words: ['날씨', '동물', '식물', '우주', '과학', '지도'],
      list: ['카드를 눌러 자세히 보기', '그림과 설명 함께 보여주기', '랜덤으로 하나 뽑기'] }
  ];

  var $ = function (id) { return document.getElementById(id); };
  var toastTimer;

  /* ---------- 저장 / 불러오기 ---------- */
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
  }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return;
      var d = JSON.parse(raw);
      if (!d || typeof d !== 'object') return;
      var base = freshState();
      for (var k in base) {
        if (Object.prototype.hasOwnProperty.call(d, k)) base[k] = d[k];
      }
      if (!Array.isArray(base.features)) base.features = [];
      ['idea', 'who', 'mood', 'level', 'extra'].forEach(function (f) {
        if (typeof base[f] !== 'string') base[f] = '';
      });
      if (base.edited !== null && typeof base.edited !== 'string') base.edited = null;
      var s = parseInt(base.step, 10);
      base.step = (s >= 1 && s <= 3) ? s : 1;
      state = base;
    } catch (e) {}
  }

  /* ---------- 화면 전환 ---------- */
  function show(step) {
    state.step = step;
    for (var i = 1; i <= 3; i++) {
      $('step' + i).hidden = (i !== step);
    }
    var items = document.querySelectorAll('#steps li');
    Array.prototype.forEach.call(items, function (li) {
      var n = parseInt(li.getAttribute('data-s'), 10);
      li.classList.toggle('on', n === step);
      li.classList.toggle('done', n < step);
    });
    if (step === 2) renderFeatures();
    if (step === 3) renderPrompt();
    save();
    window.scrollTo(0, 0);
  }

  /* ---------- 칩 표시 ---------- */
  function refreshChips() {
    var groups = document.querySelectorAll('.chip-group');
    Array.prototype.forEach.call(groups, function (g) {
      var name = g.getAttribute('data-group');
      var chips = g.querySelectorAll('.chip');
      Array.prototype.forEach.call(chips, function (c) {
        var v = c.getAttribute('data-value');
        var on = (name === 'features') ? state.features.indexOf(v) !== -1 : state[name] === v;
        c.classList.toggle('selected', on);
      });
    });
  }

  function renderFeatures() {
    var list = baseFeatures.slice();
    var text = state.idea;
    var extras = [];
    keywordFeatures.forEach(function (k) {
      var hit = k.words.some(function (w) { return text.indexOf(w) !== -1; });
      if (hit) {
        k.list.forEach(function (f) {
          if (extras.indexOf(f) === -1) extras.push(f);
        });
      }
    });
    list = extras.concat(list);
    // 이미 선택한 기능은 목록에 항상 유지
    state.features.forEach(function (f) {
      if (list.indexOf(f) === -1) list.push(f);
    });
    // 선택한 항목이 잘리지 않도록 최대 개수 제한 (선택 항목 우선)
    var shown = [];
    list.forEach(function (f) {
      if (shown.indexOf(f) === -1 && (shown.length < 9 || state.features.indexOf(f) !== -1)) {
        shown.push(f);
      }
    });

    var box = $('featureChips');
    box.innerHTML = '';
    shown.forEach(function (f) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.setAttribute('data-value', f);
      b.textContent = f;
      box.appendChild(b);
    });
    refreshChips();
  }

  /* ---------- 프롬프트 만들기 ---------- */
  function buildPrompt() {
    var who = state.who || '누구나';
    var mood = state.mood || '깔끔하고 단순한';
    var level = state.level || '코딩을 처음 해보는 초등학생도 이해할 수 있게 아주 쉽게';
    var L = [];

    L.push('너는 코딩을 처음 배우는 학생을 도와주는 친절한 웹 개발 선생님이야.');
    L.push('내 아이디어를 바탕으로 HTML, CSS, JavaScript로 웹사이트를 만들어줘.');
    L.push('');
    L.push('[내 아이디어]');
    L.push(state.idea.trim());
    L.push('');
    L.push('[사용할 사람]');
    L.push(who + '이(가) 사용해요.');
    L.push('');
    L.push('[디자인 분위기]');
    L.push(mood + ' 느낌으로 만들어줘.');
    L.push('');
    L.push('[넣고 싶은 기능]');
    if (state.features.length) {
      state.features.forEach(function (f, i) { L.push((i + 1) + '. ' + f); });
    } else {
      L.push('따로 정하지 않았어. 아이디어에 어울리는 기능을 네가 골라줘.');
    }
    if (state.extra.trim()) {
      L.push('');
      L.push('[추가로 하고 싶은 말]');
      L.push(state.extra.trim());
    }
    L.push('');
    L.push('[아이디어 키우기]');
    L.push('코드를 쓰기 전에, 내 아이디어를 더 재미있게 만들 수 있는 추가 아이디어를 3가지 짧게 제안해줘.');
    L.push('그중 가장 좋다고 생각하는 1가지는 직접 코드에 넣어주고, 왜 넣었는지 한 문장으로 알려줘.');
    L.push('');
    L.push('[코드 작성 규칙]');
    L.push('1. 파일은 index.html, style.css, script.js 이렇게 3개로 나눠서 각각 코드 블록으로 보여줘.');
    L.push('2. 코드를 줄이거나 생략하지 말고 전체를 써줘.');
    L.push('3. 외부 라이브러리나 서버 없이, 파일을 브라우저에서 열기만 해도 바로 작동해야 해.');
    L.push('4. 코드 곳곳에 한국어 주석을 달아서 어떤 역할을 하는지 알려줘.');
    L.push('5. 컴퓨터와 스마트폰 화면 모두에서 보기 좋게 만들어줘.');
    L.push('6. 버튼이나 입력창은 크고 누르기 쉽게 만들어줘.');
    L.push('');
    L.push('[설명 방식]');
    L.push(level + ' 설명해줘.');
    L.push('코드 아래에 "이 코드는 이렇게 움직여요"를 3~5줄로 정리해줘.');
    L.push('마지막에는 내가 직접 바꿔볼 수 있는 부분(색깔, 글자, 숫자 등) 3가지를 알려줘.');
    L.push('');
    L.push('[주의사항]');
    L.push('- 어려운 용어는 쓰지 말고, 쓴다면 쉬운 말로 풀어서 설명해줘.');
    L.push('- 실제로 작동하지 않는 코드는 쓰지 마.');
    L.push('- 개인정보를 입력받거나 외부로 보내는 기능은 넣지 마.');

    return L.join('\n');
  }

  function renderPrompt() {
    $('promptText').value = (state.edited !== null) ? state.edited : buildPrompt();
  }

  /* ---------- 알림 ---------- */
  function toast(msg) {
    var t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 1800);
  }

  /* ---------- 복사 / 다운로드 ---------- */
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var t = document.createElement('textarea');
      t.value = text;
      t.style.position = 'fixed';
      t.style.opacity = '0';
      document.body.appendChild(t);
      t.select();
      try {
        var ok = document.execCommand('copy');
        document.body.removeChild(t);
        if (ok) resolve(); else reject(new Error('copy failed'));
      } catch (e) {
        document.body.removeChild(t);
        reject(e);
      }
    });
  }

  function doCopy() {
    var ta = $('promptText');
    copyText(ta.value).then(function () {
      toast('복사됐어요! AI에 붙여넣어 보세요 ✓');
    }).catch(function () {
      ta.focus();
      ta.select();
      toast('복사가 안 됐어요. 직접 선택해서 복사해 주세요.');
    });
  }

  function doDownload() {
    var blob = new Blob(['\uFEFF' + $('promptText').value], { type: 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'my_prompt.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    toast('TXT 파일로 저장했어요 ✓');
  }

  /* ---------- 이벤트 ---------- */
  $('exampleChips').addEventListener('click', function (e) {
    var b = e.target.closest('.chip');
    if (!b) return;
    $('idea').value = b.getAttribute('data-ex');
    state.idea = $('idea').value;
    state.edited = null;
    $('warn1').hidden = true;
    save();
  });

  $('idea').addEventListener('input', function () {
    state.idea = this.value;
    state.edited = null;
    if (this.value.trim()) $('warn1').hidden = true;
    save();
  });

  $('extra').addEventListener('input', function () {
    state.extra = this.value;
    state.edited = null;
    save();
  });

  $('promptText').addEventListener('input', function () {
    state.edited = this.value;
    save();
  });

  $('step2').addEventListener('click', function (e) {
    var chip = e.target.closest('.chip');
    if (!chip) return;
    var group = chip.closest('.chip-group');
    if (!group) return;
    var name = group.getAttribute('data-group');
    var mode = group.getAttribute('data-mode');
    var v = chip.getAttribute('data-value');

    if (mode === 'multi') {
      var i = state.features.indexOf(v);
      if (i === -1) state.features.push(v);
      else state.features.splice(i, 1);
    } else {
      state[name] = (state[name] === v) ? '' : v;
    }
    state.edited = null;
    refreshChips();
    save();
  });

  $('to2').addEventListener('click', function () {
    if (state.idea.trim().length < 2) {
      $('warn1').hidden = false;
      $('idea').focus();
      return;
    }
    show(2);
  });
  $('back1').addEventListener('click', function () { show(1); });
  $('to3').addEventListener('click', function () { show(3); });
  $('back2').addEventListener('click', function () { show(2); });

  $('copyBtn').addEventListener('click', doCopy);
  $('downBtn').addEventListener('click', doDownload);
  $('regenBtn').addEventListener('click', function () {
    state.edited = null;
    renderPrompt();
    save();
    toast('답변으로 다시 만들었어요 ✓');
  });

  $('resetBtn').addEventListener('click', function () {
    if (!window.confirm('처음부터 다시 시작할까요?\n지금까지 쓴 내용이 모두 지워져요.')) return;
    state = freshState();
    try { localStorage.removeItem(KEY); } catch (e) {}
    $('idea').value = '';
    $('extra').value = '';
    $('promptText').value = '';
    $('warn1').hidden = true;
    refreshChips();
    show(1);
    toast('처음부터 시작해요!');
  });

  $('steps').addEventListener('click', function (e) {
    var li = e.target.closest('li');
    if (!li) return;
    var n = parseInt(li.getAttribute('data-s'), 10);
    if (n < state.step) show(n);
  });

  /* ---------- 시작 ---------- */
  load();
  $('idea').value = state.idea;
  $('extra').value = state.extra;
  if (state.step > 1 && state.idea.trim().length < 2) state.step = 1;
  refreshChips();
  show(state.step);
})();
