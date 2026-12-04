/* Reads the key=value subset of the Java .properties format used by the message files. */
export function parseProperties(source) {
  const entries = {};
  for (const line of source.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#") || trimmed.startsWith("!")) continue;
    const split = trimmed.indexOf("=");
    if (split > 0) entries[trimmed.slice(0, split).trim()] = trimmed.slice(split + 1).trim();
  }
  return entries;
}
