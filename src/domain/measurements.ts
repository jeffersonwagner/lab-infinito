export const MIN_SEGUNDOS = 2;
export const MAX_SEGUNDOS = 120;
// DECISÃO REGISTRADA (PRD 6): o armazenamento usa NUMERIC(6,3), portanto o
// máximo necessário de casas decimais é 3. Entradas com mais de 3 casas são
// REJEITADAS (em vez de arredondadas no banco), porque o arredondamento
// silencioso quebraria a comparação idempotente: um retry com o valor original
// divergiria do valor já arredondado e geraria 409 indevido.
export const MAX_CASAS_DECIMAIS = 3;
export const LENGTHS = [50, 100] as const;
export type LengthCm = (typeof LENGTHS)[number];
export const REPETITIONS = [1, 2, 3] as const;
export type Repeticao = (typeof REPETITIONS)[number];

export type ParseResult<T> = { ok: true; value: T } | { ok: false; error: string };

const DECIMAL_RE = /^\d+(?:[.,]\d+)?$/;

export function parseSegundos(raw: unknown): ParseResult<number> {
  if (typeof raw !== "string") {
    return { ok: false, error: "Informe o tempo em segundos, com vírgula ou ponto decimal." };
  }
  const s = raw.trim();
  if (s === "") {
    return { ok: false, error: "Tempo não pode ficar vazio." };
  }
  if (!DECIMAL_RE.test(s)) {
    return {
      ok: false,
      error:
        "Formato inválido: use apenas dígitos e um separador decimal (vírgula ou ponto), sem sinal, milhar ou expoente.",
    };
  }
  const parteDecimal = s.split(/[.,]/)[1];
  if (parteDecimal !== undefined && parteDecimal.length > MAX_CASAS_DECIMAIS) {
    return {
      ok: false,
      error: `Use no máximo ${MAX_CASAS_DECIMAIS} casas decimais (o cronômetro não tem essa precisão).`,
    };
  }
  const value = Number(s.replace(",", "."));
  if (!Number.isFinite(value)) {
    return { ok: false, error: "Valor não numérico." };
  }
  if (value < MIN_SEGUNDOS || value > MAX_SEGUNDOS) {
    return {
      ok: false,
      error: `Tempo deve estar entre ${MIN_SEGUNDOS} e ${MAX_SEGUNDOS} segundos (10 oscilações).`,
    };
  }
  return { ok: true, value };
}

export type SubmittedMeasurements = {
  [K in LengthCm]: { [R in Repeticao]: number };
};

export type MeasurementInput = {
  comprimentoCm: number;
  repeticao: number;
  segundos: string;
};

export function parseMeasurementsPayload(
  raw: unknown,
): ParseResult<SubmittedMeasurements> {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return { ok: false, error: "Envie exatamente seis tempos identificados por comprimento e repetição." };
  }
  const result: SubmittedMeasurements = { 50: { 1: 0, 2: 0, 3: 0 }, 100: { 1: 0, 2: 0, 3: 0 } };
  const raiz = raw as Record<string, unknown>;
  // Payload deve conter EXATAMENTE os seis campos esperados: chaves extras
  // (comprimento ou repetição inesperados) são rejeitadas, não ignoradas.
  const chavesRaiz = Object.keys(raiz).sort();
  if (chavesRaiz.join(",") !== "100,50") {
    return { ok: false, error: "Envie exatamente os comprimentos 50 e 100, sem campos extras." };
  }
  for (const length of LENGTHS) {
    const block = raiz[String(length)];
    if (typeof block !== "object" || block === null || Array.isArray(block)) {
      return { ok: false, error: `Faltam tempos para o comprimento de ${length} cm.` };
    }
    const bloco = block as Record<string, unknown>;
    const chavesBloco = Object.keys(bloco).sort();
    if (chavesBloco.join(",") !== "1,2,3") {
      return {
        ok: false,
        error: `${length} cm: envie exatamente as medições 1, 2 e 3, sem campos extras.`,
      };
    }
    for (const rep of REPETITIONS) {
      const parsed = parseSegundos(bloco[String(rep)]);
      if (!parsed.ok) {
        return { ok: false, error: `${length} cm, medição ${rep}: ${parsed.error}` };
      }
      result[length][rep] = parsed.value;
    }
  }
  return { ok: true, value: result };
}
