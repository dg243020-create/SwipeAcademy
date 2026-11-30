// title.js — タイトル画面の表示切り替え（ログイン処理そのものは cloud.js がやります）
(function () {
  "use strict";
  var screen = document.getElementById("title");
  var msg = document.getElementById("titleMsg");
  var bLogin = document.getElementById("titleLogin");
  var bStart = document.getElementById("titleStart");
  var bGuest = document.getElementById("titleGuest");
  if (!screen) return;

  var closed = false;     // タイトル画面を閉じたか
  var decided = false;    // ログイン状態が分かったか

  function show(el, on) { el.hidden = !on; }

  function hide() {
    if (closed) return;
    closed = true;
    screen.classList.add("closing");
    setTimeout(function () { screen.hidden = true; }, 400);
  }

  function loginMode() {
    decided = true;
    msg.textContent = "ログインすると、記録がほかの端末とも同期されます";
    show(bLogin, true); show(bGuest, true); show(bStart, false);
  }

  // 前にログインしたことがある端末なら、タイトル画面は最初から出さない
  // （cloud.js が保存している目印。ログアウトすると消える）
  var seenLogin = false;
  try { seenLogin = !!localStorage.getItem("swipeStudy.lastUid"); } catch (e) {}
  if (seenLogin) screen.hidden = true;

  // cloud.js から呼ばれる
  window.titleUi = {
    loggedIn: function () {
      decided = true;
      hide();                       // ログイン済みなら、タイトルは出さずにゲームへ
    },
    loggedOut: function () {
      if (closed) return;
      screen.hidden = false;        // ログインが切れていたら、タイトル画面を出す
      screen.classList.remove("closing");
      loginMode();
    },
    unconfigured: function () {
      if (closed) return;
      decided = true;
      msg.textContent = "";
      show(bLogin, false); show(bGuest, false); show(bStart, true);
    },
    wantEnter: function () {},
    cancelEnter: function () {}
  };

  bStart.addEventListener("click", hide);
  bGuest.addEventListener("click", hide);

  // ネットが遅くてログイン状態が分からなくても、ゲームは始められるようにする
  setTimeout(function () {
    if (!decided && !closed && !screen.hidden) {
      msg.textContent = "接続に時間がかかっています";
      show(bGuest, true);
    }
  }, 4000);
})();
