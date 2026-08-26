import sanitizeHtml from "sanitize-html";

/** Sanitizes upstream torrent descriptions (spec: strip scripts/styles/event handlers). */
export function sanitizeDescription(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: [...sanitizeHtml.defaults.allowedTags, "img", "h1", "h2"],
    allowedAttributes: {
      a: ["href", "title"],
      img: ["src", "alt"],
    },
    allowedSchemes: ["http", "https", "magnet"],
  });
}
