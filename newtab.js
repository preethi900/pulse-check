// PulseCheck — New Tab Page Script

const PHASE_LABELS = {
    morning: '🌅 Morning Momentum',
    focus: '🎯 Deep Focus Mode',
    wind_down: '🌙 Wind-Down Time',
    night: '✨ Night Calm'
};

const PHASE_GREETINGS = {
    morning: 'Good morning,',
    focus: 'Stay focused,',
    wind_down: 'Winding down,',
    night: 'Good night,'
};

const RESET_EXERCISES = [
    {
        title: '🫧 Box Breathing (1 min)',
        steps: [
            '<strong>Breathe IN</strong> for 4 slow counts...',
            '<strong>Hold</strong> for 4 counts...',
            '<strong>Breathe OUT</strong> for 4 counts...',
            '<strong>Hold empty</strong> for 4 counts...',
            'Repeat 3–4 times. You\'re recalibrating. 🌿'
        ]
    },
    {
        title: '🔍 5-4-3-2-1 Grounding',
        steps: [
            'Name <strong>5 things</strong> you can see right now.',
            'Name <strong>4 things</strong> you can physically touch.',
            'Name <strong>3 things</strong> you can hear.',
            'Name <strong>2 things</strong> you can smell.',
            'Name <strong>1 thing</strong> you can taste. You\'re present. 🌱'
        ]
    },
    {
        title: '🧘 Quick Body Scan',
        steps: [
            'Close your eyes. Take one slow, deliberate breath.',
            'Notice your <strong>shoulders</strong>. Let them drop away from your ears.',
            'Notice your <strong>hands</strong>. Release any grip or tension.',
            'Notice your <strong>jaw</strong>. Let it soften completely.',
            'Feel your feet grounded on the floor. You are here. ✨'
        ]
    },
    {
        title: '🎯 One-Minute Focus Reset',
        steps: [
            'Pause. Write down the <strong>single most important thing</strong> right now.',
            'Everything else can wait 25 minutes.',
            'Take 3 deep belly breaths.',
            'Start with just <strong>one sentence</strong> or one small action.',
            'Momentum builds from the smallest step. 💪'
        ]
    }
];

// DOM refs
const ntTime = document.getElementById('ntTime');
const ntGreetingText = document.getElementById('ntGreetingText');
const ntGreetingName = document.getElementById('ntGreetingName');
const ntPhaseBadge = document.getElementById('ntPhaseBadge');
const ntLoading = document.getElementById('ntLoading');
const ntQuote = document.getElementById('ntQuote');
const ntQuoteText = document.getElementById('ntQuoteText');
const ntQuoteAuthor = document.getElementById('ntQuoteAuthor');
const ntStuckBtn = document.getElementById('ntStuckBtn');
const ntResetPanel = document.getElementById('ntResetPanel');
const ntResetContent = document.getElementById('ntResetContent');
const ntCloseReset = document.getElementById('ntCloseReset');
const ntIntentionFocus = document.getElementById('ntIntentionFocus');
const ntIntentionWin = document.getElementById('ntIntentionWin');
const ntIntentionSaveBtn = document.getElementById('ntIntentionSaveBtn');
const ntRefresh = document.getElementById('ntRefresh');

// Live clock
function updateClock() {
    const now = new Date();
    ntTime.textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

setInterval(updateClock, 1000);
updateClock();

// Phase detection
function getCurrentPhase() {
    const h = new Date().getHours();
    if (h >= 6 && h < 10) return 'morning';
    if (h >= 10 && h < 17) return 'focus';
    if (h >= 17 && h < 22) return 'wind_down';
    return 'night';
}

function applyPhase(phase) {
    document.body.className = `phase-${phase}`;
    ntPhaseBadge.textContent = PHASE_LABELS[phase] || phase;
    ntGreetingText.textContent = PHASE_GREETINGS[phase] || 'Hello,';
}

function showQuote(content) {
    ntLoading.style.display = 'none';
    ntQuote.style.display = 'block';
    ntQuoteText.textContent = `"${content.text}"`;
    ntQuoteAuthor.textContent = content.author ? `— ${content.author}` : '';
}

function loadContent() {
    chrome.runtime.sendMessage({ action: 'getContent' }, (response) => {
        if (chrome.runtime.lastError || !response) return;
        applyPhase(response.phase);
        showQuote(response.content);
    });
}

function loadUserData() {
    chrome.storage.sync.get(['userName', 'intentionFocus', 'intentionWin', 'intentionDate'], (result) => {
        ntGreetingName.textContent = result.userName || '';
        const today = new Date().toDateString();
        if (result.intentionDate === today) {
            ntIntentionFocus.value = result.intentionFocus || '';
            ntIntentionWin.value = result.intentionWin || '';
        }
    });
}

function showReset() {
    const ex = RESET_EXERCISES[Math.floor(Math.random() * RESET_EXERCISES.length)];
    let html = `<h3>${ex.title}</h3>`;
    ex.steps.forEach((s, i) => { html += `<p>${i + 1}. ${s}</p>`; });
    ntResetContent.innerHTML = html;
    ntResetPanel.style.display = 'block';
    ntStuckBtn.style.display = 'none';
    ntResetPanel.scrollIntoView({ behavior: 'smooth' });
}

// Events
ntStuckBtn.addEventListener('click', showReset);

ntCloseReset.addEventListener('click', () => {
    ntResetPanel.style.display = 'none';
    ntStuckBtn.style.display = 'block';
});

ntRefresh.addEventListener('click', () => {
    ntLoading.style.display = 'flex';
    ntQuote.style.display = 'none';
    chrome.runtime.sendMessage({ action: 'forceRefresh' }, (response) => {
        if (response && response.content) {
            applyPhase(response.phase);
            showQuote(response.content);
        }
    });
});

ntIntentionSaveBtn.addEventListener('click', () => {
    const today = new Date().toDateString();
    chrome.storage.sync.set({
        intentionFocus: ntIntentionFocus.value,
        intentionWin: ntIntentionWin.value,
        intentionDate: today
    }, () => {
        ntIntentionSaveBtn.textContent = '✓ Saved';
        ntIntentionSaveBtn.classList.add('saved');
        setTimeout(() => {
            ntIntentionSaveBtn.textContent = 'Save';
            ntIntentionSaveBtn.classList.remove('saved');
        }, 2000);
    });
});

// Init
applyPhase(getCurrentPhase());
loadUserData();
loadContent();
