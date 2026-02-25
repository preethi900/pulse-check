// PulseCheck — Popup Script
// Shared constants + utilities (PHASE_LABELS, PHASE_GREETINGS, RESET_EXERCISES,
// getCurrentPhase, formatTime, getRandomExercise, getRandomFallbackQuote)
// are provided by shared.js, loaded before this file in popup.html.

// ─── Deep Focus state — declared FIRST to avoid TDZ issues ───────────────────
let focusActive = false;
let focusInterval = null;
const FOCUS_DURATION_MS = 20 * 60 * 1000; // 20 minutes

// ─── DOM refs ────────────────────────────────────────────────────────────────
const phaseBadge = document.getElementById('phaseBadge');
const greetingTime = document.getElementById('greetingTime');
const greetingName = document.getElementById('greetingName');
const loadingState = document.getElementById('loadingState');
const quoteContent = document.getElementById('quoteContent');
const quoteText = document.getElementById('quoteText');
const quoteAuthor = document.getElementById('quoteAuthor');
const stuckBtn = document.getElementById('stuckBtn');
const resetPanel = document.getElementById('resetPanel');
const resetContent = document.getElementById('resetContent');
const closeResetBtn = document.getElementById('closeResetBtn');
const intentionFocus = document.getElementById('intentionFocus');
const intentionWin = document.getElementById('intentionWin');
const intentionSaveBtn = document.getElementById('intentionSaveBtn');
const focusPanel = document.getElementById('focusPanel');
const focusTimer = document.getElementById('focusTimer');
const focusEndBtn = document.getElementById('focusEndBtn');
const refreshBtn = document.getElementById('refreshBtn');
const settingsBtn = document.getElementById('settingsBtn');
const settingsPanel = document.getElementById('settingsPanel');
const userNameInput = document.getElementById('userName');
const saveSettingsBtn = document.getElementById('saveSettingsBtn');

// ─── Phase theme ─────────────────────────────────────────────────────────────
function applyPhaseTheme(phase) {
    document.body.className = `phase-${phase}`;
    if (!focusActive) {
        phaseBadge.textContent = PHASE_LABELS[phase] || phase;
    }
    const g = PHASE_GREETINGS[phase] || { sub: 'Hello' };
    greetingTime.textContent = g.sub;
}

function getCurrentPhase() {
    const h = new Date().getHours();
    if (h >= 6 && h < 10) return 'morning';
    if (h >= 10 && h < 17) return 'focus';
    if (h >= 17 && h < 22) return 'wind_down';
    return 'night';
}

// ─── Quote display ────────────────────────────────────────────────────────────
function displayQuote(content) {
    loadingState.style.display = 'none';
    quoteContent.style.display = 'block';
    quoteText.textContent = `"${content.text}"`;
    quoteAuthor.textContent = content.author ? `— ${content.author}` : '';
}

function fetchContent() {
    loadingState.style.display = 'flex';
    quoteContent.style.display = 'none';

    chrome.runtime.sendMessage({ action: 'getContent', fresh: true }, (response) => {
        if (chrome.runtime.lastError) {
            quoteText.textContent = '"Take a breath. You\'re doing better than you think."';
            quoteAuthor.textContent = '— PulseCheck';
            loadingState.style.display = 'none';
            quoteContent.style.display = 'block';
            return;
        }
        if (response && response.content) {
            applyPhaseTheme(response.phase);
            displayQuote(response.content);
        }
    });
}

// ─── User data ────────────────────────────────────────────────────────────────
function loadUserData() {
    chrome.storage.sync.get(['userName', 'intentionFocus', 'intentionWin', 'intentionDate'], (result) => {
        greetingName.textContent = result.userName || 'there';
        userNameInput.value = result.userName || '';

        const today = new Date().toDateString();
        if (result.intentionDate === today) {
            intentionFocus.value = result.intentionFocus || '';
            intentionWin.value = result.intentionWin || '';
        }
    });
}

