(() => {
  if (window.__voiceGuideContentLoaded) return;
  window.__voiceGuideContentLoaded = true;

  const BILINGUAL_SYNONYMS = {
    'സെർച്ച്': ['search', 'find', 'query'],
    'തിരയൽ': ['search', 'find', 'query'],
    'തിരയുക': ['search', 'find'],
    'ലോഗിൻ': ['login', 'log in', 'sign in', 'signin'],
    'സൈൻ ഇൻ': ['sign in', 'signin', 'login'],
    'സൈൻ അപ്പ്': ['sign up', 'signup', 'register'],
    'രജിസ്റ്റർ': ['register', 'sign up'],
    'ലോഗൗട്ട്': ['logout', 'log out', 'sign out'],
    'മെനു': ['menu', 'navigation', 'nav'],
    'ഹോം': ['home'],
    'അടുത്തത്': ['next', 'continue', 'forward'],
    'മുൻപത്തേത്': ['previous', 'prev', 'back'],
    'തിരികെ': ['back', 'previous'],
    'സമർപ്പിക്കുക': ['submit', 'send', 'confirm'],
    'സബ്മിറ്റ്': ['submit', 'send'],
    'അയയ്ക്കുക': ['send', 'submit'],
    'അടയ്ക്കുക': ['close', 'dismiss', 'cancel'],
    'ക്ലോസ്': ['close', 'dismiss'],
    'കാൻസൽ': ['cancel', 'close'],
    'സേവ്': ['save'],
    'ഡൗൺലോഡ്': ['download'],
    'അപ്‌ലോഡ്': ['upload'],
    'ഷെയർ': ['share'],
    'ഇമെയിൽ': ['email', 'e-mail', 'mail'],
    'പാസ്‌വേഡ്': ['password', 'passcode'],
    'പേര്': ['name', 'username'],
    'യൂസർനെയിം': ['username', 'user name'],
    'ഫോൺ': ['phone', 'mobile', 'tel'],
    'വിലാസം': ['address'],
    'കാർട്ട്': ['cart', 'bag', 'basket'],
    'വാങ്ങുക': ['buy', 'buy now', 'checkout'],
    'ചെക്ക്ഔട്ട്': ['checkout', 'check out'],
    'സെറ്റിംഗ്സ്': ['settings', 'preferences'],
    'ക്രമീകരണങ്ങൾ': ['settings', 'preferences'],
    'സഹായം': ['help', 'support'],
    'കൂടുതൽ': ['more', 'see more', 'show more'],
    'പ്ലേ': ['play'],
    'പോസ്': ['pause'],
    'മ്യൂട്ട്': ['mute'],
    'ലൈക്ക്': ['like'],
    'സബ്സ്ക്രൈബ്': ['subscribe'],
    'കമന്റ്': ['comment', 'reply'],
    'ഫിൽട്ടർ': ['filter'],
    'സോർട്ട്': ['sort']
  };

  let indexedElements = [];
  let labelsVisible = false;
  let overlayRoot = null;
  let scrollRepositionTimer = null;

  function expandTerms(target) {
    if (!target) return [];
    const cleaned = String(target).trim().replace(/-+$/, '').trim();
    const normalizedChillu = cleaned
      .replace(/ല്$/u, 'ൽ')
      .replace(/ന്$/u, 'ൻ')
      .replace(/ര്$/u, 'ർ')
      .replace(/ള്$/u, 'ൾ')
      .replace(/ണ്$/u, 'ൺ');
    const terms = [cleaned];
    if (normalizedChillu !== cleaned) terms.push(normalizedChillu);
    const lower = normalizedChillu.toLowerCase();
    for (const [mlTerm, enList] of Object.entries(BILINGUAL_SYNONYMS)) {
      if (lower === mlTerm || lower.includes(mlTerm)) {
        for (const en of enList) {
          if (!terms.includes(en)) terms.push(en);
        }
      }
    }
    return terms;
  }

  function isElementVisible(el) {
    if (!el || el.nodeType !== 1) return false;
    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden' || parseFloat(style.opacity) === 0) {
      return false;
    }
    if (el.hasAttribute('disabled') || el.getAttribute('aria-disabled') === 'true') {
      return false;
    }
    const rect = el.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) return false;
    return true;
  }

  function isInViewport(rect) {
    return (
      rect.bottom >= 0 &&
      rect.right >= 0 &&
      rect.top <= (window.innerHeight || document.documentElement.clientHeight) &&
      rect.left <= (window.innerWidth || document.documentElement.clientWidth)
    );
  }

  function isInteractive(el) {
    if (!el || el.nodeType !== 1 || !el.tagName) return false;
    const tag = el.tagName.toLowerCase();
    if (['a', 'button', 'input', 'textarea', 'select', 'summary', 'option'].includes(tag)) {
      if (tag === 'input' && el.type === 'hidden') return false;
      if (tag === 'a' && !el.hasAttribute('href') && !el.hasAttribute('onclick') && !el.getAttribute('role')) {
        return false;
      }
      return true;
    }
    if (el.isContentEditable) return true;
    const role = (el.getAttribute?.('role') || '').toLowerCase();
    if ([
      'button', 'link', 'menuitem', 'tab', 'checkbox', 'radio',
      'switch', 'combobox', 'textbox', 'searchbox', 'option', 'slider'
    ].includes(role)) {
      return true;
    }
    if (el.hasAttribute?.('onclick')) return true;
    const tabindex = el.getAttribute?.('tabindex');
    if (tabindex !== null && tabindex !== undefined && tabindex !== '-1') return true;
    return false;
  }

  function getAccessibleLabel(el) {
    if (!el || el.nodeType !== 1) return '';
    const ariaLabel = el.getAttribute?.('aria-label');
    if (ariaLabel && ariaLabel.trim()) return ariaLabel.trim();

    const rootNode = el.getRootNode?.();
    const labelledBy = el.getAttribute?.('aria-labelledby');
    if (labelledBy) {
      const parts = labelledBy
        .split(/\s+/)
        .map((id) => (rootNode?.getElementById?.(id) || document.getElementById(id))?.innerText?.trim())
        .filter(Boolean);
      if (parts.length) return parts.join(' ');
    }

    if (el.id && typeof el.id === 'string') {
      try {
        const scope = rootNode?.querySelector ? rootNode : document;
        const assocLabel = scope.querySelector(`label[for="${CSS.escape(el.id)}"]`) ||
          document.querySelector(`label[for="${CSS.escape(el.id)}"]`);
        if (assocLabel?.innerText?.trim()) return assocLabel.innerText.trim();
      } catch {
        // Ignore invalid selector
      }
    }

    const parentLabel = el.closest?.('label');
    if (parentLabel?.innerText?.trim()) {
      return parentLabel.innerText.trim();
    }

    if (typeof el.placeholder === 'string' && el.placeholder.trim()) return el.placeholder.trim();
    if (typeof el.title === 'string' && el.title.trim()) return el.title.trim();
    if (typeof el.alt === 'string' && el.alt.trim()) return el.alt.trim();

    const imgAlt = el.querySelector?.('img[alt]')?.getAttribute('alt');
    if (imgAlt && imgAlt.trim()) return imgAlt.trim();

    const svgTitle = el.querySelector?.('svg title')?.textContent;
    if (svgTitle && svgTitle.trim()) return svgTitle.trim();

    const text = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
    if (text) return text.slice(0, 120);

    if (typeof el.value === 'string' && el.value.trim() && el.type !== 'password') {
      return el.value.trim().slice(0, 80);
    }

    return String(el.getAttribute?.('name') || el.id || el.tagName || '').toLowerCase().trim();
  }

  function collectElements(root, list) {
    if (!root) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT);
    // Start with nextNode() so DocumentFragment/ShadowRoot roots without tagName are never inspected as Elements
    let node = walker.nextNode();
    while (node) {
      if (node.id === '__vg_overlay_root') {
        node = walker.nextSibling() || walker.nextNode();
        continue;
      }
      if (node.nodeType === 1 && node.tagName && isInteractive(node) && isElementVisible(node)) {
        list.push(node);
      }
      if (node.shadowRoot) {
        collectElements(node.shadowRoot, list);
      }
      node = walker.nextNode();
    }
  }

  function scanInteractiveElements() {
    const raw = [];
    if (document.body) {
      collectElements(document.body, raw);
    }
    // Deduplicate and cap at 250 elements, prioritizing viewport elements first
    const seen = new Set();
    const items = [];
    for (const el of raw) {
      if (seen.has(el)) continue;
      seen.add(el);
      const rect = el.getBoundingClientRect();
      items.push({
        el,
        rect,
        inViewport: isInViewport(rect),
        tag: el.tagName.toLowerCase(),
        inputType: el.tagName.toLowerCase() === 'input' ? (el.type || 'text').toLowerCase() : null,
        role: (el.getAttribute('role') || '').toLowerCase() || null,
        label: getAccessibleLabel(el),
        placeholder: el.getAttribute('placeholder') || '',
        name: el.getAttribute('name') || '',
        value: el.tagName.toLowerCase() === 'input' && el.type === 'password' ? '' : (el.value ?? ''),
        checked: typeof el.checked === 'boolean' ? el.checked : undefined
      });
    }

    // Sort: viewport elements first in visual reading order, then below-the-fold
    items.sort((a, b) => {
      if (a.inViewport !== b.inViewport) return a.inViewport ? -1 : 1;
      const dy = a.rect.top - b.rect.top;
      if (Math.abs(dy) > 12) return dy;
      return a.rect.left - b.rect.left;
    });

    indexedElements = items.slice(0, 250).map((item, idx) => ({
      ...item,
      index: idx + 1
    }));

    return indexedElements;
  }

  function ensureOverlayRoot() {
    if (overlayRoot && document.documentElement.contains(overlayRoot)) {
      return overlayRoot;
    }
    overlayRoot = document.createElement('div');
    overlayRoot.id = '__vg_overlay_root';
    Object.assign(overlayRoot.style, {
      position: 'fixed',
      top: '0',
      left: '0',
      width: '100vw',
      height: '100vh',
      pointerEvents: 'none',
      zIndex: '2147483647'
    });
    document.documentElement.appendChild(overlayRoot);
    return overlayRoot;
  }

  function renderLabels() {
    const items = scanInteractiveElements();
    const root = ensureOverlayRoot();
    root.innerHTML = '';

    let count = 0;
    for (const item of items) {
      const rect = item.el.getBoundingClientRect();
      if (!isInViewport(rect)) continue;
      count++;
      const badge = document.createElement('div');
      badge.textContent = String(item.index);
      Object.assign(badge.style, {
        position: 'fixed',
        top: `${Math.max(2, Math.min(window.innerHeight - 22, rect.top - 6))}px`,
        left: `${Math.max(2, Math.min(window.innerWidth - 28, rect.left - 4))}px`,
        background: '#4f46e5',
        color: '#ffffff',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: '11px',
        fontWeight: '700',
        lineHeight: '1',
        padding: '3px 5px',
        borderRadius: '6px',
        border: '1.5px solid #ffffff',
        boxShadow: '0 2px 6px rgba(0,0,0,0.35)',
        pointerEvents: 'none',
        zIndex: '2147483647'
      });
      root.appendChild(badge);
    }
    return { count, total: items.length };
  }

  function showLabels() {
    labelsVisible = true;
    const stats = renderLabels();
    return stats;
  }

  function hideLabels() {
    labelsVisible = false;
    if (overlayRoot) {
      overlayRoot.innerHTML = '';
    }
  }

  function scheduleLabelRefresh() {
    if (!labelsVisible) return;
    clearTimeout(scrollRepositionTimer);
    scrollRepositionTimer = setTimeout(() => {
      if (labelsVisible) renderLabels();
    }, 100);
  }

  window.addEventListener('scroll', scheduleLabelRefresh, true);
  window.addEventListener('resize', scheduleLabelRefresh);

  function flashHighlight(el, color = '#4f46e5') {
    if (!el || !el.getBoundingClientRect) return;
    const rect = el.getBoundingClientRect();
    const ring = document.createElement('div');
    Object.assign(ring.style, {
      position: 'fixed',
      top: `${Math.max(0, rect.top - 3)}px`,
      left: `${Math.max(0, rect.left - 3)}px`,
      width: `${rect.width + 6}px`,
      height: `${rect.height + 6}px`,
      border: `3px solid ${color}`,
      borderRadius: '8px',
      background: 'rgba(79, 70, 229, 0.14)',
      boxShadow: `0 0 0 4px rgba(79, 70, 229, 0.2)`,
      pointerEvents: 'none',
      zIndex: '2147483647',
      transition: 'opacity 0.4s ease'
    });
    document.documentElement.appendChild(ring);
    setTimeout(() => {
      ring.style.opacity = '0';
      setTimeout(() => ring.remove(), 420);
    }, 700);
  }

  function scoreElement(item, terms, actionType) {
    const candidates = [
      item.label,
      item.placeholder,
      item.name,
      item.el?.getAttribute?.('aria-label') || '',
      item.el?.getAttribute?.('title') || '',
      typeof item.el?.id === 'string' ? item.el.id : ''
    ]
      .filter((s) => typeof s === 'string' && s.trim().length > 0)
      .map((s) => s.toLowerCase().trim());

    let best = 0;
    for (const termRaw of terms) {
      if (typeof termRaw !== 'string') continue;
      const term = termRaw.toLowerCase().trim();
      if (!term) continue;
      for (const field of candidates) {
        if (field === term) best = Math.max(best, 100);
        else if (field.startsWith(term)) best = Math.max(best, 85);
        else if (new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(field)) {
          best = Math.max(best, 75);
        } else if (field.includes(term)) {
          best = Math.max(best, 62);
        } else {
          // Token overlap
          const termWords = term.split(/\s+/).filter((w) => w.length > 1);
          if (termWords.length > 1) {
            const matched = termWords.filter((w) => field.includes(w)).length;
            if (matched > 0) {
              best = Math.max(best, Math.round((matched / termWords.length) * 58));
            }
          }
        }
      }
    }

    if (best === 0) return 0;

    // Action-type affinity boost
    const isInputLike =
      item.tag === 'input' || item.tag === 'textarea' || item.el.isContentEditable ||
      item.role === 'textbox' || item.role === 'searchbox';
    const isSelectLike = item.tag === 'select' || item.role === 'combobox';
    const isCheckLike =
      (item.tag === 'input' && (item.inputType === 'checkbox' || item.inputType === 'radio')) ||
      item.role === 'checkbox' || item.role === 'radio' || item.role === 'switch';

    if ((actionType === 'type' || actionType === 'clear') && isInputLike) best += 18;
    if (actionType === 'select' && isSelectLike) best += 18;
    if (actionType === 'check' && isCheckLike) best += 18;
    if (actionType === 'click' && (item.tag === 'button' || item.tag === 'a' || item.role === 'button' || item.role === 'link')) {
      best += 6;
    }
    if (item.inViewport) best += 8;

    return best;
  }

  function resolveTarget(action) {
    const parsedIndex = action.index !== null && action.index !== undefined && action.index !== ''
      ? Number(action.index)
      : NaN;
    if (!indexedElements.length || Number.isNaN(parsedIndex)) {
      scanInteractiveElements();
    }

    if (Number.isInteger(parsedIndex) && parsedIndex >= 1 && parsedIndex <= indexedElements.length) {
      return { match: indexedElements[parsedIndex - 1] };
    }

    // Special fallback for typing with no explicit target
    if ((action.type === 'type' || action.type === 'clear') && !action.target) {
      const active = document.activeElement;
      if (active && isElementVisible(active) &&
          (['input', 'textarea'].includes(active.tagName.toLowerCase()) || active.isContentEditable)) {
        return {
          match: {
            el: active,
            tag: active.tagName.toLowerCase(),
            inputType: active.type || null,
            label: getAccessibleLabel(active),
            index: 0
          }
        };
      }
      // Fall back to search box or first text input in viewport
      const searchLike = indexedElements.find((it) =>
        (it.tag === 'input' && ['search', 'text', 'email', 'url', 'tel'].includes(it.inputType)) ||
        it.tag === 'textarea' ||
        it.role === 'searchbox' ||
        it.role === 'textbox'
      );
      if (searchLike) return { match: searchLike };
      return { notFound: true };
    }

    // If user said "search for ...", also try matching searchbox directly if label match is weak
    const terms = expandTerms(action.target);
    const scored = [];
    for (const item of indexedElements) {
      const score = scoreElement(item, terms, action.type);
      if (score > 0) {
        scored.push({ item, score });
      }
    }

    if (!scored.length && action.type === 'type' && (action.target === 'search' || action.submit)) {
      const searchInput = indexedElements.find((it) =>
        it.inputType === 'search' ||
        it.role === 'searchbox' ||
        /search|query|find/i.test(`${it.label} ${it.placeholder} ${it.name}`) ||
        (it.tag === 'input' && it.inputType === 'text') ||
        it.tag === 'textarea'
      );
      if (searchInput) return { match: searchInput };
    }

    if (!scored.length) {
      return { notFound: true };
    }

    scored.sort((a, b) => b.score - a.score);
    const top = scored[0];

    // Check for genuine ambiguity (multiple distinct elements with virtually identical top score)
    const closeTies = scored.filter((s) => top.score - s.score <= 3 && s.score >= 60);
    if (closeTies.length > 1 && closeTies.length <= 5) {
      // Only disambiguate if they actually have different positions and aren't nested duplicates
      const distinct = [];
      for (const c of closeTies) {
        if (!distinct.some((d) => d.item.el.contains(c.item.el) || c.item.el.contains(d.item.el))) {
          distinct.push(c);
        }
      }
      if (distinct.length > 1) {
        return {
          ambiguous: distinct.map((d) => ({
            index: d.item.index,
            label: d.item.label,
            tag: d.item.tag,
            inViewport: d.item.inViewport
          }))
        };
      }
    }

    return { match: top.item };
  }

  function dispatchPointerClick(el, button = 'left') {
    el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
    flashHighlight(el);
    if (typeof el.focus === 'function') el.focus({ preventScroll: true });

    const rect = el.getBoundingClientRect();
    const clientX = rect.left + rect.width / 2;
    const clientY = rect.top + rect.height / 2;
    const opts = { bubbles: true, cancelable: true, view: window, clientX, clientY };

    if (button === 'right') {
      el.dispatchEvent(new MouseEvent('mousedown', { ...opts, button: 2, buttons: 2 }));
      el.dispatchEvent(new MouseEvent('mouseup', { ...opts, button: 2 }));
      el.dispatchEvent(new MouseEvent('contextmenu', { ...opts, button: 2 }));
      return;
    }

    try {
      el.dispatchEvent(new PointerEvent('pointerdown', { ...opts, button: 0, buttons: 1 }));
    } catch { /* PointerEvent optional */ }
    el.dispatchEvent(new MouseEvent('mousedown', { ...opts, button: 0, buttons: 1 }));
    try {
      el.dispatchEvent(new PointerEvent('pointerup', { ...opts, button: 0 }));
    } catch { /* PointerEvent optional */ }
    el.dispatchEvent(new MouseEvent('mouseup', { ...opts, button: 0 }));

    if (button === 'double') {
      el.click();
      el.dispatchEvent(new MouseEvent('dblclick', { ...opts, detail: 2 }));
    } else {
      el.click();
    }
  }

  function setNativeValue(el, value) {
    const tag = el.tagName.toLowerCase();
    const proto = tag === 'textarea' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    const descriptor = Object.getOwnPropertyDescriptor(proto, 'value');
    if (descriptor && descriptor.set) {
      descriptor.set.call(el, value);
    } else {
      el.value = value;
    }
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function typeIntoElement(el, text, { clearFirst = true, submit = false } = {}) {
    el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
    flashHighlight(el);
    el.focus();

    if (el.isContentEditable) {
      if (clearFirst) el.textContent = '';
      el.textContent = clearFirst ? text : (el.textContent || '') + text;
      el.dispatchEvent(new InputEvent('input', { bubbles: true, data: text, inputType: 'insertText' }));
    } else {
      const nextVal = clearFirst ? text : (el.value || '') + text;
      setNativeValue(el, nextVal);
    }

    if (submit) {
      const keyOpts = { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true };
      el.dispatchEvent(new KeyboardEvent('keydown', keyOpts));
      el.dispatchEvent(new KeyboardEvent('keypress', keyOpts));
      el.dispatchEvent(new KeyboardEvent('keyup', keyOpts));
      const form = el.closest('form');
      if (form) {
        if (typeof form.requestSubmit === 'function') {
          form.requestSubmit();
        } else {
          form.submit();
        }
      }
    }
  }

  function performSelect(el, optionQuery) {
    const q = String(optionQuery || '').toLowerCase().trim();
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    flashHighlight(el);
    el.focus();

    if (el.tagName.toLowerCase() === 'select') {
      const options = Array.from(el.options);
      const match =
        options.find((o) => o.text.trim().toLowerCase() === q || o.value.trim().toLowerCase() === q) ||
        options.find((o) => o.text.trim().toLowerCase().includes(q) || o.value.trim().toLowerCase().includes(q));
      if (!match) return { ok: false, reason: `Option "${optionQuery}" not found` };
      el.value = match.value;
      match.selected = true;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      return { ok: true, selectedLabel: match.text.trim() };
    }

    // Custom combobox/listbox fallback
    el.click();
    const candidates = Array.from(document.querySelectorAll('[role="option"], li, [role="menuitem"]'))
      .filter((opt) => isElementVisible(opt));
    const optMatch = candidates.find((opt) => (opt.innerText || '').toLowerCase().includes(q));
    if (optMatch) {
      optMatch.click();
      return { ok: true, selectedLabel: (optMatch.innerText || optionQuery).trim() };
    }
    return { ok: false, reason: `Option "${optionQuery}" not found` };
  }

  function performCheck(el, checked) {
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    flashHighlight(el);
    if (el.tagName.toLowerCase() === 'input' && (el.type === 'checkbox' || el.type === 'radio')) {
      const desired = checked === 'toggle' ? !el.checked : Boolean(checked);
      if (el.checked !== desired) {
        el.click();
      }
      return desired;
    }
    const currentAria = el.getAttribute('aria-checked') === 'true';
    const desired = checked === 'toggle' ? !currentAria : Boolean(checked);
    if (currentAria !== desired) {
      el.click();
    }
    return desired;
  }

  function findScrollableContainer() {
    const docEl = document.scrollingElement || document.documentElement;
    if (docEl.scrollHeight > window.innerHeight + 20) return window;
    // Look for an inner scrollable main container (common in web apps like Gmail/Slack/SPAs)
    let best = null;
    let bestArea = 0;
    for (const el of document.querySelectorAll('main, [role="main"], div, section')) {
      const st = window.getComputedStyle(el);
      if ((st.overflowY === 'auto' || st.overflowY === 'scroll') && el.scrollHeight > el.clientHeight + 40) {
        const rect = el.getBoundingClientRect();
        const area = rect.width * rect.height;
        if (area > bestArea) {
          bestArea = area;
          best = el;
        }
      }
    }
    return best || window;
  }

  function performScroll(direction, amount = 'page') {
    const container = findScrollableContainer();
    const factor = amount === 'half' ? 0.45 : 0.82;
    const vh = container === window ? window.innerHeight : container.clientHeight;
    const vw = container === window ? window.innerWidth : container.clientWidth;

    const scrollToOpts = (opts) => {
      if (container === window) window.scrollTo(opts);
      else container.scrollTo(opts);
    };
    const scrollByOpts = (opts) => {
      if (container === window) window.scrollBy(opts);
      else container.scrollBy(opts);
    };

    switch (direction) {
      case 'top':
        scrollToOpts({ top: 0, behavior: 'smooth' });
        break;
      case 'bottom': {
        const maxH = container === window ? document.documentElement.scrollHeight : container.scrollHeight;
        scrollToOpts({ top: maxH, behavior: 'smooth' });
        break;
      }
      case 'up':
        scrollByOpts({ top: -Math.round(vh * factor), behavior: 'smooth' });
        break;
      case 'down':
        scrollByOpts({ top: Math.round(vh * factor), behavior: 'smooth' });
        break;
      case 'left':
        scrollByOpts({ left: -Math.round(vw * 0.5), behavior: 'smooth' });
        break;
      case 'right':
        scrollByOpts({ left: Math.round(vw * 0.5), behavior: 'smooth' });
        break;
    }
  }

  function performPressKey(key) {
    const target = document.activeElement && document.activeElement !== document.body
      ? document.activeElement
      : document.body;

    const keyMap = {
      Enter: 13, Escape: 27, Tab: 9, Space: 32, Backspace: 8, Delete: 46,
      ArrowUp: 38, ArrowDown: 40, ArrowLeft: 37, ArrowRight: 39,
      Home: 36, End: 35, PageUp: 33, PageDown: 34
    };
    const code = key === 'Space' ? 'Space' : key;
    const keyCode = keyMap[key] || 0;
    const opts = { key: key === 'Space' ? ' ' : key, code, keyCode, which: keyCode, bubbles: true, cancelable: true };

    target.dispatchEvent(new KeyboardEvent('keydown', opts));
    target.dispatchEvent(new KeyboardEvent('keypress', opts));
    target.dispatchEvent(new KeyboardEvent('keyup', opts));

    if (key === 'Enter') {
      if (target && ['INPUT', 'TEXTAREA'].includes(target.tagName)) {
        const form = target.closest('form');
        if (form) {
          if (typeof form.requestSubmit === 'function') form.requestSubmit();
          else form.submit();
        }
      } else if (target && typeof target.click === 'function' && target !== document.body) {
        target.click();
      }
    } else if (key === 'Tab') {
      const focusables = scanInteractiveElements().map((i) => i.el);
      const idx = focusables.indexOf(target);
      const next = focusables[(idx + 1) % Math.max(1, focusables.length)];
      if (next) {
        next.focus();
        flashHighlight(next);
      }
    } else if (key === 'PageDown') {
      performScroll('down', 'page');
    } else if (key === 'PageUp') {
      performScroll('up', 'page');
    } else if (key === 'Home') {
      performScroll('top');
    } else if (key === 'End') {
      performScroll('bottom');
    } else if (key === 'Escape' && labelsVisible) {
      hideLabels();
    }
  }

  function findTextOnPage(query) {
    if (!query) return { count: 0 };
    const found = window.find(query, false, false, true, false, false, false);
    const sel = window.getSelection();
    if (found && sel && sel.rangeCount > 0) {
      const rect = sel.getRangeAt(0).getBoundingClientRect();
      if (rect && rect.width > 0) {
        const el = sel.anchorNode?.parentElement;
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          flashHighlight(el, '#0ea5e9');
        }
      }
    }
    const bodyText = (document.body?.innerText || '').toLowerCase();
    const q = String(query || '').toLowerCase();
    let count = 0;
    let idx = 0;
    while (q && (idx = bodyText.indexOf(q, idx)) !== -1) {
      count++;
      idx += q.length;
      if (count >= 99) break;
    }
    return { count, found };
  }

  function getPageSnapshot() {
    const items = scanInteractiveElements();
    const selectedText = (window.getSelection()?.toString() || '').trim();
    const headings = Array.from(document.querySelectorAll('h1, h2, h3'))
      .filter((h) => isElementVisible(h))
      .map((h) => (h.innerText || '').replace(/\s+/g, ' ').trim())
      .filter(Boolean)
      .slice(0, 15);
    const mainEl = document.querySelector('main, article, [role="main"]') || document.body;
    const textExcerpt = (mainEl?.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 2000);

    return {
      url: location.href,
      title: document.title,
      selectedText,
      headings,
      textExcerpt,
      elements: items.map(({ index, tag, inputType, role, label, placeholder, value, checked, inViewport }) => ({
        index, tag, inputType, role, label, placeholder, value, checked, inViewport
      }))
    };
  }

  function executeAction(action) {
    switch (action.type) {
      case 'show_labels': {
        const stats = showLabels();
        return { ok: true, type: 'show_labels', count: stats.count, total: stats.total };
      }
      case 'hide_labels': {
        hideLabels();
        return { ok: true, type: 'hide_labels' };
      }
      case 'scroll': {
        performScroll(action.direction, action.amount);
        return { ok: true, type: 'scroll', direction: action.direction };
      }
      case 'scroll_to': {
        const res = resolveTarget(action);
        if (res.match) {
          res.match.el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          flashHighlight(res.match.el);
          return { ok: true, type: 'scroll_to', target: res.match.label };
        }
        // Fallback: search text on page
        const found = findTextOnPage(action.target);
        if (found.count > 0) {
          return { ok: true, type: 'scroll_to', target: action.target };
        }
        return { ok: false, error: 'not_found', target: action.target };
      }
      case 'press_key': {
        performPressKey(action.key);
        return { ok: true, type: 'press_key', key: action.key };
      }
      case 'find_text': {
        const res = findTextOnPage(action.query);
        return { ok: true, type: 'find_text', query: action.query, count: res.count };
      }
      case 'read_page': {
        const snap = getPageSnapshot();
        return { ok: true, type: 'read_page', scope: action.scope || 'summary', snapshot: snap };
      }
      case 'click': {
        const res = resolveTarget(action);
        if (res.ambiguous) {
          return { ok: false, error: 'ambiguous', candidates: res.ambiguous, originalAction: action };
        }
        if (res.notFound || !res.match) {
          return { ok: false, error: 'not_found', target: action.target };
        }
        dispatchPointerClick(res.match.el, action.button || 'left');
        return { ok: true, type: 'click', button: action.button || 'left', target: res.match.label };
      }
      case 'hover': {
        const res = resolveTarget(action);
        if (res.ambiguous) {
          return { ok: false, error: 'ambiguous', candidates: res.ambiguous, originalAction: action };
        }
        if (res.notFound || !res.match) {
          return { ok: false, error: 'not_found', target: action.target };
        }
        const el = res.match.el;
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        flashHighlight(el);
        el.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
        el.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
        return { ok: true, type: 'hover', target: res.match.label };
      }
      case 'type': {
        const res = resolveTarget(action);
        if (res.ambiguous) {
          return { ok: false, error: 'ambiguous', candidates: res.ambiguous, originalAction: action };
        }
        if (res.notFound || !res.match) {
          return { ok: false, error: 'not_found', target: action.target || 'input field' };
        }
        typeIntoElement(res.match.el, action.text ?? '', {
          clearFirst: action.clearFirst !== false,
          submit: Boolean(action.submit)
        });
        return {
          ok: true,
          type: 'type',
          text: action.text ?? '',
          submit: Boolean(action.submit),
          target: res.match.label
        };
      }
      case 'clear': {
        const res = resolveTarget(action);
        if (res.notFound || !res.match) {
          return { ok: false, error: 'not_found', target: action.target || 'input field' };
        }
        typeIntoElement(res.match.el, '', { clearFirst: true, submit: false });
        return { ok: true, type: 'clear', target: res.match.label };
      }
      case 'select': {
        let targetEl = null;
        let targetLabel = action.target || 'dropdown';
        if (action.target || action.index) {
          const res = resolveTarget(action);
          if (res.match) {
            targetEl = res.match.el;
            targetLabel = res.match.label;
          }
        } else {
          // Find any visible <select> containing the option
          scanInteractiveElements();
          const selects = indexedElements.filter((it) => it.tag === 'select' || it.role === 'combobox');
          for (const s of selects) {
            if (s.tag === 'select') {
              const hasOpt = Array.from(s.el.options).some((o) =>
                o.text.toLowerCase().includes(String(action.option || '').toLowerCase())
              );
              if (hasOpt) {
                targetEl = s.el;
                targetLabel = s.label;
                break;
              }
            }
          }
        }
        if (!targetEl) {
          return { ok: false, error: 'not_found', target: action.target || action.option };
        }
        const selRes = performSelect(targetEl, action.option);
        if (!selRes.ok) {
          return { ok: false, error: 'not_found', target: action.option };
        }
        return { ok: true, type: 'select', option: selRes.selectedLabel, target: targetLabel };
      }
      case 'check': {
        const res = resolveTarget(action);
        if (res.ambiguous) {
          return { ok: false, error: 'ambiguous', candidates: res.ambiguous, originalAction: action };
        }
        if (res.notFound || !res.match) {
          return { ok: false, error: 'not_found', target: action.target };
        }
        const finalChecked = performCheck(res.match.el, action.checked);
        return { ok: true, type: 'check', checked: finalChecked, target: res.match.label };
      }
      case 'select_or_click': {
        const res = resolveTarget({ ...action, type: 'click' });
        if (res.match) {
          dispatchPointerClick(res.match.el, 'left');
          return { ok: true, type: 'click', button: 'left', target: res.match.label };
        }
        return { ok: false, error: 'not_found', target: action.target };
      }
      default:
        return { ok: false, error: 'unsupported_action', type: action.type };
    }
  }

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (!msg || typeof msg !== 'object') return;
    if (msg.type === 'VG_PING') {
      sendResponse({ ok: true, labelsVisible });
      return;
    }
    if (msg.type === 'VG_SNAPSHOT') {
      sendResponse({ ok: true, snapshot: getPageSnapshot() });
      return;
    }
    if (msg.type === 'VG_EXECUTE') {
      try {
        const results = [];
        for (const action of msg.actions || []) {
          const result = executeAction(action);
          results.push(result);
          if (!result.ok && result.error === 'ambiguous') break;
        }
        sendResponse({ ok: true, results, labelsVisible });
      } catch (err) {
        sendResponse({ ok: false, error: err?.message || String(err) });
      }
      return;
    }
  });
})();
