# Spider IA 🕸️

Asistente de IA en una sola página, con fondos estilo anime que cambian cada 30 segundos.

- Chat, búsqueda en internet, fotos y video
- Botón para adjuntar imágenes y archivos de texto

## Configuración (una sola vez)
1. En https://dash.cloudflare.com ve a **Workers & Pages**, crea un Worker llamado `spider-ia-proxy`, despliégalo, pulsa **Edit code**, pega `worker.js` y vuelve a desplegar.
2. En el Worker, **Settings → Variables and Secrets**, agrega dos variables de tipo **Secret**:
   - `POLLINATIONS_API_KEY`: una clave secreta (`sk_…`) de https://enter.pollinations.ai
   - `ACCESS_CODE`: una contraseña larga inventada por ti
3. En `index.html`, cambia `API` por la URL de tu Worker y sube el archivo a GitHub.

## Uso
Abre la página en GitHub Pages, toca ⚙️ y escribe tu código de acceso. Se guarda en ese navegador.

**Nunca subas tu clave ni tu código de acceso a GitHub.** La IA puede equivocarse: verifica lo importante.
