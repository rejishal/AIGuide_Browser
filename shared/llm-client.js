const SYSTEM_PROMPT = `You are VoiceGuide AI, a bilingual (English and Malayalam / മലയാളം) conversational browser assistant embedded in a Chrome extension.
Your job is to help the user perform ANY manual activity on the active web page, or answer questions about the current page.

You will receive:
1. The user's language preference ("en" or "ml") and their latest message.
2. A structured snapshot of the current web page (url, title, visible text summary, and interactive elements with numeric index "id").

Respond ONLY with a valid JSON object matching this schema:
{
  "reply": "Short, helpful conversational reply in the user's language (English or Malayalam).",
  "actions": [
    // Zero or more actions to execute in sequence on the browser tab:
    // { "type": "click", "index": 5, "target": "Sign In", "button": "left" | "double" | "right" }
    // { "type": "hover", "index": 3, "target": "Menu" }
    // { "type": "type", "index": 2, "target": "Search", "text": "laptops", "submit": true, "clearFirst": true }
    // { "type": "clear", "index": 2, "target": "Search" }
    // { "type": "select", "index": 7, "target": "Country", "option": "India" }
    // { "type": "check", "index": 9, "target": "Remember me", "checked": true }
    // { "type": "scroll", "direction": "down" | "up" | "left" | "right" | "top" | "bottom", "amount": "page" | "half" }
    // { "type": "scroll_to", "index": 12, "target": "Pricing" }
    // { "type": "press_key", "key": "Enter" | "Escape" | "Tab" | "Space" | "Backspace" | "ArrowDown" | "ArrowUp" | "ArrowLeft" | "ArrowRight" | "Home" | "End" | "PageDown" | "PageUp" }
    // { "type": "navigate", "action": "back" | "forward" | "reload" | "new_tab" | "close_tab" | "open_url", "url": "https://..." }
    // { "type": "show_labels" }
    // { "type": "hide_labels" }
    // { "type": "find_text", "query": "..." }
  ]
}

Rules:
- Prefer matching elements by their exact "index" from the interactive elements list when available, and also include "target" as a fallback label.
- If the user asks a question about the page (e.g. summarize, what links are here, explain) or a general conversational question, answer helpfully in "reply" and leave "actions" as [].
- If the user writes or speaks in Malayalam (or UI language is "ml"), write "reply" in natural Malayalam. Otherwise write "reply" in English.
- If Voice Mode is active, write "reply" in short, warm, spoken-friendly sentences (1-3 sentences, no markdown bullets, asterisks, or emojis) so it sounds natural when read aloud like Gemini Live.
- If an element is ambiguous, ask a brief clarifying question in "reply" and leave "actions" as [].`;

function extractJson(text) {
  const trimmed = (text || '').trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  try {
    return JSON.parse(candidate);
  } catch {
    const start = candidate.indexOf('{');
    const end = candidate.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return JSON.parse(candidate.slice(start, end + 1));
    }
    throw new Error('Invalid JSON response from AI model');
  }
}

function formatSnapshot(snapshot) {
  if (!snapshot) return 'No page snapshot available.';
  const elements = (snapshot.elements || []).slice(0, 80).map((el) => ({
    id: el.index,
    tag: el.tag,
    type: el.inputType || undefined,
    role: el.role || undefined,
    label: el.label,
    placeholder: el.placeholder || undefined,
    value: el.value || undefined,
    checked: typeof el.checked === 'boolean' ? el.checked : undefined
  }));
  return JSON.stringify({
    url: snapshot.url,
    title: snapshot.title,
    selectedText: snapshot.selectedText || undefined,
    headings: (snapshot.headings || []).slice(0, 12),
    textExcerpt: (snapshot.textExcerpt || '').slice(0, 1500),
    elements
  });
}

export async function runAgentTurn({
  provider = 'gemini',
  apiKey,
  model,
  userMessage,
  language = 'en',
  voiceMode = false,
  snapshot,
  history = []
}) {
  if (!apiKey) {
    throw new Error('API key is required for AI Agent Mode.');
  }

  const userPayload = `Language: ${language === 'ml' ? 'Malayalam (ml)' : 'English (en)'}\nVoice Mode: ${voiceMode ? 'true (reply concisely for speech)' : 'false'}\nUser request: ${userMessage}\n\nActive page snapshot:\n${formatSnapshot(snapshot)}`;

  if (provider === 'openai') {
    const chosenModel = model || 'gpt-4o-mini';
    const messages = [
      { role: 'system', content: SYSTEM_PROMPT },
      ...history.slice(-6).map((h) => ({ role: h.role === 'user' ? 'user' : 'assistant', content: h.text })),
      { role: 'user', content: userPayload }
    ];

    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: chosenModel,
        messages,
        temperature: 0.2,
        response_format: { type: 'json_object' }
      })
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`OpenAI API error (${res.status}): ${errText.slice(0, 200)}`);
    }
    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content || '{}';
    const parsed = extractJson(content);
    return {
      reply: parsed.reply || '',
      actions: Array.isArray(parsed.actions) ? parsed.actions : []
    };
  }

  // Default: Google Gemini
  let chosenModel = (model || 'gemini-3.5-flash-lite').trim().replace(/^models\//, '');
  if (chosenModel === 'gemini-2.5-flash') {
    chosenModel = 'gemini-3.5-flash-lite';
  }
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(chosenModel)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const contents = [
    ...history.slice(-6).map((h) => ({
      role: h.role === 'user' ? 'user' : 'model',
      parts: [{ text: h.text }]
    })),
    { role: 'user', parts: [{ text: userPayload }] }
  ];

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
      contents,
      generationConfig: {
        temperature: 0.2,
        responseMimeType: 'application/json'
      }
    })
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API error (${res.status}): ${errText.slice(0, 200)}`);
  }
  const data = await res.json();
  const content = data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
  const parsed = extractJson(content);
  return {
    reply: parsed.reply || '',
    actions: Array.isArray(parsed.actions) ? parsed.actions : []
  };
}

