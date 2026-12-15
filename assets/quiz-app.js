// Practice quiz app (quiz.html): one question at a time, instant feedback, chapter summaries,
// retry-my-mistakes and a full / condensed switch. Adapted from the econ tutorial quiz.
(function () {
"use strict";
const L = ["A", "B", "C", "D", "E"];
const CH = SITE.pages.filter(p => /^ch\d\d$/.test(p.id));
const name = p => p.title.replace(/^Chapter \d+:\s*/, "");
// shortcut: question ids are chapter + position, so reordering a chapter's questions resets their saved answers.
const ALL = [];
CH.forEach(p => (Quiz.bank[p.id] || []).forEach((x, i) => ALL.push({
  ch: p.id, num: +p.id.slice(2), id: p.id + "-" + (i + 1), stem: x.q,
  opts: x.choices, ans: L[x.answer], why: x.why, ref: x.ref, hard: !!x.hard, href: p.href
})));

let Q, SECS, st, KEY, mode, view = "q";
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const icon = n => `<svg class="i" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const res = i => { const a = st.answers[Q[i].id]; return a ? (a === Q[i].ans ? "ok" : "no") : null; };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };

// slide the Full / Condensed thumb under the pressed button (no transition until the first placement has painted)
function placeThumb() {
  document.querySelectorAll(".switch").forEach(sw => {
    const on = sw.querySelector('[aria-pressed="true"]'); if (!on) return;
    sw.style.setProperty("--x", on.offsetLeft + "px"); sw.style.setProperty("--w", on.offsetWidth + "px");
    if (!sw.classList.contains("ready")) requestAnimationFrame(() => requestAnimationFrame(() => sw.classList.add("ready")));
  });
}
if (document.fonts) document.fonts.ready.then(() => placeThumb());
addEventListener("resize", () => placeThumb());

function setMode(m, focus) {
  mode = m === "short" ? "short" : "full";
  try { localStorage.setItem("bf-quiz-mode", mode); } catch (e) {}
  Q = mode === "short" ? ALL.filter(q => q.hard) : ALL;
  KEY = mode === "short" ? "bf-quiz-condensed-v2" : "bf-quiz-full-v2"; // v2: question set rewritten, old saved answers no longer match
  SECS = [];
  Q.forEach((q, i) => { let s = SECS[SECS.length - 1]; if (!s || s.ch !== q.ch) SECS.push(s = {ch: q.ch, num: q.num, name: name(CH.find(p => p.id === q.ch)), idx: []}); s.idx.push(i); q.si = SECS.length - 1; });
  st = {answers: {}, cur: 0, queue: null};
  try { Object.assign(st, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) {}
  if (!(st.cur >= 0 && st.cur < Q.length)) st.cur = 0;
  if (st.queue && !st.queue.every(i => i < Q.length)) st.queue = null;
  if (st.queue && !st.queue.includes(st.cur)) st.queue = null;
  document.querySelectorAll(".switch button").forEach(b => b.setAttribute("aria-pressed", b.dataset.mode === mode));
  placeThumb();
  if (!Q.length) { $("#sheet").innerHTML = `<div class="summary"><h2>No questions yet</h2><p class="score-line">Practice questions will appear here once they are added.</p></div>`; return; }
  renderQuestion(focus);
}

function renderStats() {
  const total = Q.filter(q => st.answers[q.id]).length, right = Q.filter(q => st.answers[q.id] === q.ans).length;
  $("#stats").innerHTML = `<span><b>${total}</b> / ${Q.length} <span class="hide-s">answered</span></span><span class="stat-good"><b>${right}</b> correct</span><span class="hide-s"><b>${total ? Math.round(right / total * 100) : 0}%</b> accuracy</span>`;
  $("#meter").style.transform = `scaleX(${Q.length ? total / Q.length : 0})`;
}

function renderRail() {
  const cur = Q[st.cur].si, wrong = Q.filter(q => st.answers[q.id] && st.answers[q.id] !== q.ans).length;
  const done = Q.filter(q => st.answers[q.id]).length;
  let h = `<div class="part"><h3>Chapters<span>${done}/${Q.length}</span></h3>`;
  SECS.forEach((s, si) => {
    const g = s.idx.filter(i => res(i) === "ok").length, r = s.idx.filter(i => res(i) === "no").length;
    h += `<button class="sec" data-sec="${si}" ${si === cur ? 'aria-current="true"' : ""}><span><span class="cn">${s.num}</span>${esc(s.name)}</span><span class="n">${g + r ? `${g}/${g + r}` : s.idx.length}</span><span class="bar"><i class="g" style="width:${g / s.idx.length * 100}%"></i><i class="r" style="width:${r / s.idx.length * 100}%"></i></span></button>`;
  });
  h += `</div><div class="rail-actions"><button class="ghost" id="retry" ${wrong ? "" : "disabled"}>${icon("retry")}Retry my mistakes (${wrong})</button><button class="ghost quiet" id="reset">Reset all progress</button></div>`;
  $("#rail").innerHTML = h;
}

function optsHTML(q, picked) {
  return q.opts.map((t, n) => {
    const k = L[n]; let cls = "", mark = "", tag = "";
    if (picked) {
      if (k === q.ans) { cls = "right"; mark = icon("check"); tag = `<span class="tag">${picked === k ? "Your answer" : "Correct answer"}</span>`; }
      else if (k === picked) { cls = "wrong"; mark = icon("x"); tag = `<span class="tag">Your answer</span>`; }
      else cls = "dim";
    }
    return `<li><button class="opt ${cls}" data-opt="${k}" ${picked ? "disabled" : ""}><span class="key">${k}</span><span class="t">${esc(t)}${tag}</span><span class="m">${mark}</span></button></li>`;
  }).join("");
}

function renderQuestion(focus) {
  view = "q";
  const i = st.cur, q = Q[i], s = SECS[q.si], picked = st.answers[q.id];
  const dots = s.idx.map((j, k) => `<button class="dot ${res(j) || ""}" data-go="${j}" ${j === i ? 'aria-current="true"' : ""} aria-label="Question ${k + 1}${res(j) ? (res(j) === "ok" ? ", correct" : ", incorrect") : ""}">${k + 1}</button>`).join("");
  const qpos = st.queue ? `<div class="mode">${icon("retry")}Retrying mistakes · ${st.queue.indexOf(i) + 1} of ${st.queue.length}<button id="exitQueue">Stop retrying</button></div>` : "";
  const last = st.queue ? st.queue.indexOf(i) === st.queue.length - 1 : s.idx[s.idx.length - 1] === i;
  $("#sheet").innerHTML = `
    <div class="sheet-head">${qpos}
      <div class="where">Chapter ${s.num} · ${esc(s.name)}<br><b>Question ${s.idx.indexOf(i) + 1} of ${s.idx.length}</b></div>
      <div class="dots" role="group" aria-label="Questions in this chapter">${dots}</div>
    </div>
    <div class="body swap">
      <h2 class="qtext" id="qtext" tabindex="-1">${esc(q.stem)}</h2>
      <ul class="opts" role="group" aria-labelledby="qtext">${optsHTML(q, picked)}</ul>
      <div class="after"><div class="fb" id="fb"><div>${picked ? feedbackHTML(q, picked) : ""}</div></div>
      <div class="nav">
        <button class="btn plain" id="prev" ${prevIndex() === null ? "disabled" : ""}>${icon("left")}Back</button>
        <button class="btn primary" id="next">${picked ? (last ? "Finish chapter" : "Next question") : "Skip"}${icon("right")}</button>
        <span class="hint"><kbd>A</kbd>–<kbd>${L[q.opts.length - 1]}</kbd> answer · <kbd>Enter</kbd> next · <kbd>←</kbd> back</span>
      </div></div>
    </div>`;
  if (picked) $("#fb").classList.add("open");
  renderRail(); renderStats();
  if (focus) $("#qtext").focus({preventScroll: true});
}

function feedbackHTML(q, picked) {
  const ok = picked === q.ans, pi = L.indexOf(picked);
  const review = q.ref ? `<a class="review" href="${q.href}#${encodeURIComponent(q.ref)}">${icon("book")}Review this in the Chapter ${q.num} notes</a>` : "";
  return `<div class="fb-card ${ok ? "ok" : "no"}">
    <p class="verdict">${icon(ok ? "check" : "x")}${ok ? "Correct" : `Not quite. The answer is ${q.ans}.`}</p>
    ${ok ? "" : `<p class="picked">You picked <b>${picked}</b>: ${esc(q.opts[pi])}</p>`}
    <p class="why">${ok ? "" : `<b>Why ${q.ans}:</b> `}${esc(q.why)}</p>${review}</div>`;
}

function answer(k) {
  const q = Q[st.cur];
  if (view !== "q" || st.answers[q.id] || L.indexOf(k) >= q.opts.length) return;
  st.answers[q.id] = k; save();
  const ok = k === q.ans;
  // update in place so the reveal animates instead of re-rendering
  document.querySelectorAll(".opt").forEach(b => {
    const o = b.dataset.opt; b.disabled = true;
    if (o === q.ans) { b.classList.add("right"); b.querySelector(".m").innerHTML = icon("check"); b.querySelector(".t").insertAdjacentHTML("beforeend", `<span class="tag">${k === o ? "Your answer" : "Correct answer"}</span>`); }
    else if (o === k) { b.classList.add("wrong"); b.querySelector(".m").innerHTML = icon("x"); b.querySelector(".t").insertAdjacentHTML("beforeend", `<span class="tag">Your answer</span>`); }
    else b.classList.add("dim");
  });
  $("#fb > div").innerHTML = feedbackHTML(q, k);
  const fb = $("#fb"); void fb.offsetHeight; fb.classList.add("open");
  const s = SECS[q.si], last = st.queue ? st.queue.indexOf(st.cur) === st.queue.length - 1 : s.idx[s.idx.length - 1] === st.cur;
  $("#next").innerHTML = (last ? "Finish chapter" : "Next question") + icon("right");
  const d = document.querySelector(`.dot[data-go="${st.cur}"]`); if (d) d.classList.add(ok ? "ok" : "no");
  $("#announce").textContent = ok ? "Correct." : `Incorrect. The answer is ${q.ans}. ${q.why}`;
  $("#next").focus({preventScroll: true});
  setTimeout(() => { const n = $("#next"); if (n && n.getBoundingClientRect().bottom > innerHeight - 16) n.scrollIntoView({block: "end", behavior: "smooth"}); }, 470);
  renderRail(); renderStats();
}

function prevIndex() {
  if (st.queue) { const p = st.queue.indexOf(st.cur); return p > 0 ? st.queue[p - 1] : null; }
  return st.cur > 0 ? st.cur - 1 : null;
}
function go(i, focus = true) { document.body.dataset.dir = i < st.cur ? "back" : "fwd"; st.cur = i; save(); renderQuestion(focus); window.scrollTo({top: 0, behavior: "smooth"}); closeRail(); }

function next() {
  if (view === "summary") { const b = $("#cont"); if (b) b.click(); return; }
  const q = Q[st.cur];
  if (st.queue) {
    const p = st.queue.indexOf(st.cur);
    if (p < st.queue.length - 1) return go(st.queue[p + 1]);
    return summary(null);
  }
  const s = SECS[q.si];
  if (s.idx[s.idx.length - 1] === st.cur) return summary(q.si);
  go(st.cur + 1);
}

function summary(si) {
  view = "summary";
  const set = si === null ? st.queue : SECS[si].idx;
  const right = set.filter(i => res(i) === "ok").length, done = set.filter(i => res(i)).length;
  const missed = set.filter(i => res(i) === "no");
  const nextSec = si === null ? null : SECS[si + 1];
  const title = si === null ? "Retry round finished" : `Chapter ${SECS[si].num}: ${SECS[si].name}`;
  const msg = done === 0 ? "You skipped every question in this chapter." : right === done ? "Clean sheet. Every answer right." : right / done >= .7 ? "Solid. Look over the ones you missed below." : "Worth another pass. Open the ones you missed and read why.";
  if (si === null) st.queue = null;
  save();
  const firstOpen = Q.findIndex((q, i) => !res(i));
  $("#sheet").innerHTML = `<div class="summary swap">
    <h2 tabindex="-1" id="sumh">${esc(title)}</h2>
    <p class="score-line"><b>${right}/${set.length}</b> correct${done < set.length ? ` · ${set.length - done} skipped` : ""}. ${msg}</p>
    ${missed.length ? `<ul class="missed">${missed.map(i => `<li><button data-go="${i}"><b>Q${SECS[Q[i].si].idx.indexOf(i) + 1}</b><span>${esc(Q[i].stem.length > 110 ? Q[i].stem.slice(0, 108) + "…" : Q[i].stem)}</span></button></li>`).join("")}</ul>` : ""}
    <div class="nav">
      ${nextSec ? `<button class="btn primary" id="cont" data-go="${nextSec.idx[0]}">Continue to Chapter ${nextSec.num}${icon("right")}</button>` : `<button class="btn primary" id="cont" data-go="${firstOpen === -1 ? 0 : firstOpen}">${firstOpen === -1 ? "Back to the start" : "Go to next unanswered"}${icon("right")}</button>`}
      ${si !== null && missed.length ? `<button class="btn plain" id="retrySec">${icon("retry")}Retry these ${missed.length}</button>` : ""}
      ${si !== null ? `<a class="btn plain" href="${CH.find(p => p.id === SECS[si].ch).href}">${icon("book")}Chapter ${SECS[si].num} notes</a>` : ""}
    </div></div>`;
  renderRail(); renderStats();
  $("#sumh").focus({preventScroll: true}); window.scrollTo({top: 0, behavior: "smooth"});
  const rs = $("#retrySec"); if (rs) rs.onclick = () => startQueue(missed);
}

function startQueue(list) {
  if (!list.length) return;
  list.forEach(i => delete st.answers[Q[i].id]);
  st.queue = list.slice(); go(list[0]);
}

function openRail() { document.body.classList.add("rail-open"); $("#railBtn").setAttribute("aria-expanded", "true"); const c = $(".sec[aria-current]"); if (c) c.focus(); }
const railDrawer = matchMedia("(max-width: 1239px)");
swipeToClose($(".rail"), () => railDrawer.matches && document.body.classList.contains("rail-open"), () => closeRail(), (p, ms) => {
  $(".rail").style.boxShadow = ms === undefined ? `0 0 0 100vmax rgba(20,16,8,${(.35 * p).toFixed(3)})` : "";
});
function closeRail() { if (!document.body.classList.contains("rail-open")) return; document.body.classList.remove("rail-open"); $("#railBtn").setAttribute("aria-expanded", "false"); }

/* calculator: + − × ÷ ^ % and brackets, parsed without eval */
function calcEval(src) {
  const s = src.replace(/×|x|X|\*/g, "*").replace(/÷|\//g, "/").replace(/[−–]/g, "-").replace(/[,\s$]/g, "");
  let i = 0;
  const expr = () => { let v = term(); while (s[i] === "+" || s[i] === "-") { const o = s[i++], r = term(); v = o === "+" ? v + r : v - r; } return v; };
  const term = () => { let v = unary(); while (s[i] === "*" || s[i] === "/") { const o = s[i++], r = unary(); v = o === "*" ? v * r : v / r; } return v; };
  const unary = () => s[i] === "-" ? (i++, -unary()) : s[i] === "+" ? (i++, unary()) : power();
  const power = () => { const b = post(); return s[i] === "^" ? (i++, Math.pow(b, unary())) : b; };
  const post = () => { let v = atom(); while (s[i] === "%") { i++; v /= 100; } return v; };
  const atom = () => {
    if (s[i] === "(") { i++; const v = expr(); if (s[i] === ")") i++; else if (i < s.length) throw 0; return v; }
    const m = /^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i.exec(s.slice(i)); if (!m) throw 0; i += m[0].length; return +m[0];
  };
  const v = expr();
  if (i !== s.length || !isFinite(v)) throw 0;
  return v;
}
const calcFmt = v => String(+v.toPrecision(12)).replace("-", "−");
const calcIn = $("#calcIn"), calcEl = $("#calc");
function calcPreview() {
  const s = calcIn.value, out = $("#calcOut");
  out.classList.remove("err"); out.textContent = "";
  if (!/[-+×÷*/^%()−]/.test(s.replace(/^[−-]/, ""))) return;
  try { out.textContent = "= " + calcFmt(calcEval(s)); } catch (e) {}
}
function calcEquals() {
  const s = calcIn.value.trim(); if (!s) return;
  try { const v = calcEval(s); $("#calcPrev").textContent = s + " ="; calcIn.value = calcFmt(v); $("#calcOut").textContent = ""; }
  catch (e) { const out = $("#calcOut"); out.textContent = "Can't calculate that"; out.classList.add("err"); }
}
function calcKey(k) {
  const a = calcIn.selectionStart ?? calcIn.value.length, b = calcIn.selectionEnd ?? a;
  if (k === "C") { calcIn.value = ""; $("#calcPrev").textContent = ""; }
  else if (k === "=") return calcEquals();
  else if (k === "back") { if (a !== b) calcIn.setRangeText("", a, b, "end"); else if (a) calcIn.setRangeText("", a - 1, a, "end"); }
  else calcIn.setRangeText(k, a, b, "end");
  calcPreview();
}
const calcOpen = () => !calcEl.hidden;
function calcPlace(x, y) {
  const r = calcEl.getBoundingClientRect();
  calcEl.style.left = Math.min(Math.max(0, x), innerWidth - r.width) + "px";
  calcEl.style.top = Math.min(Math.max(0, y), innerHeight - r.height) + "px";
}
function toggleCalc(open) {
  calcEl.hidden = !open; $("#calcBtn").setAttribute("aria-expanded", open); calcEl.classList.remove("dim");
  if (open && calcEl.style.left) calcPlace(parseFloat(calcEl.style.left), parseFloat(calcEl.style.top));
  if (open && matchMedia("(pointer:fine)").matches) calcIn.focus();
  if (!open && document.activeElement && document.activeElement.closest("#calc")) $("#calcBtn").focus();
}
calcIn.addEventListener("input", () => {
  const a = calcIn.selectionStart; // swap typed * / - for display symbols; same length keeps the caret put
  calcIn.value = calcIn.value.replace(/\*/g, "×").replace(/\//g, "÷").replace(/-/g, "−");
  calcIn.setSelectionRange(a, a); calcPreview();
});
calcIn.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); calcEquals(); } });
$("#calcHead").addEventListener("pointerdown", e => {
  if (e.button || e.target.closest("button")) return;
  const r = calcEl.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top, head = e.currentTarget;
  Object.assign(calcEl.style, {width: r.width + "px", right: "auto", bottom: "auto"});
  calcEl.classList.add("dragging"); head.setPointerCapture(e.pointerId);
  const move = ev => calcPlace(ev.clientX - dx, ev.clientY - dy);
  const up = () => { calcEl.classList.remove("dragging"); head.removeEventListener("pointermove", move); head.removeEventListener("pointerup", up); head.removeEventListener("pointercancel", up); };
  head.addEventListener("pointermove", move); head.addEventListener("pointerup", up); head.addEventListener("pointercancel", up);
});
addEventListener("resize", () => { if (calcEl.style.left && !calcEl.hidden) calcPlace(parseFloat(calcEl.style.left), parseFloat(calcEl.style.top)); });
document.addEventListener("pointerdown", e => calcEl.classList.toggle("dim", !e.target.closest("#calc, #calcBtn")), true);
calcEl.addEventListener("mousedown", e => { if (e.target.closest("[data-k]")) e.preventDefault(); }); // keep the caret in the input

// confetti: about 30 paper scraps thrown up from the pointer, then falling under gravity and fading
function confetti(x, y) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const cs = getComputedStyle(document.documentElement), colors = ["--accent", "--good", "--link", "--bad", "--strong"].map(v => cs.getPropertyValue(v).trim());
  const box = document.createElement("div");
  box.style.cssText = `position:fixed;left:${x}px;top:${y}px;width:0;height:0;pointer-events:none;z-index:60`;
  box.setAttribute("aria-hidden", "true");
  let left = 0;
  for (let i = 0; i < 30; i++) {
    const p = document.createElement("i"), round = Math.random() < .3, w = round ? 6 : 4 + Math.random() * 4;
    p.style.cssText = `position:absolute;left:${-w / 2}px;top:-4px;width:${w}px;height:${round ? 6 : 8 + Math.random() * 5}px;border-radius:${round ? "50%" : "1px"};background:${colors[i % colors.length]}`;
    box.appendChild(p);
    const a = -Math.PI / 2 + (Math.random() - .5) * 2.1, v = 90 + Math.random() * 120;
    const dx = Math.cos(a) * v, dy = Math.sin(a) * v, r = (Math.random() - .5) * 720;
    p.animate([
      { transform: "translate(0,0) rotate(0deg)", opacity: 1, easing: "cubic-bezier(.15,.7,.35,1)" },
      { transform: `translate(${dx}px,${dy}px) rotate(${r / 2}deg)`, opacity: 1, offset: .42, easing: "cubic-bezier(.45,0,.85,.55)" },
      { transform: `translate(${dx * 1.35}px,${dy + 160 + Math.random() * 90}px) rotate(${r}deg)`, opacity: 0 }
    ], { duration: 1000 + Math.random() * 500, delay: Math.random() * 60, fill: "both" }).onfinish = () => { if (++left === 30) box.remove(); };
  }
  document.body.appendChild(box);
}

document.addEventListener("click", e => {
  const t = e.target.closest("button");
  if (!t) { if (document.body.classList.contains("rail-open") && !e.target.closest(".rail")) closeRail(); return; }
  if (t.dataset.k) return calcKey(t.dataset.k);
  if (!Q.length) return;
  if (t.dataset.opt) {
    const q = Q[st.cur], fresh = !st.answers[q.id];
    answer(t.dataset.opt);
    // a real pointer click (detail > 0, not Enter/Space) on the right answer gets a burst of confetti
    if (fresh && e.detail > 0 && t.dataset.opt === q.ans) confetti(e.clientX, e.clientY);
    return;
  }
  if (t.dataset.mode) { if (t.dataset.mode !== mode) { closeRail(); setMode(t.dataset.mode, true); window.scrollTo({top: 0, behavior: "smooth"}); } return; }
  if (t.dataset.go !== undefined) { const i = +t.dataset.go; if (st.queue && !st.queue.includes(i)) st.queue = null; return go(i); }
  if (t.dataset.sec !== undefined) { const s = SECS[+t.dataset.sec]; st.queue = null; const first = s.idx.find(i => !res(i)); return go(first === undefined ? s.idx[0] : first); }
  switch (t.id) {
    case "next": return next();
    case "prev": { const p = prevIndex(); if (p !== null) go(p); return; }
    case "calcBtn": return toggleCalc(!calcOpen());
    case "calcClose": return toggleCalc(false);
    case "railBtn": return document.body.classList.contains("rail-open") ? closeRail() : openRail();
    case "retry": { const w = Q.map((q, i) => i).filter(i => res(i) === "no"); closeRail(); return startQueue(w); }
    case "exitQueue": st.queue = null; save(); return renderQuestion(true);
    case "reset": if (confirm("Reset all progress in this mode? Your answers to every question will be cleared.")) { st = {answers: {}, cur: 0, queue: null}; save(); go(0); } return;
  }
});

// keyboard moves stay quick: no sliding for actions repeated many times a minute
document.addEventListener("pointerdown", () => document.body.classList.remove("kbd"), true);
document.addEventListener("keydown", e => {
  document.body.classList.add("kbd");
  if (e.metaKey || e.ctrlKey || e.altKey || !Q.length) return;
  if (e.key === "Escape") return calcOpen() ? toggleCalc(false) : closeRail();
  if (e.target.closest && e.target.closest("#calc")) return;
  const tag = (e.target.tagName || "").toLowerCase();
  if (tag === "input" || tag === "textarea") return;
  const k = e.key.toUpperCase(), n = "12345".indexOf(e.key);
  if (view === "q" && (L.includes(k) || n >= 0)) { e.preventDefault(); return answer(L.includes(k) ? k : L[n]); }
  if (e.key === "ArrowRight") { e.preventDefault(); return next(); }
  if (e.key === "ArrowLeft") { e.preventDefault(); const p = prevIndex(); if (p !== null && view === "q") go(p); return; }
  if (e.key === "Enter" && (view === "summary" || st.answers[Q[st.cur].id]) && !(e.target.closest && e.target.closest("a, button:not(#next)"))) { e.preventDefault(); return next(); }
});

document.querySelectorAll(".switch button").forEach(b => { const n = b.dataset.mode === "short" ? ALL.filter(q => q.hard).length : ALL.length; b.querySelector("span").textContent = n; });
let saved = null; try { saved = localStorage.getItem("bf-quiz-mode"); } catch (e) {}
setMode(saved, false);
// quiz.html#ch05 opens chapter 5 at its first unanswered question; #ch05-12 opens that question
function openHash() {
  const id = decodeURIComponent(location.hash.slice(1)); if (!id || !Q.length) return;
  history.replaceState(null, "", location.pathname + location.search);
  if (/^ch\d\d$/.test(id)) {
    let s = SECS.find(x => x.ch === id);
    if (!s && mode !== "full") { setMode("full", false); s = SECS.find(x => x.ch === id); }
    if (!s) return;
    st.queue = null; const first = s.idx.find(i => !res(i)); return go(first === undefined ? s.idx[0] : first, false);
  }
  let i = Q.findIndex(q => q.id === id);
  if (i < 0 && ALL.some(q => q.id === id)) { setMode("full", false); i = Q.findIndex(q => q.id === id); }
  if (i >= 0) { st.queue = null; go(i, false); }
}
openHash();
addEventListener("hashchange", openHash);
})();
