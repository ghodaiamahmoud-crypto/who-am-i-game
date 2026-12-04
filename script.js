/* =====================================================
   مين أنا؟ — النسخة 3
   - صور SVG لكل إجابة (ظل مبهم بيتوضح مع التلميحات)
   - روبوت "بوتو" بيتفاعل مع إجاباتك
   - موسيقى وأصوات متولدة بالكود (WebAudio) + قراءة السؤال بصوت عالٍ
   - أنيميشنز: خلفية عايمة، عدّ تنازلي، Tilt، Ripple، Confetti...
   الأسئلة في questions.js والرسومات في icons.js
   ===================================================== */

const CONFIG = {
    ROUND_SIZE: 8,
    MIXED_ROUND_SIZE: 10,
    TIME_PER_QUESTION: 20,
    BASE_POINTS: 10,
    HINT_COST: 2,
    MAX_TIME_BONUS: 5,
    STREAK_BONUS: 2,
    MAX_STREAK_BONUS: 10,
    UNLOCK_PERCENT: 60,
    UNLOCK_ALL: false,
    HINT_BLUR: [9, 5.5, 2.5, 0.6],   // وضوح الصورة بعد كل تلميح
    MUSIC_VOLUME: 0.5
};

const MIXED_ID = levels.length;
const LEVEL_NAMES = [...levels.map(l => l.name), "التحدي الشامل"];
const LEVEL_ICONS = [...levels.map(l => l.icon), "🏆"];
const TOTAL_LEVELS = levels.length + 1;

const $ = id => document.getElementById(id);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const rand = arr => arr[Math.floor(Math.random() * arr.length)];

function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

/* ---------- التقدم المحفوظ ---------- */
const STORAGE_KEY = "whoami_progress_v3";

function loadProgress() {
    const base = { levels: {}, sfx: true, music: true };
    try {
        const cur = JSON.parse(localStorage.getItem(STORAGE_KEY));
        if (cur) return { ...base, ...cur };
        const old = JSON.parse(localStorage.getItem("whoami_progress_v2"));   // ترحيل التقدم القديم
        if (old && old.levels) return { ...base, levels: old.levels, sfx: !old.muted };
    } catch (e) { /* تجاهل */ }
    return base;
}
function saveProgress() { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(progress)); } catch (e) {} }
let progress = loadProgress();

const levelData = id => progress.levels[id] || { best: 0, stars: 0, completed: false };
const isUnlocked = id => CONFIG.UNLOCK_ALL || id === 0 || levelData(id - 1).completed;

/* =====================================================
   محرك الصوت: مؤثرات + موسيقى (بدون أي ملفات)
   ===================================================== */
