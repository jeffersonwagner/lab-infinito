import type { NextRequest, NextResponse } from "next/server";
import { deleteExpiredRooms } from "@/db/cleanup";
import { errorNoStore, jsonNoStore } from "@/lib/http";

export const dynamic = "force-dynamic";

// CONFIGURAÇÃO COERENTE COM A VERCEL (docs/DEPLOY.md): a Vercel Cron envia
// automaticamente `Authorization: Bearer ${CRON_SECRET}`; esta rota aceita o
// segredo definido em CLEANUP_SECRET ou, na ausência deste, em CRON_SECRET
// (convenção Vercel). Defina APENAS UMA das variáveis, com o mesmo valor onde
// fizer teste manual. Sem segredo configurado → 503; segredo incorreto → 403;
// em nenhum caso a limpeza executa aberta (PRD 11/12).
function segredoEsperado(): string | undefined {
  return process.env.CLEANUP_SECRET ?? process.env.CRON_SECRET;
}

function autorizado(req: NextRequest): boolean {
  const secret = segredoEsperado();
  if (!secret) {
    return false;
  }
  const header = req.headers.get("authorization") ?? "";
  return header === `Bearer ${secret}`;
}

// Rotina de limpeza para agendador (ex.: Vercel Cron), protegida por segredo.
// Não é um endpoint administrativo público: sem segredo configurado ou com
// segredo errado, responde sem executar nada.
async function executar(req: NextRequest): Promise<NextResponse> {
  if (!segredoEsperado()) {
    return errorNoStore(503, "Limpeza não configurada (CLEANUP_SECRET/CRON_SECRET ausente).");
  }
  if (!autorizado(req)) {
    return errorNoStore(403, "Não autorizado.");
  }
  try {
    const removidas = await deleteExpiredRooms();
    return jsonNoStore({ ok: true, removidas });
  } catch (err) {
    console.error("Erro na limpeza de salas expiradas:", err);
    return errorNoStore(500, "Erro interno na limpeza.");
  }
}

export async function GET(req: NextRequest): Promise<NextResponse> {
  return executar(req);
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  return executar(req);
}
