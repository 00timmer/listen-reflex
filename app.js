/* Listen Reflex — a coaching app.
 * You listen on YouTube itself; the app finds good videos, gives you the exact
 * training method, and tracks the words/phrases you miss (spaced review).
 * Pure static app — just open index.html. No server, no in-app audio.
 */

const DAY = 86400000;
const store = {
  get(k, d) { try { const v = JSON.parse(localStorage.getItem("lr_" + k)); return v ?? d; } catch { return d; } },
  set(k, v) { localStorage.setItem("lr_" + k, JSON.stringify(v)); },
};
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
function today() { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); }
function todayStr() { return new Date().toISOString().slice(0, 10); }

// ---------------- Topics (open real YouTube searches) ----------------
const TOPICS = [
  { key: "daily", label: "Daily conversation",
    q: "american english daily conversation with subtitles",
    focus: ["Catch the first 1–2 words of each line (Did you… / I was gonna…).",
            "Notice reductions: gonna, wanna, kinda.",
            "Understand by the 2nd listen without reading captions."] },
  { key: "doctor", label: "Doctor & health",
    q: "english doctor patient appointment conversation listening",
    focus: ["Question openers: 'How long has…', 'Have you been…', 'Are you taking…'.",
            "Numbers, dates, dosages — replay until exact.",
            "Symptom words you know by sight but miss by ear."] },
  { key: "phone", label: "Phone & customer service",
    q: "english customer service phone call conversation practice subtitles",
    focus: ["Polite forms: 'Would you mind…', 'Can I get your…', 'I'll put you through'.",
            "Phone-blurred speech — train catching it anyway.",
            "Hold / transfer phrases."] },
  { key: "school", label: "School & parents",
    q: "parent teacher conference english conversation listening",
    focus: ["Scheduling / appointment language.",
            "Small talk with other parents.",
            "Follow-up questions you must answer fast."] },
  { key: "shopping", label: "Restaurant & shopping",
    q: "english restaurant ordering shopping conversation subtitles",
    focus: ["'Can I get you…', 'Are you all set…', 'Would you like…'.",
            "Fast server speech + reductions.",
            "Prices and quantities."] },
  { key: "smalltalk", label: "Small talk",
    q: "american small talk english conversation with subtitles",
    focus: ["Openers: 'How's it going', 'What've you been up to'.",
            "Linking sounds between words.",
            "React naturally — don't translate."] },
  { key: "reductions", label: "Fast / reduced speech",
    q: "american english reductions connected speech listening practice",
    focus: ["gonna, wanna, gotta, didja, doncha, lemme, gimme.",
            "Linking: 'what are you' → 'whaddaya'.",
            "Your highest-value drill — repeat a lot."] },
  { key: "englishpod", label: "EnglishPod-style lessons",
    q: "englishpod english conversation lesson dialogue",
    focus: ["Structured dialogue, then explanation.",
            "Great for your first 30 days.",
            "Shadow each line out loud."] },
];
function ytSearch(q) { return "https://www.youtube.com/results?search_query=" + encodeURIComponent(q); }
function parseTime(s) {                 // "2:30" or "150" -> seconds
  s = String(s).trim(); if (!s) return 0;
  if (s.includes(":")) { const p = s.split(":").map(Number); return (p[0] || 0) * 60 + (p[1] || 0); }
  return parseInt(s) || 0;
}
function fmtTime(sec) { const m = Math.floor(sec / 60), s = sec % 60; return m + ":" + String(s).padStart(2, "0"); }
function ytAt(url, sec) {               // YouTube link that starts at a timestamp
  if (!url) return "";
  const clean = url.replace(/[?&]t=\d+s?/, "");
  return clean + (clean.includes("?") ? "&" : "?") + "t=" + sec + "s";
}

