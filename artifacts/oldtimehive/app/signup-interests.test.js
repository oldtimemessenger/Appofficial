import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { normalizeSignupInterests, signupInterestsError, signupInterestsCountLabel, SIGNUP_INTERESTS_MIN, SIGNUP_INTERESTS_MAX } from "./signup-interests.js";
import { renderInterestDropdown } from "./interest-picker.js";

const allowed = [{ id: "music", label: "Music" }, { id: "food", label: "Food" }, { id: "tech", label: "Tech" }, { id: "art", label: "Art & design" }];

test("signup accepts no interests and still accepts optional preset and custom choices", () => {
  assert.equal(SIGNUP_INTERESTS_MIN, 0);
  assert.equal(SIGNUP_INTERESTS_MAX, 10);
  assert.equal(signupInterestsError([], allowed), "");
  assert.equal(signupInterestsError(["music", "food"], allowed), "");
  assert.equal(signupInterestsError(["music", "food", "Bird watching"], allowed), "", "custom interests count");
  assert.equal(signupInterestsError(["music", "food", "tech"], allowed), "");
  assert.deepEqual(normalizeSignupInterests(["music", "Music", "Bird watching", "bird watching", "art"], allowed), ["music", "Bird watching", "art"]);
  assert.deepEqual(normalizeSignupInterests(["<script>", "x".repeat(41), "   "], allowed), []);
  assert.equal(signupInterestsCountLabel(0), "Optional");
  assert.equal(signupInterestsCountLabel(1), "1 selected");
  assert.equal(signupInterestsCountLabel(4), "4 selected");
});

test("signup markup has five steps, an escaped interest picker and an explicit optional follow choice", () => {
  const html = readFileSync(new URL("./auth-design.js", import.meta.url), "utf8");
  assert.equal((html.match(/data-signup-step="\d"/g) || []).length, 5);
  assert.match(html, /Interests <small>Optional\./);
  assert.match(html, /Skip for now/);
  assert.match(html, /renderInterestDropdown\(interests/);
  assert.match(html, /attribute:\s*"data-signup-interest"/);
  const picker = renderInterestDropdown([], {
    attribute: "data-signup-interest",
    optionClass: "signup-interest",
    pickerClass: "signup-interest-grid",
    testIdPrefix: "button-signup-interest-",
    max: 10,
    selected: ["cats"],
  });
  assert.match(picker, /data-signup-interest="cats"/, "interest ids are escaped into the expected attribute");
  const unsafePicker = renderInterestDropdown([], {
    attribute: "data-signup-interest",
    optionClass: "signup-interest",
    pickerClass: "signup-interest-grid",
    max: 10,
    selected: ['<svg onload="bad()">'],
  });
  assert.match(unsafePicker, /&lt;svg onload=&quot;bad\(\)&quot;&gt;/, "interest labels are escaped");
  assert.doesNotMatch(unsafePicker, /<svg onload=/, "user-supplied interest labels cannot inject markup");
  assert.match(html, /id="su-follow-oldtime" type="checkbox" data-testid/);
  assert.doesNotMatch(html, /id="su-follow-oldtime"[^>]*\bchecked\b/);
  assert.match(html, /Follow @oldtime for app updates/);
  assert.match(html, /Optional\. You can turn this off now or unfollow anytime\./);
  for (const id of ["su-first", "su-last", "su-email", "su-user", "su-birthday", "su-pass", "go", "signup-step-back", "back"]) assert.match(html, new RegExp(`id="${id}"`));
  assert.ok(html.indexOf("su-interest-count") < html.indexOf('id="su-pass"'), "interests come before the final password step");
});

test("signup submit passes selected ids and the follow choice; age check is kept", () => {
  const src = readFileSync(new URL("./app.js", import.meta.url), "utf8");
  assert.match(src, /interests: normalizeSignupInterests\(signupInterests, PROFILE_INTERESTS\)/);
  assert.match(src, /followOldtime: \$\("#su-follow-oldtime"\)\.checked === true/);
  assert.match(src, /signupAgeError\(\$\("#su-birthday"\)\.value\)/);
  assert.doesNotMatch(src, /Choose at least 3 interests/);
});
