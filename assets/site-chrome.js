// 共通ヘッダー：ツールのメニューとスマホ用メニュー。リンクを押したとき・外を押したとき・Escで閉じる。PCはマウスを乗せても開く
(function () {
  var sel = ".fx-tools[open], .fx-menu[open]";
  var hoverOpenedAt = 0;
  document.addEventListener("click", function (e) {
    // マウスを乗せて開いた直後のクリックで閉じてしまわないように
    if (e.target.closest(".fx-tools > summary") && Date.now() - hoverOpenedAt < 800) { e.preventDefault(); return; }
    document.querySelectorAll(sel).forEach(function (d) {
      if (!d.contains(e.target) || e.target.closest("a")) d.removeAttribute("open");
    });
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") document.querySelectorAll(sel).forEach(function (d) { d.removeAttribute("open"); });
  });
  if (window.matchMedia && matchMedia("(hover: hover) and (pointer: fine)").matches) {
    var t;
    document.addEventListener("mouseover", function (e) {
      var d = e.target.closest && e.target.closest(".fx-tools");
      if (d) { clearTimeout(t); if (!d.open) { hoverOpenedAt = Date.now(); d.setAttribute("open", ""); } }
    });
    document.addEventListener("mouseout", function (e) {
      var d = e.target.closest && e.target.closest(".fx-tools");
      if (d && !d.contains(e.relatedTarget)) { clearTimeout(t); t = setTimeout(function () { d.removeAttribute("open"); }, 180); }
    });
  }
})();