// ---------------- Today ----------------
const PLAN = [
  ["Warm-up (2 min)", "Pick a short clip. Listen twice with captions OFF — just get the sound."],
  ["First words (3 min)", "Play sentence starts. Force yourself to catch the FIRST 1–2 words."],
  ["Chunk memory (3 min)", "Pause after each sentence. Say it back from memory before reading."],
  ["Dictation (3 min)", "Write what you hear. THEN turn captions on and check word-for-word."],
  ["React (3 min)", "Play a question/line. Answer out loud naturally, fast."],
  ["Review (1 min)", "Add every missed word/phrase to My Words."],
];
function planState() {
  const st = store.get("plan", { date: "", done: [] });
  if (st.date !== todayStr()) { const fresh = { date: todayStr(), done: [] }; store.set("plan", fresh); return fresh; }
  return st;
}
function renderToday() {
  const st = planState();
  const streak = store.get("streak", { count: 0, last: "" });
  const dueWords = wordsDue().length;
  screen("today").innerHTML = `
    <div class="card center">
      <div class="muted">Train my ear before reading the words.</div>
      <p class="small muted" style="margin:6px 0 0">You listen on YouTube. This app is your coach & tracker.</p>
      <div class="row" style="justify-content:center;margin-top:10px">
        <span class="stat">${streak.count}</span><span class="statlabel">sessions done</span>
      </div>
    </div>

    <div class="card">
      <div class="row spread"><b>Today's 15-minute plan</b><span class="small muted">${st.done.length}/${PLAN.length}</span></div>
      <div style="margin-top:6px">
        ${PLAN.map((p, i) => `
          <label class="list-item row" style="align-items:flex-start;gap:10px">
            <input type="checkbox" data-plan="${i}" ${st.done.includes(i) ? "checked" : ""} style="margin-top:3px">
            <span><b>${esc(p[0])}</b><br><span class="small muted">${esc(p[1])}</span></span>
          </label>`).join("")}
      </div>
      <button class="btn wide" id="finish" style="margin-top:10px">✓ Finish session</button>
    </div>

    <div class="card">
      <b>Quick add a word / phrase you missed</b>
      <input type="text" id="qadd" placeholder="e.g. I was gonna call you" style="margin-top:6px">
      <div class="row" style="margin-top:8px"><button class="btn wide ghost" id="qaddbtn">Add to My Words</button></div>
    </div>

    <div class="row">
      <button class="btn" id="gofind" style="flex:1">🔎 Find a video</button>
      <button class="btn ghost" id="goreview" style="flex:1">🔁 Review ${dueWords} due</button>
    </div>`;

  screen("today").querySelectorAll("[data-plan]").forEach(cb => cb.onchange = () => {
    const s = planState(); const i = +cb.dataset.plan;
    if (cb.checked) { if (!s.done.includes(i)) s.done.push(i); } else s.done = s.done.filter(x => x !== i);
    store.set("plan", s);
  });
  document.getElementById("finish").onclick = () => {
    const s = store.get("streak", { count: 0, last: "" });
    if (s.last !== todayStr()) { s.count += 1; s.last = todayStr(); store.set("streak", s); }
    alert("Nice. Session logged. Keep the streak going tomorrow.");
    renderToday();
  };
  document.getElementById("qaddbtn").onclick = () => {
    const v = document.getElementById("qadd").value.trim();
    if (v) { addWord(v); document.getElementById("qadd").value = ""; alert("Added to My Words."); refreshBadges(); }
  };
  document.getElementById("gofind").onclick = () => show("find");
  document.getElementById("goreview").onclick = () => show("words");
}

// ---------------- Find ----------------
function renderFind() {
  screen("find").innerHTML = `
    <h2>Find a video</h2>
    <p class="small muted">Tap a topic → it opens a YouTube search in a new tab. Watch & listen there, following the Guide.</p>

    <div class="card">
      ${TOPICS.map(t => `
        <div class="list-item">
          <div class="row spread">
            <b>${esc(t.label)}</b>
            <a class="pill" href="${ytSearch(t.q)}" target="_blank" rel="noopener">▶ Open on YouTube</a>
          </div>
          <ul class="small muted" style="margin:6px 0 0 -12px">${t.focus.map(f => `<li>${esc(f)}</li>`).join("")}</ul>
        </div>`).join("")}
    </div>

    <div class="card">
      <b>Search your own words</b>
      <input type="text" id="ownq" placeholder="e.g. english pharmacy conversation subtitles" style="margin-top:6px">
      <div class="row" style="margin-top:8px"><button class="btn wide" id="ownbtn">Search YouTube</button></div>
    </div>

    <details class="card">
      <summary style="cursor:pointer;font-weight:600">✅ What makes a good video for you</summary>
      <ul class="small" style="margin:8px 0 0 -12px">
        <li>Short, clear, <b>one speaker at a time</b>, American English.</li>
        <li><b>Has captions/subtitles</b> so you can check after listening.</li>
        <li>You understand it after <b>reading</b> — but miss words when only listening. That's the sweet spot.</li>
        <li>Avoid for now: fast comedy, music, debates, heavy background noise.</li>
      </ul>
    </details>`;
  document.getElementById("ownbtn").onclick = () => {
    const q = document.getElementById("ownq").value.trim();
    if (q) window.open(ytSearch(q), "_blank", "noopener");
  };
}

