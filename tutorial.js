// tutorial.js — 強制しないチュートリアル
//  ① 場面ごとのヒント: 初めてその場面になったときだけ、小さな吹き出しを1つ出す（タップで消える）
//  ② あそびかた: スタートメニューの「❓ あそびかた」から、いつでも見られる
// script.js は1文字も変えません。companion.js と同じように、script.js の関数を「ひとまわり大きく」して動きます。
// index.html では、companion.js の「あと」に読み込みます。
(function () {
  "use strict";

  var KEY = "swipeStudy.tutorial.v1";   // 見たヒントの記録（この端末のlocalStorage）

  // お問い合わせフォーム（Googleフォーム）。変えたいときは、ここだけ書き換える
  var FORM_URL = "https://docs.google.com/forms/d/e/1FAIpQLSeqd47QMUIppEpkzOb98sSaHo0hKu8_5fhKM155aPszuV0alA/viewform?usp=dialog";

  // ---------- ヒントの文章（ここを書き換えればOK） ----------
  var HINTS = {
    firstQuestion: "選んで答えよう。答えたら、上にスワイプで次の問題へ ☝️",
    firstWrong: "間違えた問題は記録されて、メニューの「間違いの復習」で復習できるよ 📝",
    firstBoss: "正解するたびに、ボスのHPが減るよ。全問正解で撃破！ 👾",
    firstChest: "左下の🎁をタップすると、宝箱が開くよ。相棒が出てくるかも 🐾"
  };

  // ---------- 「あそびかた」のスライド（ここを書き換えればOK） ----------
  var SLIDES = [
    { icon: "🧠", title: "答えて、スワイプ", text: "3つの中から答えを選ぶと、解説が出ます。そのあと上にスワイプすると、次の問題へ進みます。" },
    { icon: "👾", title: "ボスを倒そう", text: "勉強をつづけると、ボスが現れます。記録した問題から最大10問、全問正解で撃破！ ボスは1日3体までです。" },
    { icon: "🔥", title: "毎日の目標と連続日数", text: "1日10問に答えると、連続日数がのびます。1週間にボスを5体倒すと、連続記録を守る「おやすみ券」がもらえます。" },
    { icon: "📝", title: "間違えたら復習", text: "間違えた問題は記録されます。メニューの「間違いの復習」で、もう一度挑戦しよう。正解すると、記録から外れます。" },
    { icon: "🗺", title: "学習の道", text: "日本史・世界史・英語には「道」があります。ステージごとに勉強して、ステージボスを倒すと、次のステージが解放されます。" },
    { icon: "🐾", title: "相棒と宝箱", text: "今日の目標・週間クエスト・ボス撃破で、宝箱がもらえます。相棒は育てると進化します。連れていける数は、自分のレベルで増えます。" }
  ];

  // ---------- 見たヒントの記録 ----------
  function load() {
    try { return JSON.parse(localStorage.getItem(KEY)) || { seen: {} }; } catch (e) { return { seen: {} }; }
  }
  function save(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} }
  var data = load();
  if (!data.seen) data.seen = {};
  function markSeen(id) { data.seen[id] = 1; save(data); }

  // すでにたくさん遊んでいる人には、ヒントを出さない。判定は、いちどだけ（最初にヒントを出そうとしたとき）
  //   true／false：判定できた　null：まだ判定できない
  function checkVeteran() {
    if (data.vet === true || data.vet === false) return data.vet;
    try {
      var s = window.gameApi.getSave();
      data.vet = (((s.stats && s.stats.answered) || 0) >= 20) || ((s.level || 1) >= 2);
      save(data);
      return data.vet;
    } catch (e) { return null; }
  }

  // ヒントを出してよい場面か（タイトル画面・メニュー・相棒の大きな画面が出ているあいだは待つ）
  function busy() {
    var t = document.getElementById("title");
    if (t && !t.hidden && !t.classList.contains("closing")) return true;
    try { if (menuOpen) return true; } catch (e) { /* script.js がなければ無視 */ }
    return !!document.querySelector(".comp-ov");
  }

  // ---------- 見た目（このファイルだけで完結させる） ----------
  var css = document.createElement("style");
  css.textContent = [
    ".tu-hint{position:fixed;left:50%;bottom:calc(100px + env(safe-area-inset-bottom,0px));transform:translate(-50%,16px);",
    "z-index:35;max-width:min(88vw,420px);padding:12px 16px;border-radius:16px;background:#2a1b52;color:#f4f0ff;",
    "border:2px solid #ffcf3f;box-shadow:0 6px 24px #000a;font-size:15px;font-weight:700;line-height:1.5;",
    "opacity:0;transition:opacity .3s,transform .3s;cursor:pointer;}",
    ".tu-hint.show{opacity:1;transform:translate(-50%,0);}",
    ".tu-hint small{display:block;margin-top:4px;font-size:11px;font-weight:400;opacity:.7;}",
    ".tu-sheet{position:fixed;inset:0;z-index:110;display:flex;align-items:center;justify-content:center;padding:16px;background:#000a;}",
    ".tu-sheet[hidden]{display:none;}",
    ".tu-panel{width:100%;max-width:420px;background:#2a1b52;color:#f4f0ff;border-radius:20px;padding:22px 20px 16px;text-align:center;}",
    ".tu-icon{font-size:64px;line-height:1.2;}",
    ".tu-title{font-size:20px;font-weight:800;margin:6px 0 10px;}",
    ".tu-text{font-size:15px;line-height:1.7;min-height:7.5em;opacity:.95;}",
    ".tu-dots{display:flex;justify-content:center;gap:6px;margin:6px 0 12px;}",
    ".tu-dot{width:8px;height:8px;border-radius:50%;background:#ffffff33;}",
    ".tu-dot.on{background:#ffcf3f;}",
    ".tu-nav{display:flex;gap:10px;}",
    ".tu-nav button{flex:1;font:inherit;font-weight:800;font-size:16px;border-radius:12px;padding:12px;cursor:pointer;border:0;}",
    ".tu-prev{background:#ffffff1f;color:#f4f0ff;}",
    ".tu-next{background:#ffcf3f;color:#1a1033;}",
    ".tu-close{display:block;width:100%;margin-top:10px;background:none;border:0;color:#f4f0ff;opacity:.7;font:inherit;font-size:13px;cursor:pointer;}"
  ].join("");
  document.head.appendChild(css);

  // ---------- ① 場面ごとのヒント ----------
  var queue = [];
  var current = null;
  var pumping = false;

  function pump() {
    if (current || pumping || queue.length === 0) return;
    pumping = true;
    (function wait() {
      if (busy()) { setTimeout(wait, 600); return; }
      pumping = false;
      var id = queue.shift();
      if (id) showBubble(id);
    })();
  }

  function showBubble(id) {
    var el = document.createElement("div");
    el.className = "tu-hint";
    el.setAttribute("role", "status");
    el.textContent = HINTS[id];
    var small = document.createElement("small");
    small.textContent = "タップで閉じる";
    el.appendChild(small);
    document.body.appendChild(el);
    current = id;
    requestAnimationFrame(function () { el.classList.add("show"); });

    var done = false;
    function close() {
      if (done) return;
      done = true;
      markSeen(id);
      el.classList.remove("show");
      setTimeout(function () { el.remove(); current = null; pump(); }, 350);
    }
    el.addEventListener("click", close);
    setTimeout(close, 9000);   // 9秒たったら、自動で消える
  }

  function show(id) {
    if (!HINTS[id] || data.seen[id]) return;
    if (current === id || queue.indexOf(id) >= 0) return;
    if (checkVeteran() !== false) return;   // たくさん遊んでいる人（または、まだ判定できないとき）には出さない
    queue.push(id);
    pump();
  }

  // ---------- ② あそびかた ----------
  var sheet, iconEl, titleEl, textEl, dotsEl, prevBtn, nextBtn, index = 0;

  function buildSheet() {
    sheet = document.createElement("div");
    sheet.className = "tu-sheet";
    sheet.hidden = true;
    var panel = document.createElement("div");
    panel.className = "tu-panel";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-modal", "true");
    panel.setAttribute("aria-label", "あそびかた");
    iconEl = document.createElement("div"); iconEl.className = "tu-icon";
    titleEl = document.createElement("div"); titleEl.className = "tu-title";
    textEl = document.createElement("div"); textEl.className = "tu-text";
    dotsEl = document.createElement("div"); dotsEl.className = "tu-dots";
    SLIDES.forEach(function () {
      var d = document.createElement("span"); d.className = "tu-dot"; dotsEl.appendChild(d);
    });
    var nav = document.createElement("div"); nav.className = "tu-nav";
    prevBtn = document.createElement("button"); prevBtn.type = "button"; prevBtn.className = "tu-prev"; prevBtn.textContent = "◀ もどる";
    nextBtn = document.createElement("button"); nextBtn.type = "button"; nextBtn.className = "tu-next";
    nav.appendChild(prevBtn); nav.appendChild(nextBtn);
    var closeBtn = document.createElement("button"); closeBtn.type = "button"; closeBtn.className = "tu-close"; closeBtn.textContent = "閉じる";
    panel.appendChild(iconEl); panel.appendChild(titleEl); panel.appendChild(textEl);
    panel.appendChild(dotsEl); panel.appendChild(nav); panel.appendChild(closeBtn);
    sheet.appendChild(panel);
    document.body.appendChild(sheet);

    prevBtn.addEventListener("click", function () { go(index - 1); });
    nextBtn.addEventListener("click", function () { if (index >= SLIDES.length - 1) closeHelp(); else go(index + 1); });
    closeBtn.addEventListener("click", closeHelp);
    sheet.addEventListener("click", function (e) { if (e.target === sheet) closeHelp(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !sheet.hidden) closeHelp(); });
  }

  function go(i) {
    index = Math.max(0, Math.min(SLIDES.length - 1, i));
    var s = SLIDES[index];
    iconEl.textContent = s.icon;
    titleEl.textContent = s.title;
    textEl.textContent = s.text;
    Array.prototype.forEach.call(dotsEl.children, function (d, k) { d.classList.toggle("on", k === index); });
    prevBtn.style.visibility = index === 0 ? "hidden" : "visible";
    nextBtn.textContent = index === SLIDES.length - 1 ? "OK！" : "つぎへ ▶";
  }

  function openHelp() {
    if (!sheet) buildSheet();
    go(0);
    sheet.hidden = false;
  }
  function closeHelp() { if (sheet) sheet.hidden = true; }

  // スタートメニューが画面からはみ出して、スクロールが出るとき、全体を小さくして、スクロールなしで収める
  // （小さくしすぎて読めなくならないように、MIN_Z より小さくはしない）
  var MIN_Z = 0.65;
  function trimMenu(box) {
    try {
      if (menu.style.display === "none" || menu.firstChild !== box) return;
      var cs = getComputedStyle(menu);
      var pad = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
      for (var i = 0; i < 30; i++) {
        if (menu.scrollHeight <= menu.clientHeight + 1) break;     // はみ出していなければ、おしまい
        var z = parseFloat(box.style.zoom) || 1;
        if (z <= MIN_Z) break;
        var want = (menu.clientHeight - pad) / Math.max(1, menu.scrollHeight - pad);   // 収めるのに必要な倍率（1より小さい）
        box.style.zoom = Math.max(MIN_Z, z * Math.min(0.98, want)).toFixed(3);
      }
      menu.scrollTop = 0;
    } catch (e) { /* 無視 */ }
  }

  // ---------- script.js の関数を、ひとまわり大きくする ----------
  // スタートメニューの、いちばん下に「❓ あそびかた」を足す
  try {
    var baseRender = renderMenu;
    renderMenu = function (view) {
      baseRender(view);
      try {
        if (view && view !== "main") return;
        var box = menu.firstChild;
        if (!box) return;
        var b = menuBtn("❓ あそびかた", "基本の遊び方を見る", openHelp);
        b.style.textAlign = "center";
        b.style.background = "rgba(255,255,255,.16)";
        b.style.color = "#fff";
        box.appendChild(b);
        var c = menuBtn("✉ お問い合わせ", "質問・不具合・ご意見はこちら", function () {
          window.open(FORM_URL, "_blank", "noopener");
        });
        c.style.textAlign = "center";
        c.style.background = "rgba(255,255,255,.16)";
        c.style.color = "#fff";
        box.appendChild(c);
        fitMenu(box);
        trimMenu(box);                                   // はみ出していたら、ほんの少し小さくする
        setTimeout(function () { trimMenu(box); }, 300); // 画像などの読み込みのあとにも、もう一度
      } catch (e) { /* 無視 */ }
    };
  } catch (e) { /* script.js がなければ、何もしない */ }

  // メニューを閉じて、勉強が始まったとき
  try {
    var baseClose = closeMenu;
    closeMenu = function () {
      baseClose();
      show("firstQuestion");
    };
  } catch (e) { /* 無視 */ }

  // 間違えたとき
  try {
    var baseNote = noteMistake;
    noteMistake = function (q, sec, result) {
      baseNote(q, sec, result);
      show("firstWrong");
    };
  } catch (e) { /* 無視 */ }

  // ボス戦・ステージボスが始まったとき
  try {
    var baseBegin = beginTest;
    beginTest = function (list, kind, title, icon, retry) {
      baseBegin(list, kind, title, icon, retry);
      if (kind === "boss" || kind === "stage") show("firstBoss");
    };
  } catch (e) { /* 無視 */ }

  // 宝箱のボタンが出ていて、最初の問題のヒントを見たあとなら、宝箱のヒントを出す
  var chestTimer = setInterval(function () {
    if (data.seen.firstChest || data.vet === true) { clearInterval(chestTimer); return; }
    if (!data.seen.firstQuestion) return;
    var chest = document.querySelector(".comp-chest");
    if (chest && chest.style.display === "block") show("firstChest");
  }, 1500);

  // 起動時にすでに出ているスタートメニューにも、ボタンを足す
  try { if (menuOpen && lastMenuView === "main") renderMenu("main"); } catch (e) { /* 無視 */ }

  // ---------- 外から使う入口 ----------
  window.Tutorial = {
    show: show,                 // Tutorial.show("firstWrong")
    openHelp: openHelp,         // あそびかたを開く
    reset: function () { data = { seen: {} }; save(data); }   // ヒントを、もう一度見られるようにする（確認用）
  };
})();
