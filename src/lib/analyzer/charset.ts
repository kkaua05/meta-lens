/**
 * HTML character-encoding detection and decoding.
 *
 * Many real-world sites (especially older Brazilian/Latin-American ones)
 * still serve `windows-1252` or `iso-8859-1` instead of UTF-8. Forcing a
 * UTF-8 decode on such pages corrupts every accented character into
 * mojibake (e.g. "Preço" -> "Pre�o"). This follows the same precedence
 * browsers use: the HTTP `Content-Type` charset wins, then a sniff of the
 * first 1024 bytes for a `<meta charset>` declaration, then UTF-8.
 */

const SNIFF_WINDOW_BYTES = 1024;

function normalizeLabel(label: string): string {
  return label.trim().replace(/^["']|["']$/g, "").toLowerCase();
}

/** Extracts the `charset` parameter from a `Content-Type` header value, if present. */
export function charsetFromContentType(contentType: string): string | null {
  const match = contentType.match(/charset\s*=\s*([^;,\s]+)/i);
  return match ? normalizeLabel(match[1]) : null;
}

/**
 * Sniffs the first 1024 bytes of an HTML document for a declared charset,
 * mirroring the window the HTML spec prescribes for this exact purpose.
 * Bytes are read as Latin-1 (1 byte = 1 code point) so the ASCII markup
 * around the declaration matches regardless of the document's real encoding.
 */
export function sniffCharsetFromBytes(buffer: Buffer): string | null {
  const head = buffer.subarray(0, SNIFF_WINDOW_BYTES).toString("latin1");

  const metaCharset = head.match(/<meta[^>]+charset\s*=\s*["']?([\w-]+)/i);
  if (metaCharset) return normalizeLabel(metaCharset[1]);

  const metaHttpEquiv = head.match(
    /<meta[^>]+http-equiv\s*=\s*["']?content-type["'][^>]*content\s*=\s*["'][^"']*charset\s*=\s*([\w-]+)/i,
  );
  if (metaHttpEquiv) return normalizeLabel(metaHttpEquiv[1]);

  return null;
}

/** Resolves the charset for a response: HTTP header, then `<meta>` sniff, then UTF-8. */
export function detectCharset(buffer: Buffer, contentTypeHeader: string): string {
  return (
    charsetFromContentType(contentTypeHeader) ?? sniffCharsetFromBytes(buffer) ?? "utf-8"
  );
}

/**
 * Decodes an HTML response body using its detected charset. Falls back to
 * UTF-8 if the detected label is empty or unsupported by `TextDecoder`,
 * rather than throwing and failing the whole analysis over an encoding quirk.
 */
export function decodeHtml(buffer: Buffer, contentTypeHeader: string): string {
  const charset = detectCharset(buffer, contentTypeHeader);
  try {
    return new TextDecoder(charset, { fatal: false }).decode(buffer);
  } catch {
    return new TextDecoder("utf-8", { fatal: false }).decode(buffer);
  }
}
