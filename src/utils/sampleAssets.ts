/** As ilustrações do site exemplo são salvas com /exemplo/*.svg no banco.
 * Ajusta somente esses caminhos para a hospedagem atual (por exemplo, /nosso-sim/). */
export function rebaseSampleAssets(text: string, base: string): string {
  if (!base || base === "/") return text;
  return text.replace(/"\/exemplo\/([A-Za-z0-9_-]+\.svg)"/g, (_match, file: string) =>
    JSON.stringify(`${base}exemplo/${file}`)
  );
}

export function createSampleAssetFetch(base: string): typeof fetch {
  return async (input, init) => {
    const response = await fetch(input, init);
    const method = (init?.method ?? (typeof Request !== "undefined" && input instanceof Request ? input.method : "GET")).toUpperCase();
    if (method === "HEAD" || !response.body || !response.ok) return response;
    if (!(response.headers.get("content-type") ?? "").includes("json")) return response;
    const rawUrl = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    if (!new URL(rawUrl, "http://localhost").pathname.includes("/rest/v1/")) return response;

    const text = await response.text();
    const rewritten = rebaseSampleAssets(text, base);
    const headers = new Headers(response.headers);
    if (rewritten !== text) {
      headers.delete("content-length");
      headers.delete("content-encoding");
    }
    const result = new Response(rewritten, {
      status: response.status,
      statusText: response.statusText,
      headers
    });
    Object.defineProperty(result, "url", { value: response.url });
    return result;
  };
}