// ---------------- Guide ----------------
function renderGuide() {
  screen("guide").innerHTML = `
    <h2>How to train</h2>

    <div class="card">
      <b>The one rule</b>
      <p class="small">Always <b>listen and try first</b>, reveal the captions <b>after</b>. If you read first, it becomes reading practice, not listening.</p>
    </div>

    <details class="card" open>
      <summary style="cursor:pointer;font-weight:600">▶ Step-by-step with a YouTube video</summary>
      <ol class="small" style="margin:8px 0 0 -12px;line-height:1.6">
        <li><b>Watch once</b> for the gist. Don't study yet.</li>
        <li>Pick a <b>short section</b> (10–30s). Turn <b>captions OFF</b> (CC button).</li>
        <li><b>Listen</b> and say/write what you heard.</li>
        <li><b>Replay</b> 2–3× — slow it down (see YouTube tips below).</li>
        <li>Turn <b>captions ON</b> and check word-for-word. Find exactly what you missed.</li>
        <li><b>Shadow</b>: play the line and repeat out loud, copying the rhythm.</li>
        <li>Add every missed item to <b>My Words</b>, then move on.</li>
      </ol>
    </details>

    <details class="card">
      <summary style="cursor:pointer;font-weight:600">❓ Unfamiliar words — which kind is it?</summary>
      <div class="small" style="margin-top:8px;line-height:1.55">
        <b>① Don't know the word at all</b> (not even when reading) → it's <b>vocabulary</b>.
        Write it + its meaning, learn it, then train it by ear later.<br><br>
        <b>② Know it when reading, but couldn't catch it by ear</b> → THIS is your real target.
        Don't just write it — <b>re-listen 3–5×</b> while looking at it, then hide and listen again.
        Add it to My Words so it comes back <b>as sound</b>.<br><br>
        <b>③ A blurred/reduced sound</b> (gonna, didja, whaddaya) → <b>shadow it out loud</b>, copy the sound.
        <div style="margin-top:8px;color:var(--warn)">Strengthen memory by <b>RE-LISTENING</b>, not only writing.
        Writing helps for brand-new vocabulary; recognition improves by hearing it again and again.</div>
      </div>
    </details>

    <details class="card">
      <summary style="cursor:pointer;font-weight:600">🎯 Key phrases to catch</summary>
      <div class="small" style="margin-top:8px;line-height:1.7">
        <b>Sentence openers</b> (you often miss the start):<br>
        ${["Did you…","Would you…","Can you…","Have you…","Are you…","Let me…","I was gonna…","Do you want me to…","Would you mind…"].map(x=>`<span class="chip">${esc(x)}</span>`).join("")}
        <div style="margin-top:8px"><b>Reduced / linked sounds:</b></div>
        ${["gonna","wanna","gotta","hafta","gimme","lemme","kinda","didja = did you","doncha = don't you","whaddaya = what do you","could've / should've","real quick","y'know"].map(x=>`<span class="chip">${esc(x)}</span>`).join("")}
        <div style="margin-top:8px"><b>Easily confused:</b></div>
        ${["can / can't","want / won't","thirty / thirteen","he's / she's"].map(x=>`<span class="chip">${esc(x)}</span>`).join("")}
      </div>
    </details>

    <details class="card">
      <summary style="cursor:pointer;font-weight:600">▶ YouTube tricks (do this on the video)</summary>
      <ul class="small" style="margin:8px 0 0 -12px;line-height:1.6">
        <li><b>Captions:</b> tap <b>CC</b> to toggle. Listen with it OFF, check with it ON.</li>
        <li><b>Slow down:</b> gear ⚙ → Playback speed → <b>0.75×</b> or 0.5×.</li>
        <li><b>Replay 5 sec:</b> press <b>← (left arrow)</b>. Forward = →. Pause = <b>k</b> or space.</li>
        <li><b>Jump back 10 sec:</b> press <b>j</b>. Forward 10 = <b>l</b>.</li>
        <li><b>Loop a video:</b> right-click the video → <b>Loop</b>.</li>
        <li><b>Transcript:</b> under the video → "…more" → <b>Show transcript</b> to read every line.</li>
      </ul>
    </details>

    <details class="card">
      <summary style="cursor:pointer;font-weight:600">📅 90-day path</summary>
      <ul class="small" style="margin:8px 0 0 -12px;line-height:1.6">
        <li><b>Day 1–30:</b> short daily-conversation & EnglishPod-style clips. Clean audio. 2–8s chunks.</li>
        <li><b>Day 31–60:</b> add doctor/school/customer-service clips; use 0.75× then normal speed.</li>
        <li><b>Day 61–90:</b> phone-style & mild-noise clips; different speakers; longer chunks.</li>
        <li><b>After 90:</b> TV/movies/podcasts as they get easier.</li>
      </ul>
    </details>`;
}

