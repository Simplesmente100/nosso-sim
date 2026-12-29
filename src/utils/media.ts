export interface ParsedMedia {
  kind: "youtube" | "vimeo" | "spotify" | "direct-video" | "direct-audio" | "unknown";
  embedUrl: string;
  originalUrl: string;
}

export function parseVideoEmbed(rawUrl: string): ParsedMedia | null {
  const url = rawUrl.trim();
  if (!url) return null;

  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, "").toLowerCase();

    if (host === "youtube.com" || host === "m.youtube.com") {
      let id = u.searchParams.get("v");
      if (!id && u.pathname.startsWith("/shorts/")) {
        id = u.pathname.split("/")[2];
      } else if (!id && u.pathname.startsWith("/embed/")) {
        id = u.pathname.split("/")[2];
      }
      if (id) {
        return {
          kind: "youtube",
          embedUrl: `https://www.youtube.com/embed/${encodeURIComponent(id)}?rel=0`,
          originalUrl: url
        };
      }
    }

    if (host === "youtu.be") {
      const id = u.pathname.replace(/^\//, "").split("/")[0];
      if (id) {
        return {
          kind: "youtube",
          embedUrl: `https://www.youtube.com/embed/${encodeURIComponent(id)}?rel=0`,
          originalUrl: url
        };
      }
    }

    if (host === "vimeo.com" || host === "player.vimeo.com") {
      const match = u.pathname.match(/(\d+)/);
      if (match) {
        return {
          kind: "vimeo",
          embedUrl: `https://player.vimeo.com/video/${match[1]}`,
          originalUrl: url
        };
      }
    }

    if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(u.pathname)) {
      return { kind: "direct-video", embedUrl: url, originalUrl: url };
    }
  } catch {
    return null;
  }

  return { kind: "unknown", embedUrl: url, originalUrl: url };
}

export function parseMusicEmbed(rawUrl: string): ParsedMedia | null {
  const url = rawUrl.trim();
  if (!url) return null;

  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, "").toLowerCase();

    if (host === "open.spotify.com") {
      const cleanPath = u.pathname.replace(/^\/intl-[a-z-]+\//i, "/");
      if (cleanPath.startsWith("/embed/")) {
        return { kind: "spotify", embedUrl: `https://open.spotify.com${cleanPath}`, originalUrl: url };
      }
      const match = cleanPath.match(/^\/(track|playlist|album)\/([A-Za-z0-9]+)/);
      if (match) {
        return {
          kind: "spotify",
          embedUrl: `https://open.spotify.com/embed/${match[1]}/${match[2]}?utm_source=generator`,
          originalUrl: url
        };
      }
    }

    if (/\.(mp3|wav|ogg|m4a|aac)(\?.*)?$/i.test(u.pathname)) {
      return { kind: "direct-audio", embedUrl: url, originalUrl: url };
    }

    const vid = parseVideoEmbed(url);
    if (vid && vid.kind === "youtube") return vid;
  } catch {
    return null;
  }

  return { kind: "unknown", embedUrl: url, originalUrl: url };
}
