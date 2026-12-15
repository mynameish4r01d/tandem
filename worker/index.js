// Tandem API proxy (Cloudflare Worker).
// The real API keys live here as Cloudflare secrets (OPENAI_KEY, CLAUDE_KEY, ELEVENLABS_KEY),
// never in the app's code, so the app can be public on GitHub safely.
//
// Routes:
//   POST /transcribe  -> OpenAI audio transcription (multipart form, passed through)
//   POST /claude      -> Anthropic Messages API (JSON, passed through)
//   POST /speak       -> ElevenLabs speech: { text, voice, steady, fast } in, mp3 out
//   GET  /voices      -> ElevenLabs voices on the account: [{ id, name, about }]
//   POST /mcp         -> what an MCP connector can do: { url, key } in, { tools: [{ name, title, reads }] } out
//   GET  /voice       -> seconds of voice this person has left today: { left }
//   POST /sync        -> the person's saved data: { uid, since, push } in, { rev, rows, more, saved } out (see UserStore)
//   POST /file        -> keeps a file from a chat: { uid, id, data }
//   GET  /file/<id>   -> gives it back
//   GET  /            -> health check
//
// Everything except the health check needs a login: the app sends the person's Firebase ID token (it lasts an
// hour) as `Authorization: Bearer ...`. Speech in and out also counts toward a daily limit, kept by VoiceMeter.

const MAX_TOKENS_CAP = 16000; // a ceiling: thinking counts toward it, and only what's used is paid for
const MODELS = ['claude-haiku-5-5', 'claude-sonnet-5-5']; // same as MODELS in app.js
const EFFORTS = ['low', 'medium', 'high'];
const MAX_SPEAK_CHARS = 1500; // ElevenLabs bills by the character; the app sends long text in parts
const ELEVEN = 'https://api.elevenlabs.io';
const SPEAK_CHARS_PER_SEC = 15; // how fast the voice reads, to turn characters into seconds
const MAX_AUDIO_BYTES = 24 * 1024 * 1024; // OpenAI takes up to 25 MB

// ---------- login ----------
// Checks a Firebase ID token the way Firebase's docs say to without its SDK. Returns the person's uid, or throws.
const GOOGLE_KEYS = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
let googleKeys = { keys: [], until: 0 };
const unb64 = t => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
async function checkLogin(req, project) {
  const [head, body, sig, extra] = (req.headers.get('Authorization') || '').replace(/^Bearer /, '').split('.');
  if (!sig || extra !== undefined || !project) throw new Error('no token');
  const part = t => JSON.parse(new TextDecoder().decode(unb64(t)));
  const { alg, kid } = part(head), t = part(body), now = Date.now() / 1000;
  if (alg !== 'RS256') throw new Error('wrong kind of token');
  if (t.aud !== project || t.iss !== `https://securetoken.google.com/${project}`) throw new Error('token for another app');
  if (!(t.exp > now) || !(t.iat < now + 60) || !(t.auth_time < now + 60)) throw new Error('token expired');
  if (typeof t.sub !== 'string' || !t.sub || t.sub.length > 128) throw new Error('no user');
  // Google changes these keys now and then, and says how long they can be kept
  if (now > googleKeys.until) {
    const r = await fetch(GOOGLE_KEYS);
    if (!r.ok) throw Object.assign(new Error('Google keys unavailable'), { ours: true });
    const age = Number(/max-age=(\d+)/.exec(r.headers.get('cache-control') || '')?.[1]) || 300;
    googleKeys = { keys: (await r.json()).keys, until: now + age };
  }
  const jwk = googleKeys.keys.find(k => k.kid === kid);
  if (!jwk) throw new Error('unknown key');
  const rsa = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };
  const key = await crypto.subtle.importKey('jwk', jwk, rsa, false, ['verify']);
  if (!(await crypto.subtle.verify(rsa, key, unb64(sig), new TextEncoder().encode(`${head}.${body}`)))) throw new Error('bad signature');
  return t.sub;
}

