// POST /api/ask: the Gemini part of Hoshyar.
// The browser never sees the API key: it sends the risk result here, and this
// function calls Google's Gemini API with GEMINI_API_KEY from the server's environment.
//
// Body (JSON):
//   { mode: "advice" | "chat" | "photo",
//     lang: "ur" | "sd" | "pa" | "ps" | "en",
//     context: { level, river, reasons, hazards, place, lat, lon },   // what the map found
//     question: "...",                       // chat only
//     history: [{ role: "user"|"model", text: "..." }],  // chat only, last few turns
//     image: { mimeType: "image/jpeg", data: "<base64>" } }  // photo only
// Reply: { text: "..." }  or  { error: "..." }

const MODEL = process.env.GEMINI_MODEL || 'gemini-flash-latest';
const ENDPOINT = (m) => `https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`;
const MAX_IMAGE_BYTES = 4 * 1024 * 1024; // base64 photos above ~4 MB are refused

const LANG_NAMES = {
  ur: 'Urdu (Nastaliq script)',
  sd: 'Sindhi (Arabic script)',
  pa: 'Punjabi (Shahmukhi script)',
  ps: 'Pashto',
  en: 'simple English',
};

const SYSTEM = `You are Hoshyar, a flood-safety helper for families in Pakistan.
Rules:
- Reply ONLY in the language you are told. Use short, plain sentences a person with little schooling can follow.
- Base your answer on the risk data given. Never invent river levels, dates or numbers that are not in the data.
- If the level is danger or warning, put the most urgent action first.
- Practical Pakistani context: keep CNIC and papers in a plastic bag, move livestock to high ground, charge phones, follow the district administration / PDMA, emergency number Rescue 1122.
- If you are unsure, say so. A warning means "get ready", not "certain to flood".
- Never give medical dosing or anything unrelated to flood and weather safety; politely steer back.`;

function send(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body; // Vercel already parsed it
  if (typeof req.body === 'string') return JSON.parse(req.body);
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
}

function contextText(ctx = {}) {
  const lines = [];
  if (ctx.place) lines.push(`Place: ${ctx.place}`);
  if (ctx.lat != null && ctx.lon != null) lines.push(`Location: ${Number(ctx.lat).toFixed(3)}, ${Number(ctx.lon).toFixed(3)}`);
  if (ctx.level) lines.push(`Overall level for the next 7 days: ${ctx.level.toUpperCase()}`);
  if (ctx.river) lines.push(`Nearest river: ${ctx.river}`);
  if (ctx.hazards) {
    for (const [k, v] of Object.entries(ctx.hazards)) {
      if (v) lines.push(`${k} risk: ${v.level ?? v}${v.date ? ` (from ${v.date})` : ''}${v.chance != null ? `, ${v.chance}% of forecast runs agree` : ''}`);
    }
  }
  if (Array.isArray(ctx.reasons) && ctx.reasons.length) lines.push(`Reasons: ${ctx.reasons.join('; ')}`);
  if (ctx.demo) lines.push('Note: this is the August 2022 flood replay, not today.');
  return lines.join('\n') || 'No risk data was found for this spot.';
}

function buildContents(body) {
  const lang = LANG_NAMES[body.lang] ? body.lang : 'ur';
  const langLine = `Answer in ${LANG_NAMES[lang]}.`;
  const data = `Risk data from the Hoshyar map:\n${contextText(body.context)}`;

  if (body.mode === 'photo') {
    const img = body.image;
    if (!img?.data || !/^image\/(jpeg|png|webp|heic|heif)$/.test(img.mimeType || '')) {
      throw Object.assign(new Error('Send a JPEG, PNG or WEBP photo.'), { status: 400 });
    }
    if (img.data.length > MAX_IMAGE_BYTES * 1.37) {
      throw Object.assign(new Error('Photo is too big. Try a smaller one.'), { status: 413 });
    }
    return [{
      role: 'user',
      parts: [
        { inline_data: { mime_type: img.mimeType, data: img.data } },
        { text: `${data}\n\nThis photo was taken by the user near this spot. ${langLine}
1. In one line, say what you see (water on the street? river near the banks? is the water moving fast? muddy?).
2. Give a danger rating: Low / Medium / High, and why, in one line.
3. Give 3 short things to do now.
If the photo does not show water, roads, rivers or weather, say so and ask for a better photo.` },
      ],
    }];
  }

  if (body.mode === 'chat') {
    const q = String(body.question || '').slice(0, 800).trim();
    if (!q) throw Object.assign(new Error('Type a question.'), { status: 400 });
    const history = (Array.isArray(body.history) ? body.history : []).slice(-6).map((t) => ({
      role: t.role === 'model' ? 'model' : 'user',
      parts: [{ text: String(t.text || '').slice(0, 2000) }],
    }));
    return [
      { role: 'user', parts: [{ text: `${data}\n\n${langLine} Keep every answer under 120 words.` }] },
      { role: 'model', parts: [{ text: 'OK.' }] },
      ...history,
      { role: 'user', parts: [{ text: q }] },
    ];
  }

  // default: advice
  return [{
    role: 'user',
    parts: [{ text: `${data}\n\n${langLine}
Write a short flood alert for a family living here:
- First line: the level and what it means for them, in one sentence.
- Then 4 short bullet points: what to do in the next 24 hours.
- Last line: who to call (Rescue 1122) and when to leave.
Under 110 words. No headings.` }],
  }];
}

module.exports = async function handler(req, res) {
  if (req.method === 'OPTIONS') return send(res, 204, {});
  if (req.method !== 'POST') return send(res, 405, { error: 'Use POST' });
  const key = process.env.GEMINI_API_KEY;
  if (!key) return send(res, 500, { error: 'GEMINI_API_KEY is not set on the server.' });

  let body;
  try { body = await readBody(req); } catch { return send(res, 400, { error: 'Bad JSON' }); }

  let contents;
  try { contents = buildContents(body); } catch (e) { return send(res, e.status || 400, { error: e.message }); }

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 25000);
  try {
    const r = await fetch(ENDPOINT(MODEL), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM }] },
        contents,
      }),
      signal: ctrl.signal,
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) {
      const msg = j?.error?.message || `Gemini error ${r.status}`;
      return send(res, r.status === 429 ? 429 : 502, { error: r.status === 429 ? 'Too many requests, try again in a minute.' : msg });
    }
    const cand = j.candidates?.[0];
    const text = cand?.content?.parts?.map((p) => p.text || '').join('').trim();
    if (!text) {
      return send(res, 502, { error: cand?.finishReason === 'SAFETY' ? 'Gemini would not answer that.' : 'Gemini sent an empty answer, try again.' });
    }
    return send(res, 200, { text, model: MODEL });
  } catch (e) {
    return send(res, 504, { error: e.name === 'AbortError' ? 'Gemini took too long, try again.' : 'Could not reach Gemini.' });
  } finally {
    clearTimeout(timer);
  }
};