const AudioFX = (() => {
    let ctx = null, sfxGain, musicGain, noiseBuf;
    let timer = null, step = 0, nextTime = 0, tempo = 1;

    function ensure() {
        if (ctx) return ctx;
        try {
            ctx = new (window.AudioContext || window.webkitAudioContext)();
            sfxGain = ctx.createGain(); sfxGain.gain.value = 1; sfxGain.connect(ctx.destination);
            musicGain = ctx.createGain(); musicGain.gain.value = CONFIG.MUSIC_VOLUME; musicGain.connect(ctx.destination);
            noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
            const d = noiseBuf.getChannelData(0);
            for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        } catch (e) { ctx = null; }
        return ctx;
    }

    function osc(dest, freq, dur, type, delay, vol) {
        const t0 = ctx.currentTime + delay;
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = type; o.frequency.value = freq;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        o.connect(g).connect(dest);
        o.start(t0); o.stop(t0 + dur + 0.05);
    }

    // مؤثر صوتي (بيحترم زرار المؤثرات)
    function tone(freq, dur, type = "sine", delay = 0, vol = 0.12) {
        if (!progress.sfx || !ensure()) return;
        try { osc(sfxGain, freq, dur, type, delay, vol); } catch (e) {}
    }

    function swoosh(from = 300, to = 2400, dur = 0.25, vol = 0.07) {
        if (!progress.sfx || !ensure()) return;
        try {
            const t0 = ctx.currentTime;
            const src = ctx.createBufferSource(); src.buffer = noiseBuf;
            const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.Q.value = 1.2;
            f.frequency.setValueAtTime(from, t0);
            f.frequency.exponentialRampToValueAtTime(to, t0 + dur);
            const g = ctx.createGain();
            g.gain.setValueAtTime(vol, t0);
            g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
            src.connect(f).connect(g).connect(sfxGain);
            src.start(t0); src.stop(t0 + dur + 0.05);
        } catch (e) {}
    }

    const sfx = {
        click:   () => tone(520, 0.05, "triangle", 0, 0.05),
        whoosh:  () => swoosh(),
        correct: (streak = 1) => {
            const b = 523 * (1 + Math.min(streak, 8) * 0.06);
            tone(b, 0.14, "triangle"); tone(b * 1.25, 0.14, "triangle", 0.09); tone(b * 1.5, 0.28, "triangle", 0.18);
        },
        wrong:   () => { tone(196, 0.28, "sawtooth", 0, 0.08); tone(147, 0.4, "sawtooth", 0.13, 0.08); },
        reveal:  () => swoosh(500, 3200, 0.3, 0.05),
        hint:    () => { tone(1320, 0.18, "sine", 0, 0.08); tone(1760, 0.22, "sine", 0.08, 0.06); },
        tick:    () => tone(1000, 0.04, "square", 0, 0.035),
        beep:    () => tone(440, 0.18, "square", 0, 0.07),
        go:      () => { tone(880, 0.3, "square", 0, 0.07); tone(1320, 0.35, "triangle", 0.05, 0.07); },
        star:    i => { tone(660 + i * 180, 0.22, "triangle", 0, 0.1); tone(990 + i * 270, 0.3, "sine", 0.06, 0.06); },
        coin:    () => tone(1500 + Math.random() * 200, 0.03, "square", 0, 0.02),
        win:     () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.28, "triangle", i * 0.11, 0.1)),
        lose:    () => [330, 262, 196, 131].forEach((f, i) => tone(f, 0.34, "sawtooth", i * 0.17, 0.06)),
        skip:    () => swoosh(1800, 300, 0.2, 0.05)
    };

    /* ---------- الموسيقى: لحن شيبتيون بسيط بيتكرر ---------- */
    const SCALE = [220, 261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25];
    const MELODY = [0, 2, 4, 2, 5, 4, 2, -1, 0, 2, 4, 5, 7, 5, 4, 2];
    const BASS = [110, 87.31, 98, 82.41];
    const BPM = 104;

    function noiseHat(time, vol) {
        const src = ctx.createBufferSource(); src.buffer = noiseBuf;
        const f = ctx.createBiquadFilter(); f.type = "highpass"; f.frequency.value = 7000;
        const g = ctx.createGain();
        g.gain.setValueAtTime(vol, time);
        g.gain.exponentialRampToValueAtTime(0.0001, time + 0.05);
        src.connect(f).connect(g).connect(musicGain);
        src.start(time); src.stop(time + 0.06);
    }

    function playStep(s, time) {
        const d = time - ctx.currentTime;
        const m = MELODY[s % 16];
        if (m >= 0) osc(musicGain, SCALE[m], 0.24, "triangle", d, 0.07);
        if (s % 4 === 0) osc(musicGain, BASS[Math.floor(s / 8) % 4], 0.45, "sine", d, 0.12);
        if (s % 2 === 1) noiseHat(time, 0.025);
    }

    function schedule() {
        if (!ctx) return;
        while (nextTime < ctx.currentTime + 0.3) {
            playStep(step, Math.max(nextTime, ctx.currentTime));
            nextTime += (60 / BPM / 2) / tempo;
            step = (step + 1) % 32;
        }
    }

    function startMusic() {
        if (!progress.music || !ensure() || timer) return;
        if (ctx.state === "suspended") ctx.resume();
        nextTime = ctx.currentTime + 0.05;
        timer = setInterval(schedule, 80);
    }
    function stopMusic() { if (timer) { clearInterval(timer); timer = null; } }

    return {
        sfx, startMusic, stopMusic,
        setTempo: t => { tempo = t; },
        setMusicVolume: v => { if (musicGain) musicGain.gain.value = v; },
        resume: () => { if (ctx && ctx.state === "suspended") ctx.resume(); },
        suspend: () => { if (ctx && ctx.state === "running") ctx.suspend(); },
        ensure
    };
})();
const sfx = AudioFX.sfx;

function updateAudioButtons() {
    $("music-btn").classList.toggle("off", !progress.music);
    $("sfx-btn").classList.toggle("off", !progress.sfx);
    $("sfx-btn").textContent = progress.sfx ? "🔊" : "🔇";
}

/* =====================================================
   الروبوت "بوتو"
   ===================================================== */
const SAY = {
    think:   ["مين أنا يا ترى؟ 🤔", "فكّر كويس...", "ركّز معايا 👀", "الصورة بتقول حاجة!"],
    correct: ["برافو! 🎉", "عاش يا بطل! 💪", "كده صح! ⭐", "ممتاز! 🔥", "انت جامد!"],
    wrong:   ["معلش، جرّب تاني 💪", "قريب! خد بالك", "ولا يهمك، اتعلم 📘"],
    timeout: ["الوقت خلص ⏰", "اتأخرت شوية!"],
    skip:    ["تمام، نكمل ⏭️"],
    hint:    ["دي مساعدة 💡", "الصورة بقت أوضح 👀"],
    streak:  { 3: "٣ ورا بعض! 🔥", 5: "انت مولّع! 🚀", 7: "أسطورة! 👑" }
};
const bubbleTimers = {};