// ---------------- My Words (collected phrases + spaced review) ----------------
const LADDER = [0, 1, 3, 7, 14, 30, 60];
function words() { return store.get("words", []); }
function saveWords(w) { store.set("words", w); }
function addWord(text, note, video, videoTitle) {
  const w = words();
  w.unshift({ id: "w" + Date.now() + Math.floor(performance.now()), text, note: note || "",
              video: video || "", videoTitle: videoTitle || "",
              added: todayStr(), box: 0, due: today(), mastered: false });
  saveWords(w);
}
function wordsDue() { return words().filter(x => !x.mastered && x.due <= today()); }
function reviewWord(id, ok) {
  const w = words(); const x = w.find(a => a.id === id); if (!x) return;
  if (ok) { x.box = Math.min(x.box + 1, LADDER.length - 1); if (x.box >= LADDER.length - 1) x.mastered = true; }
  else x.box = 0;
  x.due = today() + LADDER[x.box] * DAY;
  saveWords(w); renderWords();
}
function renderWords() {
  const all = words();
  const due = wordsDue();
  screen("words").innerHTML = `
    <h2>My Words <span class="muted small">(${all.length})</span></h2>
    <div class="card">
      <b>Add a word / phrase you missed</b>
      <input type="text" id="wtext" placeholder="phrase, e.g. Do you want me to…" style="margin-top:6px">
      <input type="text" id="wnote" placeholder="note / meaning (optional)" style="margin-top:6px">
      <div class="row" style="margin-top:8px"><button class="btn wide" id="wadd">Add</button></div>
    </div>

    <div class="card">
      <div class="row spread"><b>Due to review</b><span class="chip" style="background:var(--warn);color:#000">${due.length}</span></div>
      ${due.length ? due.map(x => `
        <div class="list-item">
          <div><b>${esc(x.text)}</b>${x.note ? ` — <span class="muted small">${esc(x.note)}</span>` : ""}</div>
          ${x.videoTitle ? `<div class="small muted">from: ${esc(x.videoTitle)}</div>` : ""}
          <div class="row" style="margin-top:6px">
            <a class="pill" href="${ytSearch(x.text + " english")}" target="_blank" rel="noopener">▶ Hear examples</a>
            <button class="pill" data-ok="${x.id}">✓ Got it</button>
            <button class="pill" data-no="${x.id}">↻ Still hard</button>
          </div>
        </div>`).join("") : `<p class="muted small">Nothing due. 🎉</p>`}
    </div>

    <details class="card">
      <summary style="cursor:pointer;font-weight:600">All words (${all.length})</summary>
      ${all.length ? all.map(x => `
        <div class="list-item row spread">
          <span class="small">${x.mastered ? "✅ " : ""}${esc(x.text)}</span>
          <button class="pill" data-del="${x.id}">✕</button>
        </div>`).join("") : `<p class="muted small">Add phrases you miss while watching YouTube.</p>`}
    </details>

    <p class="small muted">“▶ Hear examples” opens a YouTube search for that exact phrase — hear it in different voices.</p>`;

  document.getElementById("wadd").onclick = () => {
    const t = document.getElementById("wtext").value.trim();
    if (!t) return;
    addWord(t, document.getElementById("wnote").value.trim());
    renderWords(); refreshBadges();
  };
  screen("words").querySelectorAll("[data-ok]").forEach(b => b.onclick = () => { reviewWord(b.dataset.ok, true); refreshBadges(); });
  screen("words").querySelectorAll("[data-no]").forEach(b => b.onclick = () => { reviewWord(b.dataset.no, false); refreshBadges(); });
  screen("words").querySelectorAll("[data-del]").forEach(b => b.onclick = () => {
    saveWords(words().filter(x => x.id !== b.dataset.del)); renderWords(); refreshBadges();
  });
}

// ---------------- Videos = mini-lessons (6-minute-English style) ----------------
function videos() { return store.get("videos", []); }
function saveVideos(v) { store.set("videos", v); }
function getVideo(id) { return videos().find(x => x.id === id); }
function addVideo(title, url) {
  const v = videos();
  v.unshift({ id: "v" + Date.now(), title: title || "(untitled video)", url: url || "",
              date: todayStr(), learned: false, content: "", transcript: "", notes: "",
              questions: [], sections: [] });
  saveVideos(v);
}
function updateVideo(id, patch) {
  const v = videos(); const x = v.find(a => a.id === id); if (!x) return;
  Object.assign(x, patch); saveVideos(v);
}
function vocabOf(id) { return words().filter(w => w.video === id); }

