# 🌿 PulseCheck — Chrome Extension

> **Context-aware, dynamic motivation for every moment of your day.**

PulseCheck is a lightweight Manifest V3 Chrome Extension that delivers time-sensitive motivational content, wellness prompts, and quick mental resets — beautifully integrated into your browser.

---

## ✨ Features

| Feature | Description |
|--------|-------------|
| 🌅 **Time-Aware Phases** | Content changes automatically based on time of day (Morning / Focus / Wind-Down / Night) |
| 💬 **Dynamic Quotes** | Fetches live quotes from [ZenQuotes](https://zenquotes.io) and [Affirmations.dev](https://affirmations.dev) APIs |
| ☕ **Take a Break Button** | Triggers a random 1-minute mental reset (Box Breathing, 5-4-3-2-1 Grounding, Body Scan, Focus Reset) |
| 🏆 **Daily Win Tracker** | Remembers your one small victory every day, synced via Chrome Storage |
| 🆕 **New Tab Page** | Transforms your New Tab into a full Zen dashboard with live clock and animated gradients |
| ⚙️ **Personalization** | Save your name to get a personalized greeting across both the popup and new tab |

---

## 🕐 Time Phases

| Time | Phase | Focus |
|------|-------|-------|
| 6 AM – 10 AM | 🌅 Morning Momentum | Affirmations, positive framing, gentle goals |
| 10 AM – 5 PM | 🎯 Deep Focus | Brief, punchy reminders — breathe, stretch, small wins |
| 5 PM – 10 PM | 🌙 Wind-Down | Reflective gratitude, rest, disconnecting |
| 10 PM – 6 AM | ✨ Night Calm | Peaceful content, tomorrow's mindset |

---

## 📦 File Structure

```
chromeapp/
├── manifest.json         # Manifest V3 config
├── background.js         # Service worker: API fetching, phase logic, alarms
├── popup.html            # Extension popup UI
├── popup.css             # Popup styles (Zen/Glassmorphism)
├── popup.js              # Popup logic
├── newtab.html           # New Tab override UI
├── newtab.css            # New Tab full-viewport styles
├── newtab.js             # New Tab logic
├── icons/
│   ├── icon16.png
│   ├── icon32.png
│   ├── icon48.png
│   └── icon128.png
└── README.md
```

---

## 🚀 How to Load the Unpacked Extension in Chrome

1. **Open Chrome** and navigate to:
   ```
   chrome://extensions
   ```

2. **Enable Developer Mode** by toggling the switch in the top-right corner.

3. Click **"Load unpacked"** (top-left button).

4. In the file picker, **select the `chromeapp` folder** (the folder containing `manifest.json`).

5. The **PulseCheck** extension will appear in your extensions list.

6. Click the **puzzle icon** in Chrome's toolbar → click **PulseCheck** to pin it.

7. **Open a new tab** to see the full Zen dashboard, or **click the PulseCheck icon** to open the popup.

---

## 🔑 APIs Used

| API | Purpose | CORS-Safe |
|-----|---------|-----------|
| [ZenQuotes](https://zenquotes.io/api/random) | Motivational quotes | ✅ |
| [Affirmations.dev](https://affirmations.dev) | Daily affirmations (fallback) | ✅ |

> **Note:** If both APIs fail (e.g., offline), PulseCheck falls back to a curated local content library. You'll always see something meaningful.

---

## 🗄️ Storage

PulseCheck uses two Chrome Storage methods:

| Storage | Data |
|---------|------|
| `chrome.storage.local` | Cached quote content (refreshed hourly or on phase change) |
| `chrome.storage.sync` | User name, Daily Win text, Win date (synced across devices) |

---

## 🛠 Development Notes

- Built with **Vanilla JS** — zero dependencies, zero build step needed.
- **Manifest V3** compliant — uses service worker instead of background pages.
- Quote content is refreshed every **60 minutes** via `chrome.alarms`.
- The phase is recalculated on every popup/tab open to ensure correctness.

---

## 🎨 Design Philosophy

**Zen · Minimalist · Premium**

- Soothing sage green (`#4d8a68`) and soft blue palette
- Glassmorphism cards with backdrop blur
- Smooth CSS animations (pulse dot, fade-in-up, spinner)
- Phase-specific gradient backgrounds that shift throughout the day
- Typography: [Inter](https://fonts.google.com/specimen/Inter) + [Playfair Display](https://fonts.google.com/specimen/Playfair+Display)

---

*Made with 🌿 — PulseCheck keeps you grounded, one moment at a time.*