function mountMascots() {
    ["mascot-home", "mascot-game", "mascot-result"].forEach(id => { $(id).innerHTML = MASCOT_SVG; $(id).dataset.mood = "idle"; });
}
function setMood(slot, mood, ms = 0) {
    const el = $(slot);
    el.dataset.mood = mood;
    el.classList.remove("restart"); void el.offsetWidth; el.classList.add("restart");
    if (ms) setTimeout(() => { if (el.dataset.mood === mood) el.dataset.mood = "idle"; }, ms);
}
function say(bubbleId, text, ms = 2600) {
    const b = $(bubbleId);
    b.textContent = text;
    b.classList.remove("show"); void b.offsetWidth; b.classList.add("show");
    clearTimeout(bubbleTimers[bubbleId]);
    if (ms) bubbleTimers[bubbleId] = setTimeout(() => b.classList.remove("show"), ms);
}

/* ---------- خلفية الأيقونات العايمة + مدار الشاشة الرئيسية ---------- */
function buildBackgroundIcons() {
    const box = $("bg-icons");
    const keys = Object.keys(ICONS);
    for (let i = 0; i < 16; i++) {
        const el = document.createElement("div");
        el.className = "bg-icon";
        el.innerHTML = ICONS[keys[(i * 7) % keys.length]];
        const size = 34 + Math.random() * 40;
        el.style.width = el.style.height = size + "px";
        el.style.left = (i / 16) * 100 + Math.random() * 5 + "%";
        el.style.animationDuration = 22 + Math.random() * 26 + "s";
        el.style.animationDelay = -Math.random() * 40 + "s";
        box.appendChild(el);
    }
}
function buildOrbit() {
    const keys = ["CPU", "Chrome", "Python", "Wi-Fi", "Cybersecurity", "Keyboard", "Android"];
    const orbit = $("orbit");
    keys.forEach((k, i) => {
        const a = (Math.PI * 2 * i) / keys.length;
        const pos = document.createElement("div");
        pos.className = "orb";
        pos.style.left = 50 + Math.cos(a) * 46 + "%";
        pos.style.top = 50 + Math.sin(a) * 46 + "%";
        const inner = document.createElement("div");
        inner.className = "orb-inner";
        inner.innerHTML = ICONS[k];
        pos.appendChild(inner);
        orbit.appendChild(pos);
    });
}

/* =====================================================
   الشاشات
   ===================================================== */
function showScreen(id) {
    document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
    $(id).classList.add("active");
    sfx.whoosh();
    window.scrollTo({ top: 0 });
}

function goHome() {
    stopTimer(); runId++;
    renderHome();
    showScreen("home-screen");
    AudioFX.setMusicVolume(CONFIG.MUSIC_VOLUME);
    setMood("mascot-home", "wave", 2500);
    say("home-bubble", rand(["أهلاً بيك تاني! 👋", "جاهز؟ يلا بينا!", "عايز تكسب نجوم؟ ⭐"]));
}
function showLevels() {
    stopTimer(); runId++;
    renderLevels();
    showScreen("levels-screen");
    AudioFX.setMusicVolume(CONFIG.MUSIC_VOLUME);
}

function renderHome() {
    let stars = 0, total = 0, done = 0;
    for (let i = 0; i < TOTAL_LEVELS; i++) {
        const d = levelData(i);
        stars += d.stars; total += d.best; if (d.completed) done++;
    }
    $("stat-stars").textContent = stars;
    $("stat-total").textContent = total;
    $("stat-done").textContent = `${done}/${TOTAL_LEVELS}`;
    updateAudioButtons();
}

const starsText = n => "⭐".repeat(n) + "☆".repeat(3 - n);

function renderLevels() {
    const grid = $("levels-grid");
    grid.innerHTML = "";
    const ordinals = ["الأول", "الثاني", "الثالث", "الرابع", "الخامس"];

    for (let i = 0; i < TOTAL_LEVELS; i++) {
        const d = levelData(i);
        const unlocked = isUnlocked(i);

        const card = document.createElement("button");
        card.className = "level-card" + (unlocked ? "" : " locked") + (i === MIXED_ID ? " mixed" : "");
        card.style.animationDelay = i * 90 + "ms";
        card.disabled = !unlocked;

        const icon = document.createElement("span"); icon.className = "lv-icon"; icon.textContent = unlocked ? LEVEL_ICONS[i] : "🔒";
        const title = document.createElement("h3"); title.textContent = LEVEL_NAMES[i];
        const sub = document.createElement("p"); sub.textContent = `المستوى ${ordinals[i]}`;
        const meta = document.createElement("small"); meta.className = "level-meta";
        meta.textContent = unlocked
            ? (d.completed || d.best ? `${starsText(d.stars)} • أفضل نتيجة: ${d.best}` : "لم تلعبه بعد")
            : `اجمع ${CONFIG.UNLOCK_PERCENT}% في المستوى السابق`;
        card.append(icon, title, sub, meta);

        // ميل ثلاثي الأبعاد مع الماوس
        card.addEventListener("pointermove", e => {
            if (reduceMotion || card.disabled || e.pointerType === "touch") return;
            const r = card.getBoundingClientRect();
            const x = (e.clientX - r.left) / r.width - 0.5;
            const y = (e.clientY - r.top) / r.height - 0.5;
            card.style.transform = `perspective(600px) rotateY(${x * 14}deg) rotateX(${-y * 14}deg) translateY(-4px)`;
        });
        card.addEventListener("pointerleave", () => { card.style.transform = ""; });
        card.addEventListener("click", () => { sfx.click(); startGame(i); });
        grid.appendChild(card);
    }
}

