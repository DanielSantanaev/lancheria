/* Só para o painel da loja (painel.html), com o código da loja no cabeçalho "x-codigo".
   GET  /api/pedidos?desde=ID  → pedidos das últimas 12 horas com id maior que ID
   POST /api/pedidos  {id}     → marca o pedido como impresso */
import { preparar, json, autorizado } from "./_comum.js";

export async function onRequestGet({ request, env }) {
  try {
    const db = env.DB;
    await preparar(db);
    if (!(await autorizado(db, request.headers.get("x-codigo")))) return json({ ok: false, erro: "codigo" }, 401);
    const desde = Math.max(0, parseInt(new URL(request.url).searchParams.get("desde") || "0", 10) || 0);
    const { results } = await db.prepare(
      "SELECT id, criado, num, dados, impresso FROM pedidos WHERE id > ? AND criado > ? ORDER BY id LIMIT 100"
    ).bind(desde, Date.now() - 12 * 3600e3).all();
    return json({ ok: true, agora: Date.now(), pedidos: results.map(r => ({ id: r.id, criado: r.criado, num: r.num, impresso: r.impresso, dados: JSON.parse(r.dados) })) });
  } catch (e) {
    return json({ ok: false, erro: "servidor" }, 500);
  }
}

export async function onRequestPost({ request, env }) {
  try {
    const db = env.DB;
    await preparar(db);
    if (!(await autorizado(db, request.headers.get("x-codigo")))) return json({ ok: false, erro: "codigo" }, 401);
    const { id } = await request.json();
    if (!Number.isInteger(id)) return json({ ok: false, erro: "formato" }, 400);
    await db.prepare("UPDATE pedidos SET impresso = 1 WHERE id = ?").bind(id).run();
    return json({ ok: true });
  } catch (e) {
    return json({ ok: false, erro: "servidor" }, 500);
  }
}