// ---------- daily voice limit ----------
// One Durable Object counts everybody's seconds of speech for the day (Philippine time), so two requests at once
// can't both slip under the limit. `add` may be negative, to give back what wasn't used.
export class VoiceMeter {
  constructor(state, env) {
    this.store = state.storage;
    this.mine = 60 * (Number(env.VOICE_MINUTES_PER_PERSON) || 120);
    this.all = Number(env.VOICE_MINUTES_TOTAL) > 0 ? 60 * Number(env.VOICE_MINUTES_TOTAL) : Infinity; // no shared cap unless set
  }
  async fetch(req) {
    const { uid, add = 0 } = await req.json();
    const day = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
    if ((await this.store.get('day')) !== day) {
      await this.store.deleteAll();
      await this.store.put('day', day);
    }
    const key = `u:${uid}`;
    const mine = (await this.store.get(key)) || 0, all = (await this.store.get('all')) || 0;
    const left = Math.min(this.mine - mine, this.all - all);
    if (add > 0 && left <= 0) return Response.json({ ok: false, left: 0, everyone: this.all - all <= 0 });
    if (add) {
      await this.store.put(key, Math.max(0, mine + add));
      await this.store.put('all', Math.max(0, all + add));
    }
    return Response.json({ ok: true, left: Math.max(0, left - add) });
  }
}
const meter = (env, uid, add) =>
  env.METER.get(env.METER.idFromName('everyone'))
    .fetch('https://meter/', { method: 'POST', body: JSON.stringify({ uid, add }) })
    .then(r => r.json());

// ---------- saved data ----------
// One Durable Object per account, so nobody's data is ever in the same place as someone else's. It holds small items
// { k: 'todo/ab12', v: JSON text, rev }, where rev goes up by one with every change. A deleted item stays with v null,
// so other devices hear about it. The app decides what the items mean.
const MAX_SYNC_BYTES = 8e6, MAX_ITEM = 900000, MAX_PUSH = 200, MAX_FILE = 16e6; // characters; same as in app.js
const PAGE = 3e6; // about how much to send back at once
const FILE_PART = 1e6; // a row can hold 2 MB, so files are kept in parts
const ITEM = /^(event|todo|win|chan|chat|set|mem|msg|order)(\/[\w-]{1,64}){0,2}$/;
export class UserStore {
  constructor(state, env) {
    this.sql = state.storage.sql;
    this.max = 1e6 * (Number(env.STORAGE_MB_PER_PERSON) || 100);
    this.sql.exec('CREATE TABLE IF NOT EXISTS items (k TEXT PRIMARY KEY, v TEXT, rev INTEGER NOT NULL)');
    this.sql.exec('CREATE INDEX IF NOT EXISTS by_rev ON items (rev)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS files (id TEXT, n INTEGER, data TEXT, PRIMARY KEY (id, n))');
  }
  all(q, ...args) { return this.sql.exec(q, ...args).toArray(); }
  // Characters in use. The database's own size is quicker, but it doesn't shrink when things are deleted.
  used() {
    if (this.sql.databaseSize <= this.max) return this.sql.databaseSize;
    const sum = (col, table) => this.all(`SELECT SUM(LENGTH(${col})) AS n FROM ${table}`)[0].n || 0;
    return sum('v', 'items') + sum('data', 'files');
  }
  dropFiles(v, keep) { // the files of a message that's gone
    const ids = t => { try { return (JSON.parse(t)?.files || []).map(f => String(f.id)); } catch { return []; } };
    const still = keep ? ids(keep) : [];
    for (const id of ids(v)) if (!still.includes(id)) this.sql.exec('DELETE FROM files WHERE id = ?', id);
  }
  // Nothing in here waits for anything, so one request is always finished before another starts.
  sync({ since, push }) {
    let rev = this.all('SELECT MAX(rev) AS r FROM items')[0].r || 0;
    const saved = {}, clash = [];
    // Text can go a little over the limit that files have, and deleting always works
    const full = push.some(x => x.v !== null) && this.used() > this.max * 1.2;
    for (const { k, v, base } of push) {
      if (full && v !== null) continue;
      const old = this.all('SELECT v, rev FROM items WHERE k = ?', k)[0];
      if (old && old.v === v) saved[k] = old.rev;
      else if (old && old.rev !== base) clash.push({ k, v: old.v, rev: old.rev }); // changed on another device since
      else {
        if (old?.v && k.startsWith('msg/')) this.dropFiles(old.v, v);
        this.sql.exec('INSERT OR REPLACE INTO items (k, v, rev) VALUES (?, ?, ?)', k, v, ++rev);
        saved[k] = rev;
      }
    }
    const rows = [], sent = new Set(Object.keys(saved));
    let size = 0, upTo = rev, more = false;
    for (const x of this.sql.exec('SELECT k, v, rev FROM items WHERE rev > ? ORDER BY rev', since)) {
      if (size > PAGE) { more = true; upTo = rows.at(-1).rev; break; }
      if (sent.has(x.k)) continue;
      rows.push({ k: x.k, v: x.v, rev: x.rev });
      size += 80 + (x.v?.length || 0);
    }
    const here = new Set(rows.map(x => x.k));
    return { rev: upTo, more, saved, full, rows: [...rows, ...clash.filter(x => !here.has(x.k))] };
  }
  async fetch(req) {
    const b = await req.json();
    if (b.do === 'sync') return Response.json(this.sync(b));
    if (b.do === 'keep') {
      if (this.used() + b.data.length > this.max) return Response.json({ full: true });
      this.sql.exec('DELETE FROM files WHERE id = ?', b.id);
      for (let n = 0; n * FILE_PART < b.data.length; n++)
        this.sql.exec('INSERT INTO files (id, n, data) VALUES (?, ?, ?)', b.id, n, b.data.slice(n * FILE_PART, (n + 1) * FILE_PART));
      return Response.json({ ok: true });
    }
    const parts = this.all('SELECT data FROM files WHERE id = ? ORDER BY n', b.id);
    return parts.length ? new Response(parts.map(p => p.data).join('')) : new Response(null, { status: 404 });
  }
}
const userStore = (env, uid, msg) =>
  env.STORE.get(env.STORE.idFromName(uid)).fetch('https://store/', { method: 'POST', body: JSON.stringify(msg) });

