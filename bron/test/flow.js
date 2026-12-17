// Playwright-test van de Spreken-app met nep-spraakherkenning en nep-microfoon.
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const root = process.argv[2], shots = process.argv[3];
const srv = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (f.endsWith("/")) f += "index.html"; fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { "Content-Type": f.endsWith(".html") ? "text/html" : f.endsWith(".js") ? "text/javascript" : "application/octet-stream" }); r.end(d); } }); }).listen(8131);
const ok = (c, m) => { if (!c) { console.log("FOUT:", m); process.exitCode = 1; } else console.log("ok:", m); };
(async () => {
  const b = await chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"] });
  const ctx = await b.newContext({ viewport: { width: 1000, height: 800 }, permissions: ["microphone"], acceptDownloads: true });
  await ctx.addInitScript(() => {
    window.__say = [];
    // nep-herkenning: zegt wat in window.__next staat
    class FakeSR { constructor() { this.lang = ""; } start() { setTimeout(() => { const t = window.__next || ""; const alt = [{ transcript: t }]; alt.isFinal = true; this.onresult && this.onresult({ results: [alt] }); this.onend && this.onend(); }, 50); } stop() {} }
    window.SpeechRecognition = FakeSR; window.webkitSpeechRecognition = FakeSR;
    const v = { lang: "nl-NL", name: "Nep" };
    speechSynthesis.getVoices = () => [v];
    speechSynthesis.speak = u => { window.__say.push(u.text); setTimeout(() => u.onend && u.onend(), 10); };
  });
  const p = await ctx.newPage();
  const errs = []; p.on("pageerror", e => errs.push(e.message)); p.on("console", m => { if (m.type() === "error") errs.push(m.text()); });
  await p.goto("http://localhost:8131/");
  ok(await p.locator(".card").count() === 4, "4 kaarten op home");
  await p.screenshot({ path: shots + "/home.png", fullPage: true });
  // zinnen
  await p.click("text=Ucapkan kalimat");
  await p.waitForSelector("#wl"); ok(await p.locator("#wl .item").count() > 50, "veel woordthemas " + await p.locator("#wl .item").count());
  await p.locator(".list .item").first().click();
  const s1 = await p.locator("#saybox .nl").innerText();
  await p.evaluate(t => window.__next = t, s1);
  await p.click("[data-a=mic]"); await p.waitForSelector(".score");
  ok((await p.locator(".score").innerText()).startsWith("100%"), "zin goed gezegd = 100%: " + s1);
  await p.click("[data-a=tr]"); ok(await p.locator("#saybox .tr").count() === 1, "vertaling zichtbaar");
  await p.evaluate(() => window.__next = "ik wil iets anders");
  await p.click("[data-a=mic]"); await p.waitForSelector(".score");
  ok(await p.locator(".w.miss").count() > 0, "rode woorden bij fout: " + await p.locator(".score").innerText());
  await p.screenshot({ path: shots + "/zin.png", fullPage: true });
  await p.click("[data-a=next]"); await p.waitForTimeout(200); const kk = await p.locator("#saybox .kicker").innerText(); ok(/2 dari/i.test(kk), "volgende zin: " + kk);
  // getallen
  const r = await p.evaluate(() => compare("Hij is vier jaar. Vanochtend was het 39,5.", "hij is 4 jaar vanochtend was het 39,5"));
  ok(r.pct === 100, "getallen: " + r.pct);
  // teksten
  await p.goto("http://localhost:8131/#/teks"); await p.locator(".list .item").first().click();
  await p.waitForSelector("#saybox"); await p.click("[data-a=tr]");
  ok(await p.locator("#saybox .tr").count() === 1, "tekst: vertaling per regel");
  await p.screenshot({ path: shots + "/teks.png", fullPage: true });
  // taak met opname
  await p.goto("http://localhost:8131/#/tugas"); await p.locator(".list .item").first().click();
  await p.click("[data-a=start]"); await p.waitForSelector("[data-a=early]"); ok((await p.locator(".phase").innerText()).includes("Merekam"), "opname loopt na knop"); await p.screenshot({ path: shots + "/opname.png" });
  await p.waitForTimeout(1500); await p.click("[data-a=early]");
  await p.waitForSelector("#sharebtn:not([disabled])", { timeout: 10000 });
  ok((await p.locator("#wavinfo").innerText()).includes(".wav"), "opname als wav: " + await p.locator("#wavinfo").innerText());
  await p.locator("[data-ci]").first().check();
  await p.screenshot({ path: shots + "/taak.png", fullPage: true });
  const dl = p.waitForEvent("download");
  await p.evaluate(() => { navigator.canShare = () => false; });
  await p.click("#sharebtn"); const d = await dl;
  ok(/\.wav$/.test(d.suggestedFilename()), "download " + d.suggestedFilename());
  const fp = await d.path(); const buf = fs.readFileSync(fp); ok(buf.slice(0, 4).toString() === "RIFF" && buf.length > 20000, "wav-bestand " + buf.length + " bytes");
  const href = await p.locator("a.btn.wa").getAttribute("href");
  ok(href.startsWith("https://wa.me/?text=") && decodeURIComponent(href).includes("✅"), "wa.me-link met bericht");
  await p.screenshot({ path: shots + "/delen.png", fullPage: true });
  // share-api pad
  await p.evaluate(() => { navigator.canShare = () => true; navigator.share = async d => { window.__shared = d.files[0].name + "|" + d.files[0].type; }; });
  await p.click("#sharebtn"); await p.waitForFunction(() => window.__shared);
  ok((await p.evaluate(() => window.__shared)).endsWith("audio/wav"), "Web Share met wav");
  // contoh nazeggen
  await p.click("[data-a=drill]"); ok(await p.locator("#saybox").count() === 1, "voorbeeldantwoord nazeggen");
  // uitspraak
  await p.goto("http://localhost:8131/#/ucap");
  await p.click("[data-w=zoon] >> nth=0"); await p.evaluate(() => window.__next = "zon");
  await p.click("[data-a=pmic]"); await p.waitForFunction(() => /❌/.test(document.querySelector("#pinfo").textContent));
  ok(true, "paar fout herkend");
  await p.evaluate(() => window.__next = "zoon"); await p.click("[data-a=pmic]");
  await p.waitForFunction(() => /✅/.test(document.querySelector("#pinfo").textContent)); ok(true, "paar goed herkend");
  await p.screenshot({ path: shots + "/ucap.png", fullPage: true });
  // telefoon
  const m = await b.newPage({ viewport: { width: 390, height: 844 } });
  await m.goto("http://localhost:8131/#/tugas/" + "gezond"); await m.screenshot({ path: shots + "/tel-taak.png", fullPage: true });
  const ow = await m.evaluate(() => document.documentElement.scrollWidth); ok(ow <= 390, "telefoon geen horizontale scroll (" + ow + ")");
  ok(!errs.length, "geen js-fouten " + errs.join(" | "));
  await b.close(); srv.close();
})();
