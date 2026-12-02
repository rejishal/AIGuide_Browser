import { t, detectInputLanguage } from '../shared/i18n.js';
import { parseCommand, parseOrdinalChoice } from '../shared/nlu.js';

const DEFAULT_SETTINGS = {
  uiLang: 'en',
  speechLocale: 'en-IN',
  ttsEnabled: false,
  continuousListen: false,
  startInVoiceMode: false,
  engineMode: 'local',
  aiProvider: 'gemini',
  aiModel: 'gemini-3.5-flash-lite',
  aiApiKey: ''
};

let settings = { ...DEFAULT_SETTINGS };
let chatHistory = [];
let labelsVisible = false;
let isVoiceMode = false;
let voiceState = 'idle'; // 'idle' | 'listening' | 'thinking' | 'speaking' | 'paused'
let voicePaused = false;
let recognition = null;
let recognizeSessionId = 0;
let ttsSessionId = 0;
let ttsKeepAliveTimer = null;
let pendingDisambiguation = null;
let lastAssistantReply = '';

const appEl = document.querySelector('.app');

const els = {
  appTitle: document.getElementById('appTitle'),
  appSubtitle: document.getElementById('appSubtitle'),
  voiceModeToggleBtn: document.getElementById('voiceModeToggleBtn'),
  voiceModeBtnLabel: document.getElementById('voiceModeBtnLabel'),
  langEnBtn: document.getElementById('langEnBtn'),
  langMlBtn: document.getElementById('langMlBtn'),
  toggleLabelsBtn: document.getElementById('toggleLabelsBtn'),
  toggleTtsBtn: document.getElementById('toggleTtsBtn'),
  clearChatBtn: document.getElementById('clearChatBtn'),
  openSettingsBtn: document.getElementById('openSettingsBtn'),
  tabDot: document.getElementById('tabDot'),
  tabInfo: document.getElementById('tabInfo'),
  speechLocaleQuick: document.getElementById('speechLocaleQuick'),
  micBanner: document.getElementById('micBanner'),
  micBannerTitle: document.getElementById('micBannerTitle'),
  micBannerDesc: document.getElementById('micBannerDesc'),
  micBannerBtn: document.getElementById('micBannerBtn'),
  chatStream: document.getElementById('chatStream'),
  welcomeCard: document.getElementById('welcomeCard'),
  welcomeTitle: document.getElementById('welcomeTitle'),
  welcomeDesc: document.getElementById('welcomeDesc'),
  welcomeVoiceModeBtn: document.getElementById('welcomeVoiceModeBtn'),
  welcomeVoiceModeText: document.getElementById('welcomeVoiceModeText'),
  examplesTitle: document.getElementById('examplesTitle'),
  exampleChips: document.getElementById('exampleChips'),
  messagesList: document.getElementById('messagesList'),
  listeningBar: document.getElementById('listeningBar'),
  listeningLabel: document.getElementById('listeningLabel'),
  interimText: document.getElementById('interimText'),
  quickScrollDown: document.getElementById('quickScrollDown'),
  quickScrollUp: document.getElementById('quickScrollUp'),
  quickBack: document.getElementById('quickBack'),
  quickNumbers: document.getElementById('quickNumbers'),
  quickReadPage: document.getElementById('quickReadPage'),
  quickHelp: document.getElementById('quickHelp'),
  voiceBtn: document.getElementById('voiceBtn'),
  voiceBtnLabel: document.getElementById('voiceBtnLabel'),
  chatInput: document.getElementById('chatInput'),
  sendBtn: document.getElementById('sendBtn'),
  // Complete Voice Mode view
  voiceModeView: document.getElementById('voiceModeView'),
  voiceOrbWrap: document.querySelector('.voice-orb-wrap'),
  voiceOrbBtn: document.getElementById('voiceOrbBtn'),
  voiceStateText: document.getElementById('voiceStateText'),
  voiceUserCaption: document.getElementById('voiceUserCaption'),
  voiceAssistantCaption: document.getElementById('voiceAssistantCaption'),
  voiceActionTags: document.getElementById('voiceActionTags'),
  voiceDisambigList: document.getElementById('voiceDisambigList'),
  voiceHintText: document.getElementById('voiceHintText'),
  voiceMuteBtn: document.getElementById('voiceMuteBtn'),
  voiceMuteLabel: document.getElementById('voiceMuteLabel'),
  voiceOrbActionBtn: document.getElementById('voiceOrbActionBtn'),
  voiceOrbActionLabel: document.getElementById('voiceOrbActionLabel'),
  voiceExitBtn: document.getElementById('voiceExitBtn'),
  voiceExitLabel: document.getElementById('voiceExitLabel'),
  // Settings
  settingsDrawer: document.getElementById('settingsDrawer'),
  settingsTitle: document.getElementById('settingsTitle'),
  closeSettingsBtn: document.getElementById('closeSettingsBtn'),
  uiLangLabel: document.getElementById('uiLangLabel'),
  speechLocaleLabel: document.getElementById('speechLocaleLabel'),
  ttsEnabledLabel: document.getElementById('ttsEnabledLabel'),
  continuousListenLabel: document.getElementById('continuousListenLabel'),
  startInVoiceModeLabel: document.getElementById('startInVoiceModeLabel'),
  engineModeLabel: document.getElementById('engineModeLabel'),
  optEngineLocal: document.getElementById('optEngineLocal'),
  optEngineLLM: document.getElementById('optEngineLLM'),
  aiProviderLabel: document.getElementById('aiProviderLabel'),
  aiModelLabel: document.getElementById('aiModelLabel'),
  aiApiKeyLabel: document.getElementById('aiApiKeyLabel'),
  settingUiLang: document.getElementById('settingUiLang'),
  settingSpeechLocale: document.getElementById('settingSpeechLocale'),
  settingTtsEnabled: document.getElementById('settingTtsEnabled'),
  settingContinuousListen: document.getElementById('settingContinuousListen'),
  settingStartInVoiceMode: document.getElementById('settingStartInVoiceMode'),
  settingEngineMode: document.getElementById('settingEngineMode'),
  llmFields: document.getElementById('llmFields'),
  settingAiProvider: document.getElementById('settingAiProvider'),
  settingAiModel: document.getElementById('settingAiModel'),
  settingAiApiKey: document.getElementById('settingAiApiKey'),
  saveSettingsBtn: document.getElementById('saveSettingsBtn'),
  settingsToast: document.getElementById('settingsToast')
};

function lang() {
  return settings.uiLang || 'en';
}