// About how long a recording is. Corrected afterwards if OpenAI says how much it heard.
async function audioSeconds(file) {
  const h = new DataView(await file.slice(0, 44).arrayBuffer());
  const wav = h.byteLength === 44 && h.getUint32(0) === 0x52494646; // "RIFF"
  const rate = wav ? Math.min(96000, Math.max(8000, h.getUint32(28, true))) : 16000; // bytes a second: Chrome and Safari record speech at about 128 kbps
  return Math.max(1, Math.ceil(file.size / rate));
}

async function elevenVoices(env, size) {
  const r = await fetch(`${ELEVEN}/v2/voices?page_size=${size}`, { headers: { 'xi-api-key': env.ELEVENLABS_KEY } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(elevenError(j, r.status)), { status: r.status });
  return j.voices || [];
}
const elevenError = (j, status) => {
  const d = j && j.detail;
  return `ElevenLabs: ${(d && d.message) || (typeof d === 'string' && d) || `error ${status}`}`;
};

// One JSON-RPC message to an MCP server (Streamable HTTP), which may answer as JSON or as an event stream
async function mcpSend(url, key, session, msg) {
  const r = await fetch(url, {
    method: 'POST',
    redirect: 'manual', // so the key never follows a redirect to another site
    signal: AbortSignal.timeout(15000),
    headers: {
      'content-type': 'application/json',
      accept: 'application/json, text/event-stream',
      'mcp-protocol-version': '2025-06-18',
      ...(key && { authorization: `Bearer ${key}` }),
      ...(session && { 'mcp-session-id': session }),
    },
    body: JSON.stringify({ jsonrpc: '2.0', ...msg }),
  });
  if (r.status === 401 || r.status === 403) throw new Error('That app didn\'t accept the access key.');
  if (!r.ok) throw new Error(`No MCP connector answered at that address (error ${r.status}). Check the address and key.`);
  if (msg.id === undefined) return {};
  const text = await r.text();
  const replies = (r.headers.get('content-type') || '').includes('event-stream')
    ? text.split(/\r?\n/).filter(l => l.startsWith('data:')).map(l => l.slice(5))
    : [text];
  for (const t of replies) {
    let j;
    try { j = JSON.parse(t); } catch { continue; }
    if (j.id !== msg.id) continue;
    if (j.error) throw new Error(`The app said: ${j.error.message}`);
    return { result: j.result, session: r.headers.get('mcp-session-id') };
  }
  throw new Error('That address answered, but not like an MCP connector.');
}
async function mcpTools(url, key) {
  const { session } = await mcpSend(url, key, '', {
    id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'tandem', version: '1.0.0' } },
  });
  await mcpSend(url, key, session, { method: 'notifications/initialized' });
  const tools = [];
  let cursor;
  for (let page = 0; page < 5; page++) {
    const { result } = await mcpSend(url, key, session, { id: page + 2, method: 'tools/list', params: cursor ? { cursor } : {} });
    tools.push(...(result.tools || []));
    cursor = result.nextCursor;
    if (!cursor) break;
  }
  return tools.map(t => {
    const a = t.annotations || {};
    return { name: t.name, title: t.title || a.title || t.name, reads: a.readOnlyHint === true };
  });
}

