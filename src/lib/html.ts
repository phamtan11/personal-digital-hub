/**
 * Reads start tags out of this site's own built HTML. Used by the sitemap integration and
 * the dist audit. The input is our own build output, so targeted regular expressions are
 * reliable enough and keep the toolchain dependency-free; this is not a general HTML parser.
 */
export type Attributes = Record<string, string>;

/** Returns the attributes of every <tagName ...> start tag in the document, in order. */
export function tags(html: string, tagName: string): Attributes[] {
  const startTags = html.match(new RegExp(`<${tagName}\\b[^>]*>`, 'gi')) ?? [];
  return startTags.map((tag) => {
    const attributes: Attributes = {};
    for (const [, name, value] of tag.matchAll(/([\w:-]+)(?:="([^"]*)")?/g)) {
      if (name && name.toLowerCase() !== tagName) {
        attributes[name.toLowerCase()] = decodeEntities(value ?? '');
      }
    }
    return attributes;
  });
}

/** Content of the first <meta> with the given name or property, if any. */
export function metaContent(html: string, key: string): string | undefined {
  return tags(html, 'meta').find((meta) => meta.name === key || meta.property === key)?.content;
}

/** The bodies of every <script type="application/ld+json"> element. */
export function jsonLdBlocks(html: string): string[] {
  return [
    ...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi),
  ].map((match) => match[1] ?? '');
}

function decodeEntities(value: string): string {
  return value
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&amp;', '&');
}
