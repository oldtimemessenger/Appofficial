import test from "node:test";
import assert from "node:assert/strict";
import { dampedPullDistance, pullProgress, shouldBlockPullTarget } from "./pull-to-refresh.js";

test("dampedPullDistance applies monotonic rubber-band resistance and stays below ceiling", () => {
  assert.equal(dampedPullDistance(0), 0);
  assert.equal(dampedPullDistance(-40), 0);
  const small = dampedPullDistance(24);
  const medium = dampedPullDistance(96);
  const large = dampedPullDistance(400);
  assert.ok(small > 0 && small < 24);
  assert.ok(medium > small && medium < 96);
  assert.ok(large > medium && large <= 112);
});

test("pullProgress clamps cleanly between 0 and 1", () => {
  assert.equal(pullProgress(0, 64), 0);
  assert.equal(pullProgress(-10, 64), 0);
  assert.equal(pullProgress(32, 64), 0.5);
  assert.equal(pullProgress(64, 64), 1);
  assert.equal(pullProgress(140, 64), 1);
});

test("shouldBlockPullTarget ignores form inputs, overlays, and scrolled nested containers", () => {
  const scroller = { scrollTop: 0, parentElement: null };
  const blockedInput = {
    scrollTop: 0,
    parentElement: scroller,
    closest: selector => selector.includes("input") ? {} : null,
  };
  assert.equal(shouldBlockPullTarget(blockedInput, scroller), true);

  const scrolledNested = {
    scrollTop: 18,
    parentElement: scroller,
    closest: () => null,
  };
  const nestedChild = {
    scrollTop: 0,
    parentElement: scrolledNested,
    closest: () => null,
  };
  assert.equal(shouldBlockPullTarget(nestedChild, scroller), true);

  const feedCard = {
    scrollTop: 0,
    parentElement: scroller,
    closest: () => null,
  };
  assert.equal(shouldBlockPullTarget(feedCard, scroller), false);
});
