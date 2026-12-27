/* GET /api/cliques — totais para numeros.html. Só com o código do Daniel no cabeçalho "x-codigo". */
import { json } from "./_comum.js";
import { prepararCliques, acessoCliques, diaBR } from "./_cliques.js";

export async function onRequestGet({ request, env }) {
  try {
    if (!(await acessoCliques(request.headers.get("x-codigo")))) return json({ ok: false, erro: "codigo" }, 401);
    await prepararCliques(env.DB);
    const [tot, dias] = await env.DB.batch([
      env.DB.prepare("SELECT site, evento, SUM(CASE WHEN dia = ? THEN n ELSE 0 END) AS hoje, SUM(CASE WHEN dia >= ? THEN n ELSE 0 END) AS d7, SUM(CASE WHEN dia >= ? THEN n ELSE 0 END) AS d30, SUM(n) AS total FROM cliques GROUP BY site, evento").bind(diaBR(), diaBR(6), diaBR(29)),
      env.DB.prepare("SELECT dia, SUM(CASE WHEN evento = 'visita' THEN n ELSE 0 END) AS visitas, SUM(CASE WHEN evento <> 'visita' THEN n ELSE 0 END) AS cliques FROM cliques WHERE dia >= ? GROUP BY dia").bind(diaBR(13))
    ]);
    return json({ ok: true, hoje: diaBR(), totais: tot.results, dias: dias.results });
  } catch (e) { return json({ ok: false, erro: "servidor" }, 500); }
}