function applyLocalization() {
  const L = lang();
  els.appTitle.textContent = t(L, 'appName');
  els.appSubtitle.textContent = t(L, 'appSubtitle');
  els.voiceModeBtnLabel.textContent = isVoiceMode ? t(L, 'exitVoiceMode') : t(L, 'voiceModeBtn');
  els.welcomeVoiceModeText.textContent = t(L, 'voiceModeTitle');
  els.langEnBtn.classList.toggle('active', L === 'en');
  els.langMlBtn.classList.toggle('active', L === 'ml');

  els.toggleLabelsBtn.title = labelsVisible ? t(L, 'labelsOn') : t(L, 'labelsOff');
  els.toggleTtsBtn.textContent = settings.ttsEnabled ? '🔊' : '🔇';
  els.toggleTtsBtn.title = settings.ttsEnabled ? t(L, 'ttsOn') : t(L, 'ttsOff');
  els.toggleTtsBtn.classList.toggle('active', settings.ttsEnabled);
  els.clearChatBtn.title = t(L, 'clearChat');

  els.micBannerTitle.textContent = t(L, 'micBannerTitle');
  els.micBannerDesc.textContent = t(L, 'micBannerDesc');
  els.micBannerBtn.textContent = t(L, 'micBannerBtn');

  els.welcomeTitle.textContent = t(L, 'welcomeTitle');
  els.welcomeDesc.textContent = t(L, 'welcomeDesc');
  els.examplesTitle.textContent = t(L, 'examplesTitle');

  const examples = [t(L, 'example1'), t(L, 'example2'), t(L, 'example3'), t(L, 'example4')];
  els.exampleChips.innerHTML = '';
  for (const ex of examples) {
    const btn = document.createElement('button');
    btn.className = 'example-chip';
    btn.textContent = ex;
    btn.addEventListener('click', () => handleUserTurn(ex, 'chat'));
    els.exampleChips.appendChild(btn);
  }

  els.listeningLabel.textContent = t(L, 'listening');
  els.voiceBtnLabel.textContent = voiceState === 'listening' ? t(L, 'voiceBtnStop') : t(L, 'voiceBtnStart');
  els.chatInput.placeholder = t(L, 'inputPlaceholder');

  els.quickScrollDown.textContent = t(L, 'quickScrollDown');
  els.quickScrollUp.textContent = t(L, 'quickScrollUp');
  els.quickBack.textContent = t(L, 'quickBack');
  els.quickNumbers.textContent = t(L, 'quickNumbers');
  els.quickReadPage.textContent = t(L, 'quickReadPage');
  els.quickHelp.textContent = t(L, 'quickHelp');

  // Voice mode labels
  els.voiceHintText.textContent = t(L, 'voiceHint');
  els.voiceExitLabel.textContent = t(L, 'exitVoiceMode');
  refreshVoiceStateUi();

  // Settings strings
  els.settingsTitle.textContent = t(L, 'settingsTitle');
  els.uiLangLabel.textContent = t(L, 'uiLangLabel');
  els.speechLocaleLabel.textContent = t(L, 'speechLocaleLabel');
  els.ttsEnabledLabel.textContent = t(L, 'ttsEnabledLabel');
  els.continuousListenLabel.textContent = t(L, 'continuousListenLabel');
  els.startInVoiceModeLabel.textContent = t(L, 'startInVoiceModeLabel');
  els.engineModeLabel.textContent = t(L, 'engineModeLabel');
  els.optEngineLocal.textContent = t(L, 'engineLocal');
  els.optEngineLLM.textContent = t(L, 'engineLLM');
  els.aiProviderLabel.textContent = t(L, 'aiProviderLabel');
  els.aiModelLabel.textContent = t(L, 'aiModelLabel');
  els.aiApiKeyLabel.textContent = t(L, 'aiApiKeyLabel');
  els.saveSettingsBtn.textContent = t(L, 'saveSettings');

  els.speechLocaleQuick.value = settings.speechLocale;
}

async function loadSettings() {
  const stored = await chrome.storage.local.get('vg_settings');
  if (stored?.vg_settings) {
    settings = { ...DEFAULT_SETTINGS, ...stored.vg_settings };
    if (settings.aiModel === 'gemini-2.5-flash') {
      settings.aiModel = 'gemini-3.5-flash-lite';
      await chrome.storage.local.set({ vg_settings: settings });
    }
  }
  syncSettingsForm();
  applyLocalization();
}

async function saveSettings(newPartial = {}) {
  settings = { ...settings, ...newPartial };
  await chrome.storage.local.set({ vg_settings: settings });
  syncSettingsForm();
  applyLocalization();
}

function syncSettingsForm() {
  els.settingUiLang.value = settings.uiLang;
  els.settingSpeechLocale.value = settings.speechLocale;
  els.settingTtsEnabled.checked = Boolean(settings.ttsEnabled);
  els.settingContinuousListen.checked = Boolean(settings.continuousListen);
  els.settingStartInVoiceMode.checked = Boolean(settings.startInVoiceMode);
  els.settingEngineMode.value = settings.engineMode;
  els.settingAiProvider.value = settings.aiProvider;
  els.settingAiModel.value = settings.aiModel || (settings.aiProvider === 'openai' ? 'gpt-4o-mini' : 'gemini-3.5-flash-lite');
  els.settingAiApiKey.value = settings.aiApiKey || '';
  els.llmFields.classList.toggle('hidden', settings.engineMode !== 'llm');
}

function updateTabDisplay(tab, currentLabelsVisible) {
  const L = lang();
  if (typeof currentLabelsVisible === 'boolean') {
    labelsVisible = currentLabelsVisible;
    els.toggleLabelsBtn.classList.toggle('active', labelsVisible);
    els.toggleLabelsBtn.title = labelsVisible ? t(L, 'labelsOn') : t(L, 'labelsOff');
  }
  if (!tab) {
    els.tabDot.className = 'tab-dot warn';
    els.tabInfo.textContent = t(L, 'noActiveTab');
    return;
  }
  if (!tab.controllable) {
    els.tabDot.className = 'tab-dot warn';
    els.tabInfo.textContent = t(L, 'restrictedPage');
    return;
  }
  els.tabDot.className = 'tab-dot ok';
  let host = '';
  try {
    host = new URL(tab.url).hostname;
  } catch {
    host = tab.url;
  }
  els.tabInfo.textContent = tab.title ? `${host} — ${tab.title}` : host;
}

async function refreshActiveTab() {
  try {
    const resp = await chrome.runtime.sendMessage({ type: 'VG_GET_ACTIVE_TAB' });
    if (resp?.ok) {
      updateTabDisplay(resp.tab, resp.labelsVisible);
    }
  } catch {
    updateTabDisplay(null);
  }
}

