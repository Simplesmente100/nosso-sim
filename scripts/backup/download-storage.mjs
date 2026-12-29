// Baixa todos os arquivos de um bucket do Supabase Storage usando a chave service_role (somente no servidor/local privado).
// Uso: SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/backup/download-storage.mjs <bucket> <destino>
import fs from "node:fs";
import path from "node:path";

const [bucket, dest] = process.argv.slice(2);
const url = (process.env.SUPABASE_URL ?? "").replace(/\/$/, "");
const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
if (!bucket || !dest || !url || !key) {
  console.error("Uso: SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node download-storage.mjs <bucket> <destino>");
  process.exit(1);
}
const headers = { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" };

async function list(prefix) {
  const out = [];
  let offset = 0;
  for (;;) {
    const res = await fetch(`${url}/storage/v1/object/list/${bucket}`, {
      method: "POST",
      headers,
      body: JSON.stringify({ prefix, limit: 1000, offset, sortBy: { column: "name", order: "asc" } })
    });
    if (!res.ok) throw new Error(`Falha ao listar ${bucket}/${prefix}: ${res.status}`);
    const items = await res.json();
    for (const it of items) {
      const full = prefix ? `${prefix}/${it.name}` : it.name;
      if (it.id === null) out.push(...(await list(full)));
      else out.push(full);
    }
    if (items.length < 1000) break;
    offset += 1000;
  }
  return out;
}

const files = await list("");
let ok = 0;
for (const f of files) {
  const res = await fetch(`${url}/storage/v1/object/${bucket}/${f.split("/").map(encodeURIComponent).join("/")}`, { headers });
  if (!res.ok) {
    console.error(`Falha ao baixar ${f}: ${res.status}`);
    continue;
  }
  const target = path.join(dest, f);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, Buffer.from(await res.arrayBuffer()));
  ok++;
}
console.log(`${bucket}: ${ok}/${files.length} arquivos salvos em ${dest}`);
