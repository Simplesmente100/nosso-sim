// Publica o build no GitHub Pages pela branch gh-pages.
// Uso: npm run deploy:gh-pages [-- --dry-run]
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadEnv } from "vite";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dryRun = process.argv.includes("--dry-run");
const unknown = process.argv.slice(2).filter((arg) => arg !== "--dry-run");
if (unknown.length) {
  console.error(`Opção desconhecida: ${unknown.join(", ")}`);
  process.exit(1);
}

function run(cmd, args, options = {}) {
  return execFileSync(cmd, args, { cwd: root, encoding: "utf8", ...options });
}
function git(args, env = process.env) {
  return run("git", args, { env }).trim();
}

const fileEnv = loadEnv("production", root, "VITE_");
const url = (process.env.VITE_SUPABASE_URL ?? fileEnv.VITE_SUPABASE_URL ?? "").trim();
const key = (process.env.VITE_SUPABASE_ANON_KEY ?? fileEnv.VITE_SUPABASE_ANON_KEY ?? "").trim();

function isPublicKey(value) {
  if (/^sb_publishable_[A-Za-z0-9_-]+$/.test(value)) return true;
  const parts = value.split(".");
  if (parts.length !== 3) return false;
  try {
    return JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8")).role === "anon";
  } catch {
    return false;
  }
}

if (!url || !key) {
  console.error("Defina VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no ambiente ou em .env.local.");
  process.exit(1);
}
if (!/^https:\/\//.test(url)) {
  console.error("VITE_SUPABASE_URL deve ser uma URL HTTPS.");
  process.exit(1);
}
if (!isPublicKey(key)) {
  console.error("Use somente a chave pública anon ou publishable do Supabase. Nunca publique chaves secret ou service_role.");
  process.exit(1);
}

const env = { ...process.env, VITE_SUPABASE_URL: url, VITE_SUPABASE_ANON_KEY: key, VITE_BASE: "/nosso-sim/", NETLIFY: "false" };
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "nosso-sim-pages-"));
const out = path.join(tmp, "site");

try {
  let parent = "";
  if (!dryRun) {
    const pages = JSON.parse(run("gh", ["api", "repos/Simplesmente100/nosso-sim/pages"]));
    if (pages.build_type !== "legacy" || pages.source?.branch !== "gh-pages" || pages.source?.path !== "/") {
      throw new Error("Configure o GitHub Pages para publicar a raiz da branch gh-pages antes de continuar (veja o README).");
    }
    const dirty = git(["status", "--porcelain"]);
    if (dirty) throw new Error("Há alterações não commitadas. Faça o commit antes de publicar.");
    const remote = git(["ls-remote", "--heads", "origin", "refs/heads/gh-pages"]);
    if (remote) {
      run("git", ["fetch", "origin", "refs/heads/gh-pages"], { stdio: ["ignore", "inherit", "inherit"] });
      parent = git(["rev-parse", "FETCH_HEAD"]);
    }
  }

  // Publica somente se os testes de unidade passarem.
  console.log("Rodando testes de unidade antes de publicar...");
  const vitest = path.join(root, "node_modules", "vitest", "vitest.mjs");
  run(process.execPath, [vitest, "run"], { stdio: "inherit" });

  const tsc = path.join(root, "node_modules", "typescript", "bin", "tsc");
  const vite = path.join(root, "node_modules", "vite", "bin", "vite.js");
  const buildOptions = { env, stdio: "inherit" };
  run(process.execPath, [tsc, "-b"], buildOptions);
  run(process.execPath, [vite, "build", "--outDir", out, "--emptyOutDir"], buildOptions);
  fs.writeFileSync(path.join(out, ".nojekyll"), "");
  fs.copyFileSync(path.join(out, "index.html"), path.join(out, "404.html"));

  const html = fs.readFileSync(path.join(out, "index.html"), "utf8");
  if (!html.includes('/nosso-sim/assets/')) throw new Error("O build não usa o caminho /nosso-sim/.");

  let hasUrl = false;
  function scan(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const file = path.join(dir, entry.name);
      if (entry.isDirectory()) { scan(file); continue; }
      if (entry.name.startsWith(".env")) throw new Error("Arquivo de ambiente encontrado no build.");
      if (!/\.(js|html|css|json|webmanifest|svg|txt|map)$/.test(entry.name)) continue;
      const text = fs.readFileSync(file, "utf8");
      if (text.includes(url)) hasUrl = true;
      if (/sb_secret_[A-Za-z0-9_-]{10,}|gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}/.test(text)) {
        throw new Error("Possível credencial secreta encontrada no build. Publicação cancelada.");
      }
      for (const match of text.matchAll(/eyJ[A-Za-z0-9_-]+\.(eyJ[A-Za-z0-9_-]+)\.[A-Za-z0-9_-]+/g)) {
        try {
          if (JSON.parse(Buffer.from(match[1], "base64url").toString("utf8")).role === "service_role") {
            throw new Error("SECRET_SERVICE_ROLE");
          }
        } catch (error) {
          if (error.message === "SECRET_SERVICE_ROLE") throw new Error("Chave service_role encontrada no build. Publicação cancelada.");
        }
      }
    }
  }
  scan(out);
  if (!hasUrl) throw new Error("A URL do Supabase não foi incluída no build.");

  // Em um worktree, os objetos ficam no repositório comum.
  const commonRaw = git(["rev-parse", "--git-common-dir"]);
  const commonDir = path.resolve(root, commonRaw);
  const indexEnv = { ...process.env, GIT_INDEX_FILE: path.join(tmp, "index") };
  if (dryRun) {
    // Evita criar objetos no repositório durante a simulação.
    indexEnv.GIT_OBJECT_DIRECTORY = path.join(tmp, "objects");
    fs.mkdirSync(indexEnv.GIT_OBJECT_DIRECTORY);
    indexEnv.GIT_ALTERNATE_OBJECT_DIRECTORIES = path.join(commonDir, "objects");
  }

  const work = ["--work-tree", out];
  function deployGit(args) {
    return execFileSync("git", [...work, ...args], { cwd: out, encoding: "utf8", env: { ...indexEnv, GIT_DIR: commonDir } }).trim();
  }
  // O índice é temporário: não altera a branch nem o índice do diretório de trabalho.
  deployGit(["-c", "core.bare=false", "add", "-A", "-f", "."]);
  const tree = git(["write-tree"], indexEnv);

  if (dryRun) {
    console.log("Simulação concluída: build verificado, nada foi enviado ao GitHub.");
  } else if (parent && git(["rev-parse", `${parent}^{tree}`]) === tree) {
    console.log("A branch gh-pages já contém exatamente este build.");
  } else {
    const source = git(["rev-parse", "--short", "HEAD"]);
    const args = ["commit-tree", tree, ...(parent ? ["-p", parent] : []), "-m", `Deploy Nosso Sim para GitHub Pages (${source})`];
    const commit = git(args);
    run("git", ["push", "origin", `${commit}:refs/heads/gh-pages`], { stdio: "inherit" });
    console.log(`Enviado ${commit.slice(0, 7)} para gh-pages. Acompanhe com: gh api repos/Simplesmente100/nosso-sim/pages/builds/latest --jq '{status,error,commit}'`);
    console.log("Site: https://simplesmente100.github.io/nosso-sim/");
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
