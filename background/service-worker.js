import { runAgentTurn } from '../shared/llm-client.js';

chrome.runtime.onInstalled.addListener(() => {
  if (chrome.sidePanel?.setPanelBehavior) {
    chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});
  }
});

if (chrome.sidePanel?.setPanelBehavior) {
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});
}

function isControllableUrl(url = '') {
  return /^(https?|file):\/\//i.test(url);
}

async function getActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  return tab || null;
}

async function ensureContentScript(tabId) {
  try {
    const ping = await chrome.tabs.sendMessage(tabId, { type: 'VG_PING' });
    return ping || { ok: true, labelsVisible: false };
  } catch {
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ['content/content.js']
    });
    const ping = await chrome.tabs.sendMessage(tabId, { type: 'VG_PING' });
    return ping || { ok: true, labelsVisible: false };
  }
}

async function executeNavigationAction(tabId, action) {
  switch (action.action) {
    case 'back':
      try {
        await chrome.tabs.goBack(tabId);
      } catch {
        await chrome.scripting.executeScript({ target: { tabId }, func: () => history.back() });
      }
      return { ok: true, type: 'navigate', action: 'back' };
    case 'forward':
      try {
        await chrome.tabs.goForward(tabId);
      } catch {
        await chrome.scripting.executeScript({ target: { tabId }, func: () => history.forward() });
      }
      return { ok: true, type: 'navigate', action: 'forward' };
    case 'reload':
      await chrome.tabs.reload(tabId);
      return { ok: true, type: 'navigate', action: 'reload' };
    case 'new_tab':
      await chrome.tabs.create({});
      return { ok: true, type: 'navigate', action: 'new_tab' };
    case 'close_tab':
      await chrome.tabs.remove(tabId);
      return { ok: true, type: 'navigate', action: 'close_tab' };
    case 'open_url': {
      let url = (action.url || '').trim();
      if (!/^https?:\/\//i.test(url)) {
        url = `https://${url}`;
      }
      await chrome.tabs.update(tabId, { url });
      return { ok: true, type: 'navigate', action: 'open_url', url };
    }
    default:
      return { ok: false, error: 'unsupported_navigation' };
  }
}

async function executeActionsOnActiveTab(actions = []) {
  const tab = await getActiveTab();
  if (!tab || !tab.id) {
    return { ok: false, error: 'no_active_tab' };
  }

  const results = [];
  let labelsVisible = false;
  let domBatch = [];

  const flushDomBatch = async () => {
    if (!domBatch.length) return;
    if (!isControllableUrl(tab.url)) {
      for (const a of domBatch) {
        results.push({ ok: false, error: 'restricted_page', type: a.type });
      }
      domBatch = [];
      return;
    }
    await ensureContentScript(tab.id);
    const resp = await chrome.tabs.sendMessage(tab.id, {
      type: 'VG_EXECUTE',
      actions: domBatch
    });
    if (resp?.ok) {
      results.push(...(resp.results || []));
      if (typeof resp.labelsVisible === 'boolean') labelsVisible = resp.labelsVisible;
    } else {
      results.push({ ok: false, error: resp?.error || 'execution_failed' });
    }
    domBatch = [];
  };

  for (const action of actions) {
    if (action.type === 'navigate') {
      await flushDomBatch();
      results.push(await executeNavigationAction(tab.id, action));
    } else {
      domBatch.push(action);
    }
  }
  await flushDomBatch();

  return { ok: true, results, labelsVisible };
}

async function broadcastActiveTabUpdate() {
  try {
    const tab = await getActiveTab();
    chrome.runtime.sendMessage({
      type: 'VG_TAB_CHANGED',
      tab: tab
        ? {
            id: tab.id,
            title: tab.title || '',
            url: tab.url || '',
            controllable: isControllableUrl(tab.url || '')
          }
        : null
    }).catch(() => {});
  } catch {
    // Sidepanel may not be open
  }
}

chrome.tabs.onActivated.addListener(() => {
  broadcastActiveTabUpdate();
});

chrome.tabs.onUpdated.addListener((_tabId, changeInfo, tab) => {
  if (tab?.active && (changeInfo.status === 'complete' || changeInfo.title || changeInfo.url)) {
    broadcastActiveTabUpdate();
  }
});

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (!msg || typeof msg !== 'object') return;

  if (msg.type === 'VG_GET_ACTIVE_TAB') {
    (async () => {
      const tab = await getActiveTab();
      if (!tab) {
        sendResponse({ ok: true, tab: null, labelsVisible: false });
        return;
      }
      const controllable = isControllableUrl(tab.url || '');
      let labelsVisible = false;
      if (controllable) {
        try {
          const ping = await ensureContentScript(tab.id);
          labelsVisible = Boolean(ping?.labelsVisible);
        } catch {
          // Ignore on pages still loading
        }
      }
      sendResponse({
        ok: true,
        tab: { id: tab.id, title: tab.title || '', url: tab.url || '', controllable },
        labelsVisible
      });
    })();
    return true;
  }

  if (msg.type === 'VG_EXECUTE_ACTIONS') {
    executeActionsOnActiveTab(msg.actions || [])
      .then((res) => sendResponse(res))
      .catch((err) => sendResponse({ ok: false, error: err?.message || String(err) }));
    return true;
  }

  if (msg.type === 'VG_RUN_LLM_TURN') {
    (async () => {
      try {
        const tab = await getActiveTab();
        let snapshot = null;
        if (tab && tab.id && isControllableUrl(tab.url || '')) {
          await ensureContentScript(tab.id);
          const snapRes = await chrome.tabs.sendMessage(tab.id, { type: 'VG_SNAPSHOT' });
          snapshot = snapRes?.snapshot || null;
        }
        const aiResult = await runAgentTurn({
          provider: msg.provider,
          apiKey: msg.apiKey,
          model: msg.model,
          userMessage: msg.userMessage,
          language: msg.language,
          voiceMode: Boolean(msg.voiceMode),
          snapshot,
          history: msg.history || []
        });
        let execResult = { ok: true, results: [], labelsVisible: false };
        if (aiResult.actions && aiResult.actions.length > 0) {
          execResult = await executeActionsOnActiveTab(aiResult.actions);
        }
        sendResponse({
          ok: true,
          reply: aiResult.reply,
          actions: aiResult.actions,
          results: execResult.results || [],
          labelsVisible: execResult.labelsVisible
        });
      } catch (err) {
        sendResponse({ ok: false, error: err?.message || String(err) });
      }
    })();
    return true;
  }
});

