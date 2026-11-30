# Guia de teste e gravação — Laboratório Invisível

> Para: Douglas (vídeo e submissão) • Protótipo Hack Brasil 2026 • Demo: `https://lab-infinito.vercel.app`
> Este guia não exige conhecimento técnico: tudo acontece no navegador, sem conta e sem instalação.

---

## 1. O que é o produto (resumo em uma frase)

Uma **sala temporária criada pelo professor** em que cada grupo **registra uma previsão** para a pergunta *“Se dobrarmos o comprimento do pêndulo, o período também dobra?”*, **mede o período** com um pêndulo de 50 cm e de 100 cm, e a turma **compara os resultados** quando o professor revela.

**Público:** professores e turmas de Física (ensino médio). **Sem cadastro**, sem dados pessoais de alunos, direto no navegador (funciona no celular).

---

## 2. Regras de negócio (o que pode e o que não pode)

### Fases da sala (nesta ordem, sem volta)

```
1. HIPÓTESES  →  2. MEDIÇÕES  →  3. REVELADO
```

- **Irreversíveis:** a sala nunca volta a uma fase anterior. Para "rodar de novo", cria-se **outra sala**.
- Quem conduz as fases é **só o professor** (botão "Avançar para medições" / "Revelar resultados").

### Previsão (hipótese)

- Cada grupo escolhe **uma** das 4 opções: *Menor que o dobro*, *Igual*, *Maior, mas sem dobrar*, *Dobra*.
- Pode escrever uma **justificativa opcional** (até 200 caracteres).
- **Depois de confirmar, não muda mais.** Se errar a opção, o jeito é criar outra sala.
- Se o professor avançar sem um grupo ter previsto, esse grupo fica **AUSENTE**: não participa das medições da rodada (o professor precisa confirmar isso explicitamente, com a lista de nomes dos grupos na tela).

### Medições

- Cada grupo participante digita **exatamente 6 tempos**: 3 para o pêndulo de **50 cm** e 3 para o de **100 cm**.
- Cada tempo = duração de **10 oscilações**, em segundos (ex.: `14,1`). Aceita vírgula **ou** ponto; entre **2 e 120 s**; no máximo **3 casas decimais**.
- **Depois de confirmar, o conjunto não muda mais.**
- Grupo AUSENTE **não pode** enviar medições.

### Revelação

- O professor só revela com todas as medições enviadas **ou** confirmando explicitamente os participantes pendentes.
- Participante sem medição aparece como **"Sem medição"** — nunca como zero.
- Após revelar, todos veem: previsões, tempos, média, período, amplitude e a **razão** (período 100 ÷ período 50), por grupo.
- Se as medições de um grupo variaram muito (amplitude > 10% da média), aparece um aviso pedindo para conferir a contagem em uma nova sala.

### Links e sessões

- Os links aparecem **uma única vez** na criação da sala e não podem ser recuperados. Perdeu? Cria outra sala.
- **Um link por grupo** (e um do professor). Cada link dá acesso à sala; não compartilhar publicamente.
- Um perfil de navegador = **uma sessão**. Para simular professor + 2 grupos, use **navegadores ou perfis diferentes** (ver seção 4).
- A sala e os links **expiram em 14 dias**.

### Segurança e privacidade (regra de ouro para o vídeo)

- **Não use nomes reais, fotos nem dados pessoais** em justificativas ou em qualquer lugar da demo. Use algo como "Grupo 1" e "Grupo 2".
- **Nunca mostre em vídeo/print**: `.env`, senhas, chaves de banco, painel da Vercel/Neon ou variáveis de ambiente.
- Os links da sala gravados em vídeo ficam válidos até a sala expirar (14 dias) — prefira criar uma sala só para a gravação.

---

## 3. Como testar o fluxo (passo a passo com resultado esperado)

Use os dados fictícios abaixo — eles são o "gabarito" do produto:

| Comprimento | Tempos (10 oscilações) | Média | Período | Razão esperada |
|---|---|---|---|---|
| 50 cm | 14,1 · 14,2 · 14,3 | 14,20 s | 1,42 s | |
| 100 cm | 20,0 · 20,1 · 20,2 | 20,10 s | 2,01 s | **1,42** |

### Preparação

1. Abra a demo em **3 janelas separadas**:
   - Janela A: navegador normal (será o **professor**).
   - Janela B: **janela anônima/privada 1** (Grupo 1).
   - Janela C: **janela anônima/privada 2** (Grupo 2).
   - No mesmo navegador, perfis diferentes também funcionam (Chrome: foto do perfil → "Adicionar").
   - ⚠️ Não abra os dois links de grupo no mesmo perfil: o segundo substitui a sessão do primeiro (é um comportamento de segurança, não um defeito).

### Roteiro de teste

