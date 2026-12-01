import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { renderStoriesLibrary } from "./stories-library-view.js";

const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, character => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
}[character]));

test("Stories library always keeps Add to Story first and offers lookup without a persistent search field", () => {
  const markup = renderStoriesLibrary({ groups: [], esc: escapeHtml });
  assert.match(markup, /data-stories-create/);
  assert.match(markup, /data-stories-search aria-label="Search friends’ active Stories"/);
  assert.match(markup, /No active Stories yet/);
  assert.doesNotMatch(markup, /<input|search friends with active Stories/i);
});

test("On Air and recorded episodes have a mount point only inside Stories", () => {
  const storiesMarkup = renderStoriesLibrary({ groups: [], esc: escapeHtml });
  const appSource = readFileSync(new URL("./app.js", import.meta.url), "utf8");
  assert.match(storiesMarkup, /id="oldtime-radio-bar-mount"/);
  assert.doesNotMatch(appSource, /id="oldtime-radio-bar-mount"/);
});

test("active Story cards open a specific Story and safely render member content", () => {
  const markup = renderStoriesLibrary({
    groups: [{
      authorId: "member-1",
      name: "<script>alert(1)</script>",
      person: { id: "member-1" },
      items: [{
        id: "story-1",
        created: Date.now() - 60_000,
        fresh: true,
        text: "A safe caption",
        previewUrl: "https://cdn.example.test/story.png",
      }],
    }],
    esc: escapeHtml,
    avatarMarkup: () => '<img src="/avatar.png" alt="" />',
  });
  assert.match(markup, /data-stories-open="member-1" data-stories-item="story-1"/);
  assert.match(markup, /<img class="stories-library-photo" src="https:\/\/cdn\.example\.test\/story\.png"/);
  assert.doesNotMatch(markup, /<script>alert\(1\)<\/script>/);
  assert.match(markup, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
});

test("Stories destination includes Close Friends and Notes without mixing their content", () => {
  const markup = renderStoriesLibrary({
    section: "notes",
    notes: [{
      id: "member-2",
      ownerId: "owner",
      name: "Friend",
      username: "friend",
      text: "Dinner later?",
      person: { id: "member-2" },
    }],
    esc: escapeHtml,
    avatarMarkup: () => '<span>F</span>',
  });
  assert.match(markup, /data-stories-section="close-friends">Close Friends/);
  assert.match(markup, /aria-selected="true" data-stories-section="notes">Notes/);
  assert.match(markup, /data-stories-note-profile="member-2"/);
  assert.match(markup, /Dinner later\?/);
  assert.doesNotMatch(markup, /class="stories-library-add"/);
});
