// PulseCheck — Web App Logic (docs/app.js)
// Shared constants + utilities come from /shared.js loaded before this file.
// All chrome.* replaced with localStorage + fetch().

// ─── Deep Focus state ─────────────────────────────────────────────────────────
let focusActive = false;
let focusInterval = null;
const FOCUS_DURATION_MS = 20 * 60 * 1000; // 20 minutes

// ─── Storage helpers (wraps localStorage as a drop-in for chrome.storage) ────
const store = {
    get(keys, cb) {
        const result = {};
        keys.forEach(k => {
            const v = localStorage.getItem(k);
            try { result[k] = v !== null ? JSON.parse(v) : undefined; }
            catch { result[k] = v; }
        });
        cb(result);
    },
    set(obj) {
        Object.entries(obj).forEach(([k, v]) => localStorage.setItem(k, JSON.stringify(v)));
    },
    remove(keys) {
        (Array.isArray(keys) ? keys : [keys]).forEach(k => localStorage.removeItem(k));
    }
};

// ─── DOM refs ─────────────────────────────────────────────────────────────────
const phaseBtn = document.getElementById('phaseBtn');
const phaseBadge = document.getElementById('phaseBadge');
const greetingTime = document.getElementById('greetingTime');
const greetingName = document.getElementById('greetingName');
const clockEl = document.getElementById('clock');
const quoteSpinner = document.getElementById('quoteSpinner');
const quoteBlock = document.getElementById('quoteBlock');
const quoteText = document.getElementById('quoteText');
const quoteAuthor = document.getElementById('quoteAuthor');
const refreshBtn = document.getElementById('refreshBtn');
const breakBtn = document.getElementById('breakBtn');
const breakPanel = document.getElementById('breakPanel');
const breakContent = document.getElementById('breakContent');
const breakCloseBtn = document.getElementById('breakCloseBtn');
const intentionFocus = document.getElementById('intentionFocus');
const intentionWin = document.getElementById('intentionWin');
const intentionSaveBtn = document.getElementById('intentionSaveBtn');
const focusToast = document.getElementById('focusToast');
const focusTimer = document.getElementById('focusTimer');
const focusEndBtn = document.getElementById('focusEndBtn');
const settingsBtn = document.getElementById('settingsBtn');
const settingsOverlay = document.getElementById('settingsOverlay');
const settingsCloseBtn = document.getElementById('settingsCloseBtn');
const settingsSaveBtn = document.getElementById('settingsSaveBtn');
const userNameInput = document.getElementById('userName');

// ─── Live clock ───────────────────────────────────────────────────────────────
function updateClock() {
    const now = new Date();
    clockEl.textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}
updateClock();
setInterval(updateClock, 1000);

// ─── Phase theme ──────────────────────────────────────────────────────────────
function applyPhaseTheme(phase) {
    document.body.className = `phase-${phase}` + (focusActive ? ' focus-mode' : '');
    if (!focusActive) {
        phaseBtn.textContent = PHASE_LABELS[phase] || phase;
    }
    phaseBadge.textContent = PHASE_LABELS[phase] || phase;
    greetingTime.textContent = (PHASE_GREETINGS[phase] || { sub: 'Hello' }).sub;
}

// ─── Quote fetching ───────────────────────────────────────────────────────────
async function fetchQuote() {
    quoteSpinner.style.display = 'block';
    quoteBlock.style.display = 'none';

    let content = null;

    // Try ZenQuotes (has CORS headers for browser access)
    try {
        const res = await fetch('https://zenquotes.io/api/random', { signal: AbortSignal.timeout(4000) });
        const data = await res.json();
        if (data && data[0] && data[0].q) {
            content = { text: data[0].q, author: data[0].a === 'Unknown' ? null : data[0].a };
        }
    } catch (_) { }

    // Fallback: affirmations.dev
    if (!content) {
        try {
            const res = await fetch('https://www.affirmations.dev/', { signal: AbortSignal.timeout(3000) });
            const data = await res.json();
            if (data && data.affirmation) content = { text: data.affirmation, author: null };
        } catch (_) { }
    }

    // Final fallback: local curated list
    if (!content) content = getRandomFallbackQuote();

    quoteSpinner.style.display = 'none';
    quoteBlock.style.display = 'block';
    quoteText.textContent = `"${content.text}"`;
    quoteAuthor.textContent = content.author ? `— ${content.author}` : '';
}

// ─── User data ────────────────────────────────────────────────────────────────
function loadUserData() {
    store.get(['userName', 'intentionFocus', 'intentionWin', 'intentionDate'], (r) => {
        const name = r.userName || '';
        greetingName.textContent = name || 'there';
        userNameInput.value = name;

        const today = new Date().toDateString();
        if (r.intentionDate === today) {
            intentionFocus.value = r.intentionFocus || '';
            intentionWin.value = r.intentionWin || '';
        }
    });
}

