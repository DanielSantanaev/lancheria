/* POST /api/pedido — o site manda aqui o pedido quando o cliente toca em "Enviar pedido pelo WhatsApp".
   Público (vem do celular do cliente), então: tamanho máximo, formato conferido, limite por cliente
   e o mesmo pedido repetido não entra duas vezes. Pedidos com mais de 3 dias são apagados. */
import { preparar, sha256, json } from "./_comum.js";

const MAX_BYTES = 12000;
const txt = (v, max) => typeof v === "string" && v.length <= max;
const num = v => typeof v === "number" && isFinite(v) && v >= 0 && v < 100000;

function valido(P) {
  if (!P || typeof P !== "object" || Array.isArray(P)) return false;
  if (!txt(P.n, 20) || !txt(P.d, 20) || !txt(P.c, 120) || !txt(P.pg, 40)) return false;
  if (P.r !== "E" && P.r !== "R") return false;
  if (!num(P.s) || !num(P.t)) return false;
  if (!Array.isArray(P.it) || P.it.length < 1 || P.it.length > 80) return false;
  for (const i of P.it) {
    if (!Array.isArray(i) || !num(i[0]) || !txt(i[1], 120) || !num(i[2])) return false;
    if (i[3] != null && (!Array.isArray(i[3]) || i[3].length > 30 || !i[3].every(d => txt(d, 300)))) return false;
  }
  for (const k of ["b", "e", "tr", "dn", "br", "tg"]) if (P[k] != null && !txt(P[k], 400)) return false;
  for (const k of ["ds"]) if (P[k] != null && !num(P[k])) return false;
  if (P.tx != null && !num(P.tx)) return false;
  return true;
}

export async function onRequestPost({ request, env }) {
  try {
    const corpo = await request.text();
    if (corpo.length > MAX_BYTES) return json({ ok: false, erro: "grande" }, 413);
    let P;
    try { P = JSON.parse(corpo); } catch (e) { return json({ ok: false, erro: "formato" }, 400); }
    if (!valido(P)) return json({ ok: false, erro: "formato" }, 400);

    const db = env.DB;
    await preparar(db);
    const agora = Date.now();
    const ip = await sha256("ip:" + (request.headers.get("cf-connecting-ip") || "?"));
    const hash = await sha256(JSON.stringify(Object.assign({}, P, { n: "", d: "" })));

    // Mesmo pedido enviado de novo em 20 minutos: não imprime outra vez
    const igual = await db.prepare("SELECT id FROM pedidos WHERE hash = ? AND criado > ?").bind(hash, agora - 20 * 60e3).first();
    if (igual) return json({ ok: true, id: igual.id, repetido: true });

    // Limite: no máximo 6 pedidos a cada 10 minutos vindos da mesma conexão
    const n = await db.prepare("SELECT COUNT(*) AS n FROM pedidos WHERE ip = ? AND criado > ?").bind(ip, agora - 10 * 60e3).first();
    if (n && n.n >= 6) return json({ ok: false, erro: "muitos" }, 429);

    const r = await db.batch([
      db.prepare("DELETE FROM pedidos WHERE criado < ?").bind(agora - 3 * 24 * 3600e3),
      db.prepare("INSERT INTO pedidos (criado, num, dados, hash, ip) VALUES (?, ?, ?, ?, ?)").bind(agora, P.n, corpo, hash, ip)
    ]);
    return json({ ok: true, id: r[1].meta.last_row_id });
  } catch (e) {
    return json({ ok: false, erro: "servidor" }, 500);
  }
}
