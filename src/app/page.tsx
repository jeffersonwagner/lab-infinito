"use client";

import { useState } from "react";
import { LinkRow } from "@/components/LinkRow";

type CreateResponse = {
  roomId: string;
  professorLink: string;
  groupLinks: { groupNumero: number; link: string }[];
  expiresAt: string;
};

function PenduloDecorativo() {
  return (
    <svg
      className="pendulo"
      width="150"
      height="150"
      viewBox="0 0 150 150"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="96" cy="18" r="8" fill="#fff" />
      <line x1="96" y1="18" x2="52" y2="118" stroke="#fff" strokeWidth="3" />
      <circle cx="52" cy="126" r="14" fill="#c4b5fd" />
    </svg>
  );
}

export default function Home() {
  const [groupCount, setGroupCount] = useState<number | "">("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<CreateResponse | null>(null);

  async function createRoom(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (typeof groupCount !== "number") {
      setError("Escolha a quantidade de grupos (1 a 4).");
      return;
    }
    setCreating(true);
    try {
      const res = await fetch("/api/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ groupCount }),
      });
      const body = await res.json();
      if (!res.ok) {
        setError(body.error ?? "Falha ao criar a sala.");
        return;
      }
      setCreated(body);
    } catch {
      setError("Falha de rede. Tente novamente.");
    } finally {
      setCreating(false);
    }
  }

  return (
    <main>
      <section className="hero">
        <PenduloDecorativo />
        <h1>Laboratório Invisível</h1>
        <p className="hero-tagline">
          Preveja, meça e compare: o experimento do pêndulo em uma sala
          temporária, sem cadastro e direto no navegador.
        </p>
      </section>

      <p className="nota-prototipo">
        Protótipo para o Hack Brasil 2026 — não é um produto final e não coleta
        dados pessoais de alunos.
      </p>

      {!created ? (
        <section className="cartao">
          <h2>Criar uma sala</h2>
          <p>
            Cada grupo registra sua previsão para a pergunta da sala, mede o
            período para 50 cm e 100 cm, e a turma compara os resultados quando
            o professor revela.
          </p>
          <p className="pergunta">
            “Se dobrarmos o comprimento do pêndulo, o período também dobra?”
          </p>
          <form onSubmit={createRoom}>
            <fieldset className="seletor-qtd">
              <legend>Quantidade de grupos (1 a 4)</legend>
              {[1, 2, 3, 4].map((n) => (
                <label key={n} className="opcao-qtd">
                  <input
                    type="radio"
                    name="groupCount"
                    value={n}
                    checked={groupCount === n}
                    onChange={() => setGroupCount(n)}
                    disabled={creating}
                  />
                  <span>{n}</span>
                  <span className="sr-only">
                    {" "}
                    {n === 1 ? "grupo" : "grupos"}
                  </span>
                </label>
              ))}
            </fieldset>
            <button
              type="submit"
              className="btn-primario btn-largo"
              disabled={creating || groupCount === ""}
            >
              {creating ? "Criando sala…" : "Criar sala"}
            </button>
          </form>
          {error && (
            <p role="alert" className="erro">
              {error}
            </p>
          )}
        </section>
      ) : (
        <section className="cartao">
          <h2>Links da sala</h2>
          <p className="aviso">
            <strong>Guarde estes links agora.</strong> Eles são exibidos apenas
            nesta tela e não podem ser recuperados depois. Cada link dá acesso à
            sala: não compartilhe publicamente. A sala expira 14 dias após a
            criação.
          </p>
          <ul className="link-list">
            <LinkRow label="Professor" link={created.professorLink} />
            {created.groupLinks.map((g) => (
              <LinkRow
                key={g.groupNumero}
                label={`Grupo ${g.groupNumero}`}
                link={g.link}
              />
            ))}
          </ul>
          <p>Se perder os links, crie uma nova sala (não há recuperação).</p>
        </section>
      )}
    </main>
  );
}
