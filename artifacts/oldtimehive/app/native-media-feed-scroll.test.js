import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const app = readFileSync(new URL("./app.js", import.meta.url), "utf8");
const styles = readFileSync(new URL("./styles.css", import.meta.url), "utf8");
const discovery = readFileSync(new URL("./discovery-professional.css", import.meta.url), "utf8");
const immersive = readFileSync(new URL("./post-viewer-immersive.css", import.meta.url), "utf8");
const homeTimeline = readFileSync(new URL("./home-feed-timeline.css", import.meta.url), "utf8");
const profileTimeline = readFileSync(new URL("./profile-x-reference.css", import.meta.url), "utf8");
const modernExperience = readFileSync(new URL("./modern-experience.css", import.meta.url), "utf8");

test("the fifth navigation slot is Stories while Home keeps Search and Profile shortcuts", () => {
  assert.match(app, /data-tab="stories"[^>]*aria-label="Stories"[^>]*data-testid="button-nav-stories"/);
  assert.match(app, /home-profile-shortcut"[^>]*data-tab="profile"[^>]*aria-label="Your profile"/);
  assert.match(app, /class="app-search-shortcut" data-tab="search"/);
  assert.match(styles, /#app \.nav:not\(\.nav-hidden\)\s*\{\s*grid-template-columns:repeat\(5,minmax\(0,1fr\)\);/);
  assert.match(styles, /\.nav-profile-frame\s*\{[^}]*width:28px[^}]*height:28px/);
});

test("Home feed uses native scrolling, full-screen post snapping, and prefetching", () => {
  assert.match(styles, /\.feed\s*\{[^}]*overflow-y:\s*auto;[^}]*-webkit-overflow-scrolling:\s*touch;/);
  assert.match(modernExperience, /data-home-reference-feed="true"\] #feed\s*\{[^}]*scroll-snap-type:\s*y mandatory/);
  assert.match(app, /new IntersectionObserver\(entries => \{\s*if \(entries\.some\(entry => entry\.isIntersecting\)\) void loadMoreCloudPosts\(\);\s*\}, \{ root: \$\("#feed"\), rootMargin: feedPaginationRootMargin\(\{ viewportHeight: window\.innerHeight \}\) \}\)/,
    "native scrolling still prefetches the next page based on viewport and connection");
});

