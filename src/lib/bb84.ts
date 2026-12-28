// BB84 quantum key exchange, simulated classically.
// Basis 0 is straight (— and |), basis 1 is diagonal (\ and /).

export type Bit = 0 | 1;

export interface Photon {
  bit: Bit;
  basis: Bit;
  eveBasis?: Bit;
  eveBit?: Bit;
  bobBasis: Bit;
  bobBit: Bit;
  /** Alice and Bob picked the same basis, so the bit joins the key */
  kept: boolean;
  wrong: boolean;
}

export interface Run {
  photons: Photon[];
  kept: number;
  wrong: number;
}

const coin = (): Bit => (crypto.getRandomValues(new Uint8Array(1))[0] & 1) as Bit;

/** Same basis reads the bit exactly. The other basis gives a coin flip. */
const measure = (bit: Bit, sent: Bit, basis: Bit, flip: () => Bit): Bit => (sent === basis ? bit : flip());

export function runBB84(count: number, eve: boolean, flip: () => Bit = coin): Run {
  const photons = Array.from({ length: count }, (): Photon => {
    const bit = flip();
    const basis = flip();
    let carried = bit;
    let carriedBasis = basis;
    let eveBasis: Bit | undefined;
    let eveBit: Bit | undefined;
    if (eve) {
      eveBasis = flip();
      eveBit = measure(bit, basis, eveBasis, flip);
      carried = eveBit;
      carriedBasis = eveBasis;
    }
    const bobBasis = flip();
    const bobBit = measure(carried, carriedBasis, bobBasis, flip);
    const kept = basis === bobBasis;
    return { bit, basis, eveBasis, eveBit, bobBasis, bobBit, kept, wrong: kept && bit !== bobBit };
  });
  return {
    photons,
    kept: photons.filter((p) => p.kept).length,
    wrong: photons.filter((p) => p.wrong).length,
  };
}

/** Angle of a photon in degrees */
export const photonAngle = (bit: Bit, basis: Bit) => (basis ? (bit ? -45 : 45) : bit ? 90 : 0);