let OPEN_LESSON = null;   // video id being viewed
let QUIZ = null;          // {ids, i, revealed}

function renderVideos() {
  if (OPEN_LESSON && getVideo(OPEN_LESSON)) return renderLesson(OPEN_LESSON);
  OPEN_LESSON = null;
  const v = videos();
  const learned = v.filter(x => x.learned).length;
  screen("videos").innerHTML = `
    <h2>Videos <span class="muted small">(${learned} learned / ${v.length})</span></h2>
    <p class="small muted">Each video is a mini-lesson: content, transcript, vocabulary, quiz, notes, review.</p>
    <div class="card">
      <b>➕ Add a video you're training on</b>
      <input type="text" id="vtitle" placeholder="title (e.g. 6 Minute English – Sleep)" style="margin-top:6px">
      <input type="text" id="vurl" placeholder="paste YouTube link (optional)" style="margin-top:6px">
      <div class="row" style="margin-top:8px"><button class="btn wide" id="vadd">Add lesson</button></div>
    </div>
    ${v.length ? v.map(x => {
      const vc = vocabOf(x.id).length;
      return `<div class="card list-item" style="padding:12px">
        <div class="row spread">
          <b data-open="${x.id}" style="cursor:pointer">${x.learned ? "✅ " : "🎬 "}${esc(x.title)}</b>
          <button class="pill" data-open="${x.id}">Open →</button>
        </div>
        <div class="small muted">${esc(x.date)} · ${vc} vocab${x.transcript ? " · transcript" : ""}</div>
      </div>`;
    }).join("") : `<p class="muted small">No lessons yet. Add one after you find a video in Find.</p>`}`;

  document.getElementById("vadd").onclick = () => {
    const t = document.getElementById("vtitle").value.trim();
    const u = document.getElementById("vurl").value.trim();
    if (!t && !u) { alert("Add a title or a link."); return; }
    addVideo(t, u); renderVideos();
  };
  screen("videos").querySelectorAll("[data-open]").forEach(b => b.onclick = () => { OPEN_LESSON = b.dataset.open; renderLesson(OPEN_LESSON); });
}

