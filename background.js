// PulseCheck - Background Service Worker
// Handles time-phase logic and content fetching

const PHASES = {
  MORNING: 'morning',       // 6 AM - 10 AM
  FOCUS: 'focus',           // 10 AM - 5 PM
  WIND_DOWN: 'wind_down',   // 5 PM - 10 PM
  NIGHT: 'night'            // 10 PM - 6 AM
};

function getCurrentPhase() {
  const hour = new Date().getHours();
  if (hour >= 6 && hour < 10) return PHASES.MORNING;
  if (hour >= 10 && hour < 17) return PHASES.FOCUS;
  if (hour >= 17 && hour < 22) return PHASES.WIND_DOWN;
  return PHASES.NIGHT;
}

// Fetch a random motivational quote from ZenQuotes API
async function fetchZenQuote() {
  try {
    const response = await fetch('https://zenquotes.io/api/random');
    if (!response.ok) throw new Error('ZenQuotes fetch failed');
    const data = await response.json();
    return { text: data[0].q, author: data[0].a, source: 'ZenQuotes' };
  } catch (e) {
    console.warn('ZenQuotes failed, trying affirmation fallback:', e.message);
    return null;
  }
}

// Fetch an affirmation from affirmations.dev
async function fetchAffirmation() {
  try {
    const response = await fetch('https://affirmations.dev');
    if (!response.ok) throw new Error('Affirmations fetch failed');
    const data = await response.json();
    return { text: data.affirmation, author: '', source: 'Affirmations' };
  } catch (e) {
    console.warn('Affirmations fetch failed:', e.message);
    return null;
  }
}

// Fallback local content organized by phase
const FALLBACK_CONTENT = {
  [PHASES.MORNING]: [
    { text: "Today is full of possibilities. Begin with intention.", author: "PulseCheck" },
    { text: "Small, consistent steps create extraordinary outcomes.", author: "PulseCheck" },
    { text: "You have the strength to make today great.", author: "PulseCheck" },
  ],
  [PHASES.FOCUS]: [
    { text: "One task at a time. Depth over breadth.", author: "PulseCheck" },
    { text: "Take a breath. You're doing better than you think.", author: "PulseCheck" },
    { text: "Every small win is a step forward. Celebrate it.", author: "PulseCheck" },
  ],
  [PHASES.WIND_DOWN]: [
    { text: "You gave today your best. That's enough.", author: "PulseCheck" },
    { text: "Rest is part of the process. Embrace it.", author: "PulseCheck" },
    { text: "Gratitude turns what we have into enough.", author: "PulseCheck" },
  ],
  [PHASES.NIGHT]: [
    { text: "Tomorrow's opportunities await. Rest well.", author: "PulseCheck" },
    { text: "Peace is always within reach. Breathe deeply.", author: "PulseCheck" },
    { text: "Every night is a chance to reset.", author: "PulseCheck" },
  ]
};

function getRandomFallback(phase) {
  const items = FALLBACK_CONTENT[phase];
  return items[Math.floor(Math.random() * items.length)];
}

async function fetchAndCacheContent() {
  const phase = getCurrentPhase();
  let content = null;

  // Try primary API first, then fallback affirmation API, then local
  content = await fetchZenQuote();
  if (!content) content = await fetchAffirmation();
  if (!content) content = getRandomFallback(phase);

  const payload = {
    phase,
    content,
    fetchedAt: Date.now()
  };

  await chrome.storage.local.set({ currentContent: payload });
  console.log('PulseCheck: Content cached for phase:', phase);
  return payload;
}

// Set up periodic alarm to refresh content every hour
chrome.runtime.onInstalled.addListener(async () => {
  await fetchAndCacheContent();
  chrome.alarms.create('refreshContent', { periodInMinutes: 60 });
  console.log('PulseCheck: Extension installed and initialized.');
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === 'refreshContent') {
    await fetchAndCacheContent();
  }
});

// Listen for messages from popup/newtab
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'getContent') {
    // If the popup requests a fresh quote, always fetch a new one.
    // The new tab page uses the cache to avoid re-fetching on every tab open.
    if (message.fresh) {
      fetchAndCacheContent().then(payload => sendResponse(payload));
      return true;
    }

    chrome.storage.local.get(['currentContent'], async (result) => {
      let payload = result.currentContent;
      const phase = getCurrentPhase();

      // Refresh if stale (>1 hour) or phase changed
      if (!payload || Date.now() - payload.fetchedAt > 3600000 || payload.phase !== phase) {
        payload = await fetchAndCacheContent();
      }
      sendResponse(payload);
    });
    return true; // Keep message channel open for async response
  }

  if (message.action === 'forceRefresh') {
    fetchAndCacheContent().then(payload => sendResponse(payload));
    return true;
  }

  if (message.action === 'setFocusBadge') {
    if (message.active) {
      chrome.action.setBadgeText({ text: '●' });
      chrome.action.setBadgeBackgroundColor({ color: '#3b82f6' });
    } else {
      chrome.action.setBadgeText({ text: '' });
    }
  }
});