// ─── Deep Focus ───────────────────────────────────────────────────────────────
function formatTime(ms) {
    const totalSec = Math.max(0, Math.ceil(ms / 1000));
    const m = Math.floor(totalSec / 60).toString().padStart(2, '0');
    const s = (totalSec % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
}

function startCountdown(endTime) {
    clearInterval(focusInterval);
    function tick() {
        const remaining = endTime - Date.now();
        if (remaining <= 0) {
            focusTimer.textContent = '00:00';
            disableFocus();
            return;
        }
        focusTimer.textContent = formatTime(remaining);
    }
    tick();
    focusInterval = setInterval(tick, 1000);
}

function enableFocus() {
    focusActive = true;
    const endTime = Date.now() + FOCUS_DURATION_MS;

    // 1. Show the silenced banner immediately
    focusPanel.style.display = 'flex';
    focusTimer.textContent = formatTime(FOCUS_DURATION_MS);
    startCountdown(endTime);

    // 2. Badge becomes a solid "silenced" indicator
    phaseBadge.classList.add('focus-active');
    phaseBadge.textContent = '🔕 Silenced';
    phaseBadge.title = 'Click to turn off';

    // 3. Whole popup enters focus-mode visual state
    document.body.classList.add('focus-mode');

    // 4. Clear any existing Chrome notifications from this extension
    if (chrome.notifications) {
        chrome.notifications.getAll((notifs) => {
            Object.keys(notifs).forEach(id => chrome.notifications.clear(id));
        });
    }

    // 5. Show badge on toolbar icon
    chrome.runtime.sendMessage({ action: 'setFocusBadge', active: true });

    // 6. Persist end time so timer survives popup close/reopen
    chrome.storage.local.set({ focusModeOn: true, focusEndTime: endTime });
}

function disableFocus() {
    focusActive = false;
    clearInterval(focusInterval);
    focusInterval = null;

    // Hide the banner
    focusPanel.style.display = 'none';
    focusTimer.textContent = formatTime(FOCUS_DURATION_MS); // reset display

    // Restore badge
    phaseBadge.classList.remove('focus-active');
    phaseBadge.textContent = PHASE_LABELS[getCurrentPhase()];
    phaseBadge.title = 'Click to silence notifications';

    // Restore popup visual
    document.body.classList.remove('focus-mode');

    // Clear toolbar badge
    chrome.runtime.sendMessage({ action: 'setFocusBadge', active: false });
    chrome.storage.local.set({ focusModeOn: false, focusEndTime: null });
}

// Toggle on badge click
phaseBadge.addEventListener('click', () => {
    if (focusActive) {
        disableFocus();
    } else {
        enableFocus();
    }
});

// "Turn off" button inside the banner
focusEndBtn.addEventListener('click', disableFocus);

// Restore state if focus was active in a previous session
function checkFocusOnOpen() {
    chrome.storage.local.get(['focusModeOn', 'focusEndTime'], (result) => {
        if (result.focusModeOn && result.focusEndTime && result.focusEndTime > Date.now()) {
            // Session still has time left — restore it
            focusActive = true;
            focusPanel.style.display = 'flex';
            phaseBadge.classList.add('focus-active');
            phaseBadge.textContent = '🔕 Silenced';
            phaseBadge.title = 'Click to turn off';
            document.body.classList.add('focus-mode');
            startCountdown(result.focusEndTime);
        } else if (result.focusModeOn) {
            // Time already expired — clean up
            chrome.storage.local.set({ focusModeOn: false, focusEndTime: null });
        }
    });
}

// ─── Other event listeners ────────────────────────────────────────────────────
function getRandomExercise() {
    return RESET_EXERCISES[Math.floor(Math.random() * RESET_EXERCISES.length)];
}

stuckBtn.addEventListener('click', () => {
    const ex = getRandomExercise();
    let html = `<h3>${ex.title}</h3>`;
    ex.steps.forEach((step, i) => { html += `<p>${i + 1}. ${step}</p>`; });
    resetContent.innerHTML = html;
    resetPanel.style.display = 'block';
    stuckBtn.style.display = 'none';
});

closeResetBtn.addEventListener('click', () => {
    resetPanel.style.display = 'none';
    stuckBtn.style.display = 'flex';
});

refreshBtn.addEventListener('click', () => {
    refreshBtn.style.transform = 'rotate(360deg)';
    refreshBtn.style.transition = 'transform 0.5s ease';
    chrome.runtime.sendMessage({ action: 'forceRefresh' }, (response) => {
        if (response && response.content) {
            applyPhaseTheme(response.phase);
            displayQuote(response.content);
        }
        setTimeout(() => {
            refreshBtn.style.transform = '';
            refreshBtn.style.transition = '';
        }, 600);
    });
});

settingsBtn.addEventListener('click', () => {
    settingsPanel.style.display = settingsPanel.style.display === 'none' ? 'block' : 'none';
});

saveSettingsBtn.addEventListener('click', () => {
    const name = userNameInput.value.trim();
    chrome.storage.sync.set({ userName: name }, () => {
        greetingName.textContent = name || 'there';
        settingsPanel.style.display = 'none';
    });
});

intentionSaveBtn.addEventListener('click', () => {
    const today = new Date().toDateString();
    chrome.storage.sync.set({
        intentionFocus: intentionFocus.value,
        intentionWin: intentionWin.value,
        intentionDate: today
    }, () => {
        intentionSaveBtn.textContent = '✓ Saved';
        intentionSaveBtn.classList.add('saved');
        setTimeout(() => {
            intentionSaveBtn.textContent = 'Save';
            intentionSaveBtn.classList.remove('saved');
        }, 2000);
    });
});

// ─── Init ─────────────────────────────────────────────────────────────────────
applyPhaseTheme(getCurrentPhase());
loadUserData();
fetchContent();
checkFocusOnOpen();