async function checkMicPermission() {
  if (!navigator.permissions?.query) return 'unknown';
  try {
    const status = await navigator.permissions.query({ name: 'microphone' });
    els.micBanner.classList.toggle('hidden', status.state === 'granted');
    status.onchange = () => {
      els.micBanner.classList.toggle('hidden', status.state === 'granted');
    };
    return status.state;
  } catch {
    return 'unknown';
  }
}

function openMicPermissionTab() {
  chrome.tabs.create({ url: chrome.runtime.getURL('permissions/mic.html') });
}

// Voice Mode State UI
function refreshVoiceStateUi() {
  const L = lang();
  const isListening = voiceState === 'listening';
  els.voiceBtn.classList.toggle('listening', isListening);
  els.listeningBar.classList.toggle('hidden', !isListening || isVoiceMode);
  els.voiceBtnLabel.textContent = isListening ? t(L, 'voiceBtnStop') : t(L, 'voiceBtnStart');
  if (!isListening) {
    els.interimText.textContent = '';
  }

  els.voiceOrbBtn.className = `voice-orb ${voiceState}`;
  if (els.voiceOrbWrap) {
    els.voiceOrbWrap.className = `voice-orb-wrap state-${voiceState}`;
  }

  const stateKeyMap = {
    idle: 'voiceStateIdle',
    listening: 'voiceStateListening',
    thinking: 'voiceStateThinking',
    speaking: 'voiceStateSpeaking',
    paused: 'voiceStatePaused'
  };
  els.voiceStateText.textContent = t(L, stateKeyMap[voiceState] || 'voiceStateIdle');

  els.voiceMuteLabel.textContent = voiceState === 'paused' ? t(L, 'voiceUnmute') : t(L, 'voiceMute');
  els.voiceMuteBtn.querySelector('span').textContent = voiceState === 'paused' ? '▶️' : '⏸️';

  els.voiceOrbActionBtn.classList.remove('primary', 'danger');
  if (voiceState === 'speaking') {
    els.voiceOrbActionBtn.classList.add('danger');
    els.voiceOrbActionBtn.querySelector('span').textContent = '✋';
    els.voiceOrbActionLabel.textContent = t(L, 'voiceInterrupt');
  } else if (voiceState === 'listening') {
    els.voiceOrbActionBtn.classList.add('danger');
    els.voiceOrbActionBtn.querySelector('span').textContent = '⏹️';
    els.voiceOrbActionLabel.textContent = t(L, 'voiceBtnStop');
  } else {
    els.voiceOrbActionBtn.classList.add('primary');
    els.voiceOrbActionBtn.querySelector('span').textContent = '🎙️';
    els.voiceOrbActionLabel.textContent = t(L, 'voiceBtnStart');
  }
}

function setVoiceState(nextState) {
  voiceState = nextState;
  refreshVoiceStateUi();
}

function renderVoiceCaptions({ userText, assistantText, tags = [], candidates = null, originalAction = null }) {
  if (typeof userText === 'string') {
    els.voiceUserCaption.textContent = userText;
    els.voiceUserCaption.classList.toggle('hidden', !userText);
  }
  if (typeof assistantText === 'string') {
    els.voiceAssistantCaption.textContent = assistantText;
  }

  els.voiceActionTags.innerHTML = '';
  for (const tag of tags) {
    const span = document.createElement('span');
    span.className = `action-tag${tag.ok ? '' : ' fail'}`;
    span.textContent = `${tag.ok ? '✓' : '✕'} ${tag.label}`;
    els.voiceActionTags.appendChild(span);
  }

  els.voiceDisambigList.innerHTML = '';
  if (candidates && candidates.length > 0 && originalAction) {
    candidates.forEach((c, idx) => {
      const btn = document.createElement('button');
      btn.className = 'disambig-btn';
      btn.textContent = `${idx + 1}. ${c.label} (${c.tag})`;
      btn.addEventListener('click', () => resolveDisambiguationChoice(idx + 1));
      els.voiceDisambigList.appendChild(btn);
    });
  }
}