test("For You and Following use the reference post layout without touching Community or navigation", () => {
  assert.match(app, /const rectangularHomeFeed = homeView === "following" \|\| homeView === "explore"/);
  assert.match(app, /posts\.map\(post => homeTimelinePostCard\(post\)\)/);
  assert.match(app, /class="clip profile-post-card home-feed-post-card home-reference-post"/);
  assert.match(app, /class="home-reference-post-header"[\s\S]*\$\{captionMarkup\}[\s\S]*class="home-reference-rail"/);
  assert.match(app, /class="home-reference-rail"[\s\S]*data-like[\s\S]*data-comment[\s\S]*\$\{saveButton\}[\s\S]*data-share/);
  assert.match(app, /const homeReferenceHeartIcon = liked \? ic\.mediaHeartOn : ic\.mediaHeart/);
  assert.match(app, /const homeReferenceCommentIcon = ic\.comment/);
  assert.match(app, /const homeReferenceBookmarkIcon = saved \? ic\.mediaBookmarkOn : ic\.mediaBookmark/);
  assert.match(app, /const followMarkup = feedFollowButton/);
  assert.match(app, /const homeReferenceShareIcon = ic\.share/);
  const homeCard = app.match(/function homeTimelinePostCard\([\s\S]*?\n\}/)?.[0] || "";
  assert.match(homeCard, /Number\.isSafeInteger\(declaredSaveCount\)[\s\S]*new Set\(Array\.isArray\(post\.saves\) \? post\.saves : \[\]\)\.size/);
  assert.match(homeCard, /Number\.isSafeInteger\(declaredLikeCount\)[\s\S]*new Set\(likes\)\.size/);
  assert.match(homeCard, /Number\.isSafeInteger\(declaredCommentCount\)[\s\S]*countComments\(comments\)/);
  assert.match(homeCard, /data-save="[\s\S]*?\$\{homeReferenceBookmarkIcon\}<span class="act-count">\$\{fmt\(saveCount\)\}/);
  assert.match(homeCard, /\$\{saved \? "Remove saved post" : "Save post"\}, \$\{fmt\(saveCount\)\} saves/);
  assert.match(homeCard, /home-reference-header-content[\s\S]*\$\{captionMarkup\}/);
  assert.doesNotMatch(homeCard, /home-reference-post-meta[\s\S]*\$\{captionMarkup\}/);
  assert.match(homeCard, /home-reference-caption-toggle[\s\S]*data-caption-toggle/);
  assert.doesNotMatch(homeCard, /home-reference-stat-icons/,
    "the lower stats row contains only counts, without duplicate action icons");
  assert.match(app, /button\.innerHTML = `\$\{saved \? ic\.mediaBookmarkOn : ic\.mediaBookmark\}<span class="act-count">\$\{fmt\(count\)\}<\/span>`/);
  assert.match(app, /home-reference-action\[data-save\][\s\S]*fmt\(count\).*saves/);
  assert.doesNotMatch(homeCard, /home-reference-post-meta|home-reference-post-stats|home-reference-creator-row/,
    "Home omits the duplicate bottom creator and engagement block");
  assert.match(homeCard, /openPostOnTap = false/);
  assert.match(homeCard, /const mediaAction = openPostOnTap\s*\?/);
  assert.match(homeCard, /renderPostActionsMenu\(\{[\s\S]*className: "home-reference-options"/);
  const homeBinding = app.match(/if \(rectangularHomeFeed\) \{([\s\S]*?)\n  \}/)?.[1] || "";
  assert.doesNotMatch(homeBinding, /openPostViewer|data-home-feed-open|data-home-feed-options/,
    "Home media and overflow stay in the feed instead of opening a separate viewer");
  assert.match(app, /data-home-reference-feed="\$\{rectangularHomeFeed\}"/);
  assert.match(modernExperience, /home-reference-post[\s\S]*scroll-snap-align:\s*start/);
  assert.match(modernExperience, /home-reference-caption\.is-expanded\s*\{[^}]*max-height:\s*none;[^}]*overflow:\s*visible/s);
  assert.doesNotMatch(homeCard, /home-reference-sound-tile|data-repost/,
    "Home hides the sound tile and the old Repost action");
  const homeRail = homeCard.match(/<aside class="home-reference-rail"[\s\S]*?<\/aside>/)?.[0] || "";
  assert.match(homeRail, /data-share[\s\S]*\$\{optionsMenu\}/,
    "the three-dot options menu sits after Share in the action rail");
  assert.doesNotMatch(homeCard, /home-reference-topbar|home-reference-top-action/);
  assert.match(homeCard, /home-reference-overflow-trigger/);
  assert.match(homeCard, /data-home-feed-options=/);
  assert.match(homeCard, /home-reference-search-chip[\s\S]*home-reference-composer/);
  assert.match(homeCard, /home-reference-composer-prompt">What's on your mind\?/);
  assert.doesNotMatch(homeCard, /home-reference-rail-avatar|home-reference-follow-mini/,
    "Home no longer places a profile avatar above the action icons");
  assert.match(modernExperience, /home-reference-rail[\s\S]*flex-direction:\s*column/);
  assert.match(modernExperience, /home-reference-rail[\s\S]*right:\s*8px;[\s\S]*bottom:\s*calc\(108px \+ env\(safe-area-inset-bottom, 0px\)\)[\s\S]*gap:\s*2px/);
  assert.match(modernExperience, /home-reference-action\[data-share\] > svg \{ width:\s*28px; height:\s*28px; \}/);
  assert.match(modernExperience, /home-reference-options > summary\.home-reference-overflow-trigger \.navic \{\s*width:\s*28px;\s*height:\s*28px;/);
  assert.match(modernExperience, /home-reference-action\.home-reference-share \{ grid-template-rows:\s*1fr; \}/);
  assert.match(modernExperience, /home-reference-action\.home-reference-share > svg \{ transform:\s*translateY\(4px\); \}/);
  assert.match(modernExperience, /home-reference-search-chip \{\s*position:\s*absolute;\s*right:\s*64px;/);
  assert.match(modernExperience, /home-reference-overflow-trigger[\s\S]*border-radius:\s*0\s*!important/);
  assert.match(modernExperience, /home-reference-options \{[\s\S]*margin:\s*-2px 0 0;/);
  assert.match(modernExperience, /home-reference-action\.on\[data-like\] > svg[\s\S]*fill:\s*currentColor\s*!important/);
  assert.match(modernExperience, /home-reference-post-header[\s\S]*bottom:\s*calc\(166px \+ env\(safe-area-inset-bottom, 0px\)\)/);
  assert.match(modernExperience, /home-reference-search-chip/);
  assert.match(modernExperience, /home-reference-search-chip[\s\S]*background:\s*transparent/);
  assert.match(modernExperience, /home-screen\[data-home-reference-feed="true"\] \.home-discovery-header[\s\S]*background:\s*transparent\s*!important/);
  assert.doesNotMatch(modernExperience, /home-primary-row \.app-search-shortcut,.home-notifications-button\)\s*\{\s*display:\s*none/);
  assert.match(modernExperience, /home-reference-composer/);
  assert.match(modernExperience, /home-reference-post > \.home-reference-media[\s\S]*inset:\s*0;/);
  assert.match(modernExperience, /home-reference-action > svg\s*\{[^}]*filter:\s*drop-shadow\(0 2px 4px rgba\(0,0,0,\.5\)\)/);
  assert.match(profileTimeline, /aspect-ratio:\s*16 \/ 10/);
  const modernHomeCardRule = modernExperience.match(/\.home-feed-post-card\s*\{([^}]+)\}/)?.[1] || "";
  assert.doesNotMatch(modernHomeCardRule, /border-bottom/);
  assert.match(app, /data-tab="communities" class="\$\{tab === "communities" \? "on" : ""\}" aria-label="Community"[^>]*>\$\{ic\.users\}/,
    "Community keeps its existing icon");
  assert.match(app, /data-tab="updates"[^>]*aria-label="Home"/);
  assert.match(app, /data-tab="chat"[^>]*aria-label="Messages"/);
  assert.match(app, /data-tab="stories"[^>]*aria-label="Stories"/);
});

test("full-screen media uses native vertical snap instead of scripted touch swipes", () => {
  assert.match(discovery, /\.post-viewer-explore \.post-viewer-feed[^}]*overflow-y:auto[^}]*scroll-snap-type:y mandatory[^}]*touch-action:pan-y/);
  const start = app.indexOf("function bindExploreViewerSwipe");
  const end = app.indexOf("// Search/Discover media viewer", start);
  const binder = app.slice(start, end);
  assert.match(binder, /feed\.addEventListener\("scroll", onScroll/);
  assert.doesNotMatch(binder, /feed\.addEventListener\("touch(?:start|end|cancel)"/);
  assert.doesNotMatch(binder, /feed\.addEventListener\("wheel"/);
});

test("Search and Discover keep viewer cards stacked and avoid remounting on each swipe", () => {
  assert.match(app, /exploreViewer \? " post-viewer-explore" : ""/);
  assert.match(immersive, /post-viewer-feed\s*>\s*\.clip\.post-detail\s*\{[^}]*position:relative!important/);
  const start = app.indexOf("function bindExploreViewerSwipe");
  const end = app.indexOf("// Search/Discover media viewer", start);
  const binder = app.slice(start, end);
  assert.match(binder, /activeId = active\.dataset\.id;[\s\S]*?viewer = activeId/);
  assert.match(binder, /screen\.dataset\.scrollContext = screenScrollContext/);
  assert.match(binder, /bindMediaViewerComments\(activeId\)/);
  assert.doesNotMatch(binder, /viewer = active\.dataset\.id;\s*render\(\)/);
});

test("full-screen Home and Profile swipes stay within their source collection", () => {
  assert.match(app, /viewerSourceCollection = \{\s*ids: Array\.isArray\(sourcePostIds\)/);
  assert.match(app, /source === "home-following" \|\| source === "home-foryou" \|\| source === "profile"/);
  assert.match(app, /loadMoreHomeViewerPosts\(cursorId\)/);
  assert.match(app, /loadMoreProfileViewerPosts\(cursorId\)/);
  assert.match(app, /api\.loadMoreCloudFeed\(\)/);
  assert.match(app, /api\.loadMoreCloudProfileReposts\(profileUserId, user\.username\)/);
  assert.match(app, /observeProfileInfiniteScroll\(\{ userId: u\.id, mode: profileMode, gridLength: grid\.length \}\)/);
  assert.match(app, /data-profile-infinite/);
});

test("Search viewer likes and follows update without remounting the active video", () => {
  assert.match(app, /like\(id, null, !isPlaceViewer && !isMediaViewer\)/);
  assert.match(app, /follow\(b\.dataset\.follow, \{ rerender: !Boolean\(b\.closest\("\.post-viewer-media"\)\) \}\)/);
  assert.match(app, /function syncFollowButtons\(id\)/);
  assert.match(app, /bindPosts\(\{ observe: false \}\)/);
});

test("Search viewer pages through matching media and Discover loads more posts", () => {
  assert.match(app, /viewerAdjacentPostIds\(id, viewerSource\)/);
  assert.match(app, /const ids = api\.posts\(\)\.filter\(post =>/);
  assert.match(app, /exploreEco\.ensureNext\(cursorId\)/);
  assert.match(app, /const appendSearchNext = \(\) =>/);
  assert.match(app, /data-viewer-next-pending/);
});
