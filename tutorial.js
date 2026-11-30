// tutorial.js — 強制しないチュートリアル
//  ① 場面ごとのヒント: 初めてその場面になったときだけ、小さな吹き出しを1つ出す（タップで消える）
//  ② ❓ボタン: いつでも「あそびかた」を見られる
// 使い方: ゲーム側から  window.Tutorial && Tutorial.show("firstWrong");  のように呼ぶ
(function () {
  "use strict";

  var KEY = "swipeStudy.tutorial.v1";   // 見たヒントの記録（この端末のlocalStorage）

  // ---------- ヒントの文章（ここを書き換えればOK） ----------
  var HINTS = {
    firstQuestion: "選んで答えよう。答えたら、上にスワイプで次の問題へ ☝️",
    firstWrong: "間違えた問題は、あとで復習に出てくるよ 📝",
    firstBoss: "正解するとボスのHPが減るよ。倒すと経験値がもらえる！ 👾",
    firstChest: "宝箱から相棒が出るよ。育てて、仲間を集めよう 🐾"
  };

  // ---------- 「あそびかた」のスライド（ここを書き換えればOK） ----------
  var SLIDES = [
    { icon: "🧠", title: "答えて、スワイプ", text: "3つの中から答えを選ぶと、解説が出ます。そのあと上にスワイプすると、次の問題へ進みます。" },
    { icon: "👾", title: "ボスを倒そう", text: "正解するとボスのHPが減ります。倒すと経験値がもらえて、レベルが上がります。" },
    { icon: "🔥", title: "毎日の目標と連続日数", text: "今日の目標を達成すると、連続日数がのびます。週間クエストを達成すると、おやすみ券がもらえます。" },
    { icon: "📝", title: "間違えたら復習", text: "間違えた問題は記録されて、あとで復習に出てきます。復習で正解すると、記録から外れます。" },
    { icon: "🐾", title: "相棒と宝箱", text: "宝箱から相棒が出ます。相棒は育てることができて、レベルが上がります。" }
  ];

  // ---------- 見たヒントの記録 ----------
  function load() {
    try { return JSON.parse(localStorage.getItem(KEY)) || { seen: {} }; } catch (e) { return { seen: {} }; }
  }
  function save(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} }
  var data = load();
  function markSeen(id) { data.seen[id] = 1; save(data); }

  // すでにたくさん遊んでいる人には、ヒントを出さない
  function isVeteran() {
    try {
      var s = window.gameApi.getSave();
      return ((s.stats && s.stats.answered) || 0) >= 20 || (s.level || 1) >= 2;
    } catch (e) { return false; }
  }

  function titleVisible() {
    var t = document.getElementById("title");
    return !!(t && !t.hidden && !t.classList.contains("closing"));
  }

  // ---------- 見た目（このファイルだけで完結させる） ----------
  var css = document.createElement("style");
  css.textContent = [
    ".tu-hint{position:fixed;left:50%;bottom:calc(88px + env(safe-area-inset-bottom,0px));transform:translate(-50%,16px);",
    "z-index:35;max-width:min(88vw,420px);padding:12px 16px;border-radius:16px;background:#2a1b52;color:#f4f0ff;",
    "border:2px solid #ffcf3f;box-shadow:0 6px 24px #000a;font-size:15px;font-weight:700;line-height:1.5;",
    "opacity:0;transition:opacity .3s,transform .3s;cursor:pointer;}",
    ".tu-hint.show{opacity:1;transform:translate(-50%,0);}",
    ".tu-hint small{display:block;margin-top:4px;font-size:11px;font-weight:400;opacity:.7;}",
    ".tu-help-btn{position:fixed;right:10px;bottom:calc(10px + env(safe-area-inset-bottom,0px));z-index:50;",
    "width:38px;height:38px;border-radius:50%;border:1px solid rgba(255,255,255,.35);background:rgba(20,20,30,.85);",
    "color:#fff;font-size:18px;cursor:pointer;}",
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
      if (titleVisible()) { setTimeout(wait, 500); return; }   // タイトル画面が出ている間は待つ
      pumping = false;
      var id = queue.shift();
      if (!id) return;
      showBubble(id);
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
    if (isVeteran()) { markSeen(id); return; }   // たくさん遊んでいる人には出さない
    queue.push(id);
    pump();
  }

  // ---------- ② ❓あそびかた ----------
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

  var helpBtn = document.createElement("button");
  helpBtn.type = "button";
  helpBtn.className = "tu-help-btn";
  helpBtn.textContent = "❓";
  helpBtn.setAttribute("aria-label", "あそびかた");
  helpBtn.addEventListener("click", openHelp);
  document.body.appendChild(helpBtn);

  // ---------- 外から使う入口 ----------
  window.Tutorial = {
    show: show,                 // Tutorial.show("firstWrong")
    openHelp: openHelp,         // あそびかたを開く
    reset: function () { data = { seen: {} }; save(data); }   // ヒントを、もう一度見られるようにする（確認用）
  };

  // 最初の問題が出たら、1つ目のヒントを出す（ゲーム側の変更は不要）
  var timer = setInterval(function () {
    if (data.seen.firstQuestion) { clearInterval(timer); return; }
    var feed = document.getElementById("feed");
    if (feed && feed.querySelector(".choice") && !titleVisible()) {
      clearInterval(timer);
      show("firstQuestion");
    }
  }, 700);
})();
