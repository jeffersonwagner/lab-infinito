import { describe, expect, it } from "vitest";
import { parseSegundos, parseMeasurementsPayload } from "@/domain/measurements";

describe("parseSegundos", () => {
  it.each(["2", "120", "14,1", "14.1", " 20,5 ", "2.0", "119,999"])(
    "aceita %s",
    (raw) => {
      const parsed = parseSegundos(raw);
      expect(parsed.ok).toBe(true);
    },
  );

  it.each([
    "1,99",
    "1.99",
    "120,01",
    "120.01",
    "",
    "   ",
    "abc",
    "-5",
    "1e2",
    "1E2",
    "1,234",
    "1.234.5",
    "14,1s",
    "14 s",
    "+15",
    ".5",
    "5.",
    "14,,1",
    "NaN",
    "Infinity",
  ])("rejeita %s", (raw) => {
    expect(parseSegundos(raw).ok).toBe(false);
  });

  it("normaliza vírgula para ponto", () => {
    const parsed = parseSegundos("14,1");
    expect(parsed.ok && parsed.value === 14.1).toBe(true);
  });
});

describe("parseMeasurementsPayload", () => {
  const valid = {
    50: { 1: "14,1", 2: "14,2", 3: "14,3" },
    100: { 1: "20,0", 2: "20,1", 3: "20,2" },
  };

  it("aceita o conjunto completo de seis tempos", () => {
    const parsed = parseMeasurementsPayload(valid);
    expect(parsed.ok).toBe(true);
    expect(parsed.ok && parsed.value[50][1] === 14.1).toBe(true);
    expect(parsed.ok && parsed.value[100][3] === 20.2).toBe(true);
  });

  it("rejeita payload incompleto", () => {
    const incomplete = { ...valid, 100: { 1: "20,0" } };
    expect(parseMeasurementsPayload(incomplete).ok).toBe(false);
  });

  it("rejeita payload sem um comprimento", () => {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { "100": _omitted, ...missing } = valid;
    expect(parseMeasurementsPayload(missing).ok).toBe(false);
  });

  it("rejeita valor inválido em um campo", () => {
    const bad = { ...valid, 50: { ...valid[50], 2: "1e2" } };
    const parsed = parseMeasurementsPayload(bad);
    expect(parsed.ok).toBe(false);
    if (!parsed.ok) expect(parsed.error).toContain("50 cm");
  });

  it.each([null, "texto", 42, []])("rejeita payload não-objeto %p", (raw) => {
    expect(parseMeasurementsPayload(raw).ok).toBe(false);
  });
});

describe("casas decimais e armazenamento NUMERIC(6,3) (decisão registrada)", () => {
  it.each(["14,100", "14.100", "119,999", "2,000", "120,000"])(
    "aceita até 3 casas decimais: %s",
    (raw) => {
      expect(parseSegundos(raw).ok).toBe(true);
    },
  );

  it.each(["14,1004", "14.1004", "2,00001", "119,99999"])(
    "rejeita mais de 3 casas decimais com mensagem clara: %s",
    (raw) => {
      const parsed = parseSegundos(raw);
      expect(parsed.ok).toBe(false);
      if (!parsed.ok) expect(parsed.error).toContain("casas decimais");
    },
  );

  it("vírgula e ponto produzem o mesmo valor (comparação idempotente coerente)", () => {
    const virgula = parseSegundos("14,25");
    const ponto = parseSegundos("14.25");
    expect(virgula.ok && ponto.ok && virgula.value === ponto.value).toBe(true);
  });
});

describe("payload com exatamente os seis campos esperados", () => {
  const valid = {
    50: { 1: "14,1", 2: "14,2", 3: "14,3" },
    100: { 1: "20,0", 2: "20,1", 3: "20,2" },
  };

  it("rejeita comprimento inesperado (campo extra na raiz)", () => {
    const extra = { ...valid, 75: { 1: "10,0", 2: "10,1", 3: "10,2" } };
    const parsed = parseMeasurementsPayload(extra);
    expect(parsed.ok).toBe(false);
    if (!parsed.ok) expect(parsed.error).toContain("sem campos extras");
  });

  it("rejeita campo arbitrário na raiz", () => {
    const extra = { ...valid, observacao: "nota" };
    expect(parseMeasurementsPayload(extra).ok).toBe(false);
  });

  it("rejeita repetição inesperada (campo extra no bloco)", () => {
    const extra = {
      ...valid,
      50: { ...valid[50], 4: "15,0" },
    };
    const parsed = parseMeasurementsPayload(extra);
    expect(parsed.ok).toBe(false);
    if (!parsed.ok) expect(parsed.error).toContain("50 cm");
  });

  it("rejeita bloco vazio ou com chave fora de 1–3", () => {
    expect(parseMeasurementsPayload({ ...valid, 50: {} }).ok).toBe(false);
    expect(parseMeasurementsPayload({ ...valid, 50: { 0: "14,1", 2: "14,2", 3: "14,3" } }).ok).toBe(false);
  });
});
