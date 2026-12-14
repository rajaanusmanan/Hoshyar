import { useEffect, useRef, useState } from 'react';
import { LANGS } from '../levels.js';
import Icon from './Icon.jsx';

// The Gemini box under the result: a personal alert in your language,
// follow-up questions, and "check my photo". All calls go to /api/ask,
// which keeps the Gemini key on the server.

const SPEECH_LANG = { ur: 'ur-PK', sd: 'sd', pa: 'pa-PK', ps: 'ps', en: 'en-US' };
const UI = {
  advice: { en: 'AI alert', ur: 'AI الرٹ' },
  ask: { en: 'Ask', ur: 'پوچھیں' },
  photo: { en: 'Photo check', ur: 'تصویر' },
};

async function ask(payload) {
  const r = await fetch('/api/ask', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.text) throw new Error(j.error || `Error ${r.status}`);
  return j.text;
}

// Shrinks a phone photo to max 1280 px JPEG so uploads stay small and fast.
function photoToBase64(file) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const s = Math.min(1, 1280 / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * s);
      c.height = Math.round(img.height * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      const dataUrl = c.toDataURL('image/jpeg', 0.82);
      resolve({ mimeType: 'image/jpeg', data: dataUrl.split(',')[1], preview: dataUrl });
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Could not read that photo')); };
    img.src = url;
  });
}

