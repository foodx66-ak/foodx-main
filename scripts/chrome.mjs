// 共通ヘッダー・フッターを全ページに流し込む。
//   正解は partials/header.html・partials/footer.html・assets/site-chrome.css・assets/site-chrome.js。
//   npm run chrome          … 全ページに反映
//   npm run chrome -- --check … ずれているページがあれば一覧を出して失敗する（反映はしない）
// 新しいページ（Labの記事など）を足したら npm run chrome を実行する。
import { readFileSync, writeFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const CHECK = process.argv.includes("--check");
const CSS = '<link rel="stylesheet" href="/assets/site-chrome.css">';
const JS = '<script src="/assets/site-chrome.js" defer></script>';
const header = readFileSync(join(ROOT, "partials/header.html"), "utf8").trim();
const footer = readFileSync(join(ROOT, "partials/footer.html"), "utf8").trim();

// 流し込まないもの（埋め込み用の部品・下書き・開発用）
const SKIP = new Set(["AIkataDiagnosis.dc.html", "GreaseOzonizer.dc.html"]); // グリストラップは2026-12に終了（トップへ転送）
const SKIP_DIRS = new Set([".git", "node_modules", "partials", "scripts", "api", "lib", "automation", "assets", "uploads", "claude", ".vercel"]);

function pages(dir = ROOT) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) {
      if (!SKIP_DIRS.has(name)) out.push(...pages(p));
    } else if (name.endsWith(".html") && !SKIP.has(name)) out.push(p);
  }
  return out;
}

// ページの種類：無料で始めるの計測（from=）と、ヘッダーで今いる場所の印に使う
function kindOf(rel) {
  const top = rel.split(sep)[0];
  const map = {
    "AIkata.dc.html": ["top", null],
    "About.dc.html": ["about", "/about"],
    "Contact.dc.html": ["contact", "/contact"],
    "GoogleProfile.dc.html": ["google_profile", null],
    "REO.dc.html": ["reo", null],
    lab: ["lab", "/lab/"],
    kabeuchi: ["kabeuchi", "/kabeuchi/"],
    pricing: ["pricing", "/pricing/"],
    plans: ["pricing", "/plans/"], // 登録の数では「料金ページ」に数える
    privacy: ["privacy", null],
    terms: ["terms", null],
    tokushoho: ["tokushoho", null],
  };
  if (top === "tools") {
    const slug = rel.split(sep)[1];
    return slug && slug !== "index.html" ? [`tool_${slug.replace(/\W+/g, "_")}`, `/tools/${slug}/`] : ["tools", null];
  }
  return map[top] ?? [top.replace(/\W+/g, "_").toLowerCase(), null];
}

// トップ（FooDXの入口）だけ、会社のロゴと会社サイトのメニューにする。中のツール一覧は共通のまま
const once = (s, a, b) => {
  if (s.split(a).length < 2) throw new Error(`partials/header.html に見つかりません: ${a.slice(0, 40)}`);
  return s.replaceAll(a, b);
};
function topHeader(s) {
  s = once(s, '<div class="fx-header" role="banner">', '<div class="fx-header fx-header--top" role="banner">');
  s = once(s, 'aria-label="AIkata トップへ"><span class="fx-mark">AI</span><span class="fx-word">AIkata</span></a>', 'aria-label="FooDX トップへ"><img class="fx-logo" src="/assets/foodx-logo-white.png" alt="FooDX" width="600" height="142"></a>');
  s = once(s, "<summary>ツール<svg", "<summary>サービス<svg");
  s = once(s, '<a href="/plans/">伴走プラン</a>', '<a href="/about">会社概要</a>');
  s = once(s, '<a href="/lab/">Lab</a>', '<a href="/lab/">お役立ち情報</a>');
  s = once(s, '<a href="/pricing/">すべてのツールと料金を見る →</a>', '<a href="/pricing/">すべてのツールと料金を見る →</a>\n            <a href="/plans/">伴走プランを見る →</a>');
  s = once(s, '<div class="fx-drawer-list">', '<div class="fx-drawer-list">\n              <a class="fx-mi" href="/plans/"><span class="fx-mi-txt"><span class="fx-mi-name">伴走プラン</span><span class="fx-mi-what">毎週の判断を、一緒に決めていく</span></span></a>');
  return once(s, '<a class="fx-cta" href="https://app.foodx.co.jp/signup?from={{from}}_header">無料ではじめる</a>', '<a class="fx-cta" href="/kabeuchi/">無料で相談する</a>');
}

function build(part, from, current) {
  let s = (from === "top" && part === header ? topHeader(part) : part).replaceAll("{{from}}", from);
  if (current) s = s.replaceAll(`href="${current}"`, `href="${current}" aria-current="page"`);
  if (current && current.startsWith("/tools/")) s = s.replace('<details class="fx-tools">', '<details class="fx-tools is-current">');
  return s;
}

/** 印（<!-- fx:header -->〜<!-- /fx:header -->）があればその間を、なければ最初の <header>…</header> を置きかえる */
function swap(html, tag, block, file) {
  const wrapped = `<!-- fx:${tag} -->\n${block}\n<!-- /fx:${tag} -->`;
  const marked = new RegExp(`<!-- fx:${tag} -->[\\s\\S]*?<!-- /fx:${tag} -->`);
  if (marked.test(html)) return html.replace(marked, wrapped);
  const old = new RegExp(`<${tag}\\b[\\s\\S]*?</${tag}>`);
  if (!old.test(html)) throw new Error(`${file}: <${tag}> が見つかりません`);
  return html.replace(old, wrapped);
}

const changed = [];
for (const file of pages()) {
  const rel = relative(ROOT, file);
  const [from, current] = kindOf(rel);
  const before = readFileSync(file, "utf8");
  let html = swap(before, "header", build(header, from, current), rel);
  // 以前ヘッダーの上にあった黒い帯（運営・その他のサービス・Lab…）は共通ヘッダーに統合したので外す
  html = html.replace(/<!-- ===== UTILITY BAR ===== -->[\s\S]*?(?=<!-- fx:header -->)/, "");
  html = swap(html, "footer", build(footer, from, current), rel);
  if (!html.includes(CSS)) html = html.replace("</head>", `${CSS}\n</head>`);
  if (!html.includes(JS)) html = html.replace("</head>", `${JS}\n</head>`);
  if (html !== before) {
    changed.push(rel);
    if (!CHECK) writeFileSync(file, html);
  }
}

if (CHECK && changed.length) {
  console.error(`共通ヘッダー・フッターとずれているページ（npm run chrome で直ります）:\n  ${changed.join("\n  ")}`);
  process.exit(1);
}
console.log(CHECK ? "全ページそろっています" : `${changed.length}ページを更新しました`);
