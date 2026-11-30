import test from "node:test";
import assert from "node:assert/strict";
import {
  BasicImageAdjustmentRenderer,
  defaultImageAdjustments,
  hasImageAdjustments,
  normalizeImageAdjustments,
} from "./basic-image-adjustments.js";

test("basic image adjustments start neutral and only activate for changed values", () => {
  const state = defaultImageAdjustments();
  assert.deepEqual(state, { brightness: 0, contrast: 0, saturation: 0, warmth: 0 });
  assert.equal(hasImageAdjustments(state), false);
  assert.equal(hasImageAdjustments({}), false);
  assert.equal(hasImageAdjustments({ ...state, contrast: 12 }), true);
});

test("image adjustment values are clamped to their supported ranges", () => {
  assert.deepEqual(normalizeImageAdjustments({
    brightness: 500,
    contrast: -500,
    saturation: 24,
    warmth: Number.NaN,
    filter: "vintage",
  }), { brightness: 40, contrast: -40, saturation: 24, warmth: 0 });
});

test("renderer applies global contrast and warmth without any face model", () => {
  const calls = [];
  const context = {
    filter: "none",
    globalCompositeOperation: "source-over",
    save() {},
    restore() {},
    clearRect() {},
    drawImage(source, ...args) { calls.push({ type: "draw", source, args, filter: this.filter }); },
    fillRect() { calls.push({ type: "warmth", operation: this.globalCompositeOperation }); },
    translate() {},
    scale() {},
  };
  const canvas = {
    width: 100,
    height: 100,
    getContext: () => context,
  };
  const source = { width: 200, height: 100 };
  const renderer = new BasicImageAdjustmentRenderer({ contrast: 20, warmth: 10 });

  assert.equal(renderer.renderFrame(canvas, source), true);
  assert.ok(calls.some(call => call.type === "draw" && call.filter.includes("contrast(1.2)")));
  assert.ok(calls.some(call => call.type === "warmth" && call.operation === "soft-light"));
});
