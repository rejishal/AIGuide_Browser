# Privacy Policy — VoiceGuide AI

**Effective Date:** December 4, 2026

VoiceGuide AI ("the Extension") is a browser extension designed to help users control web pages using voice commands and conversational chat in English and Malayalam. We respect your privacy and are committed to transparent data handling.

## 1. Developer Data Collection
VoiceGuide AI **does not collect, store, track, sell, or transmit any user data to developer-owned servers**. The developer has no backend server, analytics, advertising SDKs, or telemetry.

## 2. Data Handled by the Extension
To perform its single purpose (executing user-requested voice/chat commands and answering questions about the active web page), the Extension handles the following data:

- **Website Content (Active Tab Only):**
  - When you issue a command (such as clicking an element, typing into a field, showing numbered badges, or summarizing the page), the Extension inspects the active web page's DOM (page URL, title, headings, text excerpt, and interactive element labels/roles/types) in browser memory.
  - Password input field values (`<input type="password">`) are explicitly excluded from page snapshots.
  - By default (**Built-in Bilingual Engine**), all webpage inspection and command execution happen **100% locally** inside your browser. No website content leaves your device.

- **Voice Audio & Text Input:**
  - When you activate the microphone, audio is processed through your browser's built-in **Web Speech API (`SpeechRecognition`)** to convert speech into text commands. The Extension does not record, store, or transmit raw audio files.
  - Text-to-speech replies use your browser's built-in **Speech Synthesis API (`speechSynthesis`)**.

- **Local Preferences (`chrome.storage.local`):**
  - Your settings (UI language, speech recognition locale, TTS preference, voice mode preference, and any optional AI provider configuration/API key you choose to enter) are stored **only locally on your device** using Chrome's `chrome.storage.local` API.

## 3. Optional Third-Party AI Agent Mode
By default, AI Agent Mode is **off**. If you choose to enable **AI Agent Mode** in Settings and supply your own API key for a third-party provider:

- **Google Gemini API (`generativelanguage.googleapis.com`)** or **OpenAI API (`api.openai.com`)**:
  - Only when you send a voice or chat message in AI Agent Mode, your prompt, recent conversation turns, and a temporary snapshot of the active webpage (URL, title, headings, text excerpt up to 1,500 characters, and interactive element labels, excluding password values) are transmitted directly from your browser to the AI provider you selected using your own API key.
  - Data sent to these providers is governed by your selected provider's terms and privacy policy (Google Gemini API or OpenAI API). VoiceGuide AI does not intercept or store these requests on any developer server.

## 4. Data Sharing, Selling, and Limited Use
- We **do not sell** user data to third parties.
- We **do not transfer** user data to third parties except when you explicitly configure and invoke optional AI Agent Mode, in which case data is sent directly to your chosen AI provider solely to fulfill your request.
- We **do not use** user data for advertising, profiling, creditworthiness, lending, or any purpose unrelated to the Extension's single purpose.

## 5. Data Retention & User Control
- Settings stored in `chrome.storage.local` remain on your device until you clear extension data or uninstall the Extension.
- Chat conversation history exists only in memory for the active side panel session and can be cleared anytime using the **Clear chat** button.
- You can revoke microphone access at any time via Chrome's Site/Extension Settings (`chrome://settings/content/microphone`).

## 6. Changes to This Policy
If we update this Privacy Policy, we will update the "Effective Date" at the top of this document.

## 7. Contact
If you have questions about this Privacy Policy, please contact the developer at: `<your-email@example.com>`