// TTS with reliable Chrome turn-taking callback
function cleanForSpeech(text) {
  return String(text || '')
    .replace(/\[#?\d+\]/g, '')
    .replace(/[*_`#•]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function cancelSpeechSynthesis() {
  ttsSessionId++;
  clearInterval(ttsKeepAliveTimer);
  ttsKeepAliveTimer = null;
  if ('speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch { /* ignore */ }
  }
}

function splitSpeechChunks(text, maxLen = 190) {
  const sentences = text.split(/(?<=[.!?।])\s+/);
  const chunks = [];
  let buf = '';
  for (const s of sentences) {
    if ((buf + ' ' + s).trim().length > maxLen && buf) {
      chunks.push(buf.trim());
      buf = s;
    } else {
      buf = (buf ? buf + ' ' : '') + s;
    }
  }
  if (buf.trim()) chunks.push(buf.trim());
  return chunks.length ? chunks : [text];
}

function speakReply(text, replyLang, { forceSpeak = false, resumeAfter = true } = {}) {
  const shouldSpeak = forceSpeak || isVoiceMode || settings.ttsEnabled;
  const cleaned = cleanForSpeech(text);

  if (!shouldSpeak || !cleaned || !('speechSynthesis' in window)) {
    if (isVoiceMode && resumeAfter && !voicePaused) {
      setTimeout(() => {
        if (isVoiceMode && !voicePaused && voiceState !== 'listening') {
          startListeningTurn();
        }
      }, 220);
    } else if (isVoiceMode) {
      setVoiceState(voicePaused ? 'paused' : 'idle');
    }
    return;
  }

  // Always stop recognition before speaking so the mic doesn't capture assistant audio
  stopSpeechRecognitionQuietly();
  cancelSpeechSynthesis();
  const mySession = ttsSessionId;

  if (isVoiceMode) {
    setVoiceState('speaking');
  }

  const safeLang = (replyLang || 'en').toLowerCase();
  const targetLocale = safeLang === 'ml'
    ? 'ml-IN'
    : (settings.speechLocale?.startsWith('en') ? settings.speechLocale : 'en-IN');
  const voices = window.speechSynthesis.getVoices() || [];
  const exactVoice = voices.find((v) => (v.lang || '').toLowerCase() === targetLocale.toLowerCase()) ||
    voices.find((v) => (v.lang || '').toLowerCase().startsWith(safeLang));

  const chunks = splitSpeechChunks(cleaned);
  let idx = 0;
  let safetyTimer = null;

  const finishSpeech = () => {
    clearTimeout(safetyTimer);
    clearInterval(ttsKeepAliveTimer);
    ttsKeepAliveTimer = null;
    if (mySession !== ttsSessionId) return;
    if (isVoiceMode && resumeAfter && !voicePaused) {
      setTimeout(() => {
        if (mySession === ttsSessionId && isVoiceMode && !voicePaused) {
          startListeningTurn();
        }
      }, 280);
    } else if (isVoiceMode) {
      setVoiceState(voicePaused ? 'paused' : 'idle');
    }
  };

  // Chrome speechSynthesis keep-alive to prevent silent pause on longer utterances
  ttsKeepAliveTimer = setInterval(() => {
    if (mySession !== ttsSessionId) {
      clearInterval(ttsKeepAliveTimer);
      return;
    }
    try {
      if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
        window.speechSynthesis.pause();
        window.speechSynthesis.resume();
      }
    } catch { /* ignore */ }
  }, 8000);

  const speakNextChunk = () => {
    if (mySession !== ttsSessionId) return;
    if (idx >= chunks.length) {
      finishSpeech();
      return;
    }
    const chunk = chunks[idx++];
    const utter = new SpeechSynthesisUtterance(chunk);
    utter.lang = targetLocale;
    if (exactVoice) utter.voice = exactVoice;

    // Fallback safety timeout in case Chrome drops onend
    clearTimeout(safetyTimer);
    const estMs = Math.max(4000, chunk.length * 95 + 2500);
    safetyTimer = setTimeout(() => {
      if (mySession === ttsSessionId) {
        speakNextChunk();
      }
    }, estMs);

    utter.onend = () => {
      clearTimeout(safetyTimer);
      if (mySession === ttsSessionId) speakNextChunk();
    };
    utter.onerror = () => {
      clearTimeout(safetyTimer);
      finishSpeech();
    };

    try {
      window.speechSynthesis.speak(utter);
    } catch {
      finishSpeech();
    }
  };

  speakNextChunk();
}

function appendMessage({ role, text, source = 'chat', tags = [], candidates = null, originalAction = null }) {
  els.welcomeCard.classList.add('hidden');
  chatHistory.push({ role, text });
  if (role === 'assistant') {
    lastAssistantReply = text;
  }

  const msgEl = document.createElement('div');
  msgEl.className = `msg ${role}`;

  const meta = document.createElement('div');
  meta.className = 'msg-meta';
  if (role === 'user') {
    const badge = source === 'voice' ? `🎙️ ${t(lang(), 'voiceBadge')}` : `⌨️ ${t(lang(), 'textBadge')}`;
    meta.textContent = badge;
  } else {
    meta.textContent = t(lang(), 'appName');
  }
  msgEl.appendChild(meta);

  const bubble = document.createElement('div');
  bubble.className = 'msg-bubble';
  bubble.textContent = text;

  if (tags.length > 0) {
    const tagWrap = document.createElement('div');
    tagWrap.className = 'action-tags';
    for (const tag of tags) {
      const span = document.createElement('span');
      span.className = `action-tag${tag.ok ? '' : ' fail'}`;
      span.textContent = `${tag.ok ? '✓' : '✕'} ${tag.label}`;
      tagWrap.appendChild(span);
    }
    bubble.appendChild(tagWrap);
  }

  if (candidates && candidates.length > 0 && originalAction) {
    const disambigWrap = document.createElement('div');
    disambigWrap.className = 'disambig-list';
    candidates.forEach((c, idx) => {
      const btn = document.createElement('button');
      btn.className = 'disambig-btn';
      btn.textContent = `${idx + 1}. [#${c.index}] ${c.label} (${c.tag})`;
      btn.addEventListener('click', () => resolveDisambiguationChoice(idx + 1));
      disambigWrap.appendChild(btn);
    });
    bubble.appendChild(disambigWrap);
  }

  msgEl.appendChild(bubble);
  els.messagesList.appendChild(msgEl);
  els.chatStream.scrollTop = els.chatStream.scrollHeight;

  if (isVoiceMode) {
    if (role === 'user') {
      renderVoiceCaptions({ userText: text });
    } else {
      renderVoiceCaptions({ assistantText: text, tags, candidates, originalAction });
    }
  }
}

async function resolveDisambiguationChoice(oneBasedChoice) {
  if (!pendingDisambiguation) return false;
  const { candidates, originalAction, lang: dLang } = pendingDisambiguation;
  const picked = candidates[oneBasedChoice - 1] || candidates.find((c) => c.index === oneBasedChoice);
  if (!picked) return false;

  pendingDisambiguation = null;
  const resolvedAction = { ...originalAction, index: picked.index };
  const execResp = await chrome.runtime.sendMessage({
    type: 'VG_EXECUTE_ACTIONS',
    actions: [resolvedAction]
  });
  const rLang = dLang || lang();
  const formatted = formatExecutionResults(execResp?.results || [], rLang);
  appendMessage({ role: 'assistant', text: formatted.text, tags: formatted.tags });
  speakReply(formatted.text, rLang);
  return true;
}

function formatReadPage(result, rLang, conciseForVoice = false) {
  const snap = result.snapshot;
  if (!snap) return '';
  if (result.scope === 'selection') {
    return snap.selectedText
      ? (rLang === 'ml' ? `തിരഞ്ഞെടുത്ത ഭാഗം: ${snap.selectedText}` : `Selected text: ${snap.selectedText}`)
      : (rLang === 'ml' ? 'പേജിൽ ഒന്നും തിരഞ്ഞെടുത്തിട്ടില്ല.' : 'No text is currently selected.');
  }
  if (result.scope === 'headings') {
    const items = (snap.headings || []).slice(0, conciseForVoice ? 5 : 12);
    const list = items.length ? items.map((h, i) => `${i + 1}. ${h}`).join(conciseForVoice ? ', ' : '\n') : 'None';
    return (rLang === 'ml' ? 'പ്രധാന തലക്കെട്ടുകൾ: ' : 'Page headings: ') + list;
  }
  if (result.scope === 'links') {
    const links = (snap.elements || []).filter((e) => e.tag === 'a').slice(0, conciseForVoice ? 5 : 12);
    const list = links.length ? links.map((l) => (conciseForVoice ? l.label : `[#${l.index}] ${l.label}`)).join(conciseForVoice ? ', ' : '\n') : 'None';
    return (rLang === 'ml' ? 'പ്രധാന ലിങ്കുകൾ: ' : 'Top links: ') + list;
  }
  if (result.scope === 'forms') {
    const fields = (snap.elements || []).filter((e) => ['input', 'textarea', 'select'].includes(e.tag)).slice(0, conciseForVoice ? 6 : 12);
    const list = fields.length ? fields.map((f) => (conciseForVoice ? f.label : `[#${f.index}] ${f.label} (${f.inputType || f.tag})`)).join(conciseForVoice ? ', ' : '\n') : 'None';
    return (rLang === 'ml' ? 'ഫോം ഫീൽഡുകൾ: ' : 'Form fields: ') + list;
  }
  const headingLine = snap.headings?.length ? snap.headings.slice(0, 3).join(', ') : '';
  const excerpt = (snap.textExcerpt || '').slice(0, conciseForVoice ? 200 : 320);
  if (conciseForVoice) {
    if (rLang === 'ml') {
      return `ഇത് "${snap.title}" എന്ന പേജാണ്. ഇതിൽ ${snap.elements?.length || 0} സജീവ ഘടകങ്ങളുണ്ട്.${headingLine ? ` പ്രധാന ഭാഗങ്ങൾ: ${headingLine}.` : ''}${excerpt ? ` ${excerpt}` : ''}`;
    }
    return `This page is "${snap.title}", with ${snap.elements?.length || 0} interactive elements.${headingLine ? ` Main sections include ${headingLine}.` : ''}${excerpt ? ` ${excerpt}` : ''}`;
  }
  if (rLang === 'ml') {
    return `പേജ്: ${snap.title}\nസജീവ ഘടകങ്ങൾ: ${snap.elements?.length || 0}${headingLine ? `\nതലക്കെട്ടുകൾ: ${headingLine}` : ''}${excerpt ? `\n\nസംഗ്രഹം: ${excerpt}…` : ''}`;
  }
  return `Page: ${snap.title}\nInteractive elements: ${snap.elements?.length || 0}${headingLine ? `\nHeadings: ${headingLine}` : ''}${excerpt ? `\n\nSummary: ${excerpt}…` : ''}`;
}

function formatExecutionResults(results, rLang) {
  const messages = [];
  const tags = [];
  let ambiguousInfo = null;

  for (const r of results) {
    if (!r.ok) {
      if (r.error === 'ambiguous') {
        ambiguousInfo = { candidates: r.candidates, originalAction: r.originalAction };
        if (isVoiceMode && r.candidates?.length) {
          const listStr = r.candidates
            .slice(0, 4)
            .map((c, idx) => `${idx + 1}, ${c.label}`)
            .join('; ');
          messages.push(t(rLang, 'msgDisambigVoicePrompt', { count: r.candidates.length, list: listStr }));
        } else {
          messages.push(t(rLang, 'disambiguationPrompt'));
        }
      } else if (r.error === 'restricted_page') {
        messages.push(t(rLang, 'restrictedPage'));
        tags.push({ ok: false, label: 'Restricted page' });
      } else if (r.error === 'not_found') {
        const msg = t(rLang, 'msgElementNotFound', { target: r.target || '' });
        messages.push(msg);
        tags.push({ ok: false, label: r.target || 'Not found' });
      } else {
        messages.push(`${t(rLang, 'actionFailedPrefix')} ${r.error || 'unknown error'}`);
        tags.push({ ok: false, label: r.error || 'Failed' });
      }
      continue;
    }

    switch (r.type) {
      case 'click': {
        const key = r.button === 'double' ? 'msgDoubleClicked' : r.button === 'right' ? 'msgRightClicked' : 'msgClicked';
        const txt = t(rLang, key, { target: r.target });
        messages.push(txt);
        tags.push({ ok: true, label: txt });
        break;
      }
      case 'hover': {
        const txt = t(rLang, 'msgHovered', { target: r.target });
        messages.push(txt);
        tags.push({ ok: true, label: txt });
        break;
      }
      case 'type': {
        const txt = t(rLang, r.submit ? 'msgTypedAndSubmitted' : 'msgTyped', { text: r.text, target: r.target });
        messages.push(txt);
        tags.push({ ok: true, label: txt });
        break;
      }
      case 'clear': {
        const txt = t(rLang, 'msgCleared', { target: r.target });
        messages.push(txt);
        tags.push({ ok: true, label: txt });
        break;
      }
      case 'select': {
        const txt = t(rLang, 'msgSelected', { option: r.option, target: r.target });
        messages.push(txt);
        tags.push({ ok: true, label: txt });
        break;
      }
      case 'check': {
        const txt = t(rLang, r.checked ? 'msgChecked' : 'msgUnchecked', { target: r.target });
        messages.push(txt);
        tags.push({ ok: true, label: txt });
        break;
      }
      case 'scroll': {
        const dirLabelsMl = {
          up: 'മുകളിലേക്ക്', down: 'താഴോട്ട്', left: 'ഇടത്തോട്ട്',
          right: 'വലത്തോട്ട്', top: 'ഏറ്റവും മുകളിലേക്ക്', bottom: 'ഏറ്റവും താഴേക്ക്'
        };
        const dirText = rLang === 'ml' ? (dirLabelsMl[r.direction] || r.direction) : r.direction;
        const txt = t(rLang, 'msgScrolled', { direction: dirText });
        messages.push(txt);
        tags.push({ ok: true, label: txt });
        break;
      }
      case 'scroll_to': {
        const txt = t(rLang, 'msgScrolledTo', { target: r.target });
        messages.push(txt);
        tags.push({ ok: true, label: txt });
        break;
      }
      case 'press_key': {
        const txt = t(rLang, 'msgPressedKey', { key: r.key });
        messages.push(txt);
        tags.push({ ok: true, label: txt });
        break;
      }
      case 'navigate': {
        const navMap = {
          back: t(rLang, 'msgNavigatedBack'),
          forward: t(rLang, 'msgNavigatedForward'),
          reload: t(rLang, 'msgReloaded'),
          new_tab: t(rLang, 'msgNewTab'),
          close_tab: t(rLang, 'msgClosedTab'),
          open_url: t(rLang, 'msgOpenedUrl', { url: r.url || '' })
        };
        const txt = navMap[r.action] || 'Navigated';
        messages.push(txt);
        tags.push({ ok: true, label: txt });
        break;
      }
      case 'show_labels': {
        const txt = t(rLang, 'msgLabelsShown', { count: r.count });
        messages.push(txt);
        tags.push({ ok: true, label: `# ${r.count}` });
        break;
      }
      case 'hide_labels': {
        const txt = t(rLang, 'msgLabelsHidden');
        messages.push(txt);
        tags.push({ ok: true, label: txt });
        break;
      }
      case 'find_text': {
        const txt = t(rLang, 'msgFoundMatches', { query: r.query, count: r.count });
        messages.push(txt);
        tags.push({ ok: true, label: txt });
        break;
      }
      case 'read_page': {
        messages.push(formatReadPage(r, rLang, isVoiceMode));
        tags.push({ ok: true, label: rLang === 'ml' ? 'പേജ് വായിച്ചു' : 'Read page' });
        break;
      }
    }
  }

  return {
    text: messages.join(isVoiceMode ? ' ' : '\n\n') || t(rLang, 'actionDonePrefix'),
    tags,
    ambiguousInfo
  };
}

async function handleVoiceControlAction(vc, detectedLang) {
  switch (vc.command) {
    case 'stop_listening': {
      voicePaused = true;
      stopSpeechRecognitionQuietly();
      const msg = t(detectedLang, 'msgPausedListening');
      appendMessage({ role: 'assistant', text: msg });
      speakReply(msg, detectedLang, { resumeAfter: false });
      return true;
    }
    case 'exit_voice_mode': {
      const msg = t(detectedLang, 'msgSwitchedToChat');
      appendMessage({ role: 'assistant', text: msg });
      speakReply(msg, detectedLang, { resumeAfter: false });
      exitVoiceMode();
      return true;
    }
    case 'enter_voice_mode': {
      await enterVoiceMode();
      return true;
    }
    case 'switch_lang': {
      const nextLang = vc.lang === 'ml' ? 'ml' : 'en';
      const nextLocale = nextLang === 'ml' ? 'ml-IN' : 'en-IN';
      await saveSettings({ uiLang: nextLang, speechLocale: nextLocale });
      const msg = t(nextLang, 'msgSwitchedLanguage');
      appendMessage({ role: 'assistant', text: msg });
      speakReply(msg, nextLang);
      return true;
    }
    case 'cancel': {
      pendingDisambiguation = null;
      const msg = t(detectedLang, 'msgCancelled');
      appendMessage({ role: 'assistant', text: msg });
      speakReply(msg, detectedLang);
      return true;
    }
    default:
      return false;
  }
}

async function handleUserTurn(rawText, source = 'chat') {
  const text = (rawText || '').trim();
  if (!text) return;

  const detectedLang = detectInputLanguage(text, lang());
  appendMessage({ role: 'user', text, source });

  if (isVoiceMode) {
    setVoiceState('thinking');
  }

  // Handle pending disambiguation by voice/chat ordinal ("1", "first one", "ആദ്യത്തേത്", etc.)
  if (pendingDisambiguation) {
    const parsedQuick = parseCommand(text, detectedLang);
    if (parsedQuick.actions.length === 1 && parsedQuick.actions[0].type === 'voice_control' && parsedQuick.actions[0].command === 'cancel') {
      await handleVoiceControlAction(parsedQuick.actions[0], detectedLang);
      return;
    }
    const ordinal = parseOrdinalChoice(text);
    if (ordinal !== null) {
      const resolved = await resolveDisambiguationChoice(ordinal);
      if (resolved) return;
    }
    // User moved on to a different command
    pendingDisambiguation = null;
  }

  // Always check voice control meta-intents first (even in AI Agent mode!)
  const preParsed = parseCommand(text, detectedLang);
  if (preParsed.actions.length === 1 && preParsed.actions[0].type === 'voice_control') {
    const handled = await handleVoiceControlAction(preParsed.actions[0], detectedLang);
    if (handled) return;
  }

  // AI Agent Mode (if configured with API Key)
  if (settings.engineMode === 'llm' && settings.aiApiKey) {
    try {
      const resp = await chrome.runtime.sendMessage({
        type: 'VG_RUN_LLM_TURN',
        provider: settings.aiProvider,
        apiKey: settings.aiApiKey,
        model: settings.aiModel,
        userMessage: text,
        language: detectedLang,
        voiceMode: isVoiceMode,
        history: chatHistory.slice(-8)
      });
      if (!resp?.ok) {
        const errTxt = `${t(detectedLang, 'actionFailedPrefix')} ${resp?.error || 'AI error'}`;
        appendMessage({ role: 'assistant', text: errTxt });
        speakReply(errTxt, detectedLang);
        return;
      }
      if (typeof resp.labelsVisible === 'boolean') {
        labelsVisible = resp.labelsVisible;
        els.toggleLabelsBtn.classList.toggle('active', labelsVisible);
      }
      const formatted = formatExecutionResults(resp.results || [], detectedLang);
      if (formatted.ambiguousInfo) {
        pendingDisambiguation = { ...formatted.ambiguousInfo, lang: detectedLang };
      }
      const finalReply = resp.reply || formatted.text;
      appendMessage({
        role: 'assistant',
        text: finalReply,
        tags: formatted.tags,
        candidates: formatted.ambiguousInfo?.candidates,
        originalAction: formatted.ambiguousInfo?.originalAction
      });
      speakReply(finalReply, detectedLang);
      return;
    } catch (err) {
      const errTxt = `${t(detectedLang, 'actionFailedPrefix')} ${err?.message || err}`;
      appendMessage({ role: 'assistant', text: errTxt });
      speakReply(errTxt, detectedLang);
      return;
    }
  }

  // Built-in Bilingual Engine
  const actions = preParsed.actions;

  if (!actions.length) {
    const msg = t(detectedLang, 'unknownCommand');
    appendMessage({ role: 'assistant', text: msg });
    speakReply(msg, detectedLang);
    return;
  }

  if (actions.length === 1 && actions[0].type === 'greeting') {
    const greet = detectedLang === 'ml'
      ? 'നമസ്കാരം! ഈ വെബ് പേജിൽ എന്ത് സഹായമാണ് വേണ്ടത്? ക്ലിക്ക് ചെയ്യാനോ ടൈപ്പ് ചെയ്യാനോ സ്ക്രോൾ ചെയ്യാനോ പറയൂ.'
      : 'Hello! How can I help you on this web page? You can ask me to click, type, scroll, fill forms, or read content.';
    appendMessage({ role: 'assistant', text: greet });
    speakReply(greet, detectedLang);
    return;
  }

  if (actions.length === 1 && actions[0].type === 'conversational') {
    const intent = actions[0].intent;
    let reply = '';
    if (intent === 'identity') reply = t(detectedLang, 'msgIdentityReply');
    else if (intent === 'thanks') reply = t(detectedLang, 'msgThanksReply');
    else if (intent === 'repeat') reply = lastAssistantReply || t(detectedLang, 'msgNothingToRepeat');
    if (reply) {
      appendMessage({ role: 'assistant', text: reply });
      speakReply(reply, detectedLang);
      return;
    }
  }

  if (actions.length === 1 && actions[0].type === 'help') {
    const helpMsg = isVoiceMode
      ? (detectedLang === 'ml'
          ? 'എനിക്ക് ക്ലിക്ക് ചെയ്യാനും, ടൈപ്പ് ചെയ്യാനും, സ്ക്രോൾ ചെയ്യാനും, പേജ് വായിക്കാനും, നമ്പറുകൾ കാണിക്കാനും കഴിയും. എന്താണ് ചെയ്യേണ്ടത്?'
          : 'I can click buttons, fill forms, scroll, navigate, show element numbers, and read pages. What would you like to do?')
      : t(detectedLang, 'helpText');
    appendMessage({ role: 'assistant', text: helpMsg });
    speakReply(helpMsg, detectedLang);
    return;
  }

  const executable = actions.filter((a) => !['unknown', 'greeting', 'help', 'voice_control', 'conversational'].includes(a.type));
  if (!executable.length) {
    const unknownMsg = t(detectedLang, 'unknownCommand');
    appendMessage({ role: 'assistant', text: unknownMsg });
    speakReply(unknownMsg, detectedLang);
    return;
  }

  const execResp = await chrome.runtime.sendMessage({
    type: 'VG_EXECUTE_ACTIONS',
    actions: executable
  });

  if (!execResp?.ok) {
    const errText = execResp?.error === 'no_active_tab'
      ? t(detectedLang, 'noActiveTab')
      : `${t(detectedLang, 'actionFailedPrefix')} ${execResp?.error || 'error'}`;
    appendMessage({ role: 'assistant', text: errText });
    speakReply(errText, detectedLang);
    return;
  }

  if (typeof execResp.labelsVisible === 'boolean') {
    labelsVisible = execResp.labelsVisible;
    els.toggleLabelsBtn.classList.toggle('active', labelsVisible);
  }

  const formatted = formatExecutionResults(execResp.results || [], detectedLang);
  if (formatted.ambiguousInfo) {
    pendingDisambiguation = { ...formatted.ambiguousInfo, lang: detectedLang };
  }
  appendMessage({
    role: 'assistant',
    text: formatted.text,
    tags: formatted.tags,
    candidates: formatted.ambiguousInfo?.candidates,
    originalAction: formatted.ambiguousInfo?.originalAction
  });
  speakReply(formatted.text, detectedLang);
}

// Speech Recognition Engine
function stopSpeechRecognitionQuietly() {
  recognizeSessionId++;
  if (recognition) {
    try {
      recognition.onend = null;
      recognition.onerror = null;
      recognition.onresult = null;
      recognition.abort();
    } catch { /* ignore */ }
    recognition = null;
  }
}

function stopVoiceRecognition() {
  voicePaused = true;
  stopSpeechRecognitionQuietly();
  setVoiceState(isVoiceMode ? 'paused' : 'idle');
}

function startListeningTurn() {
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRec) {
    appendMessage({ role: 'assistant', text: t(lang(), 'speechUnsupported') });
    setVoiceState('idle');
    return;
  }

  cancelSpeechSynthesis();
  stopSpeechRecognitionQuietly();

  voicePaused = false;
  const myRecId = ++recognizeSessionId;
  recognition = new SpeechRec();
  recognition.lang = settings.speechLocale || 'en-IN';
  recognition.interimResults = true;
  recognition.maxAlternatives = 1;
  recognition.continuous = false;

  let capturedFinal = false;

  recognition.onstart = () => {
    if (myRecId !== recognizeSessionId) return;
    setVoiceState('listening');
  };

  recognition.onresult = async (event) => {
    if (myRecId !== recognizeSessionId) return;
    let interim = '';
    let finalText = '';
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const transcript = event.results[i][0].transcript;
      if (event.results[i].isFinal) {
        finalText += transcript;
      } else {
        interim += transcript;
      }
    }
    if (interim) {
      if (isVoiceMode) {
        renderVoiceCaptions({ userText: interim });
      } else {
        els.interimText.textContent = `${t(lang(), 'interimPrefix')} ${interim}`;
      }
    }
    if (finalText.trim()) {
      capturedFinal = true;
      stopSpeechRecognitionQuietly();
      if (!isVoiceMode) {
        els.interimText.textContent = finalText.trim();
      }
      await handleUserTurn(finalText.trim(), 'voice');
    }
  };

  recognition.onerror = (event) => {
    if (myRecId !== recognizeSessionId) return;
    if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
      els.micBanner.classList.remove('hidden');
      voicePaused = true;
      stopSpeechRecognitionQuietly();
      appendMessage({ role: 'assistant', text: t(lang(), 'micDeniedError') });
      setVoiceState(isVoiceMode ? 'paused' : 'idle');
    } else if (event.error === 'no-speech') {
      // In Complete Voice Mode, gently keep listening unless paused
      if (!isVoiceMode && !settings.continuousListen) {
        appendMessage({ role: 'assistant', text: t(lang(), 'speechNoSpeech') });
      }
    }
  };

  recognition.onend = () => {
    if (myRecId !== recognizeSessionId) return;
    if (capturedFinal) return;
    if ((isVoiceMode || settings.continuousListen) && !voicePaused) {
      setTimeout(() => {
        if (myRecId === recognizeSessionId && (isVoiceMode || settings.continuousListen) && !voicePaused) {
          startListeningTurn();
        }
      }, 220);
      return;
    }
    setVoiceState(isVoiceMode && voicePaused ? 'paused' : 'idle');
  };

  try {
    recognition.start();
  } catch (err) {
    setVoiceState('idle');
    appendMessage({ role: 'assistant', text: `${t(lang(), 'actionFailedPrefix')} ${err?.message || err}` });
  }
}

