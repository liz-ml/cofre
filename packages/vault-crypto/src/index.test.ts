import { describe, expect, it } from "vitest";
import { bytesToUtf8, utf8ToBytes } from "./index";

describe("conversão UTF-8 <-> bytes", () => {
  it("converte texto com acentos e emojis para Uint8Array e volta ao original", () => {
    const original = "Cofre seguro 🔐 — Olá, ação!";

    const bytes = utf8ToBytes(original);
    const textoDeVolta = bytesToUtf8(bytes);

    expect(bytes).toBeInstanceOf(Uint8Array);
    expect(textoDeVolta).toBe(original);
  });

  it("lança erro quando os bytes não são UTF-8 válido", () => {
    const bytesInvalidos = new Uint8Array([0xff, 0xfe]);

    expect(() => bytesToUtf8(bytesInvalidos)).toThrow();
  });
});