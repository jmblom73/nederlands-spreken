// Haalt de spreekstof uit de gebouwde Nederlands Oefenen-HTML + materi.json en schrijft data.json.
// Gebruik: node extract.js <nederlands-oefenen.html> <materi.json> <uit/data.json>
const fs = require("fs");
const [html, matF, out] = process.argv.slice(2);
const H = fs.readFileSync(html, "utf8");
function lit(name) {
  const i = H.indexOf("const " + name + " =");
  if (i < 0) throw new Error("niet gevonden: " + name);
  let p = H.indexOf("=", i) + 1; while (/\s/.test(H[p])) p++;
  const open = H[p], close = open === "[" ? "]" : "}"; let d = 0, q = null, j = p;
  for (; j < H.length; j++) {
    const c = H[j];
    if (q) { if (c === "\\") { j++; continue; } if (c === q) q = null; continue; }
    if (c === '"' || c === "'" || c === "`") { q = c; continue; }
    if (c === "[" || c === "{") d++; else if (c === "]" || c === "}") { d--; if (!d) break; }
  }
  const T = (id, nl, idn, rows) => ({ id, nl, idn, rows });
  return Function("T", "return " + H.slice(p, j + 1))(T);
}
const THEMES = lit("THEMES"), UJ = lit("UJ"), TRL = lit("TRL"), PAIRS = lit("PAIRS"), KLANK = lit("KLANK");
const M = JSON.parse(fs.readFileSync(matF, "utf8"));
const clean = s => String(s).replace(/<[^>]+>/g, "");
// Luisterteksten: vaste + uit materi.json (met eigen trl)
const fid = new Set();
const texts = [];
UJ.listen.concat(M.luisteren || []).forEach(r => {
  if (fid.has(r.id) || !Array.isArray(r.lines)) return; fid.add(r.id);
  const tr = r.trl || TRL[r.id] || [];
  texts.push({ id: r.id, l: r.l, kind: r.kind, ic: r.ic, title: r.title, lines: r.lines.map((x, k) => [x[0], x[1], tr[k] || ""]) });
});
// Zinnen: Kalimat-thema's + voorbeeldzinnen van de woordthema's
const sets = [];
(M.kalimat || []).forEach(t => sets.push({ id: "k-" + t.id, nl: t.nl, idn: t.idn, kind: "k", rows: t.rows.map(r => [r[0], r[1]]) }));
THEMES.concat(M.themes || []).forEach(t => {
  const rows = t.rows.filter(r => r[3]).map(r => [r[3], r[4] || "", r[5] || ""]);
  if (rows.length) sets.push({ id: "w-" + t.id, nl: t.nl, idn: t.idn, kind: "w", rows });
});
const data = { src: "Nederlands Oefenen (materi " + M.version + ", " + M.date + ")", speak: UJ.speak, texts, sets, pairs: PAIRS, klank: KLANK };
fs.writeFileSync(out, JSON.stringify(data));
console.log("taken", UJ.speak.length, "teksten", texts.length, "zinsets", sets.length, "zinnen", sets.reduce((a, s) => a + s.rows.length, 0), "paren", PAIRS.length, "bytes", fs.statSync(out).size);