function toggleChatMic() {
  if (voiceState === 'listening') {
    stopVoiceRecognition();
  } else {
    startListeningTurn();
  }
}

function handleOrbInteraction() {
  if (voiceState === 'speaking') {
    // Instant Gemini-Live style barge-in interrupt
    cancelSpeechSynthesis();
    voicePaused = false;
    startListeningTurn();
  } else if (voiceState === 'listening') {
    stopVoiceRecognition();
  } else if (voiceState === 'idle' || voiceState === 'paused') {
    voicePaused = false;
    startListeningTurn();
  }
}

async function enterVoiceMode() {
  isVoiceMode = true;
  voicePaused = false;
  appEl.classList.add('voice-mode-active');
  els.voiceModeView.classList.remove('hidden');
  els.voiceModeToggleBtn.classList.add('active');
  applyLocalization();

  if (lastAssistantReply) {
    renderVoiceCaptions({ assistantText: lastAssistantReply });
  } else {
    const welcome = lang() === 'ml'
      ? 'ഹലോ! ഞാൻ കേൾക്കുന്നു. എന്താണ് ചെയ്യേണ്ടത്?'
      : 'Hi! I am listening. How can I help you on this page?';
    renderVoiceCaptions({ assistantText: welcome });
  }

  const permState = await checkMicPermission();
  if (permState === 'denied') {
    setVoiceState('paused');
    return;
  }
  startListeningTurn();
}

