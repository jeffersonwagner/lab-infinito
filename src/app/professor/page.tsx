"use client";

import { useCallback, useEffect, useState } from "react";
import {
  HYPOTHESIS_LABELS,
  PHASE_LABELS,
  STATUS_LABELS,
  loadIdentity,
} from "@/lib/identity";
import ResultadosRevelados, { type GrupoResultado } from "@/components/ResultadosRevelados";
import PhaseStepper from "@/components/PhaseStepper";
import { usePolling } from "@/lib/usePolling";

type Projection = {
  role: "PROFESSOR";
  room: { phase: string; expiresAt: string };
  groups: GrupoResultado[];
};

function badgeStatus(status: string): string {
  if (status === "PARTICIPANTE") return "badge badge--participante";
  if (status === "PENDENTE") return "badge badge--pendente";
  if (status === "AUSENTE") return "badge badge--ausente";
  return "badge";
}

export default function Professor() {
  const [data, setData] = useState<Projection | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [papel, setPapel] = useState("—");
  const [avancando, setAvancando] = useState(false);
  const [erroAvanco, setErroAvanco] = useState<string | null>(null);
  const [pendentes, setPendentes] = useState<number[] | null>(null);
  // Fase à qual se refere a confirmação pendente (do corpo 409, não de um
  // refetch, que poderia limpar a mensagem de erro do avanço).
  const [fasePendentes, setFasePendentes] = useState<string | null>(null);
  const [sessaoInvalida, setSessaoInvalida] = useState(false);

  const carregar = useCallback(async () => {
    const identity = loadIdentity();
    if (!identity || identity.role !== "PROFESSOR") {
      setError("Sessão não encontrada nesta tela. Abra novamente o link do professor.");
      setLoading(false);
      return;
    }
    setPapel("Professor");
    try {
      const params = new URLSearchParams({
        roomId: identity.roomId,
        role: identity.role,
      });
      const res = await fetch(`/api/room?${params}`);
      const body = await res.json();
      if (!res.ok) {
        // PRD 8.2: 401/409 → sessão expirada ou trocada; para o polling.
        if (res.status === 401 || res.status === 409) {
          setSessaoInvalida(true);
        }
        setError(body.error ?? "Falha ao carregar a sala.");
      } else {
        setError(null);
        setData(body);
      }
    } catch {
      setError("Falha de rede. Tente atualizar.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    carregar();
  }, [carregar]);

  // RF-09: polling 5 s com aba visível; pausado quando a sessão é inválida.
  usePolling(carregar, 5000, !sessaoInvalida);

  return (
    <main>
      <h1>Sala do professor</h1>
      <p aria-live="polite" className="identidade">
        Papel: {papel}
        {data ? ` · Fase: ${PHASE_LABELS[data.room.phase] ?? data.room.phase}` : ""}
      </p>
      {data && <PhaseStepper fase={data.room.phase} />}
      {loading && <p>Carregando…</p>}
      {error && (
        <p role="alert" className="erro">
          {error}
        </p>
      )}
      {sessaoInvalida && (
        <p role="alert" className="erro">
          A sessão desta aba não corresponde mais à identidade esperada (pode
          ter expirado ou outro link foi aberto neste navegador). Feche esta
          aba e reabra o link correto da sala.{" "}
          <a href="/entrar">Ir para a tela de acesso</a>
        </p>
      )}
      {data && (
        <>
          <div className="table-wrap">
            <table>
              <caption>Grupos da sala</caption>
              <thead>
                <tr>
                  <th scope="col">Grupo</th>
                  <th scope="col">Situação</th>
                  <th scope="col">Previsão</th>
                  <th scope="col">Justificativa</th>
                  <th scope="col">Medições</th>
                </tr>
              </thead>
              <tbody>
                {data.groups.map((g) => (
                  <tr key={g.numero}>
                    <td>
                      <strong>Grupo {g.numero}</strong>
                    </td>
                    <td>
                      <span className={badgeStatus(g.status)}>
                        {STATUS_LABELS[g.status] ?? g.status}
                      </span>
                    </td>
                    <td>
                      {g.hypothesis
                        ? (HYPOTHESIS_LABELS[g.hypothesis.opcao] ?? g.hypothesis.opcao)
                        : "—"}
                    </td>
                    <td>{g.hypothesis?.justificativa ?? "—"}</td>
                    <td>{g.measurementsConfirmed ? "Confirmadas" : "Não enviadas"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {data.room.phase !== "REVELADO" && (
            <section className="cartao" aria-label="Controle de fases">
              <h2>Controle de fases</h2>
              {pendentes !== null && (
                <p role="alert" className="aviso">
                  {pendentes.length > 0
                    ? (fasePendentes ?? data.room.phase) === "HIPOTESES"
                      ? `Grupos sem previsão (ficarão AUSENTE e fora das medições da rodada): ${pendentes.join(", ")}.`
                      : `Participantes sem medição (aparecerão como “sem medição” nos resultados): ${pendentes.join(", ")}.`
                    : "Nenhum grupo ausente/pendente no recálculo atual."}
                </p>
              )}
              {erroAvanco && (
                <p role="alert" className="erro">
                  {erroAvanco}
                </p>
              )}
              <button
                type="button"
                className="btn-primario"
                disabled={avancando}
                onClick={async () => {
                  const identity = loadIdentity();
                  if (!identity) {
                    setErroAvanco("Sessão não encontrada. Abra novamente o link do professor.");
                    return;
                  }
                  setAvancando(true);
                  setErroAvanco(null);
                  try {
                    const res = await fetch("/api/room/advance", {
                      method: "POST",
                      headers: { "content-type": "application/json" },
                      body: JSON.stringify({
                        roomId: identity.roomId,
                        role: identity.role,
                        groupNumero: identity.groupNumero,
                        confirmados: pendentes,
                      }),
                    });
                    const body = await res.json().catch(() => ({}));
                    if (res.ok) {
                      setPendentes(null);
                      setFasePendentes(null);
                      await carregar();
                    } else if (res.status === 409 && body.requiresConfirmation) {
                      // Lista recalculada pelo servidor: atualiza e pede nova
                      // confirmação explícita, com a fase do corpo 409.
                      setPendentes(body.pendentes ?? []);
                      setFasePendentes(typeof body.phase === "string" ? body.phase : null);
                      setErroAvanco(body.error ?? "Confirme a lista para avançar.");
                    } else {
                      setPendentes(null);
                      setFasePendentes(null);
                      setErroAvanco(body.error ?? "Não foi possível avançar a fase.");
                      await carregar();
                    }
                  } catch {
                    setErroAvanco("Falha de rede. Tente novamente.");
                  } finally {
                    setAvancando(false);
                  }
                }}
              >
                {avancando
                  ? "Avançando…"
                  : pendentes === null
                    ? data.room.phase === "HIPOTESES"
                      ? "Avançar para medições"
                      : "Revelar resultados"
                    : (fasePendentes ?? data.room.phase) === "HIPOTESES"
                      ? `Confirmar avanço para medições (sem previsão: ${pendentes.join(", ")})`
                      : `Confirmar revelação (sem medição: ${pendentes.join(", ")})`}
              </button>
            </section>
          )}
          {data.room.phase === "REVELADO" && (
            <ResultadosRevelados grupos={data.groups} mostrarDiscussao={false} />
          )}
          <div className="acoes-pagina">
            <button type="button" onClick={carregar}>
              Atualizar
            </button>
          </div>
        </>
      )}
    </main>
  );
}
