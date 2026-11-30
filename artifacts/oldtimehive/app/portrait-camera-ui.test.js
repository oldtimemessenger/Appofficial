import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const cameraUi = readFileSync(new URL("./portrait-camera-ui.js", import.meta.url), "utf8");
const adjustmentControls = readFileSync(new URL("./basic-image-adjustments.js", import.meta.url), "utf8");

test("camera and photo-fix screens keep basic adjustments and remove face and AR effects", () => {
  assert.match(cameraUi, /IMAGE_ADJUSTMENT_CONTROLS/);
  for (const label of ["Brightness", "Contrast", "Saturation", "Warmth"]) {
    assert.match(adjustmentControls, new RegExp(label));
  }
  assert.doesNotMatch(cameraUi, /OpenSourceFaceTracker|PortraitBeautyRenderer|OldtimeARFilterEngine|AR_3D_FILTERS|PORTRAIT_FILTERS|Auto Fix|Retouch/);
});