/* =====================================================
   حالة اللعبة
   ===================================================== */
let currentLevel = 0, currentIndex = 0, score = 0, streak = 0, bestStreak = 0;
let hintsUsed = 0, answered = false, ready = false, runId = 0;
let questions = [], results = [];
let timerId = null, timeLeft = CONFIG.TIME_PER_QUESTION;
let lifelines = { fifty: true, skip: true };

function pickQuestions(levelId) {
    if (levelId === MIXED_ID) return shuffle(levels.flatMap(l => l.questions)).slice(0, CONFIG.MIXED_ROUND_SIZE);
    return shuffle(levels[levelId].questions).slice(0, CONFIG.ROUND_SIZE);
}

async function countdown(myRun) {
    const box = $("countdown"), num = $("count-num");
    box.classList.add("show");
    const seq = reduceMotion ? ["3", "2", "1", "انطلق!"] : ["3", "2", "1", "انطلق!"];
    for (let i = 0; i < seq.length; i++) {
        if (myRun !== runId) { box.classList.remove("show"); return false; }
        num.textContent = seq[i];
        num.classList.remove("pulse"); void num.offsetWidth; num.classList.add("pulse");
        i < 3 ? sfx.beep() : sfx.go();
        await sleep(reduceMotion ? 350 : 700);
    }
    box.classList.remove("show");
    return myRun === runId;
}

async function startGame(levelId) {
    const myRun = ++runId;
    currentLevel = levelId; currentIndex = 0;
    score = 0; streak = 0; bestStreak = 0; results = [];
    lifelines = { fifty: true, skip: true };

    questions = pickQuestions(levelId).map(q => ({ ...q, correctText: q.answers[0], shuffled: shuffle(q.answers) }));

    $("score").textContent = 0;
    updateStreakUI();
    $("answers-container").innerHTML = "";
    $("q-img").innerHTML = ""; $("question-text").textContent = "";
    showScreen("game-screen");
    AudioFX.setMusicVolume(CONFIG.MUSIC_VOLUME * 0.6);
    AudioFX.startMusic();
    setMood("mascot-game", "idle");

    if (!(await countdown(myRun))) return;
    loadQuestion();
}

/* ---------- المؤقت ---------- */
function stopTimer() {
    if (timerId) { clearInterval(timerId); timerId = null; }
    $("game-container").classList.remove("danger");
    AudioFX.setTempo(1);
}
function startTimer() {
    stopTimer();
    timeLeft = CONFIG.TIME_PER_QUESTION;
    renderTimer();
    let lastWhole = Math.ceil(timeLeft);
    timerId = setInterval(() => {
        timeLeft = Math.max(0, timeLeft - 0.1);
        renderTimer();
        const whole = Math.ceil(timeLeft);
        if (whole !== lastWhole && whole <= 5 && whole > 0) { sfx.tick(); }
        if (whole <= 5 && whole > 0) {
            $("game-container").classList.add("danger");
            AudioFX.setTempo(1.35);
            if (whole !== lastWhole) setMood("mascot-game", "worry");
        }
        lastWhole = whole;
        if (timeLeft <= 0) onTimeout();
    }, 100);
}
function renderTimer() {
    const fill = $("timer-fill");
    fill.style.width = (timeLeft / CONFIG.TIME_PER_QUESTION) * 100 + "%";
    fill.classList.toggle("danger", timeLeft <= 5);
    $("timer-text").textContent = Math.ceil(timeLeft);
}
function onTimeout() {
    if (answered) return;
    stopTimer();
    answered = true; ready = false;
    results.push({ q: questions[currentIndex], status: "timeout" });
    streak = 0; updateStreakUI();
    revealCorrect();
    revealImage(false);
    setFeedback("⏰ انتهى الوقت! الإجابة هي: " + questions[currentIndex].correctText, "error");
    sfx.wrong(); flash("bad");
    setMood("mascot-game", "sad"); say("bubble", rand(SAY.timeout));
    finishQuestion();
}

