import { describe, expect, it } from "vitest";
import { charsetFromContentType, decodeHtml, detectCharset, sniffCharsetFromBytes } from "./charset";

describe("charsetFromContentType", () => {
  it("extracts the charset parameter", () => {
    expect(charsetFromContentType("text/html; charset=windows-1252")).toBe("windows-1252");
    expect(charsetFromContentType("text/html; charset=UTF-8")).toBe("utf-8");
    expect(charsetFromContentType('text/html; charset="iso-8859-1"')).toBe("iso-8859-1");
  });

  it("returns null when there is no charset parameter", () => {
    expect(charsetFromContentType("text/html")).toBeNull();
    expect(charsetFromContentType("")).toBeNull();
  });
});

describe("sniffCharsetFromBytes", () => {
  it("finds <meta charset> declarations", () => {
    const html = Buffer.from('<html><head><meta charset="windows-1252"></head></html>', "latin1");
    expect(sniffCharsetFromBytes(html)).toBe("windows-1252");
  });

  it("finds legacy <meta http-equiv=Content-Type> declarations", () => {
    const html = Buffer.from(
      '<html><head><meta http-equiv="Content-Type" content="text/html; charset=ISO-8859-1"></head></html>',
      "latin1",
    );
    expect(sniffCharsetFromBytes(html)).toBe("iso-8859-1");
  });

  it("returns null when no charset is declared within the sniff window", () => {
    expect(sniffCharsetFromBytes(Buffer.from("<html><body>no charset here</body></html>"))).toBeNull();
  });

  it("ignores a charset declared after the 1024-byte sniff window", () => {
    const padding = "x".repeat(1100);
    const html = Buffer.from(`<!--${padding}--><meta charset="windows-1252">`, "latin1");
    expect(sniffCharsetFromBytes(html)).toBeNull();
  });
});

describe("detectCharset", () => {
  it("prefers the Content-Type header over a <meta> declaration", () => {
    const html = Buffer.from('<meta charset="iso-8859-1">', "latin1");
    expect(detectCharset(html, "text/html; charset=utf-8")).toBe("utf-8");
  });

  it("falls back to utf-8 when nothing is declared", () => {
    expect(detectCharset(Buffer.from("<html></html>"), "text/html")).toBe("utf-8");
  });
});

describe("decodeHtml", () => {
  it("correctly decodes windows-1252 bytes declared via Content-Type", () => {
    // "Preço" encoded as windows-1252: 'ç' is 0xE7 in that encoding.
    const buffer = Buffer.from([0x50, 0x72, 0x65, 0xe7, 0x6f]);
    expect(decodeHtml(buffer, "text/html; charset=windows-1252")).toBe("Preço");
  });

  it("correctly decodes windows-1252 bytes declared via <meta charset>", () => {
    const body = Buffer.concat([
      Buffer.from('<meta charset="windows-1252">M', "latin1"),
      Buffer.from([0xf3]), // 'ó' in windows-1252
      Buffer.from("veis", "latin1"),
    ]);
    expect(decodeHtml(body, "text/html")).toContain("Móveis");
  });

  it("falls back to utf-8 for an unrecognized charset label instead of throwing", () => {
    const buffer = Buffer.from("café", "utf-8");
    expect(decodeHtml(buffer, "text/html; charset=not-a-real-encoding")).toBe("café");
  });

  it("decodes plain utf-8 correctly when no charset is declared", () => {
    const buffer = Buffer.from("Olá, mundo! 日本語", "utf-8");
    expect(decodeHtml(buffer, "text/html")).toBe("Olá, mundo! 日本語");
  });
});
