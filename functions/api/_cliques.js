/* Contador de visitas e cliques: uma linha por dia, site e evento, só com a quantidade.
   Nada sobre a pessoa é guardado. O código de acesso é só do Daniel (diferente do código da loja):
   fica em _interno/codigo-cliques.txt, que não vai para o GitHub. Aqui fica só o hash de um código
   sorteado de 20 letras, que não dá para adivinhar a partir do hash. */
import { sha256 } from "./_comum.js";

const HASH = "50598d44ab5b25a29608ba1bf859eab06e2d6cbe8138e6cc3a7aa6e40ddf4ae8";
export const EVENTOS = ["visita", "cardapio", "pedido", "whatsapp", "avaliar", "instagram", "mapa", "daniel"];

let pronto = false;
export async function prepararCliques(db) {
  if (pronto) return;
  await db.prepare("CREATE TABLE IF NOT EXISTS cliques (dia TEXT NOT NULL, site TEXT NOT NULL, evento TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (dia, site, evento))").run();
  pronto = true;
}

/* Dia no horário de Brasília */
export const diaBR = (menos = 0) => new Date(Date.now() - 3 * 3600e3 - menos * 864e5).toISOString().slice(0, 10);

export async function acessoCliques(codigo) {
  if (!codigo || codigo.length > 64) return false;
  return (await sha256("lancheria-cliques:" + codigo.trim().toUpperCase())) === HASH;
}
