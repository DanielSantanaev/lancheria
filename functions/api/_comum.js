/* Partes comuns da API de pedidos (Cloudflare Pages Functions + banco D1, plano grátis).
   Tabelas criadas sozinhas na primeira vez. O código do painel da loja fica no banco
   (tabela config, chave "painel"), só o hash SHA-256: nunca no código nem no GitHub. */

let pronto = false;
export async function preparar(db) {
  if (pronto) return;
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS pedidos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      criado INTEGER NOT NULL,
      num TEXT NOT NULL,
      dados TEXT NOT NULL,
      hash TEXT NOT NULL,
      ip TEXT NOT NULL,
      impresso INTEGER NOT NULL DEFAULT 0
    )`),
    db.prepare("CREATE INDEX IF NOT EXISTS pedidos_criado ON pedidos(criado)"),
    db.prepare("CREATE TABLE IF NOT EXISTS config (chave TEXT PRIMARY KEY, valor TEXT NOT NULL)")
  ]);
  pronto = true;
}

export async function sha256(texto) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(texto));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
}

export const json = (dados, status = 200) => new Response(JSON.stringify(dados), {
  status,
  headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" }
});

/* Confere o código do painel (comparação de hashes, nunca do código em si) */
export async function autorizado(db, codigo) {
  if (!codigo || codigo.length < 8 || codigo.length > 64) return false;
  const linha = await db.prepare("SELECT valor FROM config WHERE chave = 'painel'").first();
  if (!linha) return false;
  const h = await sha256("lancheria-painel:" + codigo.trim().toUpperCase());
  return h === linha.valor;
}
