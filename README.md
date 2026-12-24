# Spider IA 🕸️

Asistente de IA en una sola página, con fondos estilo anime que cambian cada 30 segundos.

- Chat, búsqueda en internet, fotos y video
- Botón para adjuntar imágenes y archivos de texto

## Usar
Abre https://firefri367-cell.github.io/spider.IA/ y escribe. No hace falta clave ni código.

## Configuración (solo el dueño, una vez)
1. En https://dash.cloudflare.com abre tu Worker, pulsa **Edit code**, pega `worker.js` y pulsa **Deploy**.
2. En **Settings → Variables and Secrets** deben existir los secretos `POLLINATIONS_API_KEY` y `GROQ_API_KEY` (de https://console.groq.com/keys; el chat de texto lo usa y tiene límite diario). `ACCESS_CODE` ya no se usa y puedes borrarlo.
3. En https://enter.pollinations.ai/keys ponle a esa clave un **presupuesto** (budget). Es tu protección real: cualquiera con el enlace gasta tu saldo.

**Nunca subas tu clave a GitHub.** La IA puede equivocarse: verifica lo importante.