export default function AskGemini({ context, lang }) {
  const [tab, setTab] = useState('advice');
  const [advice, setAdvice] = useState({ status: 'idle' });
  const [chat, setChat] = useState([]); // [{ role, text }]
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const [photo, setPhoto] = useState(null); // { preview, status, text }
  const [speaking, setSpeaking] = useState(false);
  const fileRef = useRef(null);
  const chatEnd = useRef(null);
  const L = LANGS.find((l) => l.key === lang) ?? LANGS[0];
  const ctxKey = JSON.stringify(context);

  // new spot or new language: clear old answers
  useEffect(() => { setAdvice({ status: 'idle' }); setChat([]); setPhoto(null); stopSpeech(); }, [ctxKey, lang]);
  useEffect(() => () => stopSpeech(), []);
  useEffect(() => { chatEnd.current?.scrollIntoView({ block: 'nearest' }); }, [chat, busy]);

  function stopSpeech() { try { window.speechSynthesis?.cancel(); } catch {} setSpeaking(false); }
  function speak(text) {
    if (!('speechSynthesis' in window)) return;
    if (speaking) return stopSpeech();
    const u = new SpeechSynthesisUtterance(text.replace(/[*#_`]/g, ''));
    u.lang = SPEECH_LANG[lang] || 'ur-PK';
    const v = window.speechSynthesis.getVoices().find((x) => x.lang?.toLowerCase().startsWith(lang));
    if (v) u.voice = v;
    u.onend = () => setSpeaking(false);
    window.speechSynthesis.speak(u);
    setSpeaking(true);
  }

  async function getAdvice() {
    setAdvice({ status: 'loading' });
    try { setAdvice({ status: 'ok', text: await ask({ mode: 'advice', lang, context }) }); }
    catch (e) { setAdvice({ status: 'error', text: e.message }); }
  }

  async function send(e) {
    e?.preventDefault();
    const question = q.trim();
    if (!question || busy) return;
    const history = chat.slice(-6);
    setChat((c) => [...c, { role: 'user', text: question }]);
    setQ('');
    setBusy(true);
    try {
      const text = await ask({ mode: 'chat', lang, context, question, history });
      setChat((c) => [...c, { role: 'model', text }]);
    } catch (err) {
      setChat((c) => [...c, { role: 'model', text: `⚠ ${err.message}`, error: true }]);
    } finally { setBusy(false); }
  }

  async function onPhoto(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const img = await photoToBase64(file);
      setPhoto({ preview: img.preview, status: 'loading' });
      const text = await ask({ mode: 'photo', lang, context, image: { mimeType: img.mimeType, data: img.data } });
      setPhoto({ preview: img.preview, status: 'ok', text });
    } catch (err) {
      setPhoto((p) => ({ ...(p || {}), status: 'error', text: err.message }));
    }
  }

  const textProps = { className: `ai-text font-${L.font}`, dir: 'auto' };

  return (
    <section className="ai">
      <div className="ai-head">
        <span className="ai-spark"><Icon name="spark" size={14} /></span>
        <b>Ask AI</b><small>Gemini</small>
      </div>
      <div className="ai-tabs">
        {['advice', 'ask', 'photo'].map((t) => (
          <button key={t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{UI[t].en}</button>
        ))}
      </div>

      {tab === 'advice' && (
        <div className="ai-body">
          {advice.status === 'idle' && (
            <button className="ai-go" onClick={getAdvice}>Write my alert in {L.label}</button>
          )}
          {advice.status === 'loading' && <div className="ai-wait"><span className="spinner xs" />Gemini is writing…</div>}
          {advice.status === 'ok' && (
            <>
              <p {...textProps}>{advice.text}</p>
              <div className="ai-row">
                <button className="ai-mini" onClick={() => speak(advice.text)}><Icon name={speaking ? 'pause' : 'volume'} size={14} />{speaking ? 'Stop' : 'Read aloud'}</button>
                <button className="ai-mini" onClick={getAdvice}>Again</button>
                <button className="ai-mini" onClick={() => navigator.share
                  ? navigator.share({ text: advice.text }).catch(() => {})
                  : window.open(`https://wa.me/?text=${encodeURIComponent(advice.text)}`, '_blank')}>Share</button>
              </div>
            </>
          )}
          {advice.status === 'error' && <div className="ai-err">{advice.text} <button className="ai-mini" onClick={getAdvice}>Retry</button></div>}
        </div>
      )}

      {tab === 'ask' && (
        <div className="ai-body">
          <div className="ai-chat">
            {chat.length === 0 && (
              <div className="ai-suggest">
                {['Should I move my family today?', 'What should I pack?', 'Is it safe for my animals?'].map((s) => (
                  <button key={s} className="ai-mini" onClick={() => setQ(s)}>{s}</button>
                ))}
              </div>
            )}
            {chat.map((m, i) => (
              <div key={i} className={`ai-msg ${m.role} ${m.error ? 'err' : ''}`} dir="auto">
                <span className={m.role === 'model' ? `font-${L.font}` : ''}>{m.text}</span>
              </div>
            ))}
            {busy && <div className="ai-wait"><span className="spinner xs" />Thinking…</div>}
            <div ref={chatEnd} />
          </div>
          <form className="ai-input" onSubmit={send}>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Type in Urdu or English…" dir="auto" maxLength={800} />
            <button type="submit" disabled={!q.trim() || busy} aria-label="Send"><Icon name="left" size={16} style={{ transform: 'rotate(180deg)' }} /></button>
          </form>
        </div>
      )}

      {tab === 'photo' && (
        <div className="ai-body">
          <input ref={fileRef} type="file" accept="image/*" capture="environment" hidden onChange={onPhoto} />
          {!photo && (
            <button className="ai-go" onClick={() => fileRef.current?.click()}>Take or upload a photo of the water</button>
          )}
          {photo && (
            <>
              {photo.preview && <img className="ai-photo" src={photo.preview} alt="Your photo" />}
              {photo.status === 'loading' && <div className="ai-wait"><span className="spinner xs" />Gemini is looking…</div>}
              {photo.status === 'ok' && <p {...textProps}>{photo.text}</p>}
              {photo.status === 'error' && <div className="ai-err">{photo.text}</div>}
              <div className="ai-row">
                {photo.status === 'ok' && <button className="ai-mini" onClick={() => speak(photo.text)}><Icon name={speaking ? 'pause' : 'volume'} size={14} />{speaking ? 'Stop' : 'Read aloud'}</button>}
                <button className="ai-mini" onClick={() => fileRef.current?.click()}>Another photo</button>
              </div>
            </>
          )}
          <p className="ai-note">Photos are sent to Gemini only to answer you. They are not saved.</p>
        </div>
      )}
    </section>
  );
}