export default {
  async fetch(req, env) {
    // Which site sent this? Use Origin; some browsers/privacy settings drop it, so fall back to Referer.
    let origin = req.headers.get('Origin') || '';
    if (!origin || origin === 'null') {
      try { origin = new URL(req.headers.get('Referer') || '').origin; } catch { origin = ''; }
    }
    const allowed = (env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
    // Block only when a request names a site that isn't ours. Other websites' pages always identify themselves.
    const okOrigin = !origin || allowed.includes(origin) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
    const cors = {
      'Access-Control-Allow-Origin': origin && okOrigin ? origin : '*',
      'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
      'Access-Control-Allow-Headers': 'content-type, authorization',
      'Access-Control-Max-Age': '86400',
      'Vary': 'Origin',
    };
    const json = (obj, status = 200) =>
      new Response(JSON.stringify(obj), { status, headers: { ...cors, 'content-type': 'application/json' } });

    if (req.method === 'OPTIONS') return new Response(null, { status: okOrigin ? 204 : 403, headers: cors });
    const path = new URL(req.url).pathname;
    if (req.method === 'GET' && path === '/') return json({ ok: true, login: true, sync: !!env.STORE, openai: !!env.OPENAI_KEY, claude: !!env.CLAUDE_KEY, elevenlabs: !!env.ELEVENLABS_KEY });
    if (!okOrigin) return json({ error: { message: `This site (${origin || 'unknown'}) is not allowed to use the Tandem API.` } }, 403);
    let uid;
    try {
      uid = await checkLogin(req, env.FIREBASE_PROJECT);
    } catch (e) {
      if (e.ours) return json({ error: { message: 'Couldn\'t check your login just now. Try again in a moment.' } }, 503);
      return json({ error: { message: 'Please log in again to keep talking to Tandem.' } }, 401);
    }
    // Takes seconds off today's voice time before paying for speech. Returns an error reply when there's none left.
    const spend = async secs => {
      const m = await meter(env, uid, secs);
      if (m.ok) return;
      return json({ error: { message: m.everyone ? 'Tandem has used up all her voice time for today. You can still type.' : 'You\'ve used up your voice time for today. You can still type.' } }, 429);
    };
    if (req.method === 'GET' && path === '/voice') return json({ left: (await meter(env, uid, 0)).left });
    if (path === '/sync' || path === '/file' || path.startsWith('/file/')) {
      const full = () => json({ error: { message: 'Your account is full.' } }, 507);
      const isId = t => typeof t === 'string' && /^[\w-]{1,64}$/.test(t);
      if (req.method === 'GET') {
        const id = path.slice(6);
        const r = isId(id) && (await userStore(env, uid, { do: 'file', id }));
        if (!r || !r.ok) return json({ error: { message: 'That file isn\'t saved here.' } }, 404);
        return new Response(r.body, { headers: { ...cors, 'content-type': 'application/json' } });
      }
      if (req.method !== 'POST') return json({ error: { message: 'Not found' } }, 404);
      if (Number(req.headers.get('content-length')) > MAX_FILE * 1.5) return json({ error: { message: 'That\'s too much to save at once.' } }, 413);
      const text = await req.text();
      let b;
      try { b = JSON.parse(text); } catch {}
      // The app says whose data it's sending, in case someone else has logged in on that browser since
      if (b?.uid !== uid) return json({ error: { message: 'That\'s another account\'s data.' } }, 409);
      if (path === '/file') {
        if (!isId(b.id) || typeof b.data !== 'string') return json({ error: { message: 'Bad file.' } }, 400);
        if (b.data.length > MAX_FILE) return json({ error: { message: 'That file is too big to save.' } }, 413);
        const j = await (await userStore(env, uid, { do: 'keep', id: b.id, data: b.data })).json();
        return j.full ? full() : json(j);
      }
      const { since, push } = b;
      const ok = path === '/sync' && text.length <= MAX_SYNC_BYTES && Number.isInteger(since) && Array.isArray(push) && push.length <= MAX_PUSH
        && push.every(x => ITEM.test(x?.k) && Number.isInteger(x.base) && (x.v === null || (typeof x.v === 'string' && x.v.length <= MAX_ITEM)));
      if (!ok) return json({ error: { message: 'Bad request body.' } }, 400);
      const j = await (await userStore(env, uid, { do: 'sync', since, push })).json();
      return json(j);
    }
    if (path === '/voices' || path === '/speak') {
      // 501 tells the app to use the browser's own voice instead
      if (!env.ELEVENLABS_KEY) return json({ error: { message: 'ELEVENLABS_KEY is not set on the server.' } }, 501);
      try {
        if (req.method === 'GET' && path === '/voices') {
          const voices = await elevenVoices(env, 100);
          return json(voices.map(v => ({
            id: v.voice_id,
            name: v.name,
            about: [v.labels && v.labels.gender, v.labels && v.labels.accent].filter(Boolean).join(', '),
          })));
        }
        if (req.method === 'POST' && path === '/speak') {
          const b = (await req.json().catch(() => null)) || {};
          const text = typeof b.text === 'string' ? b.text.trim() : '';
          if (!text || text.length > MAX_SPEAK_CHARS) return json({ error: { message: `Send 1 to ${MAX_SPEAK_CHARS} characters of text.` } }, 400);
          let voice = /^[A-Za-z0-9]{8,64}$/.test(b.voice || '') ? b.voice : env.ELEVEN_VOICE;
          if (!voice) voice = ((await elevenVoices(env, 1))[0] || {}).voice_id;
          if (!voice) return json({ error: { message: 'No voice found on the ElevenLabs account.' } }, 502);
          const secs = Math.ceil(text.length / SPEAK_CHARS_PER_SEC);
          const over = await spend(secs);
          if (over) return over;
          const steady = Number.isFinite(b.steady) ? Math.min(1, Math.max(0, b.steady)) : 0.5;
          const r = await fetch(`${ELEVEN}/v1/text-to-speech/${voice}?output_format=mp3_44100_128`, {
            method: 'POST',
            headers: { 'content-type': 'application/json', 'xi-api-key': env.ELEVENLABS_KEY },
            body: JSON.stringify({
              text,
              // `fast` is for talking back and forth, where a quick start matters more than polish
              model_id: b.fast === true ? env.ELEVEN_FAST_MODEL || 'eleven_flash_v2_5' : env.ELEVEN_MODEL || 'eleven_multilingual_v2',
              voice_settings: { stability: steady, similarity_boost: 0.75 },
            }),
          });
          if (!r.ok) await meter(env, uid, -secs);
          if (!r.ok) return json({ error: { message: elevenError(await r.json().catch(() => ({})), r.status) } }, r.status);
          return new Response(r.body, { headers: { ...cors, 'content-type': 'audio/mpeg' } });
        }
      } catch (e) {
        return json({ error: { message: e.message } }, e.status || 502);
      }
    }
    if (req.method !== 'POST') return json({ error: { message: 'Not found' } }, 404);

    if (path === '/mcp') {
      const b = (await req.json().catch(() => null)) || {};
      let url;
      try { url = new URL(b.url); } catch {}
      if (!url || url.protocol !== 'https:') return json({ error: { message: 'The address must start with https://' } }, 400);
      try {
        return json({ tools: await mcpTools(url.href, typeof b.key === 'string' ? b.key : '') });
      } catch (e) {
        const slow = e.name === 'TimeoutError' || e.name === 'TypeError';
        return json({ error: { message: slow ? 'Couldn\'t reach that address.' : e.message } }, 502);
      }
    }

    let upstream;
    if (path === '/transcribe') {
      if (!env.OPENAI_KEY) return json({ error: { message: 'OPENAI_KEY is not set on the server.' } }, 500);
      if (Number(req.headers.get('content-length')) > MAX_AUDIO_BYTES) return json({ error: { message: 'That recording is too long. Try a shorter one.' } }, 413);
      const sent = await req.formData().catch(() => null);
      const file = sent?.get('file'), model = String(sent?.get('model') || '');
      if (!file?.size || typeof file === 'string') return json({ error: { message: 'No audio was sent.' } }, 400);
      if (!/^[\w.-]*(transcribe|whisper)[\w.-]*$/.test(model)) return json({ error: { message: 'That transcription model isn\'t available here.' } }, 400);
      const secs = await audioSeconds(file);
      const over = await spend(secs);
      if (over) return over;
      const form = new FormData(); // only these fields go on
      form.append('file', file, file.name);
      form.append('model', model);
      if (sent.get('prompt')) form.append('prompt', String(sent.get('prompt')).slice(0, 1000));
      upstream = await fetch('https://api.openai.com/v1/audio/transcriptions', {
        method: 'POST',
        headers: { Authorization: `Bearer ${env.OPENAI_KEY}` },
        body: form,
      });
      const j = await upstream.json().catch(() => ({}));
      const heard = upstream.ok ? Math.ceil(Number(j.usage?.seconds)) || secs : 0;
      if (heard !== secs) await meter(env, uid, heard - secs);
      return json(j, upstream.status);
    } else if (path === '/claude') {
      if (!env.CLAUDE_KEY) return json({ error: { message: 'CLAUDE_KEY is not set on the server.' } }, 500);
      const body = await req.json().catch(() => null);
      if (!body) return json({ error: { message: 'Bad request body.' } }, 400);
      if (!MODELS.includes(body.model)) return json({ error: { message: 'That AI model isn\'t available here.' } }, 400);
      const effort = body.output_config?.effort ?? 'low';
      if (!EFFORTS.includes(effort)) return json({ error: { message: 'Effort must be low, medium or high.' } }, 400);
      body.output_config = { ...body.output_config, effort };
      body.max_tokens = Math.min(Number(body.max_tokens) || 1500, MAX_TOKENS_CAP);
      body.stream = body.stream === true; // the chat shows and says replies as they're written
      upstream = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-api-key': env.CLAUDE_KEY,
          'anthropic-version': '2023-06-01',
          ...(body.mcp_servers && { 'anthropic-beta': 'mcp-client-2025-11-20' }),
        },
        body: JSON.stringify(body),
      });
    } else {
      return json({ error: { message: 'Not found' } }, 404);
    }

    return new Response(upstream.body, {
      status: upstream.status,
      headers: { ...cors, 'content-type': upstream.headers.get('content-type') || 'application/json' },
    });
  },
};
