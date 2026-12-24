// Proxy de Spider IA para Cloudflare Workers.
// Secretos: POLLINATIONS_API_KEY (ponle un presupuesto) y GROQ_API_KEY (chat de texto gratis con límite diario).
const ALLOWED_ORIGIN = 'https://firefri367-cell.github.io';
const UPSTREAM = 'https://gen.pollinations.ai';
const GROQ = 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_MODEL = 'openai/gpt-oss-120b';

// Quien use la página gasta tu saldo: por eso solo se permiten estos modelos y hay límites.
const MODELS = { chat: ['openai', 'perplexity-fast'], image: 'flux' };
const PER_MINUTE = { chat: 20, image: 6, video: 2 };
const MAX_BODY = 10e6;

const cors = {
  'Access-Control-Allow-Origin': ALLOWED_ORIGIN,
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  // X-Access-Code se acepta (y se ignora) por las páginas antiguas que aún lo envían.
  'Access-Control-Allow-Headers': 'Content-Type, X-Access-Code',
  'Access-Control-Max-Age': '86400',
  'Vary': 'Origin'
};

const fail = (status, error) => Response.json({ error }, { status, headers: cors });

// Límite por IP. Es aproximado: cada instancia del Worker lleva su propia cuenta.
const hits = new Map();
function tooMany(key, max, now = Date.now()) {
  if (hits.size > 5000) hits.clear();
  const recent = (hits.get(key) || []).filter(t => now - t < 60000);
  const over = recent.length >= max;
  if (!over) recent.push(now);
  hits.set(key, recent);
  return over;
}

export default {
  async fetch(request, env) {
    if (request.headers.get('Origin') !== ALLOWED_ORIGIN) return fail(403, 'Origen no permitido');
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (!env.POLLINATIONS_API_KEY) return fail(500, 'Falta el secreto POLLINATIONS_API_KEY en el Worker');

    const url = new URL(request.url);
    const isChat = request.method === 'POST' && url.pathname === '/v1/chat/completions';
    const media = request.method === 'GET' && url.pathname.match(/^\/(image|video)\/[^/]+$/);
    if (!isChat && !media) return fail(404, 'Ruta no permitida');

    const kind = isChat ? 'chat' : media[1];
    const ip = request.headers.get('CF-Connecting-IP') || 'desconocida';
    if (tooMany(ip + ':' + kind, PER_MINUTE[kind])) return fail(429, 'Demasiadas peticiones');

    let target = new URL(UPSTREAM + url.pathname);
    const headers = { Authorization: 'Bearer ' + env.POLLINATIONS_API_KEY };
    let body, backup;
    if (isChat) {
      if (Number(request.headers.get('Content-Length')) > MAX_BODY) return fail(413, 'Mensaje demasiado grande');
      const raw = await request.text();
      if (raw.length > MAX_BODY) return fail(413, 'Mensaje demasiado grande');
      let data;
      try { data = JSON.parse(raw); } catch { return fail(400, 'JSON no válido'); }
      if (!Array.isArray(data?.messages)) return fail(400, 'Faltan los mensajes');
      const model = MODELS.chat.includes(data.model) ? data.model : MODELS.chat[0];
      headers['Content-Type'] = 'application/json';
      // El chat de solo texto va a Groq. Internet e imágenes siguen en Pollinations.
      const textOnly = data.messages.every(m => typeof m?.content === 'string');
      if (env.GROQ_API_KEY && model === 'openai' && textOnly) {
        // Respaldo por si Groq bloquea la red desde la que llega la petición.
        backup = { url: target, headers: { ...headers }, body: JSON.stringify({ model, messages: data.messages }) };
        target = new URL(GROQ);
        headers.Authorization = 'Bearer ' + env.GROQ_API_KEY;
        body = JSON.stringify({ model: GROQ_MODEL, messages: data.messages });
      } else {
        body = JSON.stringify({ model, messages: data.messages });
      }
    } else if (kind === 'image') {
      target.searchParams.set('model', MODELS.image);
    }

    let res;
    try {
      res = await fetch(target, { method: request.method, headers, body });
      if (res.status === 403 && backup) // gasta saldo de Pollinations
        res = await fetch(backup.url, { method: 'POST', headers: backup.headers, body: backup.body });
    } catch {
      return fail(502, 'No se pudo contactar al servicio de IA');
    }

    const out = new Headers(cors);
    out.set('Content-Type', res.headers.get('Content-Type') || 'application/octet-stream');
    out.set('Cache-Control', 'no-store');
    // Un 401 del servicio es un problema de la clave guardada en el Worker.
    return new Response(res.body, { status: res.status === 401 ? 502 : res.status, headers: out });
  }
};
