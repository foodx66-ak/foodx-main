// 共通ヘッダーのスマホ用メニュー：リンクを押したとき・メニューの外を押したときに閉じる
document.addEventListener("click", function (e) {
  var open = document.querySelector(".fx-menu[open]");
  if (!open) return;
  if (e.target.closest(".fx-drawer a") || !e.target.closest(".fx-menu")) open.removeAttribute("open");
});
document.addEventListener("keydown", function (e) {
  if (e.key === "Escape") { var m = document.querySelector(".fx-menu[open]"); if (m) m.removeAttribute("open"); }
});
