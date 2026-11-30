// Indicador visual da fase da sala (PRD 4.3): Hipóteses → Medições → Revelado.
// Estado indicado por rótulo textual e marca de conclusão, nunca só por cor.
const PASSOS = ["HIPOTESES", "MEDICOES", "REVELADO"] as const;

const ROTULOS: Record<string, string> = {
  HIPOTESES: "Hipóteses",
  MEDICOES: "Medições",
  REVELADO: "Revelado",
};

export default function PhaseStepper({ fase }: { fase: string }) {
  const indice = PASSOS.indexOf(fase as (typeof PASSOS)[number]);
  return (
    <ol className="stepper" aria-label={`Fase da sala: ${ROTULOS[fase] ?? fase}`}>
      {PASSOS.map((passo, i) => {
        const estado = i < indice ? " concluido" : i === indice ? " atual" : "";
        return (
          <li key={passo} className={`passo${estado}`}>
            <span className="passo-bolha" aria-hidden="true">
              {i < indice ? "✓" : i + 1}
            </span>
            <span className="passo-rotulo">{ROTULOS[passo]}</span>
          </li>
        );
      })}
    </ol>
  );
}