/* ---------- عرض السؤال ---------- */
function setImage(q) {
    const img = $("q-img");
    img.innerHTML = ICONS[q.correctText] || `<span class="no-icon">❓</span>`;
    img.className = "q-img silhouette";
    img.style.setProperty("--blur", CONFIG.HINT_BLUR[0] + "px");
    $("q-visual").className = "q-visual enter";
    $("q-mark").classList.remove("gone");
}
function revealImage(ok) {
    const img = $("q-img");
    img.classList.remove("silhouette");
    void img.offsetWidth;
    img.classList.add("revealed");
    $("q-visual").classList.add(ok ? "ok" : "bad");
    $("q-mark").classList.add("gone");
    sfx.reveal();
}

function loadQuestion() {
    answered = false; ready = true; hintsUsed = 0;
    const q = questions[currentIndex];

    $("question-number").textContent = `السؤال ${currentIndex + 1}`;
    $("progress-text").textContent = `${currentIndex + 1} / ${questions.length}`;
    $("progress-fill").style.width = `${((currentIndex + 1) / questions.length) * 100}%`;
    $("question-text").textContent = q.question;
    $("hint-text").textContent = "اضغط على زر التلميح لو احتجت مساعدة.";
    setFeedback("", ""); $("info-text").textContent = "";
    if (window.speechSynthesis) speechSynthesis.cancel();

    setImage(q);

    const qb = document.querySelector(".question-box");
    qb.classList.remove("enter"); void qb.offsetWidth; qb.classList.add("enter");

    const nextBtn = $("next-btn");
    nextBtn.classList.add("hidden");
    nextBtn.textContent = currentIndex === questions.length - 1 ? "عرض النتيجة 🏆" : "السؤال التالي ➜";

    const hintBtn = $("hint-btn");
    hintBtn.disabled = false; hintBtn.textContent = "كشف تلميح 🔍";
    $("fifty-btn").disabled = !lifelines.fifty;
    $("skip-btn").disabled = !lifelines.skip;

    const box = $("answers-container");
    box.innerHTML = "";
    q.shuffled.forEach((answer, i) => {
        const btn = document.createElement("button");
        btn.className = "answer-btn";
        btn.dataset.answer = answer;
        btn.style.animationDelay = i * 80 + "ms";
        const num = document.createElement("span"); num.className = "answer-num"; num.textContent = i + 1;
        const label = document.createElement("span"); label.className = "answer-label"; label.textContent = answer; label.dir = "ltr";
        btn.append(num, label);
        btn.addEventListener("click", () => checkAnswer(btn));
        box.appendChild(btn);
    });

    setMood("mascot-game", "think");
    if (Math.random() < 0.6) say("bubble", rand(SAY.think), 2200);
    sfx.whoosh();
    startTimer();
}

function setFeedback(text, kind) { const f = $("feedback"); f.textContent = text; f.className = kind || ""; }
const answerButtons = () => [...document.querySelectorAll(".answer-btn")];

function revealCorrect() {
    const q = questions[currentIndex];
    answerButtons().forEach(b => {
        b.disabled = true;
        if (b.dataset.answer === q.correctText) b.classList.add("correct");
    });
}

/* ---------- التلميحات ووسائل المساعدة ---------- */
function showHint() {
    if (answered) return;
    const q = questions[currentIndex];
    if (hintsUsed < q.hints.length) {
        $("hint-text").textContent = "💡 " + q.hints[hintsUsed];
        hintsUsed++;
        $("q-img").style.setProperty("--blur", (CONFIG.HINT_BLUR[Math.min(hintsUsed, CONFIG.HINT_BLUR.length - 1)]) + "px");
        const hb = document.querySelector(".hint-box");
        hb.classList.remove("flash"); void hb.offsetWidth; hb.classList.add("flash");
        sfx.hint(); say("bubble", rand(SAY.hint), 1800);
    }
    if (hintsUsed >= q.hints.length) {
        const btn = $("hint-btn"); btn.disabled = true; btn.textContent = "انتهت التلميحات";
    }
}
function useFifty() {
    if (answered || !lifelines.fifty) return;
    lifelines.fifty = false; $("fifty-btn").disabled = true; sfx.skip();
    const q = questions[currentIndex];
    shuffle(answerButtons().filter(b => b.dataset.answer !== q.correctText)).slice(0, 2).forEach(b => {
        b.disabled = true; b.classList.add("eliminated");
    });
}
function useSkip() {
    if (answered || !lifelines.skip) return;
    lifelines.skip = false;
    stopTimer(); answered = true; ready = false; sfx.skip();
    results.push({ q: questions[currentIndex], status: "skipped" });
    revealCorrect(); revealImage(true);
    setFeedback("⏭️ تم تخطي السؤال. الإجابة كانت: " + questions[currentIndex].correctText, "neutral");
    say("bubble", rand(SAY.skip), 1800);
    finishQuestion();
}

