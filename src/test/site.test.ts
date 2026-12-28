import { webcrypto } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { type Bit, photonAngle, runBB84 } from "@/lib/bb84";
import { check, likeness } from "@/lib/comments";
import { rosette } from "@/lib/guilloche";
import { Ratchet } from "@/lib/ratchet";
import { certificates, experience, otherWork, projects, skills, wires } from "@/content";

beforeAll(() => {
  Object.defineProperty(globalThis, "crypto", { value: webcrypto, configurable: true });
});

/** Repeatable coin flips */
const seeded = (seed: number) => (): Bit => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return ((seed >>> 16) & 1) as Bit;
};

describe("BB84", () => {
  it("gives a perfect key when nobody listens", () => {
    const run = runBB84(4000, false, seeded(7));
    expect(run.wrong).toBe(0);
    expect(run.kept / 4000).toBeGreaterThan(0.45);
    expect(run.kept / 4000).toBeLessThan(0.55);
  });
  it("shows about a quarter of the key wrong when Eve listens", () => {
    const run = runBB84(8000, true, seeded(11));
    expect(run.wrong / run.kept).toBeGreaterThan(0.21);
    expect(run.wrong / run.kept).toBeLessThan(0.29);
  });
  it("uses four different angles", () => {
    expect(new Set([photonAngle(0, 0), photonAngle(1, 0), photonAngle(0, 1), photonAngle(1, 1)]).size).toBe(4);
  });
});

describe("ratchet", () => {
  it("decrypts in step and never repeats itself", async () => {
    const start = webcrypto.getRandomValues(new Uint8Array(32));
    const alice = new Ratchet(start);
    const bob = new Ratchet(start);
    const a = await alice.seal("same text");
    const b = await alice.seal("same text");
    expect(a.data).not.toEqual(b.data);
    expect(await bob.open(a)).toBe("same text");
    expect(await bob.open(b)).toBe("same text");
  });
  it("can't read a message with the wrong key", async () => {
    const sealed = await new Ratchet().seal("private");
    await expect(new Ratchet().open(sealed)).rejects.toThrow();
  });
});

describe("comment checks", () => {
  it("needs three near-identical comments to call it a flood", () => {
    const spam = ["Win a phone today, message me", "Win a phone today, message me!", "win a phone today message me"];
    expect(check(spam)).toEqual(["bot", "bot", "bot"]);
    expect(check(spam.slice(0, 2))).toEqual(["fine", "fine"]);
  });
  it("tells piracy, attacks and ordinary comments apart", () => {
    expect(check(["Full movie here", "You are pathetic", "Lovely song"])).toEqual(["piracy", "attack", "fine"]);
    expect(likeness("abc", "abc")).toBe(1);
  });
});

describe("certificate patterns", () => {
  it("draws the same pattern for a name every time, and a different one for another", () => {
    expect(rosette("a")).toEqual(rosette("a"));
    expect(rosette("a")).not.toEqual(rosette("b"));
    expect(rosette("a").join("")).not.toContain("NaN");
  });
});

describe("content", () => {
  it("has a skill for every filter and no placeholder links", () => {
    for (const f of wires) expect(skills.some((s) => s.used.includes(f.id))).toBe(true);
    const links = [...otherWork.map((o) => o.href), ...Object.values(projects).map((p) => p.href), ...certificates.flatMap((c) => c.href ?? [])];
    for (const l of links) expect(l).toMatch(/^https:\/\/(github|www\.linkedin)\.com\/.+/);
    expect(experience.length).toBeGreaterThan(0);
  });
});