function exitVoiceMode() {
  isVoiceMode = false;
  voicePaused = true;
  cancelSpeechSynthesis();
  stopSpeechRecognitionQuietly();
  setVoiceState('idle');
  appEl.classList.remove('voice-mode-active');
  els.voiceModeView.classList.add('hidden');
  els.voiceModeToggleBtn.classList.remove('active');
  applyLocalization();
}

// Event Listeners
els.voiceBtn.addEventListener('click', toggleChatMic);
els.voiceModeToggleBtn.addEventListener('click', () => {
  if (isVoiceMode) exitVoiceMode();
  else enterVoiceMode();
});
els.welcomeVoiceModeBtn.addEventListener('click', enterVoiceMode);
els.voiceExitBtn.addEventListener('click', exitVoiceMode);
els.voiceOrbBtn.addEventListener('click', handleOrbInteraction);
els.voiceOrbActionBtn.addEventListener('click', handleOrbInteraction);
els.voiceMuteBtn.addEventListener('click', () => {
  if (voiceState === 'paused') {
    voicePaused = false;
    startListeningTurn();
  } else {
    cancelSpeechSynthesis();
    stopVoiceRecognition();
  }
});

els.sendBtn.addEventListener('click', () => {
  const val = els.chatInput.value;
  els.chatInput.value = '';
  els.chatInput.style.height = 'auto';
  handleUserTurn(val, 'chat');
});