/* ---------- المؤثرات البصرية ---------- */
function burst(x, y, color, n = 18) {
    if (reduceMotion) return;
    const layer = $("fx-layer");
    for (let i = 0; i < n; i++) {
        const p = document.createElement("i");
        p.className = "spark";
        const ang = (Math.PI * 2 * i) / n + Math.random() * 0.4;
        const dist = 50 + Math.random() * 80;
        p.style.left = x + "px"; p.style.top = y + "px"; p.style.background = color;
        p.style.setProperty("--dx", Math.cos(ang) * dist + "px");
        p.style.setProperty("--dy", Math.sin(ang) * dist + "px");
        layer.appendChild(p);
        setTimeout(() => p.remove(), 800);
    }
}
function flash(kind) {
    const f = $("flash"); f.className = ""; void f.offsetWidth; f.className = kind;
}
function shakeContainer() {
    const c = $("game-container");
    c.classList.remove("shake"); void c.offsetWidth; c.classList.add("shake");
}
function floatPoints(text, good) {
    const el = $("float-pts");
    el.textContent = text; el.className = "float-pts " + (good ? "good" : "bad");
    void el.offsetWidth; el.classList.add("go");
}
function animateNumber(el, from, to, dur = 500) {
    if (reduceMotion || from === to) { el.textContent = to; return; }
    const t0 = performance.now();
    (function step(t) {
        const p = Math.min(1, (t - t0) / dur);
        el.textContent = Math.round(from + (to - from) * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(step);
    })(t0);
    const box = el.parentElement; box.classList.remove("bump"); void box.offsetWidth; box.classList.add("bump");
}

/* ---------- حساب النقاط وفحص الإجابة ---------- */
function calcPoints() {
    const base = Math.max(2, CONFIG.BASE_POINTS - hintsUsed * CONFIG.HINT_COST);
    const timeBonus = Math.ceil((timeLeft / CONFIG.TIME_PER_QUESTION) * CONFIG.MAX_TIME_BONUS);
    const streakBonus = Math.min(CONFIG.MAX_STREAK_BONUS, Math.max(0, streak - 1) * CONFIG.STREAK_BONUS);
    return { base, timeBonus, streakBonus, total: base + timeBonus + streakBonus };
}

function checkAnswer(btn) {
    if (answered) return;
    answered = true; ready = false;
    stopTimer();

    const q = questions[currentIndex];
    const ok = btn.dataset.answer === q.correctText;
    const r = btn.getBoundingClientRect();
    answerButtons().forEach(b => b.disabled = true);

    const prev = score;
    if (ok) {
        streak++; bestStreak = Math.max(bestStreak, streak);
        const p = calcPoints();
        score += p.total;
        btn.classList.add("correct");
        burst(r.left + r.width / 2, r.top + r.height / 2, "#5BBF8E");
        flash("good");
        sfx.correct(streak);
        let msg = `🎉 إجابة صحيحة! +${p.total} نقطة`;
        const ex = [];
        if (p.timeBonus > 0) ex.push(`⚡ سرعة +${p.timeBonus}`);
        if (p.streakBonus > 0) ex.push(`🔥 سلسلة +${p.streakBonus}`);
        if (ex.length) msg += ` (${ex.join(" • ")})`;
        setFeedback(msg, "success");
        floatPoints("+" + p.total, true);
        results.push({ q, status: "correct" });
        revealImage(true);
        setMood("mascot-game", "happy", 2200);
        say("bubble", SAY.streak[streak] || rand(SAY.correct));
    } else {
        streak = 0;
        btn.classList.add("wrong");
        revealCorrect();
        burst(r.left + r.width / 2, r.top + r.height / 2, "#FF6B6B", 10);
        flash("bad"); shakeContainer(); sfx.wrong();
        setFeedback("❌ إجابة غير صحيحة! الإجابة هي: " + q.correctText, "error");
        results.push({ q, status: "wrong" });
        revealImage(false);
        setMood("mascot-game", "sad", 2200);
        say("bubble", rand(SAY.wrong));
    }

    animateNumber($("score"), prev, score);
    updateStreakUI();
    finishQuestion();
}

function finishQuestion() {
    $("hint-btn").disabled = true;
    $("fifty-btn").disabled = true;
    $("skip-btn").disabled = true;
    $("info-text").textContent = "📘 " + questions[currentIndex].info;
    const nb = $("next-btn");
    nb.classList.remove("hidden");
    nb.focus({ preventScroll: true });
}

function updateStreakUI() {
    const box = $("streak-box");
    $("streak").textContent = streak;
    const show = streak >= 2;
    box.classList.toggle("hidden", !show);
    if (show) { box.classList.remove("pop"); void box.offsetWidth; box.classList.add("pop"); }
}

function nextQuestion() {
    if (!answered) return;
    currentIndex++;
    if (currentIndex < questions.length) loadQuestion();
    else showResult();
}

/* =====================================================
   النتيجة
   ===================================================== */
function starsFor(acc) {
    if (acc >= 90) return 3;
    if (acc >= 75) return 2;
    if (acc >= CONFIG.UNLOCK_PERCENT) return 1;
    return 0;
}

async function showResult() {
    stopTimer();
    if (window.speechSynthesis) speechSynthesis.cancel();
    const total = questions.length;
    const correct = results.filter(r => r.status === "correct").length;
    const acc = Math.round((correct / total) * 100);
    const stars = starsFor(acc);
    const passed = acc >= CONFIG.UNLOCK_PERCENT;

    const old = levelData(currentLevel);
    const isNewBest = score > old.best && old.best > 0;
    progress.levels[currentLevel] = {
        best: Math.max(old.best, score),
        stars: Math.max(old.stars, stars),
        completed: old.completed || passed
    };
    saveProgress();

    $("result-title").textContent = acc >= 90 ? "أسطورة! 🏆" : passed ? "عاش يا بطل!" : "حاول تاني!";
    $("final-score").textContent = 0;
    $("new-best").classList.toggle("hidden", !isNewBest);
    $("res-correct").textContent = `${correct} / ${total}`;
    $("res-acc").textContent = acc + "%";
    $("res-streak").textContent = bestStreak;

    let message;
    if (acc >= 90) message = "🌟 عبقري! أنت خبير في عالم الكمبيوتر والبرمجة!";
    else if (acc >= 75) message = "👏 ممتاز! معلوماتك جيدة جدًا، استمر في التعلم!";
    else if (passed) message = "💪 بداية جيدة! حاول مرة أخرى للحصول على نجوم أكثر.";
    else message = "🚀 لا تستسلم! راجع الأسئلة بالأسفل وحاول مجددًا.";

    const hasNext = currentLevel < TOTAL_LEVELS - 1;
    if (passed && hasNext && !CONFIG.UNLOCK_ALL && !levelData(currentLevel + 1).best)
        message += `\n🔓 تم فتح: ${LEVEL_NAMES[currentLevel + 1]}`;
    $("result-message").textContent = `${LEVEL_NAMES[currentLevel]} — ${message}`;
    $("next-level-btn").classList.toggle("hidden", !(hasNext && isUnlocked(currentLevel + 1)));

    renderReview();
    showScreen("result-screen");
    AudioFX.setMusicVolume(CONFIG.MUSIC_VOLUME);

    setMood("mascot-result", passed ? "cheer" : "sad");
    say("result-bubble", passed ? rand(["مبروك! 🎉", "كنت هتبقى مدرّس! 🎓", "فخور بيك! 🤖"]) : rand(["مفيش مشكلة، نجرب تاني 💪", "المرة الجاية أحسن!"]), 0);

    // النجوم واحدة واحدة
    const box = $("result-stars");
    box.innerHTML = "";
    for (let i = 0; i < 3; i++) {
        const s = document.createElement("span");
        s.className = "star" + (i < stars ? " on" : "");
        s.textContent = i < stars ? "⭐" : "☆";
        s.style.animationDelay = (reduceMotion ? 0 : 400 + i * 350) + "ms";
        box.appendChild(s);
        if (i < stars) setTimeout(() => sfx.star(i), reduceMotion ? 0 : 400 + i * 350);
    }

    // عدّاد النقاط
    const target = score;
    const el = $("final-score");
    if (reduceMotion || target === 0) el.textContent = target;
    else {
        const t0 = performance.now(), dur = 1000;
        let lastTick = 0;
        (function step(t) {
            const p = Math.min(1, (t - t0) / dur);
            const v = Math.round(target * (1 - Math.pow(1 - p, 3)));
            el.textContent = v;
            if (v !== lastTick && v % 3 === 0) { sfx.coin(); lastTick = v; }
            if (p < 1) requestAnimationFrame(step);
        })(t0);
    }

    if (stars >= 2) { sfx.win(); launchConfetti(); }
    else if (passed) sfx.correct(1);
    else sfx.lose();
}

function renderReview() {
    const missed = results.filter(r => r.status !== "correct");
    const box = $("review"), list = $("review-list");
    list.innerHTML = "";
    box.classList.toggle("hidden", missed.length === 0);
    const labels = { wrong: "❌ إجابة خاطئة", timeout: "⏰ انتهى الوقت", skipped: "⏭️ تم التخطي" };

    missed.forEach((r, i) => {
        const item = document.createElement("div");
        item.className = "review-item";
        item.style.animationDelay = i * 80 + "ms";

        const pic = document.createElement("div");
        pic.className = "review-pic";
        pic.innerHTML = ICONS[r.q.correctText] || "";

        const body = document.createElement("div");
        const tag = document.createElement("span"); tag.className = "review-tag"; tag.textContent = labels[r.status];
        const q = document.createElement("p"); q.className = "review-q"; q.textContent = r.q.question;
        const a = document.createElement("p"); a.className = "review-a"; a.textContent = "✅ " + r.q.correctText;
        const info = document.createElement("p"); info.className = "review-info"; info.textContent = r.q.info;
        body.append(tag, q, a, info);

        item.append(pic, body);
        list.appendChild(item);
    });
}

function launchConfetti() {
    if (reduceMotion) return;
    const layer = $("fx-layer");
    const colors = ["#4FC3F7", "#E3F2FD", "#5BBF8E", "#FFD166", "#FF6B6B", "#B388FF"];
    for (let i = 0; i < 90; i++) {
        const p = document.createElement("i");
        p.className = "confetti";
        p.style.left = Math.random() * 100 + "vw";
        p.style.background = colors[i % colors.length];
        p.style.animationDuration = 2 + Math.random() * 2 + "s";
        p.style.animationDelay = Math.random() * 0.8 + "s";
        if (i % 3 === 0) p.style.borderRadius = "50%";
        layer.appendChild(p);
        setTimeout(() => p.remove(), 5500);
    }
}

/* ---------- قراءة السؤال بصوت عالٍ ---------- */
function speak(text) {
    if (!window.speechSynthesis) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const v = speechSynthesis.getVoices().find(x => /^ar/i.test(x.lang));
    if (v) { u.voice = v; u.lang = v.lang; } else u.lang = "ar-EG";
    u.rate = 0.95;
    speechSynthesis.speak(u);
}

/* =====================================================
   الأحداث
   ===================================================== */
$("start-btn").addEventListener("click", () => { sfx.click(); showLevels(); });
$("levels-back").addEventListener("click", () => { sfx.click(); goHome(); });
$("exit-btn").addEventListener("click", () => { if (window.speechSynthesis) speechSynthesis.cancel(); showLevels(); });
$("hint-btn").addEventListener("click", showHint);
$("fifty-btn").addEventListener("click", useFifty);
$("skip-btn").addEventListener("click", useSkip);
$("next-btn").addEventListener("click", () => { sfx.click(); nextQuestion(); });
$("retry-btn").addEventListener("click", () => { sfx.click(); startGame(currentLevel); });
$("next-level-btn").addEventListener("click", () => { sfx.click(); startGame(currentLevel + 1); });
$("result-levels").addEventListener("click", () => { sfx.click(); showLevels(); });
$("result-home").addEventListener("click", () => { sfx.click(); goHome(); });
$("tts-btn").addEventListener("click", () => { if (questions[currentIndex]) speak(questions[currentIndex].question); });
if (!window.speechSynthesis) $("tts-btn").classList.add("hidden");

$("music-btn").addEventListener("click", () => {
    progress.music = !progress.music; saveProgress(); updateAudioButtons();
    progress.music ? AudioFX.startMusic() : AudioFX.stopMusic();
    sfx.click();
});
$("sfx-btn").addEventListener("click", () => {
    progress.sfx = !progress.sfx; saveProgress(); updateAudioButtons();
    sfx.click();
});

$("reset-btn").addEventListener("click", () => {
    if (confirm("متأكد إنك عايز تمسح كل التقدم والنجوم؟")) {
        progress = { levels: {}, sfx: progress.sfx, music: progress.music };
        saveProgress(); renderHome();
    }
});

// الموسيقى لازم تبدأ بعد أول لمسة (سياسة المتصفحات)
document.addEventListener("pointerdown", () => { if (progress.music) AudioFX.startMusic(); AudioFX.resume(); }, { once: true });
document.addEventListener("visibilitychange", () => {
    if (document.hidden) { AudioFX.stopMusic(); AudioFX.suspend(); }
    else { AudioFX.resume(); if (progress.music) AudioFX.startMusic(); }
});

// تأثير الموجة (Ripple) على الأزرار
document.addEventListener("click", e => {
    const t = e.target.closest(".main-btn, .back-btn, .answer-btn, .life-btn, .hint-btn");
    if (!t || reduceMotion) return;
    const r = t.getBoundingClientRect();
    const d = Math.max(r.width, r.height);
    const s = document.createElement("span");
    s.className = "ripple";
    s.style.width = s.style.height = d + "px";
    s.style.left = e.clientX - r.left - d / 2 + "px";
    s.style.top = e.clientY - r.top - d / 2 + "px";
    t.appendChild(s);
    setTimeout(() => s.remove(), 600);
});

// اختصارات الكيبورد
document.addEventListener("keydown", e => {
    if (!$("game-screen").classList.contains("active")) return;
    if (["1", "2", "3", "4"].includes(e.key)) {
        const btn = answerButtons()[Number(e.key) - 1];
        if (btn && !btn.disabled) btn.click();
    } else if (e.key.toLowerCase() === "h" || e.key === "ح") {
        if (!$("hint-btn").disabled) showHint();
    } else if (e.key === "Enter" && answered) {
        e.preventDefault(); nextQuestion();
    }
});

/* ---------- تشغيل ---------- */
mountMascots();
buildBackgroundIcons();
buildOrbit();
renderHome();
setMood("mascot-home", "wave", 3000);