function renderLesson(id) {
  if (QUIZ) return renderQuiz();
  if (CQUIZ) return renderCQuiz();
  const x = getVideo(id);
  const vocab = vocabOf(id);
  const dueHere = vocab.filter(w => !w.mastered && w.due <= today()).length;
  const secs = x.sections || [];
  const nextSec = secs.find(s => !s.done);
  const doneCount = secs.filter(s => s.done).length;
  screen("videos").innerHTML = `
    <div class="row spread">
      <button class="pill" id="lback">← All videos</button>
      <button class="pill" id="llearn">${x.learned ? "✅ Learned" : "Mark learned"}</button>
    </div>
    <h2 style="margin:8px 0 2px">${esc(x.title)}</h2>
    <div class="small muted">${esc(x.date)}</div>
    ${x.url ? `<div class="row" style="margin:8px 0"><a class="btn ghost wide" href="${esc(x.url)}" target="_blank" rel="noopener">▶ Watch / listen on YouTube</a></div>` : ""}

    ${secs.length ? (nextSec ? `
      <div class="card" style="border-color:var(--accent);background:var(--panel2)">
        <div class="row spread">
          <span>👉 <b>Train next:</b> ${esc(nextSec.label)} · ${esc(fmtTime(nextSec.t))}
            <span class="muted small">(${doneCount}/${secs.length} done)</span></span>
          ${x.url ? `<a class="btn" href="${esc(ytAt(x.url, nextSec.t))}" target="_blank" rel="noopener">▶ Jump</a>` : ""}
        </div>
      </div>` : `
      <div class="card center" style="border-color:var(--good)">🎉 All ${secs.length} sections done. Review your vocabulary, then mark the lesson learned.</div>`) : ""}

    <details class="card" open>
      <summary style="cursor:pointer;font-weight:600">📺 Content — what's it about</summary>
      <textarea data-f="content" rows="3" style="margin-top:8px" placeholder="Topic, who's speaking, the situation…">${esc(x.content)}</textarea>
    </details>

    <details class="card" ${(x.sections || []).length ? "open" : ""}>
      <summary style="cursor:pointer;font-weight:600">⏱ Sections (${(x.sections || []).length}) — split a long video</summary>
      <p class="small muted" style="margin:6px 0">For a 10-min video, add 2–3 min sections and do <b>one per session</b>. Each link jumps to that spot on YouTube.</p>
      <div class="row" style="align-items:center">
        <span class="small muted">Auto-split:</span>
        <input type="text" id="slen" placeholder="length m:ss" style="flex:1">
        <input type="text" id="schunk" placeholder="min each" value="2" style="width:70px">
        <button class="btn" id="sauto">Auto</button>
      </div>
      <div class="row" style="margin-top:8px"><input type="text" id="slabel" placeholder="or one section name" style="flex:2"><input type="text" id="stime" placeholder="start m:ss" style="flex:1"></div>
      <div class="row" style="margin-top:6px"><button class="btn wide ghost" id="saddsec">Add one section</button></div>
      <div style="margin-top:8px">
        ${(x.sections || []).map((sc, i) => `
          <div class="list-item row spread" ${sc === nextSec ? 'style="background:var(--panel2);border-radius:8px"' : ""}>
            <label class="row" style="gap:8px"><input type="checkbox" data-sdone="${i}" ${sc.done ? "checked" : ""}>
              <span class="small">${sc.done ? "✅ " : (sc === nextSec ? "👉 " : "")}<b>${esc(sc.label)}</b> · ${esc(fmtTime(sc.t))}</span></label>
            <span class="row">
              ${x.url ? `<a class="pill" href="${esc(ytAt(x.url, sc.t))}" target="_blank" rel="noopener">▶ Jump</a>` : ""}
              <button class="pill" data-sdel="${i}">✕</button>
            </span>
          </div>`).join("") || `<p class="muted small">No sections — a short video can stay as one.</p>`}
      </div>
    </details>

    <details class="card">
      <summary style="cursor:pointer;font-weight:600">📄 Transcript / conversation</summary>
      <p class="small muted" style="margin:6px 0">Paste it from YouTube (…more → Show transcript). Use <b>Hide</b> to test yourself first, then reveal to check.</p>
      <div class="row"><button class="pill" id="ttoggle">👁 Hide/Show</button></div>
      <textarea data-f="transcript" id="ttext" rows="8" style="margin-top:8px" placeholder="Paste the transcript / dialogue here…">${esc(x.transcript)}</textarea>
    </details>

    <details class="card" open>
      <summary style="cursor:pointer;font-weight:600">🔤 Vocabulary (${vocab.length})</summary>
      <div class="row" style="margin-top:8px"><input type="text" id="vword" placeholder="word / phrase" style="flex:2"><input type="text" id="vmean" placeholder="meaning" style="flex:3"></div>
      <div class="row" style="margin-top:6px"><button class="btn wide" id="vaddword">Add to vocabulary</button></div>
      <div style="margin-top:8px">
        ${vocab.length ? vocab.map(w => `
          <div class="list-item row spread">
            <span class="small">${w.mastered ? "✅ " : ""}<b>${esc(w.text)}</b>${w.note ? " — " + esc(w.note) : ""}</span>
            <span class="row">
              <a class="pill" href="${ytSearch(w.text + " english")}" target="_blank" rel="noopener">▶</a>
              <button class="pill" data-wdel="${w.id}">✕</button>
            </span>
          </div>`).join("") : `<p class="muted small">Add every word/phrase you missed.</p>`}
      </div>
    </details>

    <details class="card">
      <summary style="cursor:pointer;font-weight:600">❓ Quiz — test this lesson's vocab</summary>
      <p class="small muted" style="margin:6px 0">Flip-cards over your vocabulary. ${dueHere} due now, ${vocab.length} total.</p>
      <div class="row">
        <button class="btn" id="quizdue" ${dueHere ? "" : "disabled"}>Quiz ${dueHere} due</button>
        <button class="btn ghost" id="quizall" ${vocab.length ? "" : "disabled"}>Quiz all ${vocab.length}</button>
      </div>
    </details>

    <details class="card">
      <summary style="cursor:pointer;font-weight:600">🧠 Comprehension quiz (${(x.questions || []).length})</summary>
      <p class="small muted" style="margin:6px 0">Write your own questions about the video. Then quiz yourself — recall the answer before revealing.</p>
      <input type="text" id="cq" placeholder="question — e.g. Why did Nick apologize?" style="margin-top:4px">
      <input type="text" id="ca" placeholder="answer" style="margin-top:6px">
      <div class="row" style="margin-top:6px"><button class="btn wide" id="caddq">Add question</button></div>
      <div style="margin-top:8px">
        ${(x.questions || []).map((qa, i) => `
          <div class="list-item">
            <div class="row spread"><b class="small">Q${i + 1}. ${esc(qa.q)}</b><button class="pill" data-qdel="${i}">✕</button></div>
            <div class="small muted">${esc(qa.a)}</div>
          </div>`).join("") || `<p class="muted small">No questions yet.</p>`}
      </div>
      ${(x.questions || []).length ? `<div class="row" style="margin-top:6px"><button class="btn" id="ctake">▶ Take comprehension quiz</button></div>` : ""}
    </details>

    <details class="card">
      <summary style="cursor:pointer;font-weight:600">📝 My note</summary>
      <textarea data-f="notes" rows="5" style="margin-top:8px" placeholder="Explanations, grammar, anything else…">${esc(x.notes)}</textarea>
    </details>

    <button class="pill" id="ldel" style="margin-top:4px">✕ Delete this lesson</button>`;

  document.getElementById("lback").onclick = () => { OPEN_LESSON = null; renderVideos(); };
  document.getElementById("llearn").onclick = () => { updateVideo(id, { learned: !x.learned }); renderLesson(id); };
  document.getElementById("ldel").onclick = () => { if (confirm("Delete this lesson?")) { saveVideos(videos().filter(a => a.id !== id)); OPEN_LESSON = null; renderVideos(); } };
  screen("videos").querySelectorAll("[data-f]").forEach(ta => ta.oninput = () => updateVideo(id, { [ta.dataset.f]: ta.value }));
  const tt = document.getElementById("ttext");
  document.getElementById("ttoggle").onclick = () => { tt.style.filter = tt.style.filter ? "" : "blur(5px)"; };
  document.getElementById("vaddword").onclick = () => {
    const w = document.getElementById("vword").value.trim(); if (!w) return;
    addWord(w, document.getElementById("vmean").value.trim(), id, x.title);
    renderLesson(id); refreshBadges();
  };
  screen("videos").querySelectorAll("[data-wdel]").forEach(b => b.onclick = () => {
    saveWords(words().filter(w => w.id !== b.dataset.wdel)); renderLesson(id); refreshBadges();
  });
  document.getElementById("quizdue").onclick = () => startQuiz(vocab.filter(w => !w.mastered && w.due <= today()).map(w => w.id));
  document.getElementById("quizall").onclick = () => startQuiz(vocab.map(w => w.id));
  document.getElementById("caddq").onclick = () => {
    const q = document.getElementById("cq").value.trim(); if (!q) return;
    const list = videos(); const v = list.find(a => a.id === id);
    (v.questions = v.questions || []).push({ q, a: document.getElementById("ca").value.trim() });
    saveVideos(list); renderLesson(id);
  };
  screen("videos").querySelectorAll("[data-qdel]").forEach(b => b.onclick = () => {
    const list = videos(); const v = list.find(a => a.id === id);
    v.questions.splice(+b.dataset.qdel, 1); saveVideos(list); renderLesson(id);
  });
  const ct = document.getElementById("ctake");
  if (ct) ct.onclick = () => { CQUIZ = { video: id, i: 0, revealed: false }; renderCQuiz(); };
  document.getElementById("saddsec").onclick = () => {
    const label = document.getElementById("slabel").value.trim();
    const t = parseTime(document.getElementById("stime").value);
    if (!label) return;
    const list = videos(); const v = list.find(a => a.id === id);
    (v.sections = v.sections || []).push({ label, t, done: false });
    v.sections.sort((a, b) => a.t - b.t);
    saveVideos(list); renderLesson(id);
  };
  document.getElementById("sauto").onclick = () => {
    const total = parseTime(document.getElementById("slen").value);
    const chunk = Math.max(1, parseInt(document.getElementById("schunk").value) || 2) * 60;
    if (total < 30) { alert("Enter the video length, e.g. 10:00"); return; }
    const list = videos(); const v = list.find(a => a.id === id);
    if ((v.sections || []).length && !confirm("Replace existing sections with auto-split?")) return;
    const secs = [];
    let n = 1;
    for (let t = 0; t < total; t += chunk) secs.push({ label: "Part " + (n++), t, done: false });
    v.sections = secs; saveVideos(list); renderLesson(id);
  };
  screen("videos").querySelectorAll("[data-sdone]").forEach(cb => cb.onchange = () => {
    const list = videos(); const v = list.find(a => a.id === id);
    v.sections[+cb.dataset.sdone].done = cb.checked; saveVideos(list); renderLesson(id);
  });
  screen("videos").querySelectorAll("[data-sdel]").forEach(b => b.onclick = () => {
    const list = videos(); const v = list.find(a => a.id === id);
    v.sections.splice(+b.dataset.sdel, 1); saveVideos(list); renderLesson(id);
  });
}