els.chatInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    els.sendBtn.click();
  }
});

els.chatInput.addEventListener('input', () => {
  els.chatInput.style.height = 'auto';
  els.chatInput.style.height = `${Math.min(90, els.chatInput.scrollHeight)}px`;
});

els.langEnBtn.addEventListener('click', () => saveSettings({ uiLang: 'en', speechLocale: 'en-IN' }));
els.langMlBtn.addEventListener('click', () => saveSettings({ uiLang: 'ml', speechLocale: 'ml-IN' }));

els.speechLocaleQuick.addEventListener('change', async (e) => {
  await saveSettings({ speechLocale: e.target.value });
  if (voiceState === 'listening') {
    startListeningTurn();
  }
});

els.toggleLabelsBtn.addEventListener('click', async () => {
  const action = labelsVisible ? { type: 'hide_labels' } : { type: 'show_labels' };
  const resp = await chrome.runtime.sendMessage({ type: 'VG_EXECUTE_ACTIONS', actions: [action] });
  if (resp?.ok) {
    labelsVisible = !labelsVisible;
    els.toggleLabelsBtn.classList.toggle('active', labelsVisible);
    els.toggleLabelsBtn.title = labelsVisible ? t(lang(), 'labelsOn') : t(lang(), 'labelsOff');
  }
});

