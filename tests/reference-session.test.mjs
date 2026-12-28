import assert from "node:assert/strict";
import test from "node:test";
import { NOVELAI_V5_CURATED_MODEL, NOVELAI_V5_FULL_MODEL } from "../src/state/model-profiles.js";
import { planReferences, supportsOutfitPreference, preciseInput } from "../src/ui/reference-session.js";

const context = {
  model: NOVELAI_V5_FULL_MODEL, mode: "text-to-image", effort: "high",
  capabilities: { v5HighPrecise: true },
};
const cards = [
  { kind: "precise", type: "outfit", enabled: true, strength: 4 },
  { kind: "precise", type: "style", enabled: false, strength: 3 },
  { kind: "precise", type: "character&style", enabled: true, strength: 1, preferSameOutfit: false },
];

test("only Full High Text to Image applies enabled Precise cards in the user's order", () => {
  const before = structuredClone(cards);
  const high = planReferences(cards, context);
  assert.deepEqual(high.precise.map(card => card.type), ["outfit", "character&style"]);
  assert.equal(high.fee, 10);
  assert.equal(high.held, 0);
  for (const change of [{ mode: "inpaint" }, { mode: "image-to-image" }, { effort: "medium" }, { capabilities: {} }]) {
    const suspended = planReferences(cards, { ...context, ...change });
    assert.deepEqual(suspended.precise, []);
    assert.equal(suspended.fee, 0);
    assert.equal(suspended.held, 2);
  }
  assert.deepEqual(planReferences(cards, context).precise, high.precise);
  assert.deepEqual(cards, before);
  for (const type of ["character", "character&style"]) assert.ok(supportsOutfitPreference(type));
  for (const type of ["outfit", "style"]) assert.equal(supportsOutfitPreference(type), false);
});

test("Curated High applies text and image references and rejects unsupported combinations", () => {
  const curated = { ...context, model: NOVELAI_V5_CURATED_MODEL };
  for (const mode of ["text-to-image", "image-to-image"]) {
    const plan = planReferences(cards, { ...curated, mode });
    assert.equal(plan.canGenerate, true);
    assert.equal(plan.precise.length, 2);
    assert.equal(plan.fee, 10);
  }
  for (const change of [{ mode: "inpaint" }, { effort: "medium" }, { model: "unsupported" }]) {
    const plan = planReferences(cards, { ...curated, ...change });
    assert.equal(plan.canGenerate, false);
    assert.equal(plan.fee, 0);
  }
});

test("Precise local history input is independent of request pixels and retains fidelity", () => {
  const ref = preciseInput({ ...cards[2], fidelity: 0.45 }, { base64: "request" }, "original");
  assert.equal(ref.image_base64, "request");
  assert.equal(ref.original_image_base64, "original");
  assert.equal(ref.fidelity, 0.45);
  assert.equal(ref.prefer_same_outfit, false);
  assert.ok(!("prefer_same_outfit" in preciseInput(cards[0], {})));
});