let CQUIZ = null;   // comprehension quiz state
function renderCQuiz() {
  const v = getVideo(CQUIZ.video); const qa = (v.questions || [])[CQUIZ.i];
  if (!qa) { CQUIZ = null; return renderLesson(OPEN_LESSON); }
  screen("videos").innerHTML = `
    <div class="row spread"><button class="pill" id="cqexit">✕ End</button><span class="small muted">${CQUIZ.i + 1} / ${v.questions.length}</span></div>
    <div class="card" style="min-height:150px">
      <div class="muted small">Question ${CQUIZ.i + 1}</div>
      <div class="reveal-box" style="color:var(--accent)">${esc(qa.q)}</div>
      ${CQUIZ.revealed ? `<div style="margin-top:10px"><b>Answer:</b> ${esc(qa.a) || "<i>(none saved)</i>"}</div>` : ""}
    </div>
    ${CQUIZ.revealed
      ? `<button class="btn wide" id="cqnext">${CQUIZ.i + 1 >= v.questions.length ? "Finish" : "Next question →"}</button>`
      : `<button class="btn wide" id="cqshow">Show answer</button>
         <p class="small muted center">Answer out loud first, then check.</p>`}`;
  document.getElementById("cqexit").onclick = () => { CQUIZ = null; renderLesson(OPEN_LESSON); };
  if (CQUIZ.revealed) document.getElementById("cqnext").onclick = () => { CQUIZ.i++; CQUIZ.revealed = false; renderCQuiz(); };
  else document.getElementById("cqshow").onclick = () => { CQUIZ.revealed = true; renderCQuiz(); };
}

