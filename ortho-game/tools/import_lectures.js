// Собирает js/lectures.js из свитков репозитория whitenoise.
//   node tools/import_lectures.js <путь к whitenoise>
const fs = require("fs"), path = require("path");
const src = path.join(process.argv[2] || "../../whitenoise", "src");
const code = ["master/master_content.js", "master/master_content2.js", "positioning/pos_content.js"]
  .map(f => fs.readFileSync(path.join(src, f), "utf8")).join("\n");
const r = new Function(code + "\n;return {ch: MASTER_CHAPTERS, g1: MASTER_GLOSSARY, g2: POS_GLOSSARY}")();
const keep = ["s", "sec", "q", "o", "why", "e", "tf", "t", "mt", "pairs", "ord", "items"];
const skip = /^(Проверим|Вот базовые принципы|Порядок как у мастера)/;
const chapters = r.ch.map((c, i) => ({
  id: "L" + (i + 1), topic: c.book === "positioning" ? "pos" : i < 8 ? "base" : "cond",
  book: c.book === "positioning" ? "Позиционирование брекетов (лекция М. Морозова)" : "Кондилография и окклюзия (книга)",
  part: c.part, title: c.title, sub: c.sub, pages: c.pages,
  steps: c.steps.map(s => Object.fromEntries(keep.filter(k => k in s).map(k => [k, s[k]]))).filter(s => !(s.s && skip.test(s.s))),
}));
const out = `// Создано tools/import_lectures.js — не править руками.\nwindow.LECTURES = ${JSON.stringify(chapters)
  .replace(/\},\{"id"/g, '},\n{"id"')};\nwindow.GLOSSARY = ${JSON.stringify([...r.g1, ...r.g2])};\n`;
fs.writeFileSync(path.join(__dirname, "../js/lectures.js"), out);
console.log(chapters.length, "глав,", chapters.flatMap(c => c.steps).filter(s => s.q || s.tf || s.mt || s.ord).length, "вопросов,", r.g1.length + r.g2.length, "терминов,", out.length, "символов");