// ─── Deep Focus ───────────────────────────────────────────────────────────────
function startCountdown(endTime) {
    clearInterval(focusInterval);
    function tick() {
        const rem = endTime - Date.now();
        if (rem <= 0) {
            focusTimer.textContent = '00:00';
            disableFocus();
            return;
        }
        focusTimer.textContent = formatTime(rem);
    }
    tick();
    focusInterval = setInterval(tick, 1000);
}

function enableFocus() {
    focusActive = true;
    const endTime = Date.now() + FOCUS_DURATION_MS;

    focusToast.style.display = 'flex';
    focusTimer.textContent = formatTime(FOCUS_DURATION_MS);
    startCountdown(endTime);

    phaseBtn.classList.add('focus-active');
    phaseBtn.textContent = '🔕 Silenced';
    phaseBtn.title = 'Click to end focus';

    document.body.classList.add('focus-mode');
    store.set({ focusModeOn: true, focusEndTime: endTime });

    // Request browser notification permission, then silence them
    if ('Notification' in window && Notification.permission === 'granted') {
        // Nothing to clear client-side, but we visually confirm to user
    }
}

function disableFocus() {
    focusActive = false;
    clearInterval(focusInterval);
    focusInterval = null;

    focusToast.style.display = 'none';
    focusTimer.textContent = formatTime(FOCUS_DURATION_MS);

    phaseBtn.classList.remove('focus-active');
    phaseBtn.textContent = PHASE_LABELS[getCurrentPhase()];
    phaseBtn.title = 'Click to start Deep Focus';

    document.body.classList.remove('focus-mode');
    store.set({ focusModeOn: false, focusEndTime: null });
}

function checkFocusOnOpen() {
    store.get(['focusModeOn', 'focusEndTime'], (r) => {
        if (r.focusModeOn && r.focusEndTime && r.focusEndTime > Date.now()) {
            focusActive = true;
            focusToast.style.display = 'flex';
            phaseBtn.classList.add('focus-active');
            phaseBtn.textContent = '🔕 Silenced';
            phaseBtn.title = 'Click to end focus';
            document.body.classList.add('focus-mode');
            startCountdown(r.focusEndTime);
        } else if (r.focusModeOn) {
            store.set({ focusModeOn: false, focusEndTime: null });
        }
    });
}

// ─── Break exercises ──────────────────────────────────────────────────────────
function showBreak() {
    const ex = getRandomExercise();
    let html = `<h3>${ex.title}</h3>`;
    ex.steps.forEach((s, i) => { html += `<p>${i + 1}. ${s}</p>`; });
    breakContent.innerHTML = html;
    breakPanel.style.display = 'block';
    breakPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// ─── Event listeners ──────────────────────────────────────────────────────────
phaseBtn.addEventListener('click', () => focusActive ? disableFocus() : enableFocus());
focusEndBtn.addEventListener('click', disableFocus);

refreshBtn.addEventListener('click', () => {
    refreshBtn.style.transform = 'rotate(360deg)';
    refreshBtn.style.transition = 'transform 0.5s ease';
    fetchQuote();
    setTimeout(() => { refreshBtn.style.transform = ''; refreshBtn.style.transition = ''; }, 600);
});

breakBtn.addEventListener('click', showBreak);
breakCloseBtn.addEventListener('click', () => { breakPanel.style.display = 'none'; });

intentionSaveBtn.addEventListener('click', () => {
    store.set({
        intentionFocus: intentionFocus.value,
        intentionWin: intentionWin.value,
        intentionDate: new Date().toDateString()
    });
    intentionSaveBtn.textContent = '✓ Saved';
    intentionSaveBtn.classList.add('saved');
    setTimeout(() => {
        intentionSaveBtn.textContent = 'Save';
        intentionSaveBtn.classList.remove('saved');
    }, 2000);
});

settingsBtn.addEventListener('click', () => { settingsOverlay.style.display = 'flex'; });
settingsCloseBtn.addEventListener('click', () => { settingsOverlay.style.display = 'none'; });
settingsOverlay.addEventListener('click', (e) => { if (e.target === settingsOverlay) settingsOverlay.style.display = 'none'; });

settingsSaveBtn.addEventListener('click', () => {
    const name = userNameInput.value.trim();
    store.set({ userName: name });
    greetingName.textContent = name || 'there';
    settingsOverlay.style.display = 'none';
});

// ─── Init ─────────────────────────────────────────────────────────────────────
const phase = getCurrentPhase();
applyPhaseTheme(phase);
loadUserData();
fetchQuote();
checkFocusOnOpen();