function startQuiz(ids) { if (!ids.length) return; QUIZ = { ids, i: 0, revealed: false }; renderQuiz(); }
function renderQuiz() {
  const w = words().find(a => a.id === QUIZ.ids[QUIZ.i]);
  if (!w) { QUIZ = null; return renderLesson(OPEN_LESSON); }
  screen("videos").innerHTML = `
    <div class="row spread"><button class="pill" id="qexit">✕ End quiz</button><span class="small muted">${QUIZ.i + 1} / ${QUIZ.ids.length}</span></div>
    <div class="card center" style="min-height:160px;display:flex;flex-direction:column;justify-content:center">
      <div class="reveal-box">${esc(w.text)}</div>
      ${QUIZ.revealed ? `<div class="muted" style="margin-top:10px">${w.note ? esc(w.note) : "<i>(no meaning saved)</i>"}</div>` : ""}
    </div>
    ${QUIZ.revealed ? `
      <div class="row"><button class="btn ghost" id="qno" style="flex:1">↻ Still hard</button><button class="btn" id="qok" style="flex:1">✓ Got it</button></div>
      <p class="small muted center">Say the meaning out loud, or recall where you heard it, before checking.</p>`
      : `<button class="btn wide" id="qshow">Show meaning</button>`}`;
  document.getElementById("qexit").onclick = () => { QUIZ = null; renderLesson(OPEN_LESSON); };
  if (QUIZ.revealed) {
    document.getElementById("qok").onclick = () => quizAnswer(true);
    document.getElementById("qno").onclick = () => quizAnswer(false);
  } else document.getElementById("qshow").onclick = () => { QUIZ.revealed = true; renderQuiz(); };
}
function quizAnswer(ok) {
  const id = QUIZ.ids[QUIZ.i];
  const w = words(); const x = w.find(a => a.id === id);
  if (x) { if (ok) { x.box = Math.min(x.box + 1, LADDER.length - 1); if (x.box >= LADDER.length - 1) x.mastered = true; } else x.box = 0; x.due = today() + LADDER[x.box] * DAY; saveWords(w); }
  QUIZ.i++; QUIZ.revealed = false;
  refreshBadges();
  if (QUIZ.i >= QUIZ.ids.length) { alert("Quiz done!"); QUIZ = null; renderLesson(OPEN_LESSON); }
  else renderQuiz();
}

// ---------------- Nav ----------------
function screen(id) { return document.getElementById("s-" + id); }
function show(id) {
  document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
  document.querySelectorAll("nav button").forEach(b => b.classList.remove("active"));
  screen(id).classList.add("active");
  document.querySelector(`nav [data-nav=${id}]`).classList.add("active");
  ({ today: renderToday, find: renderFind, videos: renderVideos, guide: renderGuide, words: renderWords }[id])();
}
function refreshBadges() {
  const n = wordsDue().length;
  const b = document.getElementById("badge-words");
  if (b) { b.textContent = n || ""; b.style.display = n ? "inline-block" : "none"; }
}
window.addEventListener("load", () => {
  document.querySelectorAll("nav button").forEach(b => b.onclick = () => show(b.dataset.nav));
  show("today");
  refreshBadges();
});
