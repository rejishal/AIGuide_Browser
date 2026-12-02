import { detectInputLanguage } from './i18n.js';

/**
 * Bilingual synonym map so Malayalam voice commands work on English sites too.
 */
export const BILINGUAL_SYNONYMS = {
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

export function expandTargetTerms(target) {
  if (!target) return [];
  const cleaned = target.trim().replace(/-+$/, '').trim();
  const normalizedChillu = cleaned.replace(/ല്$/u, 'ൽ').replace(/ന്$/u, 'ൻ').replace(/ര്$/u, 'ർ').replace(/ള്$/u, 'ൾ').replace(/ണ്$/u, 'ൺ');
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

function stripQuotes(s) {
  return (s || '').trim().replace(/^["'“”‘’]+|["'“”‘’]+$/g, '').trim();
}

function stripMalayalamLocative(s) {
  if (!s) return '';
  let out = stripQuotes(s);
  // Check longer multi-char suffixes BEFORE bare "-ൽ" so "ിൽ" isn't partially matched by "ൽ"
  if (/(?:യിൽ|വിൽ|ലേക്ക്|ിലേക്ക്|ലേക്കു|ിലേക്കു|ക്ക്|യ്ക്ക്|ന്റെ|യുടെ)$/u.test(out)) {
    out = out.replace(/(?:യിൽ|വിൽ|ലേക്ക്|ിലേക്ക്|ലേക്കു|ിലേക്കു|ക്ക്|യ്ക്ക്|ന്റെ|യുടെ)$/u, '');
  } else if (/(?:ിൽ|ിന്)$/u.test(out)) {
    out = out.replace(/(?:ിൽ|ിന്)$/u, '');
    // When "-ിൽ" attaches to a word ending in virama (e.g. സെർച്ച് + ഇൽ -> സെർച്ചിൽ),
    // restore virama "്" if the stem now ends with a Malayalam consonant.
    if (/[\u0D15-\u0D39]$/u.test(out)) {
      out += '\u0D4D';
    }
  } else if (/-?(?:ൽ|ല്|ന്)$/u.test(out)) {
    out = out.replace(/-?(?:ൽ|ല്|ന്)$/u, '');
  }
  // Manglish locative: -il, -yil
  out = out.replace(/(?:-?yil|-?il)$/i, '');
  return out.replace(/-+$/, '').trim();
}

function parseIndexToken(token) {
  if (!token) return null;
  const m = token.trim().match(/^#?(\d{1,4})$/);
  return m ? Number.parseInt(m[1], 10) : null;
}

function cleanTargetPhrase(raw) {
  let s = stripQuotes(raw);
  s = s.replace(/^(?:the|a|an)\s+/i, '');
  s = s.replace(/\s+(?:button|link|field|box|input|tab|option|checkbox|radio|menu|icon|element|item)$/i, '');
  s = s.replace(/\s+(?:ബട്ടൺ|ലിങ്ക്|ബോക്സ്|ഫീൽഡ്|ടാബ്|മെനു|ഐക്കൺ)$/u, '');
  return s.trim();
}

function normalizeKeyName(raw) {
  const k = (raw || '').trim().toLowerCase();
  const map = {
    'enter': 'Enter', 'return': 'Enter', 'എന്റർ': 'Enter',
    'escape': 'Escape', 'esc': 'Escape', 'എസ്കേപ്': 'Escape', 'എസ്കേപ്പ്': 'Escape',
    'tab': 'Tab', 'ടാബ്': 'Tab',
    'space': 'Space', 'spacebar': 'Space', 'സ്പേസ്': 'Space',
    'backspace': 'Backspace', 'ബാക്ക്സ്പേസ്': 'Backspace',
    'delete': 'Delete', 'ഡിലീറ്റ്': 'Delete',
    'up': 'ArrowUp', 'arrow up': 'ArrowUp', 'arrowup': 'ArrowUp',
    'down': 'ArrowDown', 'arrow down': 'ArrowDown', 'arrowdown': 'ArrowDown',
    'left': 'ArrowLeft', 'arrow left': 'ArrowLeft', 'arrowleft': 'ArrowLeft',
    'right': 'ArrowRight', 'arrow right': 'ArrowRight', 'arrowright': 'ArrowRight',
    'home': 'Home', 'end': 'End',
    'page up': 'PageUp', 'pageup': 'PageUp',
    'page down': 'PageDown', 'pagedown': 'PageDown'
  };
  return map[k] || null;
}

function splitChainedCommands(input) {
  // Split only on explicit clause separators outside quotes
  const parts = [];
  let current = '';
  let quote = null;
  const text = input.trim();

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if ((ch === '"' || ch === "'" || ch === '“' || ch === '”') && (!quote || quote === ch || (quote === '“' && ch === '”'))) {
      quote = quote ? null : ch;
      current += ch;
      continue;
    }
    if (!quote) {
      const rest = text.slice(i);
      const sepMatch = rest.match(/^(?:\s*;\s*|\s+(?:and then|then|after that|and)\s+|\s+(?:എന്നിട്ട്|അതിനുശേഷം|ശേഷം)\s+)/i);
      if (sepMatch) {
        if (current.trim()) parts.push(current.trim());
        current = '';
        i += sepMatch[0].length - 1;
        continue;
      }
    }
    current += ch;
  }
  if (current.trim()) parts.push(current.trim());
  return parts.length ? parts : [text];
}

export function parseOrdinalChoice(input) {
  const s = (input || '').trim().toLowerCase();
  const numMatch = s.match(/^(?:option|choice|number|#)?\s*(\d{1,3})$/i);
  if (numMatch) return Number.parseInt(numMatch[1], 10);
  if (/^(?:the\s+)?(?:first|1st)(?:\s+one)?$|^ആദ്യത്തേത്$/iu.test(s)) return 1;
  if (/^(?:the\s+)?(?:second|2nd)(?:\s+one)?$|^രണ്ടാമത്തേത്$/iu.test(s)) return 2;
  if (/^(?:the\s+)?(?:third|3rd)(?:\s+one)?$|^മൂന്നാമത്തേത്$/iu.test(s)) return 3;
  if (/^(?:the\s+)?(?:fourth|4th)(?:\s+one)?$|^നാലാമത്തേത്$/iu.test(s)) return 4;
  if (/^(?:the\s+)?(?:fifth|5th)(?:\s+one)?$|^അഞ്ചാമത്തേത്$/iu.test(s)) return 5;
  return null;
}

function parseSingleClause(clause) {
  const raw = clause.trim();
  if (!raw) return null;
  const lower = raw.toLowerCase();

  // 0. Voice Assistant Control & Conversational Meta-Intents
  if (/^(?:stop\s+listening|pause(?:\s+listening|\s+voice)?|mute(?:\s+mic)?|be\s+quiet|shut\s+up)$/i.test(raw) ||
      /^(?:കേൾക്കുന്നത്\s*നിർത്തുക|ശബ്ദം\s*നിർത്തുക|മതി|നിർത്തുക|നിർത്തൂ|മ്യൂട്ട്)$/u.test(raw)) {
    return { type: 'voice_control', command: 'stop_listening' };
  }
  if (/^(?:exit\s+voice\s+mode|leave\s+voice\s+mode|switch\s+to\s+chat(?:\s+mode)?|open\s+chat(?:\s+mode)?|chat\s+mode|text\s+mode)$/i.test(raw) ||
      /(?:ചാറ്റ്\s*(?:മോഡിലേക്ക്|വ്യൂവിലേക്ക്)\s*മാറുക|ചാറ്റ്\s*തുറക്കുക|വോയ്സ്\s*മോഡ്\s*നിർത്തുക)/u.test(raw)) {
    return { type: 'voice_control', command: 'exit_voice_mode' };
  }
  if (/^(?:enter\s+voice\s+mode|start\s+voice\s+mode|open\s+voice\s+mode|voice\s+mode|live\s+voice(?:\s+mode)?)$/i.test(raw) ||
      /^(?:വോയ്സ്\s*മോഡ്\s*(?:തുറക്കുക|ഓൺ\s*ചെയ്യുക)|വോയ്സ്\s*മോഡ്)$/u.test(raw)) {
    return { type: 'voice_control', command: 'enter_voice_mode' };
  }
  if (/^(?:switch\s+to\s+malayalam|speak\s+(?:in\s+)?malayalam|malayalam\s+mode|use\s+malayalam)$/i.test(raw) ||
      /(?:മലയാളത്തിലേക്ക്\s*മാറുക|മലയാളത്തിൽ\s*സംസാരിക്കുക|മലയാളം\s*മതി)/u.test(raw)) {
    return { type: 'voice_control', command: 'switch_lang', lang: 'ml' };
  }
  if (/^(?:switch\s+to\s+english|speak\s+(?:in\s+)?english|english\s+mode|use\s+english)$/i.test(raw) ||
      /(?:ഇംഗ്ലീഷിലേക്ക്\s*മാറുക|ഇംഗ്ലീഷിൽ\s*സംസാരിക്കുക|ഇംഗ്ലീഷ്\s*മതി)/u.test(raw)) {
    return { type: 'voice_control', command: 'switch_lang', lang: 'en' };
  }
  if (/^(?:cancel|never\s*mind|forget\s+it|none\s+of\s+them)[\s!.]*$/i.test(raw) ||
      /^(?:വേണ്ട|കാൻസൽ|ഒഴിവാക്കൂ)[\s!.]*$/u.test(raw)) {
    return { type: 'voice_control', command: 'cancel' };
  }

  // 1. Greetings & Conversational Replies
  if (/^(?:hi|hello|hey|good morning|good afternoon|good evening|namaskaram|നമസ്കാരം|ഹലോ|ഹായ്)[\s!?.]*$/iu.test(raw)) {
    return { type: 'greeting' };
  }
  if (/^(?:who\s+are\s+you|what\s+is\s+your\s+name|what\s+are\s+you|introduce\s+yourself)[\s?!.]*$/i.test(raw) ||
      /(?:നീ\s*ആരാണ്|ആരാണ്\s*നീ|നിന്റെ\s*പേരെന്താണ്|നിങ്ങൾ\s*ആരാണ്)/u.test(raw)) {
    return { type: 'conversational', intent: 'identity' };
  }
  if (/^(?:thank\s+you|thanks(?:\s+a\s+lot)?|great\s+job|good\s+job|awesome|nice|cool)[\s!.]*$/i.test(raw) ||
      /^(?:നന്ദി|വളരെ\s*നന്ദി|കൊള്ളാം|വളരെ\s*നല്ലത്)[\s!.]*$/u.test(raw)) {
    return { type: 'conversational', intent: 'thanks' };
  }
  if (/^(?:repeat(?:\s+that)?|say\s+that\s+again|what\s+did\s+you\s+say|pardon)[\s?!.]*$/i.test(raw) ||
      /(?:ഒന്നുകൂടി\s*പറയൂ|വീണ്ടും\s*പറയൂ|ആവർത്തിക്കുക)/u.test(raw)) {
    return { type: 'conversational', intent: 'repeat' };
  }

  // 2. Help
  if (/^(?:help|what\s+can\s+you\s+do|how\s+do\s+you\s+work|commands|സഹായം|എന്തൊക്കെ\s*ചെയ്യാം|എന്തൊക്കെ\s*ചെയ്യാൻ\s*കഴിയും|സഹായിക്കുക)[\s?!.]*$/iu.test(raw)) {
    return { type: 'help' };
  }

  // 3. Show / Hide numbered labels
  if (/^(?:show|display|turn on|enable)\s+(?:the\s+)?(?:numbers?|labels?|badges?|tags?|hints?|indices)(?:\s+on\s+(?:the\s+)?page)?$/i.test(raw) ||
      /(?:നമ്പറുകൾ|നമ്പർ|ലേബലുകൾ|ലേബൽ)\s*(?:കാണിക്കുക|കാണിക്കൂ|ഓൺ\s*ചെയ്യുക|ഇടുക)/u.test(raw) ||
      /^(?:number|numbers|labels)\s+kaanikk/i.test(raw)) {
    return { type: 'show_labels' };
  }
  if (/^(?:hide|remove|turn off|disable|clear)\s+(?:the\s+)?(?:numbers?|labels?|badges?|tags?|hints?|indices)$/i.test(raw) ||
      /(?:നമ്പറുകൾ|നമ്പർ|ലേബലുകൾ|ലേബൽ)\s*(?:മറയ്ക്കുക|മറയ്ക്കൂ|നീക്കുക|ഓഫ്\s*ചെയ്യുക|കളയുക)/u.test(raw) ||
      /^(?:number|numbers|labels)\s+maraykk/i.test(raw)) {
    return { type: 'hide_labels' };
  }

  // 4. Read / Inspect / Conversational Page Q&A
  if (/^(?:read|summarize|describe|explain)\s+(?:the\s+|this\s+)?(?:page|screen|website|site|article|selection|selected text)/i.test(raw) ||
      /(?:what(?:'s| is)\s+(?:on\s+)?(?:this|the)\s+(?:page|screen|website|site)(?:\s+about)?)|(?:tell\s+me\s+about\s+this\s+(?:page|site|website))|(?:what\s+(?:buttons|links|forms|options)\s+(?:are|do\s+i\s+have)\s+here)/i.test(raw) ||
      /^(?:list|show)\s+(?:all\s+)?(?:links|headings|buttons|inputs|forms)$/i.test(raw) ||
      /(?:പേജ്|സ്ക്രീൻ|ഇത്|വെബ്സൈറ്റ്)\s*(?:വായിക്കുക|വായിക്കൂ|വിവരിക്കുക|സംഗ്രഹിക്കുക|സംഗ്രഹിക്കൂ)|ഈ\s*(?:പേജിൽ|സൈറ്റിൽ)\s*എന്തൊക്കെ|ഈ\s*പേജ്\s*എന്തിനെക്കുറിച്ചാണ്|തിരഞ്ഞെടുത്ത\s*ഭാഗം\s*വായിക്കുക/u.test(raw)) {
    let scope = 'summary';
    if (/\b(?:selection|selected)\b|തിരഞ്ഞെടുത്ത/iu.test(raw)) scope = 'selection';
    else if (/\blinks?\b|ലിങ്കുകൾ/iu.test(raw)) scope = 'links';
    else if (/\bheadings?\b|തലക്കെട്ടുകൾ/iu.test(raw)) scope = 'headings';
    else if (/\b(?:forms?|inputs?|fields?)\b|ഫോമുകൾ/iu.test(raw)) scope = 'forms';
    else if (/\bbuttons?\b|ബട്ടണുകൾ/iu.test(raw)) scope = 'summary';
    return { type: 'read_page', scope };
  }

  // 5. Navigation: back, forward, reload, new tab, close tab, open url
  if (/^(?:go\s+)?back(?:\s+page)?$|^previous\s+page$/i.test(raw) ||
      /^(?:പുറകോട്ട്|പിന്നിലേക്ക്|തിരികെ|മുൻപത്തെ\s*പേജിലേക്ക്)\s*(?:പോകുക|പോകൂ|മടങ്ങുക)?$/u.test(raw) ||
      /^(?:purakottu|thirike)\s*(?:po|pokuka)?$/i.test(raw)) {
    return { type: 'navigate', action: 'back' };
  }
  if (/^(?:go\s+)?forward(?:\s+page)?$|^next\s+page$/i.test(raw) ||
      /^(?:മുന്നോട്ട്|അടുത്ത\s*പേജിലേക്ക്)\s*(?:പോകുക|പോകൂ)?$/u.test(raw) ||
      /^munnottu\s*(?:po|pokuka)?$/i.test(raw)) {
    return { type: 'navigate', action: 'forward' };
  }
  if (/^(?:reload|refresh)(?:\s+(?:the\s+)?page)?$/i.test(raw) ||
      /(?:പേജ്\s*)?(?:റീലോഡ്|റീഫ്രഷ്|വീണ്ടും\s*ലോഡ്)\s*(?:ചെയ്യുക|ചെയ്യൂ)?/u.test(raw)) {
    return { type: 'navigate', action: 'reload' };
  }
  if (/^(?:open\s+)?new\s+tab$/i.test(raw) ||
      /പുതിയ\s*ടാബ്\s*(?:തുറക്കുക|തുറക്കൂ|എടുക്കുക)/u.test(raw)) {
    return { type: 'navigate', action: 'new_tab' };
  }
  if (/^close\s+(?:this\s+|current\s+)?tab$/i.test(raw) ||
      /(?:ഈ\s*)?ടാബ്\s*(?:അടയ്ക്കുക|അടയ്ക്കൂ|ക്ലോസ്\s*ചെയ്യുക)/u.test(raw)) {
    return { type: 'navigate', action: 'close_tab' };
  }

  // Open URL (English & Malayalam)
  let m = raw.match(/^(?:open|go\s+to|navigate\s+to|visit)\s+((?:https?:\/\/)?[a-z0-9.-]+\.[a-z]{2,}(?:\/\S*)?)$/i);
  if (m) {
    return { type: 'navigate', action: 'open_url', url: m[1] };
  }
  m = raw.match(/^((?:https?:\/\/)?[a-z0-9.-]+\.[a-z]{2,}(?:\/\S*)?)\s*(?:തുറക്കുക|തുറക്കൂ|സന്ദർശിക്കുക)$/iu);
  if (m) {
    return { type: 'navigate', action: 'open_url', url: m[1] };
  }

  // 6. Scroll commands
  if (/^(?:scroll|go|move|jump)\s+(?:to\s+(?:the\s+)?)?(?:top|beginning|start)(?:\s+of\s+(?:the\s+)?page)?$/i.test(raw) ||
      /(?:ഏറ്റവും\s*മുകളിൽ|ഏറ്റവും\s*മുകളിലേക്ക്|പേജിന്റെ\s*മുകളിൽ|മുകളറ്റത്ത്)\s*(?:പോകുക|പോകൂ|സ്ക്രോൾ\s*ചെയ്യുക)?/u.test(raw)) {
    return { type: 'scroll', direction: 'top' };
  }
  if (/^(?:scroll|go|move|jump)\s+(?:to\s+(?:the\s+)?)?(?:bottom|end)(?:\s+of\s+(?:the\s+)?page)?$/i.test(raw) ||
      /(?:ഏറ്റവും\s*താഴെ|ഏറ്റവും\s*താഴേക്ക്|പേജിന്റെ\s*താഴെ|താഴറ്റത്ത്)\s*(?:പോകുക|പോകൂ|സ്ക്രോൾ\s*ചെയ്യുക)?/u.test(raw)) {
    return { type: 'scroll', direction: 'bottom' };
  }
  m = raw.match(/^(?:scroll|page)\s+(up|down|left|right)(?:\s+(a\s+little|a\s+bit|half|more))?$/i);
  if (m) {
    return { type: 'scroll', direction: m[1].toLowerCase(), amount: /little|bit|half/i.test(m[2] || '') ? 'half' : 'page' };
  }
  if (/^(?:scroll\s+down|page\s+down)$/i.test(raw) ||
      /(?:താഴോട്ട്|താഴേക്ക്|താഴെ)\s*(?:സ്ക്രോൾ|നീക്കുക|നീങ്ങുക)\s*(?:ചെയ്യുക|ചെയ്യൂ)?/u.test(raw) ||
      /^(?:thazhottu|thazhekku|thazhe)\s*(?:scroll|neekkuka)?/i.test(raw)) {
    return { type: 'scroll', direction: 'down', amount: 'page' };
  }
  if (/^(?:scroll\s+up|page\s+up)$/i.test(raw) ||
      /(?:മുകളിലോട്ട്|മുകളിലേക്ക്|മുകളിൽ)\s*(?:സ്ക്രോൾ|നീക്കുക|നീങ്ങുക)\s*(?:ചെയ്യുക|ചെയ്യൂ)?/u.test(raw) ||
      /^(?:mukalilottu|mukalilekku|mukalil)\s*(?:scroll|neekkuka)?/i.test(raw)) {
    return { type: 'scroll', direction: 'up', amount: 'page' };
  }
  if (/(?:ഇടത്തോട്ട്|ഇടത്തേക്ക്)\s*(?:സ്ക്രോൾ|നീക്കുക)/u.test(raw)) {
    return { type: 'scroll', direction: 'left', amount: 'page' };
  }
  if (/(?:വലത്തോട്ട്|വലത്തേക്ക്)\s*(?:സ്ക്രോൾ|നീക്കുക)/u.test(raw)) {
    return { type: 'scroll', direction: 'right', amount: 'page' };
  }
  m = raw.match(/^scroll\s+to\s+(.+)$/i);
  if (m) {
    const target = cleanTargetPhrase(m[1]);
    return { type: 'scroll_to', target, index: parseIndexToken(target) };
  }
  m = raw.match(/^(.+?)(?:ലേക്ക്|ിലേക്ക്)\s*(?:സ്ക്രോൾ\s*ചെയ്യുക|പോകുക)$/u);
  if (m) {
    const target = cleanTargetPhrase(m[1]);
    return { type: 'scroll_to', target, index: parseIndexToken(target) };
  }

  // 7. Press key
  m = raw.match(/^(?:press|hit|tap)\s+(?:the\s+)?(enter|return|escape|esc|tab|space|spacebar|backspace|delete|page\s*up|page\s*down|home|end|arrow\s*(?:up|down|left|right)|up|down|left|right)(?:\s+key)?$/i);
  if (m) {
    const key = normalizeKeyName(m[1]);
    if (key) return { type: 'press_key', key };
  }
  m = raw.match(/^(എന്റർ|എസ്കേപ്|എസ്കേപ്പ്|ടാബ്|സ്പേസ്|ബാക്ക്സ്പേസ്|ഡിലീറ്റ്|enter|escape|esc|tab|space)\s*(?:കീ\s*)?(?:അമർത്തുക|അമർത്തൂ|പ്രസ്സ്\s*ചെയ്യുക)$/iu);
  if (m) {
    const key = normalizeKeyName(m[1]);
    if (key) return { type: 'press_key', key };
  }

  // 8. Find / highlight text on page
  m = raw.match(/^find\s+(?:text\s+)?["']?(.+?)["']?(?:\s+on\s+(?:the\s+)?page)?$/i);
  if (m) {
    return { type: 'find_text', query: stripQuotes(m[1]) };
  }
  m = raw.match(/^(?:പേജിൽ\s+)?["'“]?(.+?)["'”]?\s*(?:കണ്ടെത്തുക|കണ്ടുപിടിക്കുക)$/u);
  if (m) {
    return { type: 'find_text', query: stripQuotes(m[1]) };
  }

  // 9. Clear input
  m = raw.match(/^(?:clear|empty|erase)\s+(.+)$/i);
  if (m) {
    const target = cleanTargetPhrase(m[1]);
    return { type: 'clear', target, index: parseIndexToken(target) };
  }
  m = raw.match(/^(.+?)\s*(?:ക്ലിയർ|മായ്ക്കുക|ശൂന്യമാക്കുക)\s*(?:ചെയ്യുക|ചെയ്യൂ)?$/u);
  if (m) {
    const target = cleanTargetPhrase(stripMalayalamLocative(m[1]));
    return { type: 'clear', target, index: parseIndexToken(target) };
  }

  // 10. Check / Uncheck / Toggle
  m = raw.match(/^(uncheck|deselect|untick)\s+(.+)$/i);
  if (m) {
    const target = cleanTargetPhrase(m[2]);
    return { type: 'check', checked: false, target, index: parseIndexToken(target) };
  }
  m = raw.match(/^(check|tick)\s+(.+)$/i);
  if (m) {
    const target = cleanTargetPhrase(m[2]);
    return { type: 'check', checked: true, target, index: parseIndexToken(target) };
  }
  m = raw.match(/^(.+?)\s*(?:അൺചെക്ക്|ഒഴിവാക്കുക)\s*(?:ചെയ്യുക|ചെയ്യൂ)?$/u);
  if (m) {
    const target = cleanTargetPhrase(m[1]);
    return { type: 'check', checked: false, target, index: parseIndexToken(target) };
  }
  m = raw.match(/^(.+?)\s*(?:ചെക്ക്|ടിക്ക്)\s*(?:ചെയ്യുക|ചെയ്യൂ)?$/u);
  if (m) {
    const target = cleanTargetPhrase(m[1]);
    return { type: 'check', checked: true, target, index: parseIndexToken(target) };
  }

  // 11. Select option in dropdown
  m = raw.match(/^(?:select|choose|pick)\s+["']?(.+?)["']?\s+(?:from|in|under|on)\s+(.+)$/i);
  if (m) {
    const target = cleanTargetPhrase(m[2]);
    return { type: 'select', option: stripQuotes(m[1]), target, index: parseIndexToken(target) };
  }
  m = raw.match(/^(.+?(?:യിൽ|വിൽ|ിൽ|ൽ))\s+(?:നിന്ന്\s+)?["'“]?(.+?)["'”]?\s*(?:തിരഞ്ഞെടുക്കുക|സെലക്ട്\s*ചെയ്യുക)$/u);
  if (m) {
    const target = cleanTargetPhrase(stripMalayalamLocative(m[1]));
    return { type: 'select', option: stripQuotes(m[2]), target, index: parseIndexToken(target) };
  }
  m = raw.match(/^(?:select|choose)\s+(.+)$/i);
  if (m) {
    return { type: 'select', option: stripQuotes(m[1]), target: null };
  }

  // 12. Search / Type / Fill (English)
  // e.g. "search for wireless mouse" / "search wireless mouse"
  m = raw.match(/^search\s+(?:for\s+)?(.+)$/i);
  if (m) {
    return { type: 'type', text: stripQuotes(m[1]), target: 'search', submit: true };
  }
  // e.g. "type hello in search" / "enter john@doe.com into email" / "fill password with 1234"
  m = raw.match(/^(?:type|enter|write|input)\s+["']?(.+?)["']?\s+(?:in|into|on|inside|to)\s+(.+)$/i);
  if (m) {
    const target = cleanTargetPhrase(m[2]);
    return { type: 'type', text: stripQuotes(m[1]), target, index: parseIndexToken(target), submit: false };
  }
  m = raw.match(/^(?:fill|set)\s+(.+?)\s+(?:with|to|as)\s+["']?(.+?)["']?$/i);
  if (m) {
    const target = cleanTargetPhrase(m[1]);
    return { type: 'type', text: stripQuotes(m[2]), target, index: parseIndexToken(target), submit: false };
  }
  m = raw.match(/^(?:type|write)\s+["']?(.+?)["']?$/i);
  if (m) {
    return { type: 'type', text: stripQuotes(m[1]), target: null, submit: false };
  }

  // 12b. Malayalam & Manglish Type / Search
  // e.g. "സെർച്ചിൽ ലാപ്ടോപ്പ് തിരയുക" or "ലാപ്ടോപ്പ് തിരയുക"
  m = raw.match(/^(.+?(?:യിൽ|വിൽ|ിൽ|ൽ))\s+["'“]?(.+?)["'”]?\s*(?:എന്ന്\s*)?(?:തിരയുക|തിരയൂ|സെർച്ച്\s*ചെയ്യുക)$/u);
  if (m) {
    const target = cleanTargetPhrase(stripMalayalamLocative(m[1]));
    return { type: 'type', text: stripQuotes(m[2]), target, index: parseIndexToken(target), submit: true };
  }
  m = raw.match(/^["'“]?(.+?)["'”]?\s*(?:എന്ന്\s*)?(?:തിരയുക|തിരയൂ|സെർച്ച്\s*ചെയ്യുക)$/u);
  if (m) {
    return { type: 'type', text: stripQuotes(m[1]), target: 'search', submit: true };
  }
  // e.g. "സെർച്ചിൽ hello എന്ന് ടൈപ്പ് ചെയ്യുക" or "ഇമെയിലിൽ a@b.com എഴുതുക"
  m = raw.match(/^(.+?(?:യിൽ|വിൽ|ിൽ|ൽ))\s+["'“]?(.+?)["'”]?\s*(?:എന്ന്\s*)?(?:ടൈപ്പ്\s*ചെയ്യുക|ടൈപ്പ്\s*ചെയ്യൂ|എഴുതുക|എഴുതൂ|നൽകുക)$/u);
  if (m) {
    const target = cleanTargetPhrase(stripMalayalamLocative(m[1]));
    return { type: 'type', text: stripQuotes(m[2]), target, index: parseIndexToken(target), submit: false };
  }
  // e.g. "hello എന്ന് ടൈപ്പ് ചെയ്യുക"
  m = raw.match(/^["'“]?(.+?)["'”]?\s*(?:എന്ന്\s*)?(?:ടൈപ്പ്\s*ചെയ്യുക|ടൈപ്പ്\s*ചെയ്യൂ|എഴുതുക|എഴുതൂ)$/u);
  if (m) {
    return { type: 'type', text: stripQuotes(m[1]), target: null, submit: false };
  }
  // Manglish search/type: "<query> thirayuka" / "<target>il <text> type cheyyuka"
  m = raw.match(/^(.+?(?:yil|il))\s+["']?(.+?)["']?\s+(?:type|ezhuthuka)\s*(?:cheyyu|cheyyuka)?$/i);
  if (m) {
    const target = cleanTargetPhrase(stripMalayalamLocative(m[1]));
    return { type: 'type', text: stripQuotes(m[2]), target, index: parseIndexToken(target), submit: false };
  }
  m = raw.match(/^["']?(.+?)["']?\s+thiray(?:u|uka)$/i);
  if (m) {
    return { type: 'type', text: stripQuotes(m[1]), target: 'search', submit: true };
  }

  // 13. Hover
  m = raw.match(/^(?:hover(?:\s+over)?|mouse\s+over|point\s+to)\s+(.+)$/i);
  if (m) {
    const target = cleanTargetPhrase(m[1]);
    return { type: 'hover', target, index: parseIndexToken(target) };
  }
  m = raw.match(/^(.+?(?:യിൽ|വിൽ|ിൽ|ൽ)|.+?)(?:\s*(?:ന്|ിന്)\s*മുകളിൽ)?\s*(?:മൗസ്\s*വയ്ക്കുക|ഹോവർ\s*ചെയ്യുക)$/u);
  if (m) {
    const target = cleanTargetPhrase(stripMalayalamLocative(m[1]));
    return { type: 'hover', target, index: parseIndexToken(target) };
  }

  // 14. Double click / Right click / Click / Tap / Open element
  m = raw.match(/^(?:double[\s-]?click)\s+(?:on\s+)?(.+)$/i);
  if (m) {
    const target = cleanTargetPhrase(m[1]);
    return { type: 'click', target, index: parseIndexToken(target), button: 'double' };
  }
  m = raw.match(/^(?:right[\s-]?click|context\s+click)\s+(?:on\s+)?(.+)$/i);
  if (m) {
    const target = cleanTargetPhrase(m[1]);
    return { type: 'click', target, index: parseIndexToken(target), button: 'right' };
  }
  m = raw.match(/^(?:click|tap|press|hit|open)\s+(?:on\s+)?(?:number\s+|#\s*)?(.+)$/i);
  if (m) {
    const target = cleanTargetPhrase(m[1]);
    return { type: 'click', target, index: parseIndexToken(target), button: 'left' };
  }

  // Malayalam click / double click / right click
  m = raw.match(/^(.+?)\s*(?:ഡബിൾ\s*ക്ലിക്ക്|ഇരട്ട\s*ക്ലിക്ക്)\s*(?:ചെയ്യുക|ചെയ്യൂ)?$/u);
  if (m) {
    const target = cleanTargetPhrase(m[1]);
    return { type: 'click', target, index: parseIndexToken(target), button: 'double' };
  }
  m = raw.match(/^(.+?)\s*(?:റൈറ്റ്\s*ക്ലിക്ക്|വലത്\s*ക്ലിക്ക്)\s*(?:ചെയ്യുക|ചെയ്യൂ)?$/u);
  if (m) {
    const target = cleanTargetPhrase(m[1]);
    return { type: 'click', target, index: parseIndexToken(target), button: 'right' };
  }
  m = raw.match(/^(?:ക്ലിക്ക്|അമർത്തുക|തുറക്കുക)\s+(.+)$/u);
  if (m) {
    const target = cleanTargetPhrase(m[1]);
    return { type: 'click', target, index: parseIndexToken(target), button: 'left' };
  }
  m = raw.match(/^(.+?)\s*(?:ക്ലിക്ക്\s*ചെയ്യുക|ക്ലിക്ക്\s*ചെയ്യൂ|ക്ലിക്ക്|അമർത്തുക|അമർത്തൂ|തുറക്കുക|തുറക്കൂ)$/u);
  if (m) {
    const target = cleanTargetPhrase(m[1]);
    return { type: 'click', target, index: parseIndexToken(target), button: 'left' };
  }

  // Manglish click: "<target> click cheyyu" / "<target> amarthu" / "<target> thurakku"
  m = raw.match(/^(.+?)\s+(?:click\s*cheyy(?:u|uka)|amarth(?:u|uka)|thurakk(?:u|uka))$/i);
  if (m) {
    const target = cleanTargetPhrase(m[1]);
    return { type: 'click', target, index: parseIndexToken(target), button: 'left' };
  }

  // 15. Bare number like "5" or "#5" -> click #5
  const bareIdx = parseIndexToken(raw);
  if (bareIdx !== null) {
    return { type: 'click', target: String(bareIdx), index: bareIdx, button: 'left' };
  }

  // 16. Malayalam bare "തിരഞ്ഞെടുക്കുക" fallback -> select/click
  m = raw.match(/^(.+?)\s*(?:തിരഞ്ഞെടുക്കുക|തിരഞ്ഞെടുക്കൂ)$/u);
  if (m) {
    const target = cleanTargetPhrase(m[1]);
    return { type: 'select_or_click', target, index: parseIndexToken(target) };
  }

  // Unknown
  if (lower.length > 0) {
    return { type: 'unknown', raw };
  }
  return null;
}

export function parseCommand(input, preferredLang = 'en') {
  const language = detectInputLanguage(input, preferredLang);
  const clauses = splitChainedCommands(input);
  const actions = [];
  for (const clause of clauses) {
    const parsed = parseSingleClause(clause);
    if (parsed) actions.push(parsed);
  }
  return { language, actions };
}
