// The message half of RelayBoy: a symmetric ratchet over AES-256-GCM.
// Every message gets its own key, and the chain key moves on after each one,
// so an old key can't be worked out from a newer one.

const text = new TextEncoder();
const MESSAGE = text.encode("RATCHET-MESSAGE-KEY");
const CHAIN = text.encode("RATCHET-CHAIN-KEY");

async function derive(key: Uint8Array, info: Uint8Array) {
  const base = await crypto.subtle.importKey("raw", key as BufferSource, "HKDF", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "HKDF", hash: "SHA-256", salt: new Uint8Array(32) as BufferSource, info: info as BufferSource },
    base,
    256,
  );
  return new Uint8Array(bits);
}

export interface Sealed {
  iv: Uint8Array;
  data: Uint8Array;
}

export class Ratchet {
  count = 0;
  constructor(private chain: Uint8Array = crypto.getRandomValues(new Uint8Array(32))) {}

  private async next() {
    const message = await derive(this.chain, MESSAGE);
    this.chain = await derive(this.chain, CHAIN);
    this.count++;
    return message;
  }

  async seal(plain: string): Promise<Sealed> {
    const key = await crypto.subtle.importKey("raw", (await this.next()) as BufferSource, "AES-GCM", false, ["encrypt"]);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv: iv as BufferSource }, key, text.encode(plain) as BufferSource);
    return { iv, data: new Uint8Array(data) };
  }

  async open({ iv, data }: Sealed) {
    const key = await crypto.subtle.importKey("raw", (await this.next()) as BufferSource, "AES-GCM", false, ["decrypt"]);
    const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: iv as BufferSource }, key, data as BufferSource);
    return new TextDecoder().decode(plain);
  }
}

export const canEncrypt = () => typeof crypto !== "undefined" && !!crypto.subtle;

export const toBase64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));
