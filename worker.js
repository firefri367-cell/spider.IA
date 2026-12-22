// Proxy de Spider IA para Cloudflare Workers.
// Secretos requeridos: POLLINATIONS_API_KEY y ACCESS_CODE.
const ALLOWED_ORIGIN = 'https://firefri367-cell.github.io';
const UPSTREAM = 'https://gen.pollinations.ai';

const cors = {
  'Access-Control-Allow-Origin': ALLOWED_ORIGIN,
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, X-Access-Code',
  'Access-Control-Max-Age': '86400',
  'Vary': 'Origin'
};

const fail = (status, error) => Response.json({ error }, { status, headers: cors });

async function sameText(a, b) {
  const hash = async t => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)));
  const [x, y] = await Promise.all([hash(a), hash(b)]);
  return x.reduce((diff, v, i) => diff | (v ^ y[i]), 0) === 0;
}

export default {
  async fetch(request, env) {
    if (request.headers.get('Origin') !== ALLOWED_ORIGIN) return fail(403, 'Origen no permitido');
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (!env.POLLINATIONS_API_KEY || !env.ACCESS_CODE) return fail(500, 'Faltan secretos en el Worker');

    // El origen se puede falsificar fuera del navegador: el código protege tu saldo.
    if (!await sameText(request.headers.get('X-Access-Code') || '', env.ACCESS_CODE))
      return fail(401, 'Código de acceso incorrecto');

    const url = new URL(request.url);
    const isChat = request.method === 'POST' && url.pathname === '/v1/chat/completions';
    const isMedia = request.method === 'GET' && /^\/(image|video)\/[^/]+$/.test(url.pathname);
    if (!isChat && !isMedia) return fail(404, 'Ruta no permitida');

    const target = new URL(UPSTREAM + url.pathname);
    const model = url.searchParams.get('model');
    if (isMedia && model) target.searchParams.set('model', model);

    const headers = { Authorization: 'Bearer ' + env.POLLINATIONS_API_KEY };
    if (isChat) headers['Content-Type'] = 'application/json';

    let res;
    try {
      res = await fetch(target, { method: request.method, headers, body: isChat ? request.body : undefined });
    } catch {
      return fail(502, 'No se pudo contactar a Pollinations');
    }

    const out = new Headers(cors);
    out.set('Content-Type', res.headers.get('Content-Type') || 'application/octet-stream');
    out.set('Cache-Control', 'no-store');
    // Un 401 de Pollinations es un problema de la clave del Worker, no de tu código.
    return new Response(res.body, { status: res.status === 401 ? 502 : res.status, headers: out });
  }
};
