/* POST /api/clique  {s:"site"|"cardapio", e:evento} — soma 1. Público, então só aceita
   pedidos vindos dos sites da Lancheria, eventos conhecidos e no máximo 20 mil por evento por dia. */
import { EVENTOS, prepararCliques, diaBR } from "./_cliques.js";

const ORIGEM = /^https:\/\/((www\.|cardapio\.)?lancheriapv\.com\.br|([a-z0-9-]+\.)?lancheriapv(-site)?\.pages\.dev)$/;
const fim = status => new Response(null, { status, headers: { "cache-control": "no-store" } });

export async function onRequestPost({ request, env }) {
  try {
    if (!ORIGEM.test(request.headers.get("origin") || "")) return fim(403);
    if (/bot|crawl|spider|lighthouse|headless/i.test(request.headers.get("user-agent") || "")) return fim(204);
    const corpo = await request.text();
    if (corpo.length > 100) return fim(413);
    let p; try { p = JSON.parse(corpo); } catch (e) { return fim(400); }
    if (!p || !["site", "cardapio"].includes(p.s) || !EVENTOS.includes(p.e)) return fim(400);
    await prepararCliques(env.DB);
    await env.DB.prepare("INSERT INTO cliques (dia, site, evento, n) VALUES (?, ?, ?, 1) ON CONFLICT (dia, site, evento) DO UPDATE SET n = n + 1 WHERE n < 20000")
      .bind(diaBR(), p.s, p.e).run();
    return fim(204);
  } catch (e) { return fim(500); }
}