els.toggleTtsBtn.addEventListener('click', () => {
  saveSettings({ ttsEnabled: !settings.ttsEnabled });
});

els.clearChatBtn.addEventListener('click', () => {
  chatHistory = [];
  lastAssistantReply = '';
  pendingDisambiguation = null;
  els.messagesList.innerHTML = '';
  els.welcomeCard.classList.remove('hidden');
  renderVoiceCaptions({ userText: '', assistantText: '' });
});

els.micBannerBtn.addEventListener('click', openMicPermissionTab);

// Quick actions
document.getElementById('quickBar').addEventListener('click', (e) => {
  const btn = e.target.closest('.quick-chip');
  if (!btn) return;
  const cmd = btn.dataset.cmd;
  const L = lang();
  const cmdMap = {
    scroll_down: L === 'ml' ? 'താഴോട്ട് സ്ക്രോൾ ചെയ്യുക' : 'scroll down',
    scroll_up: L === 'ml' ? 'മുകളിലേക്ക് സ്ക്രോൾ ചെയ്യുക' : 'scroll up',
    back: L === 'ml' ? 'തിരികെ പോകുക' : 'go back',
    numbers: labelsVisible
      ? (L === 'ml' ? 'നമ്പറുകൾ മറയ്ക്കുക' : 'hide numbers')
      : (L === 'ml' ? 'നമ്പറുകൾ കാണിക്കുക' : 'show numbers'),
    read_page: L === 'ml' ? 'പേജ് വായിക്കുക' : 'read page',
    help: L === 'ml' ? 'സഹായം' : 'help'
  };
  if (cmdMap[cmd]) handleUserTurn(cmdMap[cmd], 'chat');
});

// Settings drawer
els.openSettingsBtn.addEventListener('click', () => {
  syncSettingsForm();
  els.settingsToast.textContent = '';
  els.settingsDrawer.classList.remove('hidden');
  els.settingsDrawer.setAttribute('aria-hidden', 'false');
});

els.closeSettingsBtn.addEventListener('click', () => {
  els.settingsDrawer.classList.add('hidden');
  els.settingsDrawer.setAttribute('aria-hidden', 'true');
});

els.settingEngineMode.addEventListener('change', () => {
  els.llmFields.classList.toggle('hidden', els.settingEngineMode.value !== 'llm');
});

els.settingAiProvider.addEventListener('change', () => {
  if (
    !els.settingAiModel.value ||
    els.settingAiModel.value === 'gemini-2.5-flash' ||
    els.settingAiModel.value === 'gemini-3.5-flash-lite' ||
    els.settingAiModel.value === 'gpt-4o-mini'
  ) {
    els.settingAiModel.value = els.settingAiProvider.value === 'openai' ? 'gpt-4o-mini' : 'gemini-3.5-flash-lite';
  }
});

els.saveSettingsBtn.addEventListener('click', async () => {
  await saveSettings({
    uiLang: els.settingUiLang.value,
    speechLocale: els.settingSpeechLocale.value,
    ttsEnabled: els.settingTtsEnabled.checked,
    continuousListen: els.settingContinuousListen.checked,
    startInVoiceMode: els.settingStartInVoiceMode.checked,
    engineMode: els.settingEngineMode.value,
    aiProvider: els.settingAiProvider.value,
    aiModel: els.settingAiModel.value.trim(),
    aiApiKey: els.settingAiApiKey.value.trim()
  });
  els.settingsToast.textContent = t(lang(), 'settingsSaved');
  setTimeout(() => {
    els.settingsDrawer.classList.add('hidden');
    els.settingsDrawer.setAttribute('aria-hidden', 'true');
  }, 600);
});

chrome.runtime.onMessage.addListener((msg) => {
  if (msg?.type === 'VG_TAB_CHANGED') {
    updateTabDisplay(msg.tab);
    refreshActiveTab();
  }
  if (msg?.type === 'VG_MIC_GRANTED') {
    els.micBanner.classList.add('hidden');
    if (isVoiceMode && voiceState === 'paused') {
      startListeningTurn();
    }
  }
});

// Initialize
await loadSettings();
await refreshActiveTab();
await checkMicPermission();
if (settings.startInVoiceMode) {
  await enterVoiceMode();
}