| # | Ação | Onde | Resultado esperado |
|---|---|---|---|
| 1 | Acessar a demo e escolher **2 grupos** → "Criar sala" | A | Tela de links com Professor, Grupo 1 e Grupo 2 + aviso de que aparecem uma única vez |
| 2 | Copiar os 3 links (pode fechar a página depois; links já copiados) | A | — |
| 3 | Abrir o link do professor | A | Painel "Sala do professor", fase **Hipóteses**, 2 grupos "Aguardando hipótese" |
| 4 | Abrir link do Grupo 1 | B | Painel "Sala do grupo", fase **Hipóteses** |
| 5 | Escolher "**Dobra**", escrever justificativa fictícia (ex.: "Acho que o período acompanha o comprimento") → Confirmar | B | "Sua previsão: Dobra" (imutável) |
| 6 | Abrir link do Grupo 2, escolher "**Menor que o dobro**" → Confirmar | C | "Sua previsão: Menor que o dobro" |
| 7 | No professor: ver as duas previsões na tabela → clicar **"Avançar para medições"** | A | Todos previram, então **não pede confirmação**; fase muda para **Medições** |
| 8 | Aguardar até ~5 s nas janelas B e C (a tela atualiza sozinha) | B, C | Aparece "Fase de medições: preencha os seis tempos abaixo…" com o formulário |
| 9 | Grupo 1 digita 14,1 / 14,2 / 14,3 e 20,0 / 20,1 / 20,2 → **Confirmar medições** | B | "Medições confirmadas (imutáveis nesta rodada)" |
| 10 | No professor: tabela mostra Grupo 1 "Confirmadas", Grupo 2 "Não enviadas" | A | — |
| 11 | **Teste de regra:** clicar "Revelar resultados" com o Grupo 2 pendente | A | Aparece aviso "**Participantes sem medição**… Grupo 2" e botão "Confirmar revelação (sem medição: Grupo 2)" — **não confirme ainda** |
| 12 | Grupo 2 digita os mesmos tempos do passo 9 → Confirmar | C | "Medições confirmadas" |
| 13 | No professor: clicar "Revelar resultados" (agora sem pendências, confirma direto) | A | Fase **Revelado**: tabela com previsões, tempos, médias, períodos e **razão 1,42** para os dois grupos |
| 14 | Conferir no grupo a própria razão e a pergunta de discussão | B, C | Caixa "Sua razão…: 1,42" + pergunta "O que mudou ao dobrar o comprimento?" |

### Testes extras (opcional, 5 min)

- **Grupo ausente:** crie sala de 3 grupos, faça só 2 preverem, avance confirmando o aviso "**Grupos sem previsão**" → o grupo 3 fica "Ausente", sem campo de medições, e aparece "Sem medição" na revelação.
- **Imutabilidade:** após confirmar a previsão, tente recarregar a página → o formulário não volta a aparecer.
- **Idempotência (defesa contra rede):** se uma confirmação der erro de rede, é só tentar de novo — o sistema não duplica nem quebra.
- **Sala expirada/limpeza:** automático, não precisa testar no vídeo.

---

## 4. Roteiro do vídeo (≤ 3 minutos)

Grave a **tela inteira** (ou celular + desktop lado a lado, se possível). Sugestão de narração e tempo:

| Tempo | Cena | Narração sugerida |
|---|---|---|
| 0:00–0:15 | Landing page | "Em atividades práticas, os alunos raramente registram o que **preveem** antes de medir. O Laboratório Invisível resolve isso: uma sala temporária em que cada grupo aposta na sua hipótese antes do experimento." |
| 0:15–0:45 | Professor cria sala de 2 grupos, mostra os links | "O professor cria a sala sem conta, escolhe o número de grupos e recebe um link para cada um — exibidos uma única vez, por segurança." |
| 0:45–1:25 | Grupos registram previsões (janelas separadas) | "Cada grupo responde: se dobrarmos o comprimento do pêndulo, o período dobra? A previsão é registrada com justificativa e fica **imutável** — ninguém muda depois de ver o resultado." |
| 1:25–2:00 | Professor avança; grupos medem e enviam | "Na fase de medições, cada grupo cronometra 10 oscilações com 50 e 100 cm e confirma os seis tempos." |
| 2:00–2:40 | Revelação e comparação | "Ao revelar, todos veem previsões lado a lado com os cálculos: aqui a razão é 1,42 — o período quase dobrou. A discussão começa aí: as medidas sustentam a previsão? Por que os grupos diferem?" |
| 2:40–3:00 | Fecho | "Sem cadastro, sem dados pessoais, direto no navegador. Protótipo desenvolvido para o Hack Brasil 2026." |

**Dicas de gravação**
- Use a **sala criada na hora** (não reutilize sala de teste antiga já em REVELADO — fase não volta).
- Aumente o zoom do navegador (~110–125%) para os textos ficarem legíveis no vídeo.
- Mostre pelo menos uma tela no **celular** (responsividade é diferencial).
- Se algo falhar durante a gravação: recarregue a página e siga; os dados ficam salvos na sala.
- Antes de publicar, revise o vídeo procurando **links completos, tokens ou dados pessoais** visíveis.

---

## 5. Se algo der errado durante o teste

| Sintoma | O que é | O que fazer |
|---|---|---|
| "Sessão não encontrada / não corresponde à identidade esperada" | O cookie foi trocado por outro link no mesmo perfil | Feche a aba e reabra **o link correto** (um perfil por papel) |
| "Há grupos sem previsão / participantes sem medição: …" | Regra normal: o professor precisa confirmar a lista de quem ficou para trás | Conferir se a lista está certa e confirmar — ou esperar o grupo enviar |
| Campo de medições não aparece no grupo | A sala ainda está na fase de hipóteses (ou o grupo ficou ausente) | Aguardar o professor avançar; a tela atualiza sozinha a cada ~5 s |
| "Use no máximo 3 casas decimais" / valores recusados | Validação de entrada | Digitar com vírgula ou ponto, entre 2 e 120 s |
| Erro de rede ao confirmar | Falha transitória | Tentar de novo: o sistema não duplica o registro |
| Link não abre / "Link inválido ou expirado" | Link incompleto ou sala expirada | Usar o link exato copiado; se perdeu, criar nova sala |

Qualquer comportamento diferente destes: anotar o passo, o que apareceu na tela e (se possível) um print **sem dados sensíveis**, e reportar ao Jeff.
