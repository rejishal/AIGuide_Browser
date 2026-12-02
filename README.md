# VoiceGuide AI — Voice & Chat Web Assistant (English & മലയാളം)

A Manifest V3 Chrome extension that lets you perform manual web page actions using **voice commands** or a **conversational chat side panel**, with full support for **English** (`en-IN`, `en-US`) and **Malayalam / മലയാളം** (`ml-IN`, plus Manglish).

## Features

- **Persistent Side Panel (`sidepanel/sidepanel.html`)**: Stays open alongside any web page as you browse.
- **Complete Live Voice Mode (`sidepanel/sidepanel.html`, `sidepanel/sidepanel.js`)**:
  - Dedicated interactive **Voice Orb** interface (inspired by Gemini Live) with distinct states (`listening`, `thinking`, `speaking`, `paused`).
  - Automatic hands-free turn-taking: listens, executes webpage actions or answers questions, speaks the reply aloud, and automatically resumes listening.
  - Tap-to-interrupt (barge-in) while speaking, voice-driven disambiguation (`"1"`, `"first one"`, `"ആദ്യത്തേത്"`), and hands-free assistant controls (`"stop listening"`, `"switch to Malayalam"`, `"switch to chat"`).
- **Voice Capture + Conversational Chat**:
  - Built-in Web Speech API (`SpeechRecognition`) with live interim transcripts and optional Continuous Voice Mode.
  - Text-to-Speech (`speechSynthesis`) voice replies.
  - Always-available conversational chat text input as an alternative or fallback, sharing full history with Voice Mode.
- **Full Web Page Interaction (`content/content.js`)**:
  - Click, double-click, right-click, and hover over buttons, links, tabs, and menus (including open Shadow DOM elements).
  - Type, search/submit, and clear text fields, textareas, and `contenteditable` editors (React/Vue/Angular compatible).
  - Select dropdown options, check/uncheck checkboxes, switches, and radio buttons.
  - Scroll (up, down, left, right, top, bottom, or scroll to a specific element) across both `window` and inner scrollable containers.
  - Press keyboard keys (`Enter`, `Escape`, `Tab`, `Space`, arrows, `PageUp`/`PageDown`, `Home`/`End`).
  - Browser navigation (`back`, `forward`, `reload`, `open <url>`, `new tab`, `close tab`).
  - Toggle **numbered visual badges (`#`)** on interactive elements so you can say `"click 5"` or `"5 ക്ലിക്ക് ചെയ്യുക"`.
  - Disambiguation chips when multiple matching elements exist.
  - Page inspection (`read page`, `list links`, `list headings`, `list forms`, `find <text>`).
- **Bilingual English & Malayalam (`shared/i18n.js`, `shared/nlu.js`)**:
  - Instant UI language toggle (`EN` / `മ`) and speech locale selector (`en-IN`, `en-US`, `ml-IN`).
  - Malayalam UI noun mapping so Malayalam commands like `"ലോഗിൻ ക്ലിക്ക് ചെയ്യുക"` or `"സെർച്ചിൽ ലാപ്ടോപ്പ് തിരയുക"` work even on English websites.
- **Optional AI Agent Mode (`shared/llm-client.js`)**:
  - Works completely offline/keyless using the Built-in Bilingual Engine by default.
  - Optionally enable **AI Agent Mode** in Settings with a Google Gemini or OpenAI API key (stored locally in `chrome.storage.local`) for complex multi-step reasoning and natural Q&A about the active page.

## Load in Chrome

1. Open `chrome://extensions` in Google Chrome.
2. Enable **Developer mode** (top right).
3. Click **Load unpacked** and select this folder (`d:\antigravity\AIGuide_Browser`).
4. Click the **VoiceGuide AI** toolbar icon to open the Side Panel.
5. If prompted for microphone access, click **Allow Mic** in the top banner to grant microphone permission in the setup tab (`permissions/mic.html`).

## Example Commands

### English
- `"Show numbers"` / `"Click 4"`
- `"Click Sign In"` / `"Double click image"` / `"Hover over Menu"`
- `"Search for wireless mouse"` / `"Type hello in search"` / `"Clear email"`
- `"Select India from country"` / `"Check Remember me"`
- `"Scroll down"` / `"Scroll to bottom"` / `"Scroll to Pricing"`
- `"Press enter"` / `"Go back"` / `"Open wikipedia.org"`
- `"Read page"` / `"List links"`
- Chained: `"Scroll down and click Next"`

### Malayalam (മലയാളം) & Manglish
- `"നമ്പറുകൾ കാണിക്കുക"` / `"5 ക്ലിക്ക് ചെയ്യുക"`
- `"ലോഗിൻ ക്ലിക്ക് ചെയ്യുക"` / `"Login click cheyyuka"`
- `"ലാപ്ടോപ്പ് തിരയുക"` / `"സെർച്ചിൽ ഫോൺ എന്ന് ടൈപ്പ് ചെയ്യുക"`
- `"താഴോട്ട് സ്ക്രോൾ ചെയ്യുക"` / `"മുകളിലേക്ക് സ്ക്രോൾ ചെയ്യുക"` / `"thazhottu scroll"`
- `"തിരികെ പോകുക"` / `"പേജ് റീലോഡ് ചെയ്യുക"` / `"എന്റർ അമർത്തുക"`
- `"പേജ് വായിക്കുക"`
- Chained: `"താഴോട്ട് സ്ക്രോൾ ചെയ്യുക എന്നിട്ട് അടുത്തത് ക്ലിക്ക് ചെയ്യുക"`

## Development & Tests

Run unit tests (Node.js 22+):

```bash
npm test
```

