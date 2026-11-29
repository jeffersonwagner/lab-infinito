import { Client } from "pg";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const MIGRATIONS_DIR = join(dirname(fileURLToPath(import.meta.url)), "../../db/migrations");

export async function migrate(databaseUrl: string): Promise<string[]> {
  const client = new Client({ connectionString: databaseUrl });
  await client.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        name TEXT PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    const applied = new Set(
      (
        await client.query<{ name: string }>("SELECT name FROM schema_migrations")
      ).rows.map((r) => r.name),
    );
    const files = readdirSync(MIGRATIONS_DIR)
      .filter((f) => f.endsWith(".sql"))
      .sort();
    const appliedNow: string[] = [];
    for (const file of files) {
      if (applied.has(file)) continue;
      const sql = readFileSync(join(MIGRATIONS_DIR, file), "utf8");
      try {
        await client.query("BEGIN");
        await client.query(sql);
        await client.query("INSERT INTO schema_migrations (name) VALUES ($1)", [
          file,
        ]);
        await client.query("COMMIT");
      } catch (err) {
        await client.query("ROLLBACK");
        throw new Error(`Migration ${file} failed: ${String(err)}`);
      }
      appliedNow.push(file);
    }
    return appliedNow;
  } finally {
    await client.end();
  }
}

// Parser mínimo de .env (sem dependência externa): apenas para o CLI de
// migração, pois `tsx` não carrega .env como o `next` faz. Não sobrescreve
// variáveis já definidas no ambiente.
export function parseEnvFile(conteudo: string): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const linhaBruta of conteudo.split(/\r?\n/)) {
    const linha = linhaBruta.trim();
    if (linha === "" || linha.startsWith("#")) continue;
    const idx = linha.indexOf("=");
    if (idx === -1) continue;
    const chave = linha.slice(0, idx).trim();
    let valor = linha.slice(idx + 1).trim();
    if (
      (valor.startsWith('"') && valor.endsWith('"')) ||
      (valor.startsWith("'") && valor.endsWith("'"))
    ) {
      valor = valor.slice(1, -1);
    }
    if (chave) vars[chave] = valor;
  }
  return vars;
}

function carregarDotEnvSePreciso(): void {
  if (process.env.DATABASE_URL) return;
  const caminho = join(process.cwd(), ".env");
  if (!existsSync(caminho)) return;
  try {
    const vars = parseEnvFile(readFileSync(caminho, "utf8"));
    for (const [chave, valor] of Object.entries(vars)) {
      if (process.env[chave] === undefined) process.env[chave] = valor;
    }
  } catch {
    // .env ilegível: segue sem carregar (o erro amigável abaixo informa).
  }
}

// Detecção de execução direta robusta a separadores de caminho do Windows
// (argv[1] usa "\", import.meta.url usa "file:///D:/...").
const scriptArg = (process.argv[1] ?? "").replace(/\\/g, "/");
const isMain = scriptArg.endsWith("src/db/migrate.ts");

if (isMain) {
  carregarDotEnvSePreciso();
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error("DATABASE_URL não definida. Use .env (veja .env.example).");
    process.exit(1);
  }
  migrate(url)
    .then((applied) => {
      if (applied.length === 0) {
        console.log("Nenhuma migração pendente.");
      } else {
        for (const name of applied) console.log(`Aplicada: ${name}`);
      }
    })
    .catch((err) => {
      console.error(err.message);
      process.exit(1);
    });
}
