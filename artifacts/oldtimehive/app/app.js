import "./discovery-professional.css";
import "./quiet-interface.css";
import { retainNavigation, installStableDataRefresh } from "./stable-ui.js";
import { unreadInboxCount } from "./inbox-unread.js";
import { openAccountDeletion } from "./account-deletion.js";
import { requestReportReason } from "./report-reason-dialog.js";
import "./report-reason-dialog.css";
import { reconcileActiveScreen } from "./keyed-ui.js";
import { releasePostVideos } from "./media-release.js";
import { feedPaginationRootMargin } from "./feed-pagination.js";
import { selectFeedVideoCandidate } from "./feed-video-focus.js";
import { installAvatarFallbacks } from "./avatar-fallback.js";
import { feedFollowButton } from "./feed-follow.js";
import { tipIllustration } from "./tip-illustrations.js";
import { buildHomeStoryGroups } from "./home-stories-rail.js";
import "./home-stories-rail.css";
import { renderStoriesLibrary } from "./stories-library-view.js";
import "./stories-library-view.css";
import "./like-motion.js";
import "./release-interface.css";
import { installPageTopControl } from "./page-top-control.js";
import "./page-top-control.css";
import { bindFeedPullToRefresh } from "./pull-to-refresh.js";
import "./pull-to-refresh.css";
import { interestContext } from "./interests.js";
import { INTEREST_MAX_DEFAULT, INTEREST_SEARCH_TERMS, PROFILE_INTERESTS, formatInterestDisplay } from "./interest-catalog.js";
import "./styles.css";
import "./avatar-studio.css";
import {
  openAvatarStudio,
  getUserAvatarConfig,
  hasCreatedUserAvatar,
  getUserAvatarDataUrl,
  renderUserAvatarCircleHtml,
  avatarToPngFile,
} from "./avatar-studio.js";
const openOldTimePace = (opts) => import("./pace-studio.js").then((m) => m.openOldTimePace(opts));
import { mountNewHeightsSocial } from "./pace-social.js";
import { encodeRunChatCard } from "./pace-store.js";
import { PACE_ICON_SVG } from "./pace-icon.js";
import "./create-flow-picker.css";
import "./profile-editor-refinement.css";
import "./interest-entry.css";
import {
  bindInterestPicker,
  openInterestPickerSheet,
  renderInterestPicker,
  renderSelectedInterestPills,
} from "./interest-picker.js";
import "./community-screen.css";
import "./search-discovery.css";
import "./community-feeds.css";
import "./explore-ecosystem.css";
import { createExploreEcosystem } from "./explore-ecosystem.js";
import "./gold-save.css";
import { bindSectionSwipes } from "./section-swipes.js";
import { bindMentionAutocomplete, renderMentionText } from "./mention-autocomplete.js";
import "./mention-autocomplete.css";
import "./post-detail.css";
import "./post-viewer-immersive.css";
import { isCommunitySurfacePost, isFeedHomePost, isProfileSurfacePost } from "./post-surfaces.js";
import { renderPostActionsMenu } from "./post-actions-menu.js";
import { followingPosts, followedAuthorPosts, relationshipPosts, skipFeedFeedbackPosts } from "./feed-posts.js";
import "./service-worker-registration.js";
import { installVideoMediaSession } from "./media-session.js";
import { installLiveAvatarPresence } from "./live-avatar-presence.js";
import "./live-avatar-presence.css";
import { mountStoryInteractions } from "./story-interactions.js";
import { syncLiveRadioMount, openLiveRadioComposer, unmountLiveRadio } from "../src/radio/lazyRadio.ts";
import { openLiveSportsFeed, mountInlineLiveSportsFeed, unmountInlineLiveSportsFeed } from "../src/sports/lazySports.ts";
import {
  getProfileListedGroups,
  getJoinRequestMap,
  requestJoinProfileGroup,
  cancelJoinRequest,
  categoryLabelFor,
} from "./rednote-groups.js";
import { mountCommunityHub, unmountCommunityHub } from "../src/community/lazyCommunity.ts";
import "./story-interactions.css";
import "./story-visual-refinement.css";
import "./ecosystem-consistency.css";
import "./story-immersive-redesign.css";
import "./story-identity.css";
import { isStoryActive } from "./story-lifecycle.js";
import { isDefaultAvatarMediaReference, resolveStoryMedia } from "./story-media.js";
import { storyStageAppearance, sharedStatusLayerHitbox } from "./story-presentation.js";
import { mountStoryStickerInteractions } from "./story-sticker-interactions.js";
import { postMediaReferences } from "./post-media.js";
import { COMMUNITY_MAX_ATTACHMENTS, communityMediaItems, postHasVideo, communityMediaLayout, communityGridMarkup, addComposerFiles, rejectionMessage, moveAttachment } from "./community-post-media.js";
import { api, mutate, notify, profileEmailValidationMessage, requestCloudApi } from "./store.js";
import { shouldMeasureClientPerformance, readFeedServerTimings, reportClientPerformance } from "./performance-telemetry.js";
import { accountNotifications, notificationState, loadAccountNotifications, readAccountNotifications } from "./notifications-api.js";
import { NOTIFICATION_GROUPS, filterNotificationGroup, notificationGroupCounts } from "./notification-groups.js";
import { subscribeNotificationUpdates } from "./comms/signaling.js";
import { bindCallPushSettings } from "./comms/call-push-settings.js";
import { mountComms, closeVoiceNote } from "./comms/index.js";
import { icons as ic, icon } from "./icons.js";
import { LEGAL_DOCUMENTS, legalDocumentMarkup, legalNavigation } from "./legal-documents.js";
import "./legal.css";
import { openEmojiPicker, closeEmojiPicker, rememberRecentEmoji } from "./emoji.js";
import {
  getPostFacepops,
  renderFacepopStrip,
  openFacepopCapture,
  openFacepopViewer,
  compressImageFileToDataUrl,
  saveLocalCommentPhoto,
  encodeCommentBodyWithPhoto,
  extractCommentAttachment,
} from "./facepop.js";
import { extraScreen, settingGroups } from "./experiences.js";
import { isBlastGuidanceSafe } from "./blast-guidance-state.js";
import { openSocialSheet } from "./social-sheets-controller.js";
import { openRepostNote } from "./repost-note.js";
import { openCollaboratorPicker, openPhotoTagEditor } from "./post-people-picker.js";
import { findSharedComment } from "./shared-content.js";
import { sharedStatusTarget } from "./status-sharing.js";
import { listSavedPosts, setPostSaved } from "./saved-collections.js";
import { audioSource, audioTitle, canReuseAudio } from "./audio-library.js";
import { isLocalMedia, renderMediaUrl, hydrateLocalMedia, observeCloudMedia, mediaUrl, loadFeedVideo, putLocalMedia, deleteLocalMedia } from "./local-media.js";
import { FEED_VIDEO_PREFETCH_ROOT_MARGIN, prefetchFeedVideoMetadata, shouldPrefetchFeedVideo } from "./feed-video-prefetch.js";
import { observeFeedPredictivePreload, preloadNextFeedPosts, preloadStoryRailMedia } from "./feed-predictive-preloader.js";
import { rankHomeRecommendations } from "./home-feed-ranking.js";
import { readFeedSoundMuted, saveFeedSoundMuted } from "./feed-sound-preference.js";
import { finishStartup } from "./startup.js";
import {
  loginMarkup,
  passwordRecoveryRequestMarkup,
  passwordRecoveryResetMarkup,
  signupMarkup,
} from "./auth-design.js";
import { SIGNUP_INTERESTS_MAX, normalizeSignupInterests, signupInterestsError, signupInterestsCountLabel } from "./signup-interests.js";
import { signupAgeError } from "./signup-age.js";
import { completeCognitoSignIn, mountCognitoAction, beginCognitoSignIn, logoutAccount } from "./cognito-auth.js";
import "./brand-selection.css";
import { openCreativeEditor } from "./open-creative-editor.js";
import { openCreateFlowPicker } from "./create-flow-picker.js";
import { createPhotoCarouselProject, createTextPostProject } from "./create-flow-project.js";
import { purgeAllCreativeDrafts } from "./creative-drafts.js";
import { SPORTS_MODE_ENABLED } from "../../../lib/sports/feature-state.js";
import { creativeMediaMarkup, creativeAttribution } from "./creative-markup.js";
import { CREATOR_TOOL_ROUTES, renderCreatorScreen, resetCreatorScreenState, blueBadgeMarkup, hydrateBlueBadges } from "./creator-center.js";
import { ACCOUNT_TOOL_ROUTES,getAccountTools,loadAccountTools,resetAccountTools,renderAccountToolsScreen } from "./account-professional.js";
import { registerOwnActivityContent,trackQualifiedView,recordActivity,recordProfileVisit } from "./activity-tracking.js";
import { scheduleCreatorAnnouncement, resetCreatorAnnouncements, showHelpfulWalkthrough } from "./creator-announcement.js";
import { mountCommunityAnnouncementCards } from "./feed-announcement-cards.js";
import "./feed-announcement-cards.css";
import { renderGuideLibrary, bindGuideLibrary } from "./guide-library.js";
import { openPostEngagement } from "./post-engagement-sheet.js";
import "./post-engagement-sheet.css";
import { getRepostView } from "./repost-state.js";
import {
  compactRepostSummary,
  renderTwitterRepostAttribution,
  renderTwitterFromAttribution,
} from "./community-repost-attribution.js";
import { renderPlacesBrowse, renderPlaceDetail, renderDiscoveryPlaces, placeFeedCard, CURATED_SNAP_HOTSPOTS, curatedPlaceReviewsFor } from "./places-view.js";
import { mappedPlaceSuggestions, mergePlaceResults } from "./place-suggestions.js";
import "./status-capture.css";
import { publicNotice } from "../../../lib/public-copy/index.js";
import {postPublicLink,placePublicLink} from "./public-links.js";
import "./moderation-queue.css";
import {
  matchesDiscoveryPost,
} from "./discovery-classifier.js";
import { capturePreservedScroll, restorePreservedScroll } from "./scroll-preservation.js";
import "./flat-surfaces.css";
import { AVATAR_CHOICES, avatarImage, automaticAvatar, resolveProfileAvatar } from "./profile-avatars.js";
import "./profile-avatars.css";
import "./compact-interface.css";
import "./profile-presentations.css";
import "./button-palette.css";
import "./ordinary-white.css";
import { formatCount } from "./format-count.js";
import "./automatic-topics.css";
import { listVisibilityOf, canSeeProfileList, hiddenListMessage, fetchListVisibility, saveListVisibility, DEFAULT_LIST_VISIBILITY } from "./profile-list-visibility.js";
import { mountEmailVerificationReminder, openEmailVerificationSheet, emailManualActionAvailable } from "./email-verification-ui.js";
import { openProfileListSheet } from "./profile-list-sheet.js";
import "./email-verification.css";
import "./media-style-consistency.css";
import "./home-viewer-layout.css";
import { createInsightLoader, createSearchPlaybackTracker, renderVideoSearchInsightPill } from "./search-insights.js";
import "./ui-foundations.css";
import "./app-wide-visual-language.css";
import "./unboxed-interface.css";
import "./destination-landing-refinement.css";
import "./profile-header-refinement.css";
/* Last-loaded, color-only correction layer for verified light-surface text. */
import "./foreground-consistency.css";
import "./all-screens-reference-layout.css";
import "./profile-x-reference.css";
import "./profile-reference-header.css";
import "./profile-action-controls.css";
import "./active-selection-theme.css";
import "./home-feed-timeline.css";
import "./interest-picker.css";
import "./interface-cleanup.css";
import "./shared-menu-consistency.css";
import "./app-wide-interaction-rules.css";
import "./modern-experience.css";
import "./modern-redesign.css";
import "./tiktok-menus.css";
import "./reference-redesign.css";
import {
  OFFICIAL_VIDEO_ICONS,
  openFacepopsPicker,
  renderFacepopsStack,
  renderSoundTile,
} from "./home-video-rail.js";
import "./home-video-rail.css";
import "./ui-details-enhancements.css";
import { openCollaboratorsSheet, renderCollaboratorsByline } from "./collaborators-sheet.js";
const openFindFriendsScreen = (opts) => import("./find-friends-screen.js").then((m) => m.openFindFriendsScreen(opts));
const openUnifiedQrStage = (opts) => {
  let closed = false;
  let closeFn = null;
  void import("./find-friends-screen.js").then((m) => {
    if (closed) return;
    closeFn = m.openUnifiedQrStage(opts);
  });
  return () => {
    closed = true;
    closeFn?.();
  };
};
import { unreadNotificationCount, notificationBadgeMarkup } from "./notification-badge.js";
import "./places-snap-redesign.css";
import "./profile-editorial-redesign.css";
import "./stickers-picker.css";
import {
  formatStickerToken,
  PEEL_STICKER_ICON_SVG,
  renderRichTextWithStickers,
} from "./oldtime-stickers.js";
import { renderModernEmojiHtml } from "./modern-emoji-art.js";
import {
  renderInlineTranslateControl,
  bindInlineTranslations,
  openStoryTranslationSheet,
} from "./translation-service.js";
import {
  openAllReviewsOverlay,
  openWriteReviewModal,
  toggleReviewHelpful,
} from "./places-reviews-overlay.js";
import {
  openStoryMapOverlay,
  saveStoryPlaceLocation,
} from "./story-map-overlay.js";
import { bindStashedNotesInteractions } from "./stories-notes.js";
import { renderStoryHubPage } from "./story-hub-page.js";
import "./story-hub-page.css";
import {
  renderAvatarNoteBubble,
  openAvatarNoteComposer,
  openAvatarNoteViewer,
  getActiveAvatarNote,
  hasActiveAvatarNote,
} from "./avatar-notes.js";
import "./avatar-notes.css";
import "./media-feed-immersive.css";
import "./focus-policy.css";
import "./mobile-polish.css";
const dismissedSuggestedAccounts = new Set();
const PROFILE_VIEW_HISTORY_KEY = "oldtime_view_history_v1";
let profileRecommendedDismissed = false;
function readViewHistoryIds() {
  try {
    const raw = JSON.parse(localStorage.getItem(PROFILE_VIEW_HISTORY_KEY) || "[]");
    return Array.isArray(raw) ? raw.map(String).filter(Boolean) : [];
  } catch {
    return [];
  }
}
function recordPostViewHistory(postId) {
  const id = String(postId || "").trim();
  if (!id) return;
  try {
    const next = [id, ...readViewHistoryIds().filter(item => item !== id)].slice(0, 60);
    localStorage.setItem(PROFILE_VIEW_HISTORY_KEY, JSON.stringify(next));
  } catch { /* ignore storage quota errors */ }
}
function clearViewHistory() {
  try {
    localStorage.removeItem(PROFILE_VIEW_HISTORY_KEY);
  } catch { /* ignore */ }
  watchedPosts.clear();
}
const FIND_FRIENDS_PERSON_ICON = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="8" r="3.5"/><path d="M3.5 19c.9-3.2 3.4-5 6.5-5s5.6 1.8 6.5 5"/><path d="M18.5 8v6M15.5 11h6"/></svg>`;

const $ = (s, r = document) => r.querySelector(s);
const app = $("#app");
installLiveAvatarPresence({
  root: app,
  resolveUser: id => api.user(id),
});
installAvatarFallbacks(app);
installVideoMediaSession();
let activeSheetDrag = null;
app?.addEventListener("pointerdown", event => {
  if (event.button !== 0 && event.pointerType !== "touch") return;
  if (event.target.closest?.("button, a, input, textarea, select, [contenteditable='true']")) return;
  const handle = event.target.closest?.(".grab, [data-sheet-handle], .chat-filter-sheet-handle, .comment-header, .story-comments-header");
  let panel = handle?.closest?.(".panel, .story-comments-panel, .chat-options-menu") || handle?.parentElement || null;
  let fromScrollTop = false;
  if (!panel) {
    const commentPanel = event.target.closest?.(".comment-panel, .story-comments-panel");
    if (commentPanel) {
      const rect = commentPanel.getBoundingClientRect();
      if (event.clientY <= rect.top + 96) {
        panel = commentPanel;
      } else {
        const list = event.target.closest?.(".comment-list, .story-comments-list");
        if (list && list.scrollTop <= 0) {
          panel = commentPanel;
          fromScrollTop = true;
        }
      }
    }
  }
  if (!panel) return;
  const rect = panel.getBoundingClientRect();
  if (!fromScrollTop && !handle && event.clientY > rect.top + 96) return;
  const captureTarget = handle || panel;
  const isCommentSheet = panel.matches(".comment-panel, .story-comments-panel");
  const defaultHeight = isCommentSheet ? Math.min(window.innerHeight * 0.56, 520) : rect.height;
  activeSheetDrag = {
    panel, handle: captureTarget, pointerId: event.pointerId, startY: event.clientY, startX: event.clientX,
    startTime: Date.now(), startHeight: rect.height, defaultHeight, deltaY: 0,
    engaged: !fromScrollTop, fromScrollTop,
    canExpand: panel.matches(".comment-panel, .chat-options-menu") || panel.classList.contains("story-comments-panel"),
    wasExpanded: panel.classList.contains("is-expanded")
  };
  if (!fromScrollTop) {
    panel.classList.add("is-dragging");
    panel.style.willChange = "transform, height";
    try { captureTarget.setPointerCapture(event.pointerId); } catch {}
  }
}, true);
app?.addEventListener("pointermove", event => {
  const drag = activeSheetDrag;
  if (!drag || drag.pointerId !== event.pointerId) return;
  const deltaX = event.clientX - drag.startX;
  const deltaY = event.clientY - drag.startY;
  if (!drag.engaged) {
    if (Math.abs(deltaY) < 8) return;
    if (Math.abs(deltaX) > Math.abs(deltaY)) { activeSheetDrag = null; return; }
    if (deltaY < 0 && !drag.canExpand) { activeSheetDrag = null; return; }
    if (drag.fromScrollTop && deltaY < 0) { activeSheetDrag = null; return; }
    drag.engaged = true;
    drag.panel.classList.add("is-dragging");
    drag.panel.style.willChange = "transform, height";
  }
  if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(drag.deltaY) < 12) return;
  if (deltaY < 0 && !drag.canExpand) return;
  drag.deltaY = deltaY;
  const maxHeight = Math.min(window.innerHeight * 0.92, 780);
  if (deltaY < 0) {
    const rawTarget = drag.startHeight - deltaY;
    const clamped = rawTarget > maxHeight ? maxHeight + (rawTarget - maxHeight) * 0.18 : rawTarget;
    drag.panel.style.transform = "";
    drag.panel.style.height = `${Math.round(clamped)}px`;
  } else if (drag.canExpand && drag.wasExpanded) {
    const shrinkTarget = drag.startHeight - deltaY;
    if (shrinkTarget >= drag.defaultHeight) {
      drag.panel.style.transform = "";
      drag.panel.style.height = `${Math.round(shrinkTarget)}px`;
    } else {
      drag.panel.style.height = `${Math.round(drag.defaultHeight)}px`;
      drag.panel.style.transform = `translateY(${Math.round(drag.defaultHeight - shrinkTarget)}px)`;
    }
  } else {
    drag.panel.style.height = "";
    drag.panel.style.transform = `translateY(${Math.round(deltaY)}px)`;
  }
}, true);
app?.addEventListener("pointerup", event => {
  const drag = activeSheetDrag;
  if (!drag || drag.pointerId !== event.pointerId) return;
  activeSheetDrag = null;
  if (!drag.engaged) return;
  const deltaY = event.clientY - drag.startY;
  const elapsed = Math.max(16, Date.now() - drag.startTime);
  const velocityY = deltaY / elapsed;
  const closeThreshold = Math.max(68, Math.min(140, drag.startHeight * 0.18));
  const expandThreshold = Math.max(52, Math.min(104, drag.startHeight * 0.12));
  const fullDismissFromExpanded = Math.max(240, drag.startHeight * 0.46);
  const triggerClose = () => {
    const close = drag.panel.querySelector('button.comment-close,button.story-comments-close,button[data-close-sheet],button[data-social-sheet-close],button[aria-label^="Close" i]');
    if (close) close.click();
    else drag.panel.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  };
  if (drag.canExpand && (deltaY <= -expandThreshold || velocityY <= -0.55)) {
    drag.panel.classList.add("is-expanded");
    drag.panel.style.height = "";
  } else if (drag.canExpand && drag.wasExpanded && (deltaY >= fullDismissFromExpanded || velocityY >= 1.25)) {
    drag.panel.classList.remove("is-expanded");
    drag.panel.style.height = "";
    triggerClose();
  } else if (drag.canExpand && drag.wasExpanded && (deltaY >= closeThreshold || velocityY >= 0.45)) {
    drag.panel.classList.remove("is-expanded");
    drag.panel.style.height = "";
  } else if (deltaY >= closeThreshold || velocityY >= 0.5) {
    drag.panel.style.height = "";
    triggerClose();
  } else {
    drag.panel.style.height = "";
  }
  drag.panel.classList.remove("is-dragging");
  drag.panel.style.transform = "";
  drag.panel.style.willChange = "";
}, true);
app?.addEventListener("pointercancel", event => {
  if (activeSheetDrag?.pointerId === event.pointerId) {
    activeSheetDrag.panel.classList.remove("is-dragging");
    activeSheetDrag.panel.style.transform = "";
    activeSheetDrag.panel.style.height = "";
    activeSheetDrag.panel.style.willChange = "";
    activeSheetDrag = null;
  }
}, true);
const sharedSheetRoot = app?.querySelector(".sheet");
if (sharedSheetRoot) {
  const ensureSheetGrips = () => {
    sharedSheetRoot.querySelectorAll(".panel").forEach(panel => {
      const existingGrabs = panel.querySelectorAll(":scope > .grab");
      if (existingGrabs.length > 1) {
        existingGrabs.forEach((node, idx) => { if (idx > 0) node.remove(); });
      }
      if (panel.querySelector(":scope > .grab, :scope > .tk-sheet-grab, :scope > .srp-grab, :scope > .ss-grab, :scope > .story-panel-handle")) return;
      const grip = document.createElement("div");
      grip.className = "grab";
      grip.dataset.sheetHandle = "";
      grip.setAttribute("aria-hidden", "true");
      panel.prepend(grip);
    });
  };
  new MutationObserver(ensureSheetGrips).observe(sharedSheetRoot, { childList: true, subtree: true });
  ensureSheetGrips();
}
function showPostEngagement(postId, trigger, initialTab = "likes") {
  const post = api.cloudPost(postId);
  if (!post) return toast("Engagement details are unavailable for this post.");
  openPostEngagement(postId, {
    sheet: $("#sheet"),
    esc,
    icons: ic,
    initialTab,
    counts: {
      likes: post.likeCount ?? post.likes?.length ?? 0,
      views: post.measuredViews ?? 0,
      reposts: post.repostCount ?? 0,
    },
    getFollowState: id => {
      const me = api.me();
      return {
        self: id === me?.id,
        following: Boolean(me?.following?.includes(id)),
        requested: (api.db().requests || []).some(request => request.from === me?.id && request.to === id),
      };
    },
    onFollow: id => follow(id, { rerender: false }),
    onProfile: id => navigateToProfile(id),
    onClose: () => trigger.focus?.(),
  });
}
app?.addEventListener("click", e => {
  const b = e.target.closest?.("[data-likes-open],[data-views-open],[data-reposters-open],[data-post-engagement-open]");
  if (!b) return;
  e.stopPropagation();
  e.preventDefault();
  b.closest("details")?.removeAttribute("open");
  const postId = b.dataset.likesOpen || b.dataset.viewsOpen || b.dataset.repostersOpen || b.dataset.postEngagementOpen;
  const initialTab = b.hasAttribute("data-views-open") ? "views"
    : b.hasAttribute("data-reposters-open") ? "reposts" : "likes";
  showPostEngagement(postId, b, initialTab);
}, true);
function deferredModule(importer) {
  let pending = null;
  return () => {
    pending ??= importer().catch(error => {
      pending = null;
      throw error;
    });
    return pending;
  };
}
const loadCreativeViewerModule = deferredModule(() => import("./creative-viewer.js"));
function mountCreativeViewers(root, options) {
  if (!root?.isConnected || !root.querySelector?.("canvas[data-creative-id]")) return;
  void loadCreativeViewerModule().then(module => {
    if (root.isConnected) module.mountCreativeViewers(root, options);
  }).catch(error => console.warn("[Oldtime creative viewer]", error));
}
const loadProfileImageCropper = deferredModule(() => import("./profile-image-cropper.js"));
const loadPlacePicker = deferredModule(() => import("./place-picker.js"));
const loadAudioPanel = deferredModule(() => import("./audio-panel.js"));
let loadedChatModule = null;
const loadChatModule = deferredModule(() => import("./chat.js").then(module => {
  loadedChatModule = module;
  return module;
}));
let chatRenderGeneration = 0;
function closeChatTimers() {
  loadedChatModule?.closeChatTimers();
}
function openProfileImageCropper(...args) {
  return loadProfileImageCropper().then(module => module.openProfileImageCropper(...args));
}
function openPlacePicker(options = {}) {
  return loadPlacePicker().then(module => module.openPlacePicker(options)).catch(error => {
    options.toast?.(error.message || "The place picker could not be opened.");
  });
}
function openPlaceMapModal(place, options = {}) {
  return loadPlacePicker().then(module => module.openPlaceMap(place, options)).catch(error => {
    toast(error.message || "The interactive map could not be opened.");
  });
}
function openAudioPanel(options = {}) {
  void loadAudioPanel().then(module => module.openAudioPanel(options)).catch(error => {
    options.toast?.(error.message || "Audio tools could not be opened.");
  });
}
const COMMUNITY_DISCOVERY_CACHE_MS = 10 * 60_000;
observeCloudMedia(document.body);
let inlineMentionCleanup = () => {};
document.addEventListener("focusin", event => {
  const field = event.target;
  if (!field.matches?.(".comment-input,.detail-comment-input,[data-online-input],#cbody,input[placeholder^='Add a comment'],textarea[placeholder^='Add a comment']")) return;
  inlineMentionCleanup();
  inlineMentionCleanup = bindMentionAutocomplete(field, { api });
});
document.addEventListener("click", event => {
  const link = event.target.closest?.("[data-mention-handle]");
  if (!link) return;
  event.preventDefault();
  event.stopPropagation();
  const handle = String(link.dataset.mentionHandle || "").toLowerCase();
  const storyView = document.getElementById("storyview");
  if (storyView?.contains(link)) storyView.querySelector("#sclose")?.click();
  if (api.authMode() !== "cloud" || !handle) return;
  void api.searchCloudUsers(handle).then(profiles => {
    const person = profiles.find(profile => profile.username?.toLowerCase() === handle);
    if (person?.localId) navigateToProfile(person.localId);
  }).catch(error => toast(error.message || "That profile could not be opened."));
}, true);
const brandArtUrl = `${import.meta.env.BASE_URL}brand/oldtime-feather.png`;
let floatingVideoCleanup = null;
let floatingVideoOwner = null;
installPageTopControl(app, { onScreenChange: () => {
  if (floatingVideoCleanup && floatingVideoOwner !== api.me()?.id) floatingVideoCleanup();
} });
document.addEventListener("error", event => {
  const media = event.target;
  if (isLocalMedia(media.getAttribute?.("src"))) {
    void hydrateLocalMedia(media);
    return;
  }
  if (media.dataset?.localMedia) return; // The cloud loader owns retry/access errors.
  if (media.tagName === "IMG" && !media.dataset.fallback) {
    media.dataset.fallback = "true";
    media.src = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
  }
  if ((media.tagName === "VIDEO" || media.classList?.contains("fullimg")) && media.closest(".clip") && !media.parentElement.querySelector(".media-fallback")) {
    const notice = document.createElement("div");
    notice.className = "media-fallback";
    const message = document.createElement("span");
    message.textContent = media.error?.code === 4 ? "This media couldn't be played."
      : media.error?.code === 3 ? "This media could not be decoded." : "Media could not load.";
    const retry = document.createElement("button");
    retry.type = "button"; retry.textContent = "Retry";
    retry.onclick = event => {
      event.preventDefault(); event.stopPropagation();
      notice.remove();
      if (media.tagName === "VIDEO") {
        media.load();
        void media.play().catch(() => {});
      } else {
        media.dataset.fallback = "";
        media.src = media.currentSrc || media.src;
      }
    };
    notice.append(message, retry);
    media.addEventListener("loadeddata", () => notice.remove(), { once: true });
    media.parentElement.appendChild(notice);
  }
}, true);
app.addEventListener("click", event => {
  const target = event.target instanceof Element ? event.target.closest("[data-video-float]") : null;
  if (!target) return;
  event.preventDefault();
  event.stopPropagation();
  detachFeedVideo(target.dataset.videoFloat, target);
}, true);
let tab = "updates";
let creatorSessionAccount = null;
let closeProfileShare = null;
let homeView = "explore";
const homeStoryRecentViews = new Map();
let storiesSearchOpen = false;
let storiesSearchQuery = "";
let storiesLibrarySection = "stories";
let storyHubCloseFriendsOnly = false;
let storiesPreviewObserver = null;
let homeCloseFriendsOwnerId = "";
let homeCloseFriendsIds = [];
let homeCloseFriendsRequestOwnerId = "";
let homeCloseFriendsRequest = null;
let homeSessionOwnerId = null;
// Persisted "show less" signals are applied during the server's feed ranking.
// These sets only hide a just-dismissed item immediately in the current session.
let homeIgnoredPostIds = new Set();
let homeIgnoredCreatorIds = new Set();
function defaultHomeView(me) {
  return "explore";
}
let homeTopic = "all";
let communityView = "for-you";
let communityFeedsModule = null;
let communityFeedsLoading = null;
let communityFeedsLoadError = "";
let communityFeedsUnavailableFor = "";
let communityTopic = "";
let communityTopicOwner = "";
let communityDiscovery = {
  ownerId: null, loading: false, videos: [], people: [], posts: [], topics: [], emergingTopics: [], trends: [],
  videosError: "", peopleError: "", recommendationsError: "", trendsError: "", fetchedAt: 0,
};
let communityDiscoveryRequestId = 0;
let nearbyCity = "all";
let nearbyLocationStatus = "idle";
let nearbyLocationRequestId = 0;
let placesBrowse = { status: "idle", places: [], error: "", attribution: null, locationLabel: "" };
let placesSearch = { query: "", status: "idle", results: [], error: "" };
let placesFeedQuery = "";
let placesMapVisible = true;
let snapPlaceCategory = "popular";
let snapDrawerState = "half";
const snapSavedPlaceIds = new Set();
let placeMapClickSuppressionUntil = 0;
let placeReturnTo = "home";
let selectedPlace = null;
let placeProfile = { key: "", owner: "", status: "idle", data: null, error: "" };
let placeProfileRequestId = 0;
let placeProfileTab = "top";
let placeReviewSaving = false;
let placeReviewDraft = null;
let placeFeed = { key: "", status: "idle", posts: [], hasMore: false, nextOffset: 0, attribution: null, error: "" };
let placesRequestId = 0;
let placesSearchRequestId = 0;
let placeFeedRequestId = 0;
let placeDetailMapHost = null;
let placeDetailMapController = null;
let placeDetailMapGeneration = 0;
let placeDetailMapKind = "";
let placeDetailMapSignature = "";
let placeDetailMapInput = { places: [], selectedId: "", signature: "" };
let placeDetailMapAbortController = null;
let placeDetailMapLoadTimer = null;
let placesSearchTimer = null;
let profileId = null;
let profileMode = "posts";
let profileRelationsRequestedFor = "";
// Profile Community tab: server-backed only (GET /api/community/profile/:id), never the local blast cache.
let profileCommunity = { owner: "", userId: "", status: "idle", posts: [], hasMore: false, nextOffset: 0, error: "", request: 0 };
function loadProfileCommunity(userId, { append = false } = {}) {
  const owner = api.cloudAccountId() || "";
  if (!owner || !userId) return;
  if (profileCommunity.owner !== owner || profileCommunity.userId !== userId) {
    profileCommunity = { owner, userId, status: "idle", posts: [], hasMore: false, nextOffset: 0, error: "", request: profileCommunity.request };
  }
  if (profileCommunity.status === "loading") return;
  const request = ++profileCommunity.request;
  const offset = append ? profileCommunity.nextOffset : 0;
  profileCommunity = { ...profileCommunity, status: "loading", error: "" };
  const cloudUserId = api.user(userId)?.cloudAccountId || userId;
  requestCloudApi(`/api/community/profile/${encodeURIComponent(cloudUserId)}?limit=20&offset=${offset}`, { timeoutMs: 15_000 }).then(result => {
    if (request !== profileCommunity.request || api.cloudAccountId() !== owner || profileCommunity.userId !== userId) return;
    if (!result || !Array.isArray(result.posts)) throw new Error("Community posts returned an invalid response.");
    const incoming = api.cacheCloudExplorePosts(result.posts);
    const seen = new Set(append ? profileCommunity.posts.map(post => post.id) : []);
    const posts = (append ? profileCommunity.posts : []).concat(incoming.filter(post => post && !seen.has(post.id) && seen.add(post.id)));
    profileCommunity = { ...profileCommunity, status: "success", posts, hasMore: result.hasMore === true,
      nextOffset: Number(result.nextOffset) || posts.length, error: "" };
  }).catch(error => {
    if (request !== profileCommunity.request || api.cloudAccountId() !== owner || profileCommunity.userId !== userId) return;
    profileCommunity = { ...profileCommunity, status: "error", error: error?.message || "Community posts could not be loaded." };
  }).finally(() => {
    if (request === profileCommunity.request && profileId === userId && profileMode === "community") render();
  });
}
let storyTimer = null, storyUi = null;
let createKind = "photo";
let pending = [];
let chatId = null;
let profileReturnChatId = null;
let searchQ = "";
let searchSection = "search";
let recentSearches = [];
let recentSearchOwner = "";
let searchExploreAllExpanded = false;
let searchExploreFeeds = { owner: "", status: "idle", lists: [], pinned: [], error: "", fetchedAt: 0 };
let searchExploreFeedsRequestId = 0;
let discoveryFeedQuery = "";
let discoveryHomeTopic = "all";
let discoveryFeedRequestId = 0;
let discoveryPeopleQuery = "";
let discoveryPeopleCategory = "";
let discoveryPeopleTimer = null;
let discoveryPeopleRequestId = 0;
let discoveryPlaceQuery = "";
let discoveryPlaceMapVisible = false;
let discoveryPlacesTimer = null;
let discoveryPlacesRequestId = 0;
let discoveryPlaceFeedTimer = null;
let discoveryPlaceFeedRequestId = 0;
let discoveryOwner = "";
let discoveryTrends = { status: "idle", topics: [], error: "", fetchedAt: 0 };
let discoveryPeople = { key: "", status: "idle", suggestions: [], hasMore: false, nextOffset: 0, error: "", fetchedAt: 0 };
let discoveryPlaces = { key: "", status: "idle", places: [], error: "", fetchedAt: 0 };
let discoveryPlaceFeed = { key: "", status: "idle", posts: [], hasMore: false, nextOffset: 0, error: "", moreError: false, fetchedAt: 0 };
let discoveryTrendFilter = "";
let discoveryTopic = "";
let discoveryTopicPosts = { topic: "", status: "idle", posts: [], hasMore: false, nextOffset: 0, error: "" };
let discoveryTrendRequestId = 0;
let discoveryTopicRequestId = 0;
let peopleSearch = { query: "", status: "idle", profiles: [], error: "" };
let peopleSearchTimer = null;
let peopleSearchRequestId = 0;
let carouselIndex = {};
let expandedCaptions = {};
function feedPreferenceOwnerId() {
  return api.cloudAccountId() || api.me()?.id || "";
}
let muted = readFeedSoundMuted(feedPreferenceOwnerId());
const feedSoundGlyph = isMuted => isMuted ? ic.mute : ic.volume;
function syncFeedSoundControls() {
  document.querySelectorAll("#feed [data-feed-sound-toggle], .post-viewer-feed [data-feed-sound-toggle]").forEach(button => {
    button.setAttribute("aria-pressed", String(!muted));
    button.setAttribute("aria-label", muted ? "Turn sound on" : "Mute sound");
    button.innerHTML = feedSoundGlyph(muted);
  });
}
let viewer = null;
let viewerSource = "";
let viewerSearchQuery = "";
let viewerSourceCollection = { ids: [], profileId: "", profileMode: "", homeView: "", homeTopic: "" };
let placesViewerReturnState = null;
let placesViewerReturnStackDepth = null;
let unbindSearchPlayback = null;
let profileMoreCount = 8;
let profileMoreOwner = "";
let profileMoreMode = "";
let profileMoreObserver = null;
let settingsView = "home";
let hasPendingSettingsChanges = false;
let selectedCampaignId = null;
let feedObserver = null;
let feedMetadataObserver = null;
let activeFeedVideo = null;
let videoPerformanceSampleReported = false;
let feedPageObserver = null;
let homePullToRefreshCleanup = null;
let homeFeedMorePending = false;
let cameraStream = null;
let cameraFacing = "environment";
let cameraMode = "post";
let cameraGeneration = 0;
let cameraFlashOn = false;
let notificationsOrigin = null;
let notificationsReturnStack = [];
let notificationFilter = "all";
subscribeNotificationUpdates(() => {
  const owner = api.cloudAccountId();
  if (!owner) return;
  void Promise.all([
    loadAccountNotifications({ force: true }),
    api.refreshCloudRelationships({ force: true }),
  ]).then(() => {
    if (owner !== api.cloudAccountId()) return;
    const me = api.me();
    const bell = app.querySelector("#notifications-open");
    if (me && bell) {
      const unread = unreadNotificationCount(accountNotifications(), api.db().requests, api.db().friendRequests, me.id);
      const dot = bell.querySelector(".home-notification-dot");
      dot?.remove();
      bell.insertAdjacentHTML("beforeend", notificationBadgeMarkup(unread));
    }
    if (tab === "notes") render();
  }).catch(() => { if (tab === "notes") render(); });
});
const navigationStack = [];
const settingsViewStack = [];
let pendingNavigationScrollRestore = null;
let deferredEmojiRender = false;
const screenScrollCache = new Map();
const watchedPosts = new Set();
let drawerEscapeHandler = null;
let drawerReturnFocus = null;
const HOME_VIEWS = [
  { id: "following", label: "Following" },
  { id: "explore", label: "Interests" },
  { id: "nearby", label: "Places" },
];
const HOME_TOPICS = [
  { id: "all", label: "Interests" },
  { id: "interests", label: "Interests" },
  { id: "world", label: "Around the World" },
  { id: "culture", label: "Culture" },
  { id: "comedy", label: "Comedy" },
  { id: "fashion", label: "Fashion" },
  { id: "food", label: "Food" },
  { id: "travel", label: "Travel" },
  { id: "music", label: "Music" },
  { id: "beauty", label: "Beauty" },
  { id: "art", label: "Art & Design" },
  { id: "pets", label: "Pets" },
  { id: "gaming", label: "Gaming" },
  { id: "learning", label: "Learning" }
];
const profileInterestName = id => formatInterestDisplay(id).label;
const cityMatchKey = value => String(value || "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").trim().toLocaleLowerCase();
const HOME_TOPIC_TERMS = {
  world: ["world", "global", "international", "country", "culture", "language", "travel", "heritage"],
  culture: ["culture", "history", "language", "tradition", "festival", "heritage", "community"],
  comedy: ["comedy", "funny", "humor", "humour", "meme", "joke", "laugh", "prank", "standup", "parody"],
  fashion: ["fashion", "style", "outfit", "fit check", "fitcheck", "streetwear", "wardrobe", "clothes"],
  food: ["food", "recipe", "cook", "cooking", "meal", "restaurant", "cafe", "coffee", "noodles", "brunch", "baking"],
  travel: ["travel", "trip", "roadtrip", "road trip", "coast", "tourism", "vacation", "destination", "landscape"],
  music: ["music", "song", "singer", "band", "concert", "dance", "audio", "chorus"],
  beauty: ["beauty", "makeup", "skincare", "hair", "nails"],
  sports: ["sport", "sports", "fitness", "workout", "running", "soccer", "football", "basketball"],
  art: ["art", "design", "drawing", "illustration", "photography", "craft", "creative"],
  pets: ["pet", "pets", "dog", "cat", "animal", "puppy", "kitten"],
  gaming: ["game", "gaming", "gamer", "console", "esports"],
  learning: ["learn", "lesson", "tutorial", "education", "study", "skill"]
};
const PROFILE_INTEREST_TERMS = {
  ...INTEREST_SEARCH_TERMS,
};
const DISCOVERY_AREAS = [
  { name: "Miami", lat: 25.7617, lon: -80.1918 },
  { name: "New York", lat: 40.7128, lon: -74.006 },
  { name: "Los Angeles", lat: 34.0522, lon: -118.2437 },
  { name: "Chicago", lat: 41.8781, lon: -87.6298 }
];

const esc = (s = "") => String(s).replace(/&/g, "&" + "amp;").replace(/</g, "&" + "lt;").replace(/>/g, "&" + "gt;").replace(/"/g, "&" + "quot;");
const fmt = formatCount;
const ago = (t) => { const s = Math.max(1, (Date.now() - (t || Date.now())) / 1000); if (s < 60) return "now"; if (s < 3600) return Math.floor(s / 60) + "m"; if (s < 86400) return Math.floor(s / 3600) + "h"; return Math.floor(s / 86400) + "d"; };
const videoFloatIcon = ic.pip;
const normalizeFeedText = (value) => String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

function detachFeedVideo(postId, trigger) {
  if (!trigger?.matches?.("[data-video-float]")) return;
  const surface = trigger?.closest(".clip,.community-post-card,.profile-play-media");
  const video = trigger.hasAttribute("data-video-profile")
    ? trigger.parentElement?.querySelector(".profile-play-media video")
    : surface?.querySelector("video");
  if (!video || video.tagName !== "VIDEO") { toast("This video is no longer available in the feed."); return; }
  if (floatingVideoCleanup) floatingVideoCleanup();

  const placeholder = document.createElement("span");
  placeholder.className = "video-float-placeholder";
  video.before(placeholder);
  feedObserver?.unobserve(video);
  if (activeFeedVideo === video) activeFeedVideo = null;
  app.querySelectorAll("video").forEach(other => { if (other !== video) other.pause(); });
  if (trigger?.hasAttribute("data-video-profile")) clearInterval(storyTimer);

  const originalControls = video.controls;
  const originalLoop = video.loop;
  video.loop = true;
  const floating = document.createElement("section");
  floating.className = "ot-video-float";
  floating.setAttribute("role", "region");
  floating.setAttribute("aria-label", "Floating video player");
  floating.dataset.testid = "floating-video-player";
  floating.innerHTML = `
    <div class="ot-video-float-controls">
      <button type="button" class="ot-video-float-button ot-video-float-drag" data-video-drag aria-label="Move floating video; use arrow keys to reposition" title="Drag to move video">
        ${ic.menu}
      </button>
      <button type="button" class="ot-video-float-button" data-video-expand aria-label="Expand video" title="Expand video">
        ${ic.expand}
      </button>
      <button type="button" class="ot-video-float-button" data-video-close aria-label="Close floating video" title="Close video">
        ${ic.close}
      </button>
      <button type="button" class="ot-video-float-button" data-video-pip aria-label="Watch outside the browser" title="Picture in picture" hidden>${videoFloatIcon}</button>
    </div>
    <button type="button" class="ot-video-float-button ot-video-float-play" data-video-play aria-label="Pause video" title="Pause video">
      ${ic.pause}
    </button>`;
  video.classList.add("ot-video-float-media");
  video.controls = false;
  floating.append(video);
  document.body.append(floating);
  let videoRatio = 9 / 16;
  let compactSize = null;
  const fitCompactSize = () => {
    if (video.videoWidth && video.videoHeight) videoRatio = video.videoWidth / video.videoHeight;
    const availableHeight = Math.max(120, window.innerHeight - 32);
    const width = Math.min(window.innerWidth * .48, 220, availableHeight * videoRatio);
    const height = width / videoRatio;
    compactSize = { width, height };
    if (floating.classList.contains("is-expanded")) return;
    floating.style.width = `${width}px`;
    floating.style.height = `${height}px`;
  };
  fitCompactSize();
  video.addEventListener("loadedmetadata", fitCompactSize);
  let sourcePending = null;
  const playVideo = () => {
    const reference = video.dataset.localMedia;
    if (isLocalMedia(reference) && !video.src) {
      sourcePending ||= mediaUrl(reference).then(url => {
        if (floating.isConnected) {
          video.src = url;
          video.dataset.loadedMedia = reference;
        }
      }).finally(() => { sourcePending = null; });
      return sourcePending.then(() => { if (floating.isConnected) return video.play(); });
    }
    return video.play();
  };

  let expanded = false;
  const expand = floating.querySelector("[data-video-expand]");
  const close = floating.querySelector("[data-video-close]");
  const play = floating.querySelector("[data-video-play]");
  const pip = floating.querySelector("[data-video-pip]");
  const dragHandle = floating.querySelector("[data-video-drag]");
  pip.hidden = !(document.pictureInPictureEnabled && video.requestPictureInPicture)
    && !(typeof video.webkitSupportsPresentationMode === "function"
      && video.webkitSupportsPresentationMode("picture-in-picture"));
  pip.onclick = async () => {
    try {
      await playVideo();
      if (video.requestPictureInPicture && document.pictureInPictureEnabled) await video.requestPictureInPicture();
      else video.webkitSetPresentationMode?.("picture-in-picture");
    } catch { toast("Picture in picture isn’t available here. You can still use the floating player."); }
  };
  const updatePlay = () => {
    const paused = video.paused;
    play.setAttribute("aria-label", paused ? "Play video" : "Pause video");
    play.title = paused ? "Play video" : "Pause video";
    play.innerHTML = paused ? ic.play : ic.pause;
  };
  video.addEventListener("play", updatePlay);
  video.addEventListener("pause", updatePlay);
  const renderExpandIcon = () => {
    expand.classList.toggle("is-expanded", expanded);
    expand.setAttribute("aria-label", expanded ? "Minimize video" : "Expand video");
    expand.title = expanded ? "Minimize video" : "Expand video";
    expand.innerHTML = expanded ? ic.minimize : ic.expand;
  };
  let compactPosition = null;
  let dragStart = null;
  const setCompactPosition = (left, top) => {
    const rect = floating.getBoundingClientRect();
    const width = rect.width || floating.offsetWidth;
    const height = rect.height || floating.offsetHeight;
    const viewportWidth = document.documentElement.clientWidth || window.innerWidth;
    const viewportHeight = window.innerHeight;
    const margin = 8;
    const maxLeft = Math.max(margin, viewportWidth - width - margin);
    const maxTop = Math.max(margin, viewportHeight - height - margin);
    const next = {
      left: Math.max(margin, Math.min(left, maxLeft)),
      top: Math.max(margin, Math.min(top, maxTop)),
    };
    floating.style.left = `${next.left}px`;
    floating.style.top = `${next.top}px`;
    floating.style.right = "auto";
    floating.style.bottom = "auto";
    compactPosition = next;
  };
  const setExpanded = next => {
    if (expanded === next) return;
    if (next) {
      const rect = floating.getBoundingClientRect();
      compactPosition = { left: rect.left, top: rect.top };
      floating.style.removeProperty("left");
      floating.style.removeProperty("top");
      floating.style.removeProperty("right");
      floating.style.removeProperty("bottom");
      floating.style.removeProperty("width");
      floating.style.removeProperty("height");
    }
    expanded = next;
    floating.classList.toggle("is-expanded", expanded);
    if (!expanded) {
      fitCompactSize();
      if (compactPosition) setCompactPosition(compactPosition.left, compactPosition.top);
    }
    renderExpandIcon();
  };
  const onDragStart = event => {
    if (expanded || !event.isPrimary || (event.pointerType === "mouse" && event.button !== 0)) return;
    event.preventDefault();
    const rect = floating.getBoundingClientRect();
    dragStart = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, left: rect.left, top: rect.top };
    compactPosition = { left: rect.left, top: rect.top };
    dragHandle.setPointerCapture(event.pointerId);
    floating.classList.add("is-dragging");
  };
  const onDragMove = event => {
    if (!dragStart || event.pointerId !== dragStart.pointerId) return;
    setCompactPosition(dragStart.left + event.clientX - dragStart.x, dragStart.top + event.clientY - dragStart.y);
  };
  const onDragEnd = event => {
    if (!dragStart || event.pointerId !== dragStart.pointerId) return;
    dragStart = null;
    floating.classList.remove("is-dragging");
    if (dragHandle.hasPointerCapture(event.pointerId)) dragHandle.releasePointerCapture(event.pointerId);
  };
  const onDragKey = event => {
    if (expanded || !["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    const rect = floating.getBoundingClientRect();
    const step = event.shiftKey ? 32 : 12;
    const horizontal = event.key === "ArrowLeft" ? -step : event.key === "ArrowRight" ? step : 0;
    const vertical = event.key === "ArrowUp" ? -step : event.key === "ArrowDown" ? step : 0;
    setCompactPosition(rect.left + horizontal, rect.top + vertical);
  };
  const onResize = () => {
    if (expanded) return;
    fitCompactSize();
    if (compactPosition) setCompactPosition(compactPosition.left, compactPosition.top);
  };
  dragHandle.addEventListener("pointerdown", onDragStart);
  dragHandle.addEventListener("pointermove", onDragMove);
  dragHandle.addEventListener("pointerup", onDragEnd);
  dragHandle.addEventListener("pointercancel", onDragEnd);
  dragHandle.addEventListener("keydown", onDragKey);
  window.addEventListener("resize", onResize);
  const onKey = event => {
    if (event.key === "Escape" && expanded) {
      setExpanded(false);
    }
  };
  const restore = () => {
    document.removeEventListener("keydown", onKey);
    window.removeEventListener("resize", onResize);
    video.removeEventListener("loadedmetadata", fitCompactSize);
    dragHandle.removeEventListener("pointerdown", onDragStart);
    dragHandle.removeEventListener("pointermove", onDragMove);
    dragHandle.removeEventListener("pointerup", onDragEnd);
    dragHandle.removeEventListener("pointercancel", onDragEnd);
    dragHandle.removeEventListener("keydown", onDragKey);
    video.pause();
    video.controls = originalControls;
    video.loop = originalLoop;
    video.removeEventListener("play", updatePlay);
    video.removeEventListener("pause", updatePlay);
    if (document.pictureInPictureElement === video) void document.exitPictureInPicture?.().catch(() => {});
    video.classList.remove("ot-video-float-media");
    if (placeholder.isConnected) placeholder.replaceWith(video);
    else video.remove();
    floating.remove();
    floatingVideoCleanup = null;
    floatingVideoOwner = null;
    if (app.querySelector(".clip")) observeVideos();
  };
  expand.onclick = () => setExpanded(!expanded);
  close.onclick = restore;
  play.onclick = () => {
    if (video.paused) {
      void playVideo().catch(() => { updatePlay(); toast("Video couldn’t play. Try Play again."); });
    } else {
      video.pause();
      updatePlay();
    }
  };
  document.addEventListener("keydown", onKey);
  floatingVideoCleanup = restore;
  floatingVideoOwner = api.me()?.id;
  updatePlay();
  void playVideo().catch(() => { updatePlay(); toast("Tap Play to start this video."); });
}

function postOptionsPreviewMarkup(post, authorId = "") {
  if (!post) return "";
  const mediaList = profilePostMedia(post);
  const resolvedAuthorId = String(authorId || (typeof post.author === "string" ? post.author : post.author?.id || post.authorId || ""));
  const authorObj = (resolvedAuthorId && api.user(resolvedAuthorId)) || {};
  const savedCover = authorObj.profilePostCovers?.[post.id] || {};
  const coverUri = post.profileCoverUri || savedCover.uri || "";
  const rawPoster = post.mediaPosters?.[0];
  const poster = rawPoster && !isDefaultAvatarMediaReference(rawPoster) ? rawPoster : "";
  const isVideo = post.kind === "video" || postHasVideo(post);
  if (coverUri) {
    return `<img ${profileMediaSource(coverUri)} alt="" loading="lazy" decoding="async" />`;
  }
  if (isVideo && poster) {
    return `<img ${profileMediaSource(poster)} alt="" loading="lazy" decoding="async" />`;
  }
  if (mediaList[0]) {
    if (isVideo) {
      const videoSource = mediaList[0];
      const videoAttrs = isLocalMedia(videoSource)
        ? `data-local-media="${esc(videoSource)}" data-local-media-owner="${esc(resolvedAuthorId)}"`
        : `src="${esc(renderMediaUrl(videoSource))}"`;
      return `<video ${videoAttrs} muted playsinline preload="metadata"></video>`;
    }
    return `<img ${profileMediaSource(mediaList[0])} alt="" loading="lazy" decoding="async" />`;
  }
  return "";
}

function renderRailCreatorAvatar({ authorId, authorName, avatarMarkup, canFollow = false, liveAvatarId = "", esc }) {
  const safeId = esc(authorId);
  const safeName = esc(authorName || "Oldtime member");
  return `<div class="ot-rail-avatar-wrap">
    <button type="button" class="ot-rail-avatar-btn" data-profile="${safeId}" data-live-avatar-user-id="${esc(liveAvatarId || authorId)}" aria-label="Open ${safeName}'s profile">${avatarMarkup}</button>
    ${canFollow ? `<button type="button" class="ot-rail-follow-plus" data-follow="${safeId}" aria-label="Follow ${safeName}" title="Follow ${safeName}">+</button>` : ""}
  </div>`;
}

function homeTimelinePostCard(post, { openPostOnTap = false } = {}) {
  const authorSource = post.author && typeof post.author === "object" ? post.author : {};
  const authorId = String(authorSource.id || post.authorId || post.authorLocalId ||
    (typeof post.author === "string" ? post.author : ""));
  const author = (authorId && api.user(authorId)) || authorSource ||
    (authorId ? { id: authorId } : {});
  const postMedia = profilePostMedia(post);
  const savedCover = author.profilePostCovers?.[post.id] || {};
  const coverUri = post.profileCoverUri || savedCover.uri || "";
  const coverTemplate = post.profileCoverTemplate || savedCover.template || "";
  const crop = post.profileCoverPosition || savedCover.position || {};
  const cropStyle = `object-position:${Math.max(0, Math.min(100, Number(crop.x) || 50))}% ${Math.max(0, Math.min(100, Number(crop.y) || 50))}%;transform:scale(${Math.max(1, Math.min(2, Number(crop.zoom) || 1))})`;
  const rawPoster = post.mediaPosters?.[0];
  const poster = post.kind === "video" && rawPoster && !isDefaultAvatarMediaReference(rawPoster) ? rawPoster : "";
  const caption = String(post.caption || post.text || "");
  const me = api.me() || {};
  const likes = Array.isArray(post.likes) ? post.likes : [];
  const liked = Boolean(post.likedByMe || likes.includes(me.id));
  const declaredLikeCount = Number(post.likeCount);
  const likeCount = Math.max(
    Number.isSafeInteger(declaredLikeCount) && declaredLikeCount >= 0 ? declaredLikeCount : 0,
    new Set(likes).size,
  );
  const comments = Array.isArray(post.comments) ? post.comments : [];
  const countComments = list => list.reduce((count, comment) => count + 1 + countComments(
    Array.isArray(comment.replies) ? comment.replies : [],
  ), 0);
  const declaredCommentCount = Number(post.commentCount);
  const commentCount = Math.max(
    Number.isSafeInteger(declaredCommentCount) && declaredCommentCount >= 0 ? declaredCommentCount : 0,
    countComments(comments),
  );
  const declaredSaveCount = Number(post.saveCount);
  const saveCount = Math.max(
    Number.isSafeInteger(declaredSaveCount) && declaredSaveCount >= 0 ? declaredSaveCount : 0,
    new Set(Array.isArray(post.saves) ? post.saves : []).size,
  );
  const saved = Boolean(post.savedByMe || post.saves?.includes(me.id) || me.savedPostIds?.includes(String(post.id)));
  const repostCount = Math.max(
    Number.isSafeInteger(Number(post.repostCount)) && Number(post.repostCount) >= 0 ? Number(post.repostCount) : 0,
    Array.isArray(post.reposts) ? post.reposts.length : 0,
  );
  const reposted = Boolean(post.repostedByMe) || (Array.isArray(post.reposts) && post.reposts.includes(me.id));
  const avatar = author.avatar || author.avatarReference || post.authorAvatar || "";
  const authorName = author.name || author.displayName || author.username || "Oldtime member";
  const authorHandle = author.username || "member";
  const postId = String(post.id);
  const homeReferenceHeartIcon = OFFICIAL_VIDEO_ICONS.heart;
  const homeReferenceCommentIcon = OFFICIAL_VIDEO_ICONS.comment;
  const homeReferenceBookmarkIcon = OFFICIAL_VIDEO_ICONS.bookmark;
  const homeReferenceShareIcon = OFFICIAL_VIDEO_ICONS.share;
  const isOwner = authorId === String(me.id || "");
  const isFollowingAuthor = Boolean(isOwner || (Array.isArray(me.following) && me.following.includes(authorId)));
  const placeLabel = typeof post.place === "string"
    ? post.place
    : String(post.place?.label || post.place?.name || "");
  const postTags = (Array.isArray(post.tags) ? post.tags : Array.isArray(post.hashtags) ? post.hashtags : [])
    .map(tag => typeof tag === "string" ? tag : String(tag?.label || tag?.name || ""))
    .filter(Boolean)
    .map(tag => tag.replace(/^#/, ""));
  const captionTerms = caption.replace(/#/g, "").split(/\s+/).filter(Boolean).slice(0, 4).join(" ");
  const searchTerms = [placeLabel, ...postTags].filter(Boolean).join(" ").slice(0, 42) || captionTerms || authorName;
  const searchLabel = searchTerms ? `Search · ${searchTerms}` : "Search";
  const avatarMarkup = avatar
    ? `<img ${profileMediaSource(avatar)} alt="" loading="lazy" decoding="async" />`
    : `<span aria-hidden="true">${esc(String(authorName).trim().slice(0, 1).toUpperCase() || "O")}</span>`;
  const canDownloadVideo = (post.kind === "video" || postHasVideo(post)) && post.allowDownloads !== false;
  const optionsSubtitle = isOwner
    ? "Your post"
    : homeView === "explore"
      ? "Inspired by your recent activity"
      : `Post by @${authorHandle}`;
  const optionsMenu = renderPostActionsMenu({
    postId,
    archived: post.archivedAt != null,
    owner: isOwner,
    allowDelete: isOwner,
    includeReport: !isOwner,
    includeNotInterested: !isOwner && homeView === "explore",
    includeDownloadVideo: canDownloadVideo,
    previewMarkup: postOptionsPreviewMarkup(post, authorId),
    subtitle: optionsSubtitle,
    className: "home-reference-options",
    esc,
    icons: { ...ic, more: OFFICIAL_VIDEO_ICONS.moreDots },
  })
    .replace("data-post-actions-menu>", `data-post-actions-menu data-home-feed-options="${esc(postId)}">`)
    .replace(
      '<summary aria-label="Post actions" title="Post actions">',
      '<summary class="home-reference-overflow-trigger" aria-label="More post options" title="More post options">',
    );
  const isMultiPhotoCarousel = !coverTemplate && !coverUri && !post.creativeProject && postMedia.length > 1 && post.kind !== "video";
  const activeSlideIndex = isMultiPhotoCarousel
    ? Math.max(0, Math.min(postMedia.length - 1, Number(carouselIndex[postId]) || 0))
    : 0;
  const activeMediaItem = postMedia[activeSlideIndex] || postMedia[0];
  let visual = "";
  if (coverTemplate) {
    visual = `<span class="ot-profile-cover-template is-${esc(coverTemplate)}"><b>${esc(caption || "A moment")}</b><small>OLDTIME · ${coverTemplate === "night" ? "MEMORIES" : "POST"}</small></span>`;
  } else if (coverUri) {
    visual = `<img class="fullimg" ${profileMediaSource(coverUri)} alt="" style="${cropStyle}" loading="lazy" decoding="async" />`;
  } else if (post.creativeProject) {
    visual = creativeMediaMarkup(post, esc, false, true);
  } else if (activeMediaItem) {
    if (post.kind === "video") {
      const videoSource = activeMediaItem;
      const videoSourceAttrs = isLocalMedia(videoSource)
        ? `data-local-media="${esc(videoSource)}" data-local-media-owner="${esc(authorId)}"`
        : `src="${esc(renderMediaUrl(videoSource))}"`;
      const posterAttrs = isLocalMedia(poster)
        ? `data-local-poster="${esc(poster)}"`
        : poster ? `poster="${esc(renderMediaUrl(poster))}"` : "";
      visual = `<video class="home-reference-video" ${videoSourceAttrs} ${posterAttrs} data-id="${esc(postId)}" data-dbl="${esc(postId)}" loop playsinline preload="none" muted aria-label="Video post by ${esc(authorName)}"></video>`;
    } else {
      visual = `<img class="fullimg" ${profileMediaSource(activeMediaItem)} alt="" style="${cropStyle}" loading="lazy" decoding="async" />`;
    }
  } else {
    visual = `<span class="home-reference-text-media">${renderMentionText(caption || "A post")}</span>`;
  }
  const carouselStageAttrs = isMultiPhotoCarousel
    ? ` data-post-carousel="${esc(postId)}" data-carousel-count="${postMedia.length}"`
    : "";
  const mediaAction = openPostOnTap
    ? `<button type="button" class="home-reference-media profile-post-media"${carouselStageAttrs}
        data-home-feed-open="${esc(postId)}" aria-label="Open ${esc(caption || `${authorName}'s post`)}">${visual}</button>`
    : `<div class="home-reference-media profile-post-media"${carouselStageAttrs} role="group" aria-label="Post media">${visual}</div>`;
  const homeCarouselCount = isMultiPhotoCarousel
    ? `<span class="ot-immersive-carousel-count" aria-hidden="true">${activeSlideIndex + 1}/${postMedia.length}</span>`
    : "";
  const homeCarouselDots = isMultiPhotoCarousel
    ? `<div class="ot-immersive-carousel-dots">${postMedia.map((_, idx) => `<button type="button" data-dot="${esc(postId)}:${idx}" class="${idx === activeSlideIndex ? "on" : ""}" aria-label="Photo ${idx + 1} of ${postMedia.length}" aria-pressed="${idx === activeSlideIndex}"></button>`).join("")}</div>`
    : "";
  const homeCollaboratorByline = renderCollaboratorsByline({
    post,
    author,
    api,
    esc,
    mediaSource: profileMediaSource,
  });
  const saveButton = `<button type="button" class="home-reference-action ot-rail-btn${saved ? " on" : ""}" data-save="${esc(postId)}" aria-label="${saved ? "Remove saved post" : "Save post"}, ${fmt(saveCount)} saves" aria-pressed="${saved}" data-testid="button-home-save-${esc(postId)}">${homeReferenceBookmarkIcon}<span class="act-count">${fmt(saveCount)}</span></button>`;
  const captionExpanded = Boolean(expandedCaptions[postId]);
  const captionMarkup = caption.trim()
    ? `<span class="home-reference-caption-wrap"><span class="home-reference-caption ${captionExpanded ? "is-expanded" : "is-collapsed"}" data-caption-content>${renderMentionText(caption)}</span><button type="button" class="home-reference-caption-toggle" data-caption-toggle="${esc(postId)}" aria-expanded="${captionExpanded}"${captionExpanded ? "" : " hidden"}>${captionExpanded ? "See less" : "See more"}</button></span>`
    : "";
  const soundSource = audioSource(post);
  const soundOwner = soundSource ? (api.user(soundSource.author) || soundSource.authorProfile || author) : author;
  const soundOwnerAvatar = soundOwner?.avatar || soundOwner?.avatarReference || avatar;
  const soundOwnerName = soundOwner?.name || soundOwner?.displayName || soundOwner?.username || authorName;
  const soundOwnerHandle = soundOwner?.username || authorHandle;
  const rawSoundLabel = audioTitle(post) || `original sound - ${soundOwnerHandle}`;
  const soundLabel = /^original audio(?:\s*[·-]\s*)?@?/i.test(rawSoundLabel)
    ? rawSoundLabel.replace(/^original audio(?:\s*[·-]\s*)?@?/i, "original sound - ")
    : rawSoundLabel;
  const soundArtMarkup = soundOwnerAvatar
    ? `<img ${profileMediaSource(soundOwnerAvatar)} alt="" loading="lazy" decoding="async" />`
    : `<span aria-hidden="true">${esc(String(soundOwnerName).trim().slice(0, 1).toUpperCase() || "O")}</span>`;
  const homeFacepopAvatars = [
    ...(Array.isArray(post.likedBy) ? post.likedBy.map(person => person?.avatarUrl || person?.avatar || "") : []),
    avatar,
    me.avatar,
  ].filter(url => url && !isLocalMedia(url));
  const homeFacepops = renderFacepopsStack({
    postId,
    baseCount: Math.max(2, Math.min(99, (likeCount > 0 ? 1 : 0) + (commentCount > 0 ? 1 : 0) + 2)),
    avatars: homeFacepopAvatars,
    esc,
  });
  const homeSoundTile = renderSoundTile({
    postId,
    avatarHtml: soundArtMarkup,
    label: `Sound & Remix options: ${soundLabel}`,
    esc,
  });
  const homePlacePill = postPlaceCard(post, { videoOverlay: true });
  const homeTranslateMarkup = caption.trim()
    ? renderInlineTranslateControl({
        id: `home-${postId}`,
        text: caption.trim(),
        surface: "overlay",
        label: "Translate post",
      })
    : "";
  const railAvatar = renderRailCreatorAvatar({
    authorId,
    authorName,
    avatarMarkup,
    canFollow: Boolean(authorId && !isOwner && !isFollowingAuthor),
    liveAvatarId: author.cloudAccountId || authorId,
    esc,
  });
  const homeRepostAttrib = renderTwitterRepostAttribution(post, {
    esc,
    account: api,
    repostIcon: ic.repost,
    surface: "overlay",
  });
  const homeFromAttrib = renderTwitterFromAttribution({
    sourceOwner: soundSource ? soundOwner : null,
    authorId,
    esc,
    surface: "overlay",
  });
  return `<article class="clip profile-post-card home-feed-post-card home-reference-post" data-id="${esc(postId)}">
    ${mediaAction}
    ${homeCarouselCount}
    <div class="home-reference-shade" aria-hidden="true"></div>
    <header class="home-reference-post-header">
      <div class="home-reference-header-content">
        ${homePlacePill}
        ${homeRepostAttrib}
        ${homeFromAttrib}
        ${homeRepostAttrib ? "" : `<button type="button" class="ot-repost-pill${reposted ? " is-active" : ""}" data-repost="${esc(postId)}" aria-pressed="${reposted}" aria-label="${reposted ? "Remove repost" : "Repost to followers"}">${ic.repost}<span>${reposted ? "Reposted" : "Repost to followers"}</span></button>`}
        <div class="home-reference-identity-row ot-immersive-author-row">
          <button type="button" class="home-reference-header-identity ot-immersive-author-btn" data-profile="${esc(authorId)}" aria-label="Open ${esc(authorName)}'s profile" data-testid="button-home-author-${esc(postId)}">
            <span class="ot-immersive-author-name">${esc(authorName)}</span>${blueBadgeMarkup(author.cloudAccountId || authorId, esc)}
          </button>
          ${homeCollaboratorByline}
        </div>
        ${captionMarkup}
        ${homeTranslateMarkup}
        <button type="button" class="ot-immersive-sound-line" data-audio-open="${esc(postId)}" aria-label="Sound and remix options: ${esc(soundLabel)}">
          <span class="ot-sound-note" aria-hidden="true">♫</span><span class="ot-sound-copy">${esc(soundLabel)}</span>
        </button>
      </div>
    </header>
    <aside class="home-reference-rail ot-video-official-rail" aria-label="Post actions">
      ${homeFacepops}
      ${railAvatar}
      <button type="button" class="home-reference-action ot-rail-btn${liked ? " on" : ""}" data-like="${esc(postId)}" aria-label="${liked ? "Unlike post" : "Like post"}, ${fmt(likeCount)}" aria-pressed="${liked}" data-testid="button-home-like-${esc(postId)}">${homeReferenceHeartIcon}<span class="act-count" data-like-count="${esc(postId)}">${fmt(likeCount)}</span></button>
      <button type="button" class="home-reference-action ot-rail-btn" data-comment="${esc(postId)}" aria-label="Comments, ${fmt(commentCount)}" data-testid="button-home-comments-${esc(postId)}">${homeReferenceCommentIcon}<span class="act-count">${fmt(commentCount)}</span></button>
      ${saveButton}
      <button type="button" class="home-reference-action ot-rail-btn home-reference-share" data-share="${esc(postId)}" aria-label="Share post" data-testid="button-home-share-${esc(postId)}">${homeReferenceShareIcon}${repostCount > 0 ? `<span class="act-count">${fmt(repostCount)}</span>` : ""}</button>
      ${homeSoundTile}
    </aside>
    ${homeCarouselDots}
    <div class="ot-bottom-dock ot-home-bottom-dock ot-immersive-search-dock">
      <button type="button" class="home-reference-search-chip" data-home-feed-search aria-label="${esc(searchLabel)}">
        ${ic.search}<span>${esc(searchLabel)}</span>
      </button>
      <div class="ot-immersive-search-dock-right">
        ${optionsMenu}
        <span class="ot-immersive-search-dock-chevron" aria-hidden="true">${ic.chevronRight}</span>
      </div>
    </div>
  </article>`;
}

function placeSearchTimelineCard(post) {
  return homeTimelinePostCard(post, { openPostOnTap: true }).replace(
    "data-home-feed-open=",
    'data-action="open-post" data-post-id=',
  );
}

function profileInfiniteControl(kind, hasMore, { loading = false, error = false, label = "Load more posts", fallbackId = "" } = {}) {
  if (!hasMore || loading || error) return "";
  if (typeof IntersectionObserver === "function") {
    return `<div class="profile-infinite-sentinel" data-profile-infinite="${esc(kind)}" role="status" aria-label="More ${esc(kind)} load as you scroll"></div>`;
  }
  return `<button type="button" class="profile-grid-more" ${fallbackId ? `id="${esc(fallbackId)}"` : ""}>${esc(label)}</button>`;
}

function observeProfileInfiniteScroll({ userId, mode, gridLength }) {
  profileMoreObserver?.disconnect();
  profileMoreObserver = null;
  if (typeof IntersectionObserver !== "function") return;
  const root = app.querySelector(".profile-screen .profile-page");
  const sentinels = root?.querySelectorAll("[data-profile-infinite]");
  if (!root || !sentinels?.length) return;
  profileMoreObserver = new IntersectionObserver(entries => {
    const entry = entries.find(item => item.isIntersecting);
    if (!entry || !entry.target.isConnected || profileId !== userId || profileMode !== mode ||
        tab !== "updates" || viewer || document.querySelector(".sheet.on")) return;
    const kind = entry.target.dataset.profileInfinite;
    profileMoreObserver?.disconnect();
    profileMoreObserver = null;
    if (kind === "grid") {
      const nextCount = Math.min(gridLength, profileMoreCount + 8);
      if (nextCount > profileMoreCount) {
        profileMoreCount = nextCount;
        render();
      }
      return;
    }
    if (kind === "community") {
      loadProfileCommunity(userId, { append: true });
      return;
    }
    const owner = api.cloudAccountId();
    const user = api.user(userId);
    if (!owner || !user?.username) return;
    const load = kind === "posts"
      ? api.loadMoreCloudProfilePosts(userId, user.username)
      : kind === "reposts"
      ? api.loadMoreCloudProfileReposts(userId, user.username)
      : kind === "archived" ? api.loadMoreCloudArchivedPosts() : null;
    if (!load) return;
    render();
    void load.then(() => {
      if (api.cloudAccountId() === owner && profileId === userId && profileMode === mode) render();
    }).catch(error => {
      if (api.cloudAccountId() === owner && profileId === userId && profileMode === mode) {
        toast(error?.message || `More ${kind} could not be loaded.`);
        render();
      }
    });
  }, { root, rootMargin: "360px 0px" });
  sentinels.forEach(sentinel => profileMoreObserver.observe(sentinel));
}

function homePosts(view = homeView, topic = homeTopic) {
  const me = api.me();
  if (api.authMode() === "cloud") {
    const wantedSurface = view === "following" ? "following" : "main";
    const status = api.cloudFeedStatus();
    if (!status.loading && !status.error && (!status.loaded || status.surface !== wantedSurface)) {
      void api.refreshCloudFeed(wantedSurface).then(() => {
        if (tab === "updates" && settingsView === "home") render();
      }).catch(() => {
        if (tab === "updates" && settingsView === "home") render();
      });
    }
    const ownerId = api.cloudAccountId();
    if (view === "close-friends" && ownerId && ownerId !== homeCloseFriendsOwnerId &&
        homeCloseFriendsRequestOwnerId !== ownerId) {
      homeCloseFriendsRequestOwnerId = ownerId;
      homeCloseFriendsRequest = api.refreshCloudCloseFriends().then(ids => {
        if (api.cloudAccountId() !== ownerId) return;
        homeCloseFriendsOwnerId = ownerId;
        homeCloseFriendsIds = [...ids];
        render();
      }).catch(() => {
        if (api.cloudAccountId() === ownerId) toast("Close Friends could not be loaded.");
      }).finally(() => {
        if (homeCloseFriendsRequestOwnerId === ownerId) {
          homeCloseFriendsRequestOwnerId = "";
          homeCloseFriendsRequest = null;
        }
      });
    }
  }
  let posts = api.ranked(view === "following" ? "following" : "foryou")
    .filter(isFeedHomePost)
    .filter(post => !post.threadId || Number(post.threadPosition || 0) === 0);
  if (view === "following") posts = followingPosts(posts, me);
  else posts = skipFeedFeedbackPosts(posts, homeIgnoredPostIds, homeIgnoredCreatorIds);
  // Home Following shows only confirmed followed authors; shared Discovery/repost cache entries cannot leak in.
  if (view === "following") posts = followedAuthorPosts(posts, me);
  if (view === "close-friends") {
    const ids = new Set(api.authMode() === "cloud" ? api.cloudCloseFriends() : (me?.closeFriends || []));
    posts = posts.filter(post => ids.has(post.author));
  }
  if (view === "explore") {
    posts = rankHomeRecommendations(posts, me?.interests || [], PROFILE_INTEREST_TERMS);
  }
  if (view === "nearby") {
    const city = nearbyCity === "all" ? "" : normalizeFeedText(nearbyCity || me?.city);
    posts = city ? posts.filter(post => {
      const location = normalizeFeedText(post.location || api.user(post.author)?.city);
      return location === city || location.startsWith(`${city} `);
    }) : posts;
  }
  if (topic === "interests") {
    const selected = new Set(Array.isArray(me?.interests) ? me.interests : []);
    const terms = [...selected]
      .flatMap(id => PROFILE_INTEREST_TERMS[id] || [id])
      .map(normalizeFeedText)
      .filter(Boolean);
    posts = terms.length ? posts.filter(post => {
      const text = ` ${normalizeFeedText([post.caption, post.sound, ...(post.tags || [])].join(" "))} `;
      return terms.some(term => text.includes(` ${term} `));
    }) : [];
  } else if (topic !== "all") {
    const terms = HOME_TOPIC_TERMS[topic] || [];
    posts = posts.filter(post => {
      const text = ` ${normalizeFeedText([post.caption, post.sound, ...(post.tags || [])].join(" "))} `;
      return terms.some(term => text.includes(` ${normalizeFeedText(term)} `));
    });
  }
  return posts;
}

function matchesHomeTopicPost(post, topic, user = api.me()) {
  if (!topic || topic === "all") return true;
  let terms = HOME_TOPIC_TERMS[topic] || [];
  if (topic === "interests") {
    terms = (Array.isArray(user?.interests) ? user.interests : [])
      .flatMap(id => PROFILE_INTEREST_TERMS[id] || [id]);
  }
  if (!terms.length) return false;
  const text = ` ${normalizeFeedText([post?.caption, post?.text, post?.sound, ...(post?.tags || [])].join(" "))} `;
  return terms.some(term => text.includes(` ${normalizeFeedText(term)} `));
}

function nearbyAreas() {
  const counts = new Map();
  api.posts().filter(isFeedHomePost).forEach(post => {
    const rawLocation = postPlaceValue(post);
    const normalized = normalizeFeedText(rawLocation);
    if (!normalized) return;
    const curated = DISCOVERY_AREAS.find(area => {
      const key = normalizeFeedText(area.name);
      return normalized === key || normalized.startsWith(`${key} `);
    });
    const name = curated?.name || String(rawLocation).trim();
    counts.set(name, (counts.get(name) || 0) + 1);
  });
  return [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => {
    const ai = DISCOVERY_AREAS.findIndex(area => area.name === a.name);
    const bi = DISCOVERY_AREAS.findIndex(area => area.name === b.name);
    return (ai < 0 ? 99 : ai) - (bi < 0 ? 99 : bi) || a.name.localeCompare(b.name);
  });
}

function distanceKm(lat1, lon1, lat2, lon2) {
  const radians = degrees => degrees * Math.PI / 180;
  const dLat = radians(lat2 - lat1);
  const dLon = radians(lon2 - lon1);
  const value = Math.sin(dLat / 2) ** 2
    + Math.cos(radians(lat1)) * Math.cos(radians(lat2)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value));
}

function requestNearbyLocation() {
  if (nearbyLocationStatus === "requesting") return;
  if (!navigator.geolocation) {
    nearbyLocationStatus = "unavailable";
    render();
    toast("Location isn’t available. Browse the areas below.");
    return;
  }
  const requestId = ++nearbyLocationRequestId;
  nearbyLocationStatus = "requesting";
  render();
  try {
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      if (requestId !== nearbyLocationRequestId) return;
      const closest = DISCOVERY_AREAS.map(area => ({
        ...area,
        distance: distanceKm(coords.latitude, coords.longitude, area.lat, area.lon)
      })).sort((a, b) => a.distance - b.distance)[0];
      if (closest?.distance <= 100) {
        nearbyCity = closest.name;
        nearbyLocationStatus = "located";
        toast(`Showing posts near ${closest.name}`);
      } else {
        nearbyCity = "all";
        nearbyLocationStatus = "available";
        toast("No nearby area yet. Explore the available areas below.");
      }
      render();
    }, error => {
      if (requestId !== nearbyLocationRequestId) return;
      nearbyCity = "all";
      nearbyLocationStatus = error?.code === 1 ? "denied" : "unavailable";
      render();
      toast("Location off. Browse the available areas below.");
    }, { enableHighAccuracy: false, maximumAge: 300000, timeout: 10000 });
  } catch {
    if (requestId !== nearbyLocationRequestId) return;
    nearbyLocationStatus = "unavailable";
    nearbyCity = "all";
    render();
    toast("Location isn’t available. Browse the areas below.");
  }
}

function isPlacesScreen() {
  return tab === "updates" && settingsView === "home" && homeView === "nearby";
}
function placeKey(place) {
  return place ? `${String(place.id || "")}\u0000${String(place.label || "")}` : "";
}
function activePlaceFeedKey() {
  return selectedPlace
    ? placeKey(selectedPlace)
    : `all\u0000${String(placesFeedQuery || "").trim().toLowerCase()}`;
}
function safePlaceCoordinates(place) {
  const validValue = value => value !== null && value !== undefined &&
    !(typeof value === "string" && !value.trim());
  if (!validValue(place?.lat) || !validValue(place?.lon)) return null;
  const lat = Number(place.lat), lon = Number(place.lon);
  return Number.isFinite(lat) && lat >= -90 && lat <= 90 &&
    Number.isFinite(lon) && lon >= -180 && lon <= 180 ? { lat, lon } : null;
}
function placesForDiscoveryMap() {
  const candidates = [
    ...placesBrowse.places.map(item => item?.place ? { ...item.place, postCount: item.postCount } : item),
    ...placeFeed.posts.map(post => post?.place ? { ...post.place, postCount: 1 } : null),
    ...CURATED_SNAP_HOTSPOTS.map(item => ({ ...item.place, postCount: item.postCount })),
  ];
  const unique = new Map();
  for (const place of candidates) {
    const coordinates = safePlaceCoordinates(place);
    if (!coordinates || !place?.id || !place?.label) continue;
    const id = String(place.id);
    const existing = unique.get(id);
    unique.set(id, {
      ...existing,
      ...place,
      ...coordinates,
      postCount: Math.max(Number(existing?.postCount) || 0, Number(place.postCount) || 0),
    });
  }
  return [...unique.values()];
}
function loadPlacesDiscovery({ force = false } = {}) {
  if (!force && ["loading", "ready"].includes(placesBrowse.status)) return;
  const requestId = ++placesRequestId;
  placesBrowse = { ...placesBrowse, status: "loading", error: "" };
  void requestCloudApi("/api/places/landing").then(result => {
    if (requestId !== placesRequestId) return;
    placesBrowse = {
      ...placesBrowse,
      status: "ready",
      places: Array.isArray(result?.places) ? result.places : [],
      landing: result?.landing || null,
      attribution: result?.attribution || null,
      error: "",
    };
  }).catch(error => {
    if (requestId !== placesRequestId) return;
    placesBrowse = { ...placesBrowse, status: "error", error: error.message || "Places could not be loaded." };
  }).finally(() => {
    if (requestId === placesRequestId && isPlacesScreen()) render();
  });
}
function placeCardPost(post){
  const cached=api.cloudPost(post.id);
  return cached?{...post,...cached,placeRating:cached.placeRating??post.placeRating,
    liked:cached.likes?.includes(api.me()?.id)||false}:post;
}
function placeCardPerson(post){
  const id=typeof post.author==="string"?post.author:post.authorId||post.author?.id;
  const person=api.user(id)||(typeof post.author==="object"?post.author:null);
  return person?{...person,displayName:person.displayName||person.name||person.username}:null;
}
function loadPlaceFeed({ append = false } = {}) {
  const place = selectedPlace;
  const key = activePlaceFeedKey();
  if (append && (placeFeed.status === "loadingMore" || !placeFeed.hasMore)) return;
  const requestId = ++placeFeedRequestId;
  const offset = append ? placeFeed.nextOffset : 0;
  placeFeed = {
    ...placeFeed,
    key,
    status: append ? "loadingMore" : "loading",
    error: "",
    moreError: false,
    ...(append ? {} : { posts: [], nextOffset: 0, hasMore: false }),
  };
  if (isPlacesScreen()) render();
  const query = new URLSearchParams({ offset: String(offset), limit: "18" });
  if (place) query.set("sort", placeProfileTab === "recent" ? "recent" : "top");
  if (place?.id && place?.label) {
    query.set("placeId", place.id);
    query.set("label", place.label);
  } else if (String(placesFeedQuery || "").trim().length >= 2) {
    query.set("q", String(placesFeedQuery).trim());
  }
  void requestCloudApi(`/api/places/feed?${query}`).then(result => {
    if (requestId !== placeFeedRequestId || activePlaceFeedKey() !== key) return;
    const posts = (Array.isArray(result?.posts) ? result.posts : []).map(post => {
      const media = Array.isArray(post.media) ? post.media : [];
      const video = media.some(item => String(item?.contentType || "").startsWith("video/"));
      return {
        ...post,
        caption: post.text || "",
        location: post.place?.label || "",
        created: post.createdAt,
        kind: media.length > 1 ? "carousel" : video ? "video" : media.length ? "photo" : "text",
        media: postMediaReferences({ media }),
        mediaPosters: media.map(item => {
          const poster = item?.thumbnailReference || item?.thumbnailUrl || null;
          return poster && !isDefaultAvatarMediaReference(poster) ? poster : null;
        }),
        author: post.author ? {
          ...post.author,
          avatar: post.author.avatar || "",
        } : null,
      };
    });
    const combined = append
      ? [...placeFeed.posts, ...posts.filter(post => !placeFeed.posts.some(old => old.id === post.id))]
      : posts;
    placeFeed = {
      key,
      status: "ready",
      posts: combined,
      hasMore: result?.hasMore === true,
      nextOffset: Number.isSafeInteger(result?.nextOffset) ? result.nextOffset : offset + posts.length,
      attribution: result?.attribution || placesBrowse.attribution,
      error: "",
      moreError: false,
    };
  }).catch(error => {
    if (requestId !== placeFeedRequestId || activePlaceFeedKey() !== key) return;
    placeFeed = {
      ...placeFeed,
      status: placeFeed.posts.length ? "ready" : "error",
      error: "We couldn’t load posts from this place. Please try again.",
      moreError: append,
    };
  }).finally(() => {
    if (requestId === placeFeedRequestId && isPlacesScreen() && activePlaceFeedKey() === key) render();
  });
}
function openPlacesLanding(query = "") {
  const trimmed = String(query || "").trim().slice(0, 120);
  navigationStack.push(captureNavigationState());
  tab = "updates";
  settingsView = "home";
  homeView = "nearby";
  profileId = null;
  chatId = null;
  viewer = null;
  selectedPlace = null;
  placeReturnTo = "places";
  placesMapVisible = true;
  if (trimmed) {
    placesFeedQuery = trimmed;
    placesSearch = { ...placesSearch, query: trimmed };
  }
  placeFeedRequestId++;
  render();
  if (placesBrowse.status === "idle") loadPlacesDiscovery();
  loadPlaceFeed();
}
function openSearchPlaces(query = "") {
  openPlacesLanding(query);
}
function openUnifiedPlacesFor(initialPlace = null, initialQuery = "") {
  if (tab !== "stories" && tab !== "story-page") return;
  const me = api.me();
  const followingIds = new Set(Array.isArray(me?.following) ? me.following.map(String) : []);
  const allPosts = [
    ...(Array.isArray(api.cloudPosts?.()) ? api.cloudPosts() : []),
    ...(Array.isArray(api.db?.()?.posts) ? api.db().posts : []),
  ];
  const friendsList = (Array.isArray(api.db?.()?.users) ? api.db().users : [])
    .filter(u => u && u.id !== me?.id && followingIds.has(String(u.id)));
  const beforeIds = new Set(api.stories().map(s => String(s.id)));

  openStoryMapOverlay({
    stories: api.stories(),
    posts: allPosts,
    friends: friendsList,
    userById: id => api.user(id),
    me,
    initialPlace,
    initialQuery,
    onOpenStory: (uid, sid) => openStory(uid, sid, { source: "home" }),
    onOpenPost: pid => {
      const post = api.post(pid) || api.cloudPost(pid);
      if (post) {
        viewer = { id: pid, from: "home" };
        render();
      }
    },
    onOpenProfile: uid => navigateToProfile(uid),
    onFindFriends: () => {
      openFindFriendsScreen({
        api,
        me: api.me(),
        esc,
        mediaSource: profileMediaSource,
        dismissedSet: dismissedSuggestedAccounts,
        onFollow: id => follow(id, { rerender: false }),
        onProfile: id => navigateToProfile(id),
        onOpenPost: (postId, userId) => {
          const post = api.post(postId);
          if (post) {
            viewer = { id: postId, from: "profile", userId };
            render();
          } else if (userId) navigateToProfile(userId);
        },
        onScanProfile: username => openProfileUsername(username),
        shareExternally,
        toast,
        onClose: () => render(),
      });
    },
    onManageCloseFriends: () => {
      navigationStack.push(captureNavigationState());
      settingsViewStack.length = 0;
      tab = "settings";
      settingsView = "close-friends";
      profileId = null;
      chatId = null;
      viewer = null;
      render();
    },
    onPickPlaceForStory: onPicked => openPlacePicker({
      eyebrow: "TAG STORY LOCATION",
      heading: "Pin your Story worldwide",
      confirmLabel: "Post Story here",
      onSelect: onPicked,
      toast,
    }),
    onCreateStoryAtPlace: place => {
      const preIds = new Set([...beforeIds, ...api.stories().map(s => String(s.id))]);
      void openStoryPageCamera({
        onPosted: postedStory => {
          if (place) {
            const meId = String(api.me()?.id || "");
            const newest = postedStory?.id ? postedStory
              : api.stories().find(s => !preIds.has(String(s.id)))
                || api.stories().find(s => String(s.authorId || s.userId || "") === meId);
            if (newest?.id) saveStoryPlaceLocation(newest.id, place);
            toast(`Story pinned to ${place.label} on Places Map`);
          }
        },
      });
    },
    toast,
  });
}

function selectPlace(place) {
  if (!place?.id || !place?.label) return;
  const normalized = {
    id: String(place.id),
    label: String(place.label),
    source: place.source === "osm" ? "osm" : "custom",
    ...(place.category ? { category: String(place.category) } : {}),
    ...(place.city ? { city: String(place.city) } : {}),
    ...(place.kind ? { kind: String(place.kind) } : {}),
    ...(place.address ? { address: String(place.address) } : {}),
    ...(safePlaceCoordinates(place) || {}),
  };
  if (!isPlacesScreen()) navigationStack.push(captureNavigationState());
  placeReturnTo = isPlacesScreen() ? "places" : "home";
  tab = "updates";
  settingsView = "home";
  homeView = "nearby";
  profileId = null;
  chatId = null;
  viewer = null;
  selectedPlace = normalized;
  placeProfileTab = "top";
  placesMapVisible = true;
  placeFeedRequestId++;
  render();
  loadPlaceFeed();
  void loadPlaceProfile();
}
async function loadPlaceProfile({ more = "" } = {}) {
  if (!selectedPlace) return;
  if (more && placeProfile.status === "loading") return;
  const place = { ...selectedPlace }, key = placeKey(place), owner = api.me()?.id;
  const requestId = ++placeProfileRequestId;
  const prior = placeProfile.key === key && placeProfile.owner === owner ? placeProfile.data : null;
  placeProfile = { key, owner, status: "loading", data: prior, error: "" };
  const params = new URLSearchParams({ placeId: place.id, label: place.label });
  if (more === "people") params.set("peopleOffset", String(prior?.peopleNextOffset || 0));
  if (more === "tips") params.set("reviewsOffset", String(prior?.reviewsNextOffset || 0));
  try {
    const data = await requestCloudApi(`/api/places/profile?${params}`);
    if (requestId !== placeProfileRequestId || key !== placeKey(selectedPlace) || owner !== api.me()?.id) return;
    if (more === "people" && prior) {
      data.people = [...prior.people, ...data.people.filter(p => !prior.people.some(old => old.id === p.id))];
      data.reviews = prior.reviews; data.reviewsHasMore = prior.reviewsHasMore; data.reviewsNextOffset = prior.reviewsNextOffset;
    } else if (more === "tips" && prior) {
      data.reviews = [...prior.reviews, ...data.reviews.filter(r => !prior.reviews.some(old => old.id === r.id))];
      data.people = prior.people; data.peopleHasMore = prior.peopleHasMore; data.peopleNextOffset = prior.peopleNextOffset;
    }
    selectedPlace = { ...selectedPlace, category: data.place.category, address: data.place.address,
      ...(safePlaceCoordinates(data.place) || {}) };
    placeProfile = { key, owner, status: "ready", data, error: "" };
  } catch (error) {
    if (requestId !== placeProfileRequestId || key !== placeKey(selectedPlace) || owner !== api.me()?.id) return;
    console.warn("Place profile unavailable", error);
    placeProfile = { key, owner, status: "error", data: prior, error: "We couldn’t load this place right now. Please try again." };
  }
  if (requestId === placeProfileRequestId && isPlacesScreen()) render();
}
function disposePlaceDetailMap() {
  placeDetailMapGeneration++;
  clearTimeout(placeDetailMapLoadTimer);
  placeDetailMapLoadTimer = null;
  placeDetailMapAbortController?.abort(new Error("The place map was closed."));
  placeDetailMapAbortController = null;
  placeDetailMapController?.destroy();
  placeDetailMapController = null;
  placeDetailMapHost = null;
  placeDetailMapKind = "";
  placeDetailMapSignature = "";
  placeDetailMapInput = { places: [], selectedId: "", signature: "" };
}

function placeMapInputSignature(places, selectedId) {
  return JSON.stringify([
    selectedId,
    places.map(item => {
      const place = item?.place || item;
      return [
        place?.id || "", place?.label || "", place?.lat ?? null, place?.lon ?? null,
        place?.category || "", place?.address || "",
        item?.postCount ?? place?.postCount ?? 0,
      ];
    }),
  ]);
}

function updatePlaceDetailMapInput(places, selectedId) {
  const signature = placeMapInputSignature(places, selectedId);
  const changed = signature !== placeDetailMapSignature;
  placeDetailMapSignature = signature;
  placeDetailMapInput = { places, selectedId, signature };
  if (changed) placeDetailMapController?.update(places, selectedId);
  return changed;
}

function showPlaceMapRetry(host, message) {
  const status = host?.parentElement?.querySelector("[data-place-map-status]");
  if (!status) return;
  status.hidden = false;
  status.replaceChildren(document.createTextNode(`${message} `));
  const retry = document.createElement("button");
  retry.type = "button";
  retry.className = "places-map-retry";
  retry.textContent = "Retry";
  retry.addEventListener("click", () => {
    const retryHost = placeDetailMapHost;
    if (!retryHost?.isConnected) return;
    disposePlaceDetailMap();
    const nextStatus = retryHost.parentElement?.querySelector("[data-place-map-status]");
    if (nextStatus) {
      nextStatus.hidden = false;
      nextStatus.textContent = "Loading map…";
    }
    mountPlaceDetailMap(retryHost);
  });
  status.append(retry);
}

function mountPlaceDetailMap(host) {
  if (!host) {
    disposePlaceDetailMap();
    return;
  }
  const isDiscoveryMap = host.hasAttribute("data-place-discovery-map");
  const isSearchPlaceMap = host.hasAttribute("data-search-place-map");
  const kind = isSearchPlaceMap ? "search" : isDiscoveryMap ? "discovery" : "detail";
  const place = selectedPlace ? { ...selectedPlace } : null;
  const places = (isDiscoveryMap
    ? (isSearchPlaceMap ? discoveryPlaces.places.filter(item => Number(item?.postCount) > 0)
      .map(item => item?.place ? { ...item.place, postCount: item.postCount } : item) : placesForDiscoveryMap())
    : place ? [place] : []).filter(item => safePlaceCoordinates(item));
  const selectedId = isDiscoveryMap ? "" : place?.id || "";
  if (!places.length && !isSearchPlaceMap && !isDiscoveryMap) {
    disposePlaceDetailMap();
    return;
  }

  if (host === placeDetailMapHost) {
    updatePlaceDetailMapInput(places, selectedId);
    return;
  }

  // Search and Places rerender their view when each request completes. Keep the
  // existing MapLibre canvas instead of destroying and redownloading its style.
  if (placeDetailMapHost && placeDetailMapKind === kind &&
      !placeDetailMapHost.isConnected && host.isConnected) {
    const retainedHost = placeDetailMapHost;
    host.replaceWith(retainedHost);
    placeDetailMapHost = retainedHost;
    updatePlaceDetailMapInput(places, selectedId);
    retainedHost.parentElement?.querySelector("[data-place-map-status]")?.setAttribute("hidden", "");
    requestAnimationFrame(() => placeDetailMapController?.resize());
    return;
  }

  disposePlaceDetailMap();
  placeDetailMapHost = host;
  placeDetailMapKind = kind;
  const mountSignature = placeMapInputSignature(places, selectedId);
  updatePlaceDetailMapInput(places, selectedId);
  const generation = placeDetailMapGeneration;
  const abortController = new AbortController();
  placeDetailMapAbortController = abortController;
  placeDetailMapLoadTimer = setTimeout(() => {
    abortController.abort(new Error("The map is taking too long to load."));
  }, 12_000);
  const status = host.parentElement?.querySelector("[data-place-map-status]");
  if (status) {
    status.hidden = false;
    status.textContent = "Loading map…";
  }

  const mount = async () => {
    try {
      const { mountPlacesMap } = await import("./places-map.js");
      if (generation !== placeDetailMapGeneration || !host.isConnected || abortController.signal.aborted) return;
      const controller = await mountPlacesMap(host, {
        places,
        selectedId,
        onSelect: isDiscoveryMap ? place => selectPlace(place) : undefined,
        onBasemapError: () => showPlaceMapRetry(host, "Some map details didn’t load."),
        signal: abortController.signal,
      });
      if (generation !== placeDetailMapGeneration || !host.isConnected) {
        controller.destroy();
        return;
      }
      clearTimeout(placeDetailMapLoadTimer);
      placeDetailMapLoadTimer = null;
      placeDetailMapAbortController = null;
      placeDetailMapController = controller;
      if (placeDetailMapInput.signature !== mountSignature) {
        controller.update(placeDetailMapInput.places, placeDetailMapInput.selectedId);
      }
      const status = host.parentElement?.querySelector("[data-place-map-status]");
      if (status) status.hidden = true;
    } catch (error) {
      if (generation === placeDetailMapGeneration) {
        clearTimeout(placeDetailMapLoadTimer);
        placeDetailMapLoadTimer = null;
        placeDetailMapAbortController = null;
      }
      if (generation !== placeDetailMapGeneration || !host.isConnected) return;
      console.warn("Places map failed to load", error);
      showPlaceMapRetry(host, "The map didn’t load.");
    }
  };
  // The caller passes this host only after the user reveals the optional map.
  // Mount now instead of waiting on a second observer inside a transformed sheet.
  void mount();
}
let placesLocationCoordinates=null;
function usePlacesLocation() {
  if (nearbyLocationStatus === "requesting") return;
  if (!navigator.geolocation) {
    nearbyLocationStatus = "unavailable";
    placesBrowse = { ...placesBrowse, locationLabel: "Location services unavailable." };
    render();
    return;
  }
  const requestId = ++nearbyLocationRequestId;
  nearbyLocationStatus = "requesting";
  placesBrowse = { ...placesBrowse, locationLabel: "Finding shared places nearby…" };
  render();
  navigator.geolocation.getCurrentPosition(async ({ coords }) => {
    if (requestId !== nearbyLocationRequestId) return;
    placesLocationCoordinates={lat:coords.latitude,lon:coords.longitude};
    try{
      const result=await requestCloudApi(`/api/places/landing?${new URLSearchParams(placesLocationCoordinates)}`);
      if(requestId!==nearbyLocationRequestId)return;
      placesBrowse={...placesBrowse,landing:result.landing,places:result.places||[],locationLabel:"you"};
      if(!discoveryPlaceQuery.trim())discoveryPlaces={...discoveryPlaces,landing:result.landing,places:result.places||[],status:"success",fetchedAt:Date.now()};
      nearbyLocationStatus="located";
    }catch{
      nearbyLocationStatus="unavailable";
      placesBrowse={...placesBrowse,locationLabel:"Nearby places couldn’t be loaded. You can still browse other places."};
    }
    render();
  }, error => {
    if (requestId !== nearbyLocationRequestId) return;
    nearbyLocationStatus = error?.code === 1 ? "denied" : "unavailable";
    placesBrowse = { ...placesBrowse, locationLabel: "Location is off. You can still browse shared places." };
    render();
  }, { enableHighAccuracy: false, maximumAge: 300000, timeout: 10000 });
}
const placeCardActionKey=Symbol.for("oldtime.placeCardActions");
if(document[placeCardActionKey])document.removeEventListener("click",document[placeCardActionKey],true);
document[placeCardActionKey]=async event=>{
  const mapHandle=event.target.closest?.("[data-place-map-handle]");
  if(mapHandle){
    event.preventDefault();event.stopPropagation();
    if(Date.now()<=placeMapClickSuppressionUntil){placeMapClickSuppressionUntil=0;return}
    placesMapVisible=!placesMapVisible;
    render();
    return;
  }
  const button=event.target.closest?.("[data-places-nearby],[data-place-post-like],[data-place-post-comment],[data-place-post-share]");
  if(!button)return;
  event.preventDefault();event.stopPropagation();
  if(button.hasAttribute("data-places-nearby")){usePlacesLocation();return}
  const id=button.dataset.placePostLike||button.dataset.placePostComment||button.dataset.placePostShare;
  if(!id||button.disabled)return;
  button.disabled=true;
  try{
    if(!api.cloudPost(id)&&api.authMode()==="cloud")await api.loadCloudPost(id);
    if(button.hasAttribute("data-place-post-like")){
      await like(id,null,false);
      const post=api.cloudPost(id);
      if(post)placeFeed={...placeFeed,posts:placeFeed.posts.map(old=>old.id===id?{...old,...post,liked:post.likes.includes(api.me().id)}:old)};
      if(post)discoveryPlaceFeed={...discoveryPlaceFeed,posts:discoveryPlaceFeed.posts.map(old=>old.id===id?{...old,...post,liked:post.likes.includes(api.me().id)}:old)};
      render();
    }else if(button.hasAttribute("data-place-post-comment"))comments(id);
    else await sharePostExternally(id);
  }catch{toast("We couldn’t open that right now. Please try again.")}
  finally{if(button.isConnected)button.disabled=false}
};
document.addEventListener("click",document[placeCardActionKey],true);
async function searchPlaces(query) {
  const normalized = String(query || "").trim();
  placesFeedQuery = normalized;
  loadPlaceFeed();
  if (normalized.length < 2) {
    placesSearch = { query: normalized, status: "idle", results: [], error: "" };
    render();
    return;
  }
  const requestId = ++placesSearchRequestId;
  placesSearch = { query: normalized, status: "loading", results: [], error: "" };
  render();
  try {
    const [tagged, mapped] = await Promise.allSettled([
      requestCloudApi(`/api/places/discovery?q=${encodeURIComponent(normalized)}`),
      mappedPlaceSuggestions(normalized, requestCloudApi).then(places=>({places})),
    ]);
    if (requestId !== placesSearchRequestId || !isPlacesScreen()) return;
    if (tagged.status === "rejected" && mapped.status === "rejected") throw mapped.reason;
    const result = tagged.status === "fulfilled" ? tagged.value : mapped.value;
    const taggedResults = Array.isArray(result?.places) ? result.places.map(item => ({ ...item.place, ...item })) : [];
    const mapResults = mapped.status === "fulfilled" && Array.isArray(mapped.value?.places) ? mapped.value.places : [];
    const results = [...taggedResults, ...mapResults.filter(item => !taggedResults.some(old => old.id === item.id))];
    placesSearch = {
      query: normalized,
      status: "ready",
      results: results.map(item => ({ ...item.place, ...item })),
      error: mapped.status === "rejected" ? "Map search is temporarily unavailable. Showing matching tagged places." : "",
    };
    placesBrowse = { ...placesBrowse, attribution: result?.attribution || placesBrowse.attribution };
  } catch (error) {
    if (requestId !== placesSearchRequestId) return;
    placesSearch = { query: normalized, status: "error", results: [], error: error.message || "Place search is unavailable." };
  }
  if (isPlacesScreen()) render();
}
function bindPlacesActions() {
  const root = app;
  if (!root) return;
  if (!root.dataset.placeExploreBound) {
    root.dataset.placeExploreBound = "true";
    root.addEventListener("click", event => {
      const button = event.target.closest?.(".clip [data-place-explore]");
      if (!button || !root.contains(button)) return;
      event.preventDefault();
      event.stopPropagation();
      selectPlace({
        id: button.dataset.placeId || `custom:${cityMatchKey(button.dataset.placeExplore)}`,
        label: button.dataset.placeExplore,
        source: button.dataset.placeSource,
        category: button.dataset.placeCategory,
        address: button.dataset.placeAddress,
        lat: button.dataset.placeLat,
        lon: button.dataset.placeLon,
      });
    }, true);
  }
  root.querySelectorAll('[data-action="select-place"]').forEach(button => {
    button.addEventListener("click", event => {
      event.preventDefault();
      event.stopPropagation();
      const place = {
        id: button.dataset.placeId,
        label: button.dataset.placeLabel,
        source: button.dataset.placeSource,
        category: button.dataset.placeCategory,
        address: button.dataset.placeAddress,
        lat: button.dataset.placeLat,
        lon: button.dataset.placeLon,
      };
      selectPlace(place);
    });
  });
  const search = root.querySelector('[data-action="search"]');
  if (search) {
    const runSearch = () => {
      const query = search.value.trim();
      if (placesSearch.status === "loading" && query === placesSearch.query) return;
      void searchPlaces(query);
    };
    search.addEventListener("search", runSearch);
    search.addEventListener("input", () => {
      clearTimeout(placesSearchTimer);
      placesSearchTimer=setTimeout(()=> {
        if(search.isConnected && search.value.trim().length>=3)runSearch();
      },500);
    });
    search.addEventListener("keydown", event => {
      if (event.key !== "Enter") return;
      event.preventDefault();
      runSearch();
    });
  }
  root.querySelector("[data-places-search-form]")?.addEventListener("submit", event => {
    event.preventDefault();
    const search = root.querySelector('[data-action="search"]');
    if (search) void searchPlaces(search.value);
  });
  root.querySelectorAll("[data-place-map-handle]").forEach(handle => {
    let startY = null;
    handle.addEventListener("pointerdown", event => {
      if (event.isPrimary === false) return;
      startY = event.clientY;
      try { handle.setPointerCapture(event.pointerId); } catch {}
    });
    handle.addEventListener("pointerup", event => {
      if (startY === null) return;
      const deltaY = event.clientY - startY;
      startY = null;
      if (Math.abs(deltaY) < 42) return;
      event.preventDefault();
      event.stopPropagation();
      placeMapClickSuppressionUntil = Date.now() + 500;
      const visible = deltaY > 0;
      if (placesMapVisible !== visible) {
        placesMapVisible = visible;
        render();
      }
    });
    handle.addEventListener("pointercancel", () => { startY = null; });
  });
  root.querySelector('[data-action="retry-place-feed"]')?.addEventListener("click", () => loadPlaceFeed({ append: placeFeed.moreError }));
  root.querySelector('[data-action="load-more"]')?.addEventListener("click", () => loadPlaceFeed({ append: true }));
  root.querySelector('[data-action="back-to-places"]')?.addEventListener("click", () => {
    selectedPlace = null;
    placesMapVisible = true;
    placeFeedRequestId++;
    placeFeed = {
      key: "", status: "idle", posts: [], hasMore: false, nextOffset: 0,
      attribution: placeFeed.attribution || placesBrowse.attribution, error: "", moreError: false,
    };
    disposePlaceDetailMap();
    render();
  });
  root.querySelectorAll("[data-snap-cat]").forEach(btn => btn.addEventListener("click", () => {
    const nextCat = btn.dataset.snapCat || "popular";
    if (nextCat === snapPlaceCategory) return;
    snapPlaceCategory = nextCat;
    render();
  }));
  root.querySelector("[data-snap-saved-toggle]")?.addEventListener("click", () => {
    snapPlaceCategory = snapPlaceCategory === "saved" ? "popular" : "saved";
    render();
  });
  root.querySelector("[data-snap-drawer-toggle]")?.addEventListener("click", () => {
    snapDrawerState = snapDrawerState === "half" ? "full" : snapDrawerState === "full" ? "peek" : "half";
    const drawer = root.querySelector("[data-snap-drawer]");
    if (drawer) {
      drawer.classList.toggle("is-full", snapDrawerState === "full");
      drawer.classList.toggle("is-peek", snapDrawerState === "peek");
    }
    requestAnimationFrame(() => placeDetailMapController?.resize());
  });
  root.querySelector('[data-action="back-to-home"]')?.addEventListener("click", () => {
    selectedPlace = null;
    homeView = "following";
    homeTopic = "all";
    tab = "updates";
    settingsView = "home";
    profileId = null;
    placeFeedRequestId++;
    disposePlaceDetailMap();
    render();
  });
  root.querySelectorAll("[data-place-profile]").forEach(button => button.addEventListener("click", () => {
    if (button.dataset.placeProfile) navigateToProfile(button.dataset.placeProfile);
  }));
  root.querySelectorAll("[data-place-tab]").forEach(button => button.addEventListener("click", () => {
    const next = button.dataset.placeTab;
    if (!["top", "recent", "people", "tips"].includes(next) || next === placeProfileTab) return;
    placeProfileTab = next;
    if (next === "top" || next === "recent") loadPlaceFeed();
    else render();
  }));
  root.querySelector("[data-place-save]")?.addEventListener("click",async event=>{
    const button=event.currentTarget,profile=placeProfile.data,owner=api.me()?.id;
    const placeObj=profile?.place||selectedPlace;
    if(!placeObj||button.disabled)return;
    button.disabled=true;
    const wasSaved = profile ? Boolean(profile.saved) : snapSavedPlaceIds.has(String(placeObj.id || ""));
    try{
      let nextSaved = !wasSaved;
      if (profile && api.authMode() === "cloud") {
        const result=await requestCloudApi("/api/places/saved",{method:wasSaved?"DELETE":"PUT",body:{place:profile.place}});
        if(api.me()?.id!==owner||placeProfile.data!==profile)return;
        nextSaved = result.saved===true;
        profile.saved = nextSaved;
      } else if (profile) {
        profile.saved = nextSaved;
      }
      if (nextSaved) snapSavedPlaceIds.add(String(placeObj.id || ""));
      else snapSavedPlaceIds.delete(String(placeObj.id || ""));
      button.setAttribute("aria-pressed",String(nextSaved));
      button.classList.toggle("is-saved", nextSaved);
      const labelSpan = button.querySelector("span");
      if (labelSpan) labelSpan.textContent = nextSaved ? "Favorited" : "Favorite";
      else button.textContent = nextSaved ? "Favorited" : "Favorite";
      toast(nextSaved ? "Added to Favorites" : "Removed from Favorites");
    }catch(error){console.warn("Save place failed",error);toast("We couldn’t save this change. Please try again.");}
    finally{if(button.isConnected)button.disabled=false;}
  });
  root.querySelector("[data-place-directions]")?.addEventListener("click",event=>{
    const point=safePlaceCoordinates(selectedPlace);if(!point)return;
    event.preventDefault();
    const destination=`${point.lat},${point.lon}`;
    const url=/iPad|iPhone|iPod/.test(navigator.userAgent)
      ?`https://maps.apple.com/?daddr=${destination}`
      :`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`;
    window.open(url,"_blank","noopener,noreferrer");
  });
  root.querySelectorAll("[data-place-call]").forEach(btn => btn.addEventListener("click", () => {
    toast(`Call info for ${btn.dataset.placeLabel || "this place"} is not listed yet.`);
  }));
  root.querySelectorAll("[data-place-map-expand]").forEach(btn => btn.addEventListener("click", () => {
    const placeObj = placeProfile.data?.place || selectedPlace;
    if (!placeObj) return;
    void openPlaceMapModal(placeObj, { eyebrow: "PLACE MAP" });
  }));
  root.querySelectorAll("[data-place-share]").forEach(btn => btn.addEventListener("click",async()=>{
    const place=selectedPlace;if(!place)return;
    const url=placePublicLink(place);
    try{
      if(navigator.share)await navigator.share({title:place.label,text:`${place.label} on Oldtime`,url:url.href});
      else{await navigator.clipboard.writeText(url.href);toast("Place link copied");}
    }catch(error){if(error.name!=="AbortError")toast("We couldn’t share this place. Please try again.");}
  }));
  const submitRichPlaceReview = async ({ rating, tip, tags }) => {
    if (!selectedPlace) return;
    if (api.authMode() === "cloud" && placeProfile.data?.canRate) {
      try {
        await requestCloudApi("/api/places/reviews", {
          method: "PUT",
          body: { placeId: selectedPlace.id, rating, tip, tags },
        });
        await loadPlaceProfile();
      } catch {}
    }
    render();
  };
  root.querySelector("[data-place-view-all-reviews]")?.addEventListener("click", () => {
    if (!selectedPlace) return;
    openAllReviewsOverlay({
      place: placeProfile.data?.place || selectedPlace,
      reviews: [...(placeProfile.data?.reviews || []), ...curatedPlaceReviewsFor(selectedPlace.id)],
      currentUser: api.me(),
      toast,
      onReviewsChanged: () => render(),
      onSubmitReview: submitRichPlaceReview,
    });
  });
  root.querySelector("[data-place-write-review]")?.addEventListener("click", () => {
    if (!selectedPlace) return;
    openWriteReviewModal({
      place: placeProfile.data?.place || selectedPlace,
      currentUser: api.me(),
      toast,
      onSubmitReview: submitRichPlaceReview,
    });
  });
  root.querySelectorAll("[data-review-helpful]").forEach(btn => btn.addEventListener("click", () => {
    toggleReviewHelpful(btn.dataset.reviewHelpful);
    render();
  }));
  root.querySelector("[data-place-profile-retry]")?.addEventListener("click", () => void loadPlaceProfile());
  root.querySelector("[data-place-people-more]")?.addEventListener("click", () => void loadPlaceProfile({ more: "people" }));
  root.querySelector("[data-place-tips-more]")?.addEventListener("click", () => void loadPlaceProfile({ more: "tips" }));
  root.querySelector("[data-place-post]")?.addEventListener("click", () => {
    if (!selectedPlace) return;
    const place = { ...selectedPlace };
    openUniversalCreation({ destination: "post", initialProject: { place }, location: place.label });
  });
  root.querySelector("[data-place-review-form]")?.addEventListener("input", event => {
    const fields = new FormData(event.currentTarget);
    placeReviewDraft = { placeId: selectedPlace?.id, owner: api.me()?.id,
      rating: Number(fields.get("rating")), tip: String(fields.get("tip") || ""), tags: fields.getAll("tags") };
  });
  root.querySelector("[data-place-review-form]")?.addEventListener("submit", async event => {
    event.preventDefault();
    if (placeReviewSaving || !selectedPlace || !placeProfile.data?.canRate) return;
    const form = event.currentTarget, fields = new FormData(form);
    const id = selectedPlace.id, owner = api.me()?.id;
    const submit = form.querySelector('[type="submit"]');
    placeReviewSaving = true;
    if (submit) { submit.disabled = true; submit.textContent = "Saving…"; }
    try {
      await requestCloudApi("/api/places/reviews", {
        method: "PUT", body: { placeId: id, rating: Number(fields.get("rating")),
          tip: String(fields.get("tip") || ""), tags: fields.getAll("tags") },
      });
      if (owner !== api.me()?.id) return;
      placeReviewDraft = null;
      placeReviewSaving = false;
      toast("Your review is saved");
      if (selectedPlace?.id === id) {
        await loadPlaceProfile();
        const data = placeProfile.data;
        if (data) {
          const rating = { averageRating: data.averageRating, ratingCount: data.ratingCount };
          api.updateCloudPlaceRating(id, rating);
          placeFeed.posts.forEach(post => { if (post.place?.id === id) post.placeRating = rating; });
          render();
          app.querySelectorAll(`[data-place-rating-id]`).forEach(node => {
            if (node.dataset.placeRatingId === id) node.textContent = `★ ${Number(data.averageRating).toFixed(1)} · ${data.ratingCount}`;
          });
        }
      }
    } catch (error) { if (owner === api.me()?.id) toast(error.message || "Your review could not be saved."); }
    finally {
      placeReviewSaving = false;
      if (submit?.isConnected) { submit.disabled = false; submit.textContent = "Save review"; }
    }
  });
  root.querySelectorAll("[data-place-review-report]").forEach(button => button.addEventListener("click", async () => {
    const reason = await requestReportReason();
    if (!reason) return;
    button.disabled = true;
    try {
      await requestCloudApi(`/api/places/reviews/${encodeURIComponent(button.dataset.placeReviewReport)}/report`, {
        method: "POST", body: { reason: reason.slice(0, 500) },
      });
      button.textContent = "Reported";
      toast("Report received");
    } catch (error) { button.disabled = false; toast(error.message || "Your report could not be sent."); }
  }));
  root.querySelectorAll('[data-action="open-post"]').forEach(button => button.addEventListener("click", async event => {
    event.preventDefault();
    event.stopPropagation();
    const postId = button.dataset.postId;
    if (!postId) return;
    try {
      if (!api.post(postId)) await api.loadCloudPost(postId);
      openPostViewer(postId, "", { source: "places" });
    } catch (error) {
      toast(error.message || "That post could not be opened.");
    }
  }));
  bindInlineTranslations(root, { esc, toast });
  mountPlaceDetailMap(
    root.querySelector("[data-place-detail-map], [data-place-discovery-map]"),
  );
}

function homeEmptyMessage(me) {
  const topic = HOME_TOPICS.find(item => item.id === homeTopic)?.label;
  if (homeView === "nearby" && nearbyCity !== "all") return `No photos or videos near ${nearbyCity || me.city} yet. Try another area.`;
  if (homeTopic === "interests" && !me.interests?.length) return "Choose interests to find posts about the things you care about.";
  if (homeTopic !== "all") {
    const scope = homeView === "nearby" ? `near ${nearbyCity === "all" ? "these areas" : nearbyCity}` : homeView === "following" ? "from people you follow" : "in Explore";
    return `No ${topic?.toLowerCase() || "topic"} posts ${scope} yet. Try another topic.`;
  }
  if (homeView === "nearby") return "No nearby photos or videos yet. Choose another area or explore everything.";
  if (homeView === "following") return "Photos and videos from people you follow will appear here.";
  return "No photos or videos to show yet.";
}

function copyText(text) {
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.setAttribute("readonly", "");
  ta.style.position = "fixed";
  ta.style.left = "-9999px";
  document.body.appendChild(ta);
  ta.select();
  let copied = false;
  try { copied = document.execCommand("copy"); } catch { copied = false; }
  ta.remove();
  return copied;
}
async function copyShareLink(url) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(url);
      return true;
    }
  } catch {}
  return copyText(url);
}
async function shareExternally({ title, text, url }) {
  if (typeof navigator.share === "function") {
    try {
      await navigator.share({ title, text, url });
      return "shared";
    } catch (error) {
      if (error?.name === "AbortError") return "cancelled";
    }
  }
  return await copyShareLink(url) ? "copied" : "failed";
}
function toast(msg) {
  const t = $(".toast"); if (!t) return;
  t.textContent = publicNotice(msg); t.style.display = "block";
  clearTimeout(toast._t); toast._t = setTimeout(() => t.style.display = "none", 1600);
}
function screenScrollContext(inner) {
  const rootMarkup = inner.match(/^\s*<[a-z][\w:-]*\b[^>]*>/i)?.[0] || "";
  const screenClass = rootMarkup.match(/\bclass="([^"]*)"/i)?.[1] || "screen";
  const declaredContext = rootMarkup.match(/\bdata-scroll-context="([^"]+)"/i)?.[1] || "";
  const routeMarkers = [...rootMarkup.matchAll(/\b(data-(?:ap-view|ct-view|chat-view|places-view))="([^"]*)"/gi)]
    .map(([, name, value]) => `${name}:${value}`)
    .join("|");
  const accountContext = api.me()?.id || "guest";
  const routeContext = viewer
    ? `post:${viewer}:${viewerSource || "direct"}`
    : tab === "updates" && profileId
      ? `profile:${profileId}:${profileMode}`
      : tab === "updates"
        ? `home:${homeView}:${homeTopic}:${selectedPlace?.id || "browse"}`
        : tab === "communities"
          ? `community:${communityView}`
          : tab === "chat"
            ? `chat:${chatId || "inbox"}`
            : tab === "search"
              ? `search:${searchSection}:${discoveryTopic}`
              : tab === "notes"
                ? "notifications"
                : tab === "settings"
                  ? `settings:${settingsView}`
                  : `${tab}:${profileId || ""}:${chatId || ""}:${settingsView || ""}`;
  return `${accountContext}:${routeContext}|${screenClass}|${routeMarkers}|${declaredContext}`;
}
function inboxUnreadCount(me) {
  return unreadInboxCount(api.db().convos, me);
}
function cacheScreenScroll(context, snapshot) {
  if (!context) return;
  screenScrollCache.delete(context);
  screenScrollCache.set(context, snapshot || []);
  while (screenScrollCache.size > 48) {
    screenScrollCache.delete(screenScrollCache.keys().next().value);
  }
}
function shell(inner, mode, { hideNav = false } = {}) {
  hideNav = hideNav || (tab === "chat" && Boolean(chatId));
  if (!hideNav && tab === "updates" && !profileId && !viewer) {
    inner = inner.replace(/(<(?:header|div)\b[^>]*\bclass="[^"]*\bhome-primary-row\b[^"]*"[^>]*>)/,
      opening => opening + `<button type="button" class="app-search-shortcut" data-tab="search" aria-label="Search" data-testid="button-header-search">${ic.search}</button>`);
  }
  if (!hideNav && tab === "communities") {
    const owner = api.me();
    const ownerAvatar = profileNavigationAvatarMarkup(owner);
    inner = inner.replace(/(<(?:header|div)\b[^>]*\bclass="[^"]*\b(?:home-primary-row|community-header)\b[^"]*"[^>]*>)/,
      opening => opening + `<button type="button" class="app-profile-shortcut" data-tab="profile" aria-label="Your profile" data-testid="button-header-profile"><span class="nav-profile-frame">${ownerAvatar}</span></button>`);
  }
  if (document.querySelector(".emoji-overlay")) {
    deferredEmojiRender = true;
    return;
  }
  const communitiesScreen = inner.includes("community-screen");
  const storiesLibraryScreen = inner.includes("stories-library-screen");
  const profileScreen = inner.includes("profile-screen");
  const homeScreen = inner.includes("home-screen");
  const homeReferenceFeed = homeScreen && inner.includes('data-home-reference-feed="true"');
  const mediaFeedScreen = ((homeScreen && /\bclass="[^"]*\bclip\b/.test(inner)) && !homeReferenceFeed) ||
    (!homeScreen && inner.includes('<div class="feed">'));
  const light = mode === "light" || (homeScreen && (!mediaFeedScreen || homeReferenceFeed));
  const blastWorkspace = inner.includes('class="blast-x-workspace"');
  const darkSurface = mediaFeedScreen || homeReferenceFeed || (profileScreen && mode !== "light") || inner.includes("sh-screen") || inner.includes("post-viewer-media") || inner.includes("post-viewer-place");
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", darkSurface ? "#0e0f12" : "#ffffff");
  const stableContext = tab === "chat" ? `chat:${api.cloudAccountId()}:${chatId || "inbox"}`
    : tab === "updates" && !profileId && !viewer ? `home:${api.cloudAccountId()}:${homeView}` : "";
  if (stableContext && reconcileActiveScreen(app.querySelector(".screen.on"), inner, stableContext)) {
    closeChatTimers();
    feedObserver?.disconnect();
    const profileShortcut = app.querySelector(".app-profile-shortcut");
    if (profileShortcut) profileShortcut.onclick = () => navigateMainSection("profile");
    const homeSearchShortcut = app.querySelector(".app-search-shortcut");
    if (homeSearchShortcut) homeSearchShortcut.onclick = () => navigateMainSection("search");
    const homeProfileShortcut = app.querySelector(".home-profile-shortcut");
    if (homeProfileShortcut) homeProfileShortcut.onclick = () => navigateMainSection("profile");
    const homeCreateButton = app.querySelector("#create-open");
    if (homeCreateButton) homeCreateButton.onclick = () => openCameraLanding();
    // A refresh can move Home between empty/loading and real media without
    // replacing its screen. Keep the surrounding navigation theme in sync.
    app.querySelector(".phone")?.classList.toggle("light", light);
    app.querySelector(".phone")?.classList.toggle("media-feed-phone", mediaFeedScreen);
    app.querySelector("nav.nav")?.classList.toggle("lightnav", light);
    hydrateLocalMedia(app);
    return;
  }
  const activeElement = document.activeElement;
  const focusSnapshot = activeElement && app.contains(activeElement) &&
    activeElement.matches("input, textarea, [contenteditable=true]")
    ? {
        id: activeElement.id,
        start: typeof activeElement.selectionStart === "number" ? activeElement.selectionStart : null,
        end: typeof activeElement.selectionEnd === "number" ? activeElement.selectionEnd : null,
      }
    : null;
  const previousScreen = app.querySelector(".screen.on");
  const previousNav = app.querySelector("nav.nav");
  const existingFeedEntryKeys = new Set(
    [...(previousScreen?.querySelectorAll(".clip[data-id], .community-post-card[data-testid]") || [])]
      .map(item => item.dataset.id || item.dataset.testid || "")
      .filter(Boolean),
  );
  const previousScrollContext = previousScreen?.dataset.scrollContext;
  const nextScrollContext = screenScrollContext(inner);
  const sameScreen = previousScrollContext === nextScrollContext;
  const communityTabChange = previousScreen?.classList.contains("community-screen") &&
    inner.includes("community-screen") && !sameScreen;
  const currentScrollSnapshot = previousScreen ? capturePreservedScroll(previousScreen) : [];
  if (previousScreen?.classList.contains("post-viewer-screen") && !inner.includes("post-viewer-screen")) {
    bindExploreViewerSwipe.offKey?.();
    bindMediaViewerComments.cleanup?.();
  }
  if (previousScrollContext) cacheScreenScroll(previousScrollContext, currentScrollSnapshot);
  const navigationSnapshot = pendingNavigationScrollRestore?.context === nextScrollContext
    ? pendingNavigationScrollRestore.scroll
    : null;
  const scrollSnapshot = navigationSnapshot
    ?? (sameScreen ? currentScrollSnapshot : screenScrollCache.get(nextScrollContext) || []);
  const preservedSheet = sameScreen ? app.querySelector("#sheet.on") : null;
  const preservedStoryView = sameScreen ? app.querySelector("#storyview.on") : null;
  const oldProfileActionSheet = sameScreen ? app.querySelector("#profile-actions-sheet") : null;
  const preservedProfileActionSheet = oldProfileActionSheet &&
    (oldProfileActionSheet.classList.contains("on") || oldProfileActionSheet.getAttribute("aria-hidden") === "false")
    ? oldProfileActionSheet
    : null;
  const preservedDrawer = sameScreen ? app.querySelector("#app-drawer.on") : null;
  if (!preservedStoryView) {
    storyUi?.dispose();
    storyUi = null;
  }
  closeEmojiPicker();
  const conversation = $("#msgs")?.dataset.convo;
  closeVoiceNote(!conversation || !inner.includes(`data-convo="${conversation}"`));
  closeChatTimers();
  if (!preservedStoryView) clearInterval(storyTimer);
  feedObserver?.disconnect();
  const me = api.me();
  // Free players of discarded post videos (preserved sheet/story nodes and the floating player are skipped).
  if (previousScreen) releasePostVideos(previousScreen);
  app.innerHTML = `<div class="stage"><div class="phone ${light ? "light" : ""} ${communitiesScreen || storiesLibraryScreen ? "stories-phone" : ""} ${mediaFeedScreen ? "media-feed-phone" : ""} ${blastWorkspace ? "blast-wide-phone" : ""}">
    ${inner}
    <nav class="nav ${light ? "lightnav" : ""} ${profileScreen ? "profile-nav" : ""} ${communitiesScreen ? "community-nav" : ""} ${storiesLibraryScreen ? "stories-nav" : ""} ${hideNav ? "nav-hidden" : ""}" aria-label="Primary navigation">
      <button type="button" data-tab="updates" class="${tab === "updates" && !profileId ? "on" : ""}" aria-label="Home">${ic.navHome}</button>
      <button type="button" data-tab="communities" class="${tab === "communities" ? "on" : ""}" aria-label="Community" data-testid="button-nav-community">${ic.navCommunity}</button>
      <button type="button" data-tab="chat" class="${tab === "chat" ? "on" : ""}" aria-label="Messages"><span class="nav-message-frame">${ic.navMessages}<span class="nav-unread" ${inboxUnreadCount(me) ? "" : "hidden"} aria-label="${inboxUnreadCount(me)} unread messages">${inboxUnreadCount(me) > 99 ? "99+" : inboxUnreadCount(me)}</span></span></button>
      <button type="button" data-tab="story-page" class="${tab === "story-page" ? "on" : ""}" aria-label="Story" title="Story" data-testid="button-nav-story-page">${ic.navStoryPage}</button>
      <button type="button" data-tab="profile" class="${profileScreen && (!profileId || profileId === me.id) ? "on" : ""}" aria-label="Profile" title="Profile" data-testid="button-nav-profile">${ic.user}</button>
    </nav>
    <div class="app-drawer" id="app-drawer" hidden aria-hidden="true">
      <button class="drawer-scrim" id="drawer-scrim" type="button" aria-label="Close menu"></button>
      <aside class="drawer-panel" role="dialog" aria-modal="true" aria-label="Oldtime navigation">
        <header class="drawer-header">
          <button type="button" class="drawer-account" data-drawer-route="profile" data-testid="button-drawer-profile">
            <img ${avatarMediaSource(me.avatar)} alt="" />
            <span><b>${esc(me.name || me.username)}</b><small>@${esc(me.username)}</small></span>
            <span class="drawer-chevron" aria-hidden="true">${ic.chevronRight}</span>
          </button>
          <button type="button" class="drawer-close" id="drawer-close" data-testid="button-close-app-menu" aria-label="Close menu">${ic.close}</button>
        </header>
        <div class="drawer-links">
          <p class="drawer-label">Oldtime</p>
          <button type="button" class="drawer-link" data-drawer-route="live-sports" data-testid="button-drawer-live-sports">${ic.trophy}<span>Live Sports</span></button>
          <button type="button" class="drawer-link" data-drawer-route="places" data-testid="button-drawer-places">${ic.location}<span>Places</span></button>
          <button type="button" class="drawer-link" data-drawer-route="notes" data-testid="button-drawer-notifications">${ic.bell}<span>Notifications</span></button>
          <button type="button" class="drawer-link" data-drawer-route="settings" data-testid="button-drawer-settings">${ic.gear}<span>Settings</span></button>
        </div>
        <div class="drawer-footer"><span>OLDTIME TECHNOLOGIES</span><small>Your Oldtime account, in one place.</small></div>
      </aside>
    </div>
    <div class="toast" role="status"></div>
    <div class="sheet" id="sheet"></div>
    <div class="storyview" id="storyview"></div>
  </div></div>`;
  if (!hideNav && !profileScreen) {
    const header = app.querySelector(".home-primary-row, .community-header");
    if (header) {
      if (communitiesScreen) header.querySelectorAll(".community-search-button").forEach(button => button.remove());
    }
  }
  const nextScreen = app.querySelector(".screen.on");
  if (nextScreen) {
    nextScreen.dataset.scrollContext = nextScrollContext;
    nextScreen.dataset.scrollRestored = String(scrollSnapshot.length > 0);
    if (!sameScreen && !communityTabChange) {
      nextScreen.classList.add("motion-screen-enter");
      const clearScreenEntry = event => {
        if (event.target === nextScreen) {
          nextScreen.classList.remove("motion-screen-enter");
          nextScreen.removeEventListener("animationend", clearScreenEntry);
        }
      };
      nextScreen.addEventListener("animationend", clearScreenEntry);
    }
    let staggerIndex = 0;
    for (const item of nextScreen.querySelectorAll(".clip[data-id], .community-post-card[data-testid]")) {
      if (communityTabChange || item.matches(".community-post-card")) continue;
      const key = item.dataset.id || item.dataset.testid || "";
      if (!key || existingFeedEntryKeys.has(key) || staggerIndex >= 4) continue;
      item.classList.add("motion-feed-entry");
      item.style.setProperty("--motion-entry-delay", `${staggerIndex * 44}ms`);
      item.addEventListener("animationend", () => {
        item.classList.remove("motion-feed-entry");
        item.style.removeProperty("--motion-entry-delay");
      }, { once: true });
      staggerIndex++;
    }
  }
  if (preservedSheet) app.querySelector("#sheet")?.replaceWith(preservedSheet);
  if (preservedStoryView) app.querySelector("#storyview")?.replaceWith(preservedStoryView);
  if (preservedProfileActionSheet) app.querySelector("#profile-actions-sheet")?.replaceWith(preservedProfileActionSheet);
  if (preservedDrawer) app.querySelector("#app-drawer")?.replaceWith(preservedDrawer);
  retainNavigation(previousNav, app.querySelector("nav.nav"));
  if (stableContext) app.querySelector(".screen.on")?.setAttribute("data-stable-context", stableContext);
  if (scrollSnapshot.length && nextScreen) {
    restorePreservedScroll(nextScreen, scrollSnapshot);
  }
  cacheScreenScroll(nextScrollContext, scrollSnapshot);
  pendingNavigationScrollRestore = null;
  app.querySelectorAll(".nav-profile-avatar").forEach(image => {
    if (image.dataset.errorBound) return;
    image.dataset.errorBound = "true";
    image.addEventListener("error", () => { image.hidden = true; }, { once: true });
  });
  $("#drawer-close") && ($("#drawer-close").onclick = closeAppDrawer);
  $("#drawer-scrim") && ($("#drawer-scrim").onclick = closeAppDrawer);
  app.querySelectorAll("[data-drawer-route]").forEach(button => {
    button.onclick = () => {
      if (hasPendingSettingsChanges && !confirm("Discard your unsaved settings changes?")) return;
      hasPendingSettingsChanges = false;
      navigateFromDrawer(button.dataset.drawerRoute);
    };
  });
  app.querySelectorAll("[data-tab]").forEach(b => b.onclick = () => navigateMainSection(b.dataset.tab));
  if (app.querySelector("#create-open")) app.querySelector("#create-open").onclick = () => openCameraLanding();
  app.querySelectorAll('#back, #playall').forEach(button => {
    const symbols = { "←": ["back", "Back"], "✕": ["close", "Close"], "▶": ["play", "Play"] };
    const replacement = symbols[button.textContent.trim()];
    if (replacement) { button.innerHTML = icon(replacement[0]); button.setAttribute("aria-label", replacement[1]); }
  });
  app.querySelectorAll("[data-creator-open]").forEach(button => button.onclick = () => navigateFromDrawer(button.dataset.creatorOpen));
  void hydrateBlueBadges(app);
  if (helpfulSurface()) scheduleCreatorAnnouncement({ app,esc,navigate:navigateHelpfulPrompt,toast,accountId:api.cloudAccountId(),
    getContext:()=>({page:helpfulSurface(),hasCover:!!api.me()?.cover,friendCount:api.me()?.friends?.length||0,
      hasNote:api.posts().some(p=>p.author===api.me()?.id&&p.kind==="text"),
      ...interestContext(api.cloudAccountId()||api.me()?.id||""),composing:isComposing(),recording:!!document.querySelector(".creative-editor.is-capturing")}),isSafe:isHelpfulSurfaceSafe });
  if (focusSnapshot?.id) requestAnimationFrame(() => {
    const next = app.querySelector(`#${CSS.escape(focusSnapshot.id)}`);
    if (!next || !next.matches("input, textarea, [contenteditable=true]")) return;
    next.focus({ preventScroll: true });
    if (focusSnapshot.start !== null && typeof next.setSelectionRange === "function") {
      next.setSelectionRange(focusSnapshot.start, focusSnapshot.end ?? focusSnapshot.start);
    }
  });
}

function refreshCloudStoriesWhenNeeded() {
  if (api.authMode() !== "cloud" || !api.cloudStoriesNeedsRefresh() || api.cloudStoriesLoading()) return;
  const owner = api.cloudAccountId();
  const route = { tab, profileId, settingsView };
  const isSameRoute = () => api.cloudAccountId() === owner && tab === route.tab &&
    profileId === route.profileId && settingsView === route.settingsView;
  void api.refreshCloudStories().then(() => {
    if (isSameRoute()) render();
  }).catch(error => {
    if (isSameRoute()) {
      toast(error.message || "Stories could not be loaded.");
    }
  });
}
function isComposing() {
  if(document.querySelector(".creative-editor,.creative-response"))return true;
  const el=document.activeElement;
  return !!el&&(/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)||el.isContentEditable);
}
function helpfulSurface() {
  if(tab==="blast"&&!isBlastGuidanceSafe())return null;
  if(tab==="updates")return profileId?"profile":"home";
  if(tab==="settings")return settingsView==="home"?"settings":null;
  return {blast:"blast",chat:"messages",communities:"communities",notes:"notifications"}[tab]||null;
}
function isHelpfulSurfaceSafe() {
  return (tab!=="blast"||isBlastGuidanceSafe()) && !viewer && !chatId && !hasPendingSettingsChanges && !document.hidden && !isComposing()
    && !$("#sheet.on, #storyview.on, .creative-editor, .sp, .app-drawer.on, .emoji-overlay, .bvn-drawer-backdrop, .bvn-composer, .bvn-thread-wrap, .blast-notes-composer, .blast-create")
    && !["INPUT","TEXTAREA","SELECT"].includes(document.activeElement?.tagName)
    && !document.activeElement?.isContentEditable;
}
async function inviteToBlast() {
  const me=api.me();if(!me)return;
  const text=`Let's try Oldtime Community. My Oldtime username is @${me.username}. Open Community to find people and share posts.`;
  try {
    if(navigator.share)await navigator.share({title:"Try Oldtime Community with me",text});
    else if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(text);toast("Invite copied. Share it with your friends.");}
    else toast(`Your Oldtime username is @${me.username}. Share it with your friends.`);
  } catch(error) {if(error.name!=="AbortError")toast(`Sharing wasn't available. Your username is @${me.username}.`);}
}
function navigateHelpfulPrompt(route) {
  if(route==="help-blast-invite"){void inviteToBlast();return;}
  if(route==="help-cover"){openEditProfile();return;}
  if(route==="help-create"){openHomeCreate();return;}
  if(route==="help-note"){toast("This help article is unavailable right now.");return;}
  if(route==="help-messages"){navigateFromDrawer("chat");return;}
  if(route==="help-communities"){navigateFromDrawer("communities");return;}
  if(route==="help-friends"||route==="help-blast"){
    navigateFromDrawer("communities");return;
  }
  if(route.startsWith("settings:")){
    const view=route.slice(9);
    if(!["privacy-center","chat","notifications"].includes(view))return;
    navigationStack.push(captureNavigationState());
    settingsViewStack.length=0;
    closeAppDrawer();tab="settings";settingsView=view;profileId=null;chatId=null;viewer=null;render();return;
  }
  navigateFromDrawer(route);
  if(route.startsWith("help-article-")&&navigationStack.length){
    navigationStack.at(-1).helpfulArticle=route;
    $("#settings-back")?.setAttribute("aria-label","Back to previous screen");
  }
}
function captureNavigationState() {
  const screen = app.querySelector(".screen.on");
  return {
    tab, homeView, homeTopic, communityView, communityTopic, nearbyCity, profileId, profileMode, chatId,
    profileReturnChatId, viewer, viewerSource, viewerSearchQuery,
    viewerSourceCollection: { ...viewerSourceCollection, ids: [...viewerSourceCollection.ids] },
     settingsView, settingsViewStack: [...settingsViewStack], searchQ, searchSection, storiesSearchOpen, storiesSearchQuery, storiesLibrarySection, discoveryPlaceQuery,
    discoveryPlaceMapVisible,
    selectedPlace: selectedPlace ? { ...selectedPlace } : null, placeReturnTo, placesMapVisible,
    scrollContext: screen?.dataset.scrollContext || "",
    scroll: capturePreservedScroll(screen),
  };
}
function openSettingsSubview(route) {
  if (route !== settingsView) settingsViewStack.push(settingsView);
  settingsView = route;
  render();
}
function openAppDrawer() {
  const drawer = $("#app-drawer");
  if (!drawer) return;
  drawerReturnFocus = document.activeElement;
  drawer.hidden = false;
  drawer.setAttribute("aria-hidden", "false");
  requestAnimationFrame(() => { if (!drawer.hidden) drawer.classList.add("on"); });
  $("#drawer-close")?.focus();
  drawerEscapeHandler = event => {
    if (event.key === "Escape") closeAppDrawer();
  };
  document.addEventListener("keydown", drawerEscapeHandler);
}
function closeAppDrawer() {
  const drawer = $("#app-drawer");
  if (drawer) {
    drawer.classList.remove("on");
    drawer.hidden = true;
    drawer.setAttribute("aria-hidden", "true");
  }
  if (drawerEscapeHandler) {
    document.removeEventListener("keydown", drawerEscapeHandler);
    drawerEscapeHandler = null;
  }
  const focusTarget = drawerReturnFocus?.isConnected ? drawerReturnFocus : $("#profile-actions-open, #community-search-open");
  drawerReturnFocus = null;
  focusTarget?.focus({ preventScroll: true });
}
async function navigateFromDrawer(route) {
  closeAppDrawer();
  if (route === "live-sports") {
    const me = api.me();
    openLiveSportsFeed({
      currentUser: me ? { id: me.id, username: me.username, name: me.name, avatar: me.avatar } : null,
      onOpenProfile: () => {
        const myId = api.me()?.id;
        if (myId) navigateToProfile(myId);
      },
    });
    return;
  }
  if (route === "places") { openPlacesLanding(); return; }
  if (route === "blast") route = "communities";
  if (route === "sports" && !SPORTS_MODE_ENABLED) route = "updates";
  const isSupportRoute = route === "help" || route.startsWith("help-");
  const isToolsRoute = ACCOUNT_TOOL_ROUTES.includes(route) || CREATOR_TOOL_ROUTES.includes(route);
  if (!isSupportRoute && !isToolsRoute && !["updates", "search", "communities", "chat", "profile", "notes", "settings"].includes(route)) {
    route = "updates";
  }
  if (route === "communities") return navigateMainSection("communities");
  if (route === "sports") {
    let openSportsMode, sports, sportsSocial;
    try {
      [{ openSportsMode }, { sports }, { sportsSocial }] = await Promise.all([
        import("./sports-mode.js"), import("./sports-engine.js"), import("./sports-social.js"),
      ]);
    } catch (error) {
      console.error("[Oldtime sports] Could not load the Sports experience.", error);
      toast("Sports could not be opened. Please try again.");
      return;
    }
    openSportsMode({ toast,
      onShare: async ({ media, caption }) => {
        // Register generated recordings like uploads; unregistered blob URLs
        // cannot be saved or published from the editor.
        const source = media.blob ? await putLocalMedia(media.blob) : media.url;
        openUniversalCreation({
          background: { media: source, kind: media.type === "video" ? "video" : "photo" }, caption,
        });
        if (media.blob && media.url?.startsWith("blob:")) URL.revokeObjectURL(media.url);
        return true;
      },
      onPublish: async ({ workout, caption, media, challengeId, taggedUserIds = [] }) => {
        if (!api.me()?.cloudAccountId) throw new Error("Sign in to sync this activity and publish it to Oldtime.");
        if (!workout.synced) workout = await sports.sync(workout.id);
        // Freeze the selected canonical tags into the shared card metadata.
        // Validate before uploading so a failed tag never publishes a misleading card.
        await sportsSocial.tagWorkout(workout.id, { challengeId: challengeId || null, taggedUserIds });
        let content = media.blob, mime = media.mime || content?.type;
        if (media.type !== "video") {
          const source = await (await fetch(media.url)).blob();
          const image = await createImageBitmap(source);
          const canvas = document.createElement("canvas");
          canvas.width = image.width; canvas.height = image.height;
          canvas.getContext("2d").drawImage(image, 0, 0); image.close();
          content = await new Promise(resolve => canvas.toBlob(resolve, "image/jpeg", .88)); mime = "image/jpeg";
        }
        if (!content) throw new Error("The card or video could not be exported.");
        const upload = await requestCloudApi(`/api/sports/workouts/${workout.id}/card`, {
          method: "POST", rawBody: content, contentType: mime,
        });
        const name = ({run:"Run",walk:"Walk",cycle:"Ride",hike:"Hike"})[workout.activityType];
        const post = await api.createCloudPost(caption.trim() || `${name} · ${(workout.summary.distanceM / 1000).toFixed(2)} km on Oldtime`,
          { workoutId: workout.id, sportsCardId: upload.cardId });
        viewer = null; profileId = null; tab = "updates"; settingsView = "home";
        homeView = "following"; homeTopic = "all";
        render();
        requestAnimationFrame(() => {
          const feed = $("#feed");
          const card = [...(feed?.children || [])].find(item => item.dataset.id === post.id);
          card?.scrollIntoView({ behavior: "smooth", block: "start" });
        });
        toast("Posted to your main feed");
      },
    });
    return;
  }
  if (route === "notes") {
    if (tab !== "notes") openNotifications();
    return;
  }
  if (route === "settings" && tab === "settings") {
    settingsViewStack.length = 0;
    settingsView = "home";
    render();
    return;
  }
  if (route === "profile" && tab === "updates" && profileId === api.me().id) return;
  if (route !== "settings" && route === tab && !profileId && !chatId && !viewer) return;

  navigationStack.push(captureNavigationState());
  settingsViewStack.length = 0;
  profileReturnChatId = null;
  if (!isToolsRoute) {
    notificationsOrigin = null;
    notificationsReturnStack = [];
  }
  settingsView = "home";
  viewer = null;
  viewerSource = "";
  if (route === "profile") {
    tab = "updates";
    profileId = api.me().id;
    profileMode = "posts";
    chatId = null;
  } else {
    tab = isSupportRoute ? "settings" : route;
    if (isSupportRoute) settingsView = route;
    profileId = null;
    chatId = null;
  }
  render();
}
function restoreNavigationState(state) {
  if (!state) return;
  ({ tab, homeView, homeTopic, communityView, nearbyCity, profileId, profileMode, chatId,
    profileReturnChatId, viewer, viewerSource, settingsView, searchQ } = state);
  if (homeView === "clubs") homeView = "explore";
  searchSection = state.searchSection || "search";
  storiesSearchOpen = state.storiesSearchOpen === true;
  storiesSearchQuery = String(state.storiesSearchQuery || "");
  storiesLibrarySection = ["stories", "close-friends", "notes"].includes(state.storiesLibrarySection)
    ? state.storiesLibrarySection : "stories";
  discoveryPlaceQuery = String(state.discoveryPlaceQuery || "");
  viewerSourceCollection = state.viewerSourceCollection && Array.isArray(state.viewerSourceCollection.ids)
    ? { ...state.viewerSourceCollection, ids: [...state.viewerSourceCollection.ids] }
    : { ids: [], profileId: "", profileMode: "", homeView: "", homeTopic: "" };
  if (viewerSourceCollection.homeView === "clubs") viewerSourceCollection.homeView = "explore";
  selectedPlace = state.selectedPlace ? { ...state.selectedPlace } : null;
  placeReturnTo = state.placeReturnTo === "places" ? "places" : "home";
  placesMapVisible = state.placesMapVisible === true;
  discoveryPlaceMapVisible = state.discoveryPlaceMapVisible === true;
  settingsViewStack.splice(0, settingsViewStack.length, ...(state.settingsViewStack || []));
  viewerSource ||= "";
  if (viewerSource === "home-clubs") viewerSource = "home-foryou";
  viewerSearchQuery = viewerSource === "search" && typeof state.viewerSearchQuery === "string" ? state.viewerSearchQuery : "";
  communityView = state.communityView === "following" ? "following" : state.communityView === "sports" ? "sports" : "for-you";
  communityTopic = typeof state.communityTopic === "string" ? state.communityTopic : "";
  pendingNavigationScrollRestore = state.scrollContext
    ? { context: state.scrollContext, scroll: state.scroll || [] }
    : null;
}
function navigateBack() {
  const previous = navigationStack.pop();
  if (!previous) return false;
  restoreNavigationState(previous);
  render();
  return true;
}
function navigateToProfile(id, { fromChat = false } = {}) {
  recordProfileVisit(id,fromChat?"direct":viewer?"content":tab==="search"?"search":tab==="communities"?"community":"direct");
  if (notificationsReturnStack.length) notificationsReturnStack.push(captureNavigationState());
  else navigationStack.push(captureNavigationState());
  if (fromChat) profileReturnChatId = chatId;
  else profileReturnChatId = null;
  profileId = id;
  profileMode = "posts";
  tab = "updates";
  viewer = null;
  viewerSource = "";
  render();
}
function homeStoryInteractionAt(authorId) {
  const me = api.me();
  let latest = Number(homeStoryRecentViews.get(`${me?.id || ""}:${String(authorId)}`)) || 0;
  if (!me?.id || !authorId) return latest;
  for (const room of api.db()?.convos || []) {
    if (room.legacyArchive || room.members?.length !== 2 ||
      !room.members.includes(me.id) || !room.members.includes(String(authorId))) continue;
    const messages = room.messages || [];
    for (let index = messages.length - 1; index >= 0; index--) {
      const message = messages[index];
      if (message.hiddenFor?.includes(me.id) || message.expired) continue;
      const created = Number(message.created) || 0;
      if (created > latest) latest = created;
      break;
    }
  }
  return latest;
}

function openPersonAvatar(id) {
  return navigateToProfile(id);
}
function openPostViewer(id, commentId = "", {
  source = "", searchQuery = "", sourcePostIds = [], sourceProfileId = "",
  sourceProfileMode = "", sourceHomeView = "", sourceHomeTopic = "",
} = {}) {
  recordPostViewHistory(id);
  const originalPost = api.post(id);
  if (originalPost && !profilePostMedia(originalPost).length && !originalPost.creativeProject) {
    if (commentId) comments(id, commentId);
    else openCommunityOriginalPostSheet(originalPost);
    return;
  }
  if (source === "places") {
    notificationsOrigin = null;
    notificationsReturnStack = [];
  }
  const currentState = captureNavigationState();
  const searchPlacesReturn = currentState.tab === "search" && currentState.searchSection === "places";
  placesViewerReturnState = source === "places"
    ? searchPlacesReturn ? { ...currentState } : {
        ...currentState,
        tab: "updates",
        homeView: "nearby",
        homeTopic: "all",
        profileId: null,
        viewer: null,
        viewerSource: "",
        settingsView: "home",
        selectedPlace: selectedPlace ? { ...selectedPlace } : currentState.selectedPlace,
      }
    : null;
  placesViewerReturnStackDepth = source === "places" ? navigationStack.length : null;
  if (notificationsReturnStack.length) notificationsReturnStack.push(captureNavigationState());
  else navigationStack.push(captureNavigationState());
  viewer = id;
  viewerSource = ["places", "explore", "search", "profile", "home-following", "home-foryou", "home-community", "community-selection"].includes(source) ? source : "";
  viewerSearchQuery = viewerSource === "search" ? String(searchQuery || "").trim().slice(0, 120) : "";
  viewerSourceCollection = {
    ids: Array.isArray(sourcePostIds) ? [...new Set(sourcePostIds.map(String))] : [],
    profileId: viewerSource === "profile" ? String(sourceProfileId || profileId || "") : "",
    profileMode: viewerSource === "profile" ? String(sourceProfileMode || profileMode || "posts") : "",
    homeView: viewerSource === "home-following" ? "following"
      : viewerSource === "home-foryou" ? "explore"
      : viewerSource === "home-community" ? "community" : String(sourceHomeView || ""),
    homeTopic: String(sourceHomeTopic || homeTopic || "all"),
    communityView: viewerSource === "home-community" ? communityView : "",
  };
  profileId = null;
  render();
  if (commentId) comments(id, commentId);
}

function homeViewerFollowAvatarStack() {
  const me = api.me();
  const relationships = Array.isArray(me?.following) ? me.following : [];
  const people = [];
  const seen = new Set();
  for (const value of relationships) {
    const related = typeof value === "object" && value ? value.profile || value.user || value : null;
    const id = typeof value === "string" ? value : String(related?.id || value?.userId || "");
    if (!id || seen.has(id)) continue;
    const profile = id ? api.user(id) : null;
    const cached = id ? api.db().users.find(user => String(user.id) === id) : null;
    const person = profile || related || cached;
    const avatar = [profile, related, cached]
      .map(candidate => candidate?.avatar || candidate?.avatarReference || candidate?.avatarUrl || "")
      .find(Boolean) || "";
    if (!person?.id || !avatar || !api.canSee(person.id)) continue;
    seen.add(id);
    people.push({ avatar });
    if (people.length === 3) break;
  }
  if (!people.length) return "";
  return `<span class="home-viewer-follow-avatars" aria-hidden="true">${people.map(({ avatar }) =>
    `<img ${profileMediaSource(avatar)} alt="" loading="lazy" decoding="async" />`
  ).join("")}</span>`;
}

function homeViewerSwitcherMarkup(source) {
  if (!["home-following", "home-foryou"].includes(source)) return "";
  const tabs = [["foryou", "Interests"], ["following", "Following"]];
  return `<nav class="home-viewer-switcher" aria-label="Home feeds"><div class="home-viewer-switcher-tabs" role="tablist">${tabs.map(([target, label]) => {
    const active = (source === "home-following" && target === "following") ||
      (source === "home-foryou" && target === "foryou");
    return `<button type="button" role="tab" class="home-viewer-switcher-tab${active ? " is-active" : ""}" data-home-viewer-target="${target}" aria-selected="${active}"${active ? ' aria-current="page"' : ""}>${label}${target === "following" ? homeViewerFollowAvatarStack() : ""}</button>`;
  }).join("")}</div></nav>`;
}

async function switchHomeViewerFeed(target) {
  if (!["following", "foryou"].includes(target) ||
      !["home-following", "home-foryou"].includes(viewerSource)) return;
  if ((target === "following" && viewerSource === "home-following") ||
      (target === "foryou" && viewerSource === "home-foryou")) return;

  const initialViewer = String(viewer || "");
  const initialSource = viewerSource;
  const owner = api.cloudAccountId() || "";
  const tabs = [...app.querySelectorAll("[data-home-viewer-target]")];
  tabs.forEach(button => { button.disabled = true; });
  const stillCurrent = () => viewer === initialViewer && viewerSource === initialSource &&
    (api.cloudAccountId() || "") === owner;
  const sourceTabs = ["foryou", "following"];
  const fromIndex = Math.max(0, sourceTabs.indexOf(initialSource.replace("home-", "")));
  const toIndex = sourceTabs.indexOf(target);
  const slideDirection = toIndex > fromIndex ? 1 : -1;
  const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches === true;
  const waitForFeed = async statusReader => {
    for (let attempt = 0; attempt < 100; attempt += 1) {
      const status = statusReader();
      if (!status.loading) return status;
      if (!stillCurrent()) return status;
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    return statusReader();
  };

  try {
    let posts = [];
    let nextSource = "";
    let nextHomeView = "";
    nextHomeView = target === "following" ? "following" : "explore";
    if (api.authMode() === "cloud") {
      const surface = nextHomeView === "following" ? "following" : "main";
      let status = api.cloudFeedStatus();
      if (status.loading) status = await waitForFeed(api.cloudFeedStatus);
      if (!stillCurrent()) return;
      if (!status.loaded || status.surface !== surface || status.error) await api.refreshCloudFeed(surface);
      if (!stillCurrent()) return;
    }
    posts = homePosts(nextHomeView, "all").filter(post => api.canSeePost(post));
    nextSource = nextHomeView === "following" ? "home-following" : "home-foryou";

    if (!stillCurrent()) return;
    if (!posts.length) {
      toast("No posts in that feed yet.");
      return;
    }
    const currentFeed = app.querySelector(".post-viewer-screen.home-feed-viewer .post-viewer-feed");
    if (currentFeed && !reduceMotion && typeof currentFeed.animate === "function") {
      try {
        await currentFeed.animate([
          { opacity: 1, transform: "translateX(0)" },
          { opacity: 0.45, transform: `translateX(${-slideDirection * 16}px)` },
        ], { duration: 110, easing: "ease-in" }).finished;
      } catch {}
      if (!stillCurrent()) return;
    }
    const nextId = posts.some(post => String(post.id) === initialViewer)
      ? initialViewer : String(posts[0].id);
    const nextIds = [...new Set(posts.map(post => String(post.id)).filter(Boolean))];
    if (nextHomeView) {
      homeView = nextHomeView;
      homeTopic = "all";
      const returnState = navigationStack.at(-1);
      if (returnState?.tab === "updates" && !returnState.viewer) {
        returnState.homeView = nextHomeView;
        returnState.homeTopic = "all";
      }
    }
    viewer = nextId;
    viewerSource = nextSource;
    viewerSearchQuery = "";
    viewerSourceCollection = {
      ids: nextIds,
      profileId: "",
      profileMode: "",
      homeView: nextHomeView,
      homeTopic: "all",
      communityView: "",
    };
    profileId = null;
    render();
    const nextFeed = app.querySelector(".post-viewer-screen.home-feed-viewer .post-viewer-feed");
    if (nextFeed && !reduceMotion && typeof nextFeed.animate === "function") {
      nextFeed.animate([
        { opacity: 0.45, transform: `translateX(${slideDirection * 16}px)` },
        { opacity: 1, transform: "translateX(0)" },
      ], { duration: 180, easing: "cubic-bezier(.2,.75,.2,1)" });
    }
  } catch (error) {
    if (stillCurrent()) toast(error?.message || "That feed could not be opened.");
  } finally {
    if (viewer === initialViewer && viewerSource === initialSource) {
      app.querySelectorAll("[data-home-viewer-target]").forEach(button => { button.disabled = false; });
    }
  }
}

function openPostActivitySheet(post, { onBack = null } = {}) {
  const sheet = $("#sheet");
  if (!post || !sheet || !api.canSeePost(post)) return toast("Post activity unavailable");
  const ownerId = api.me()?.id;
  const authorSource = post.author && typeof post.author === "object" ? post.author : {};
  const authorId = authorSource.id || post.authorId || (typeof post.author === "string" ? post.author : "");
  const author = (authorId && api.user(authorId)) || authorSource || {};
  const authorHandle = author.username || post.authorUsername || author.name || "member";
  const authorAvatar = author.avatar || author.avatarReference || author.avatarUrl || post.authorAvatar || "";
  const authorInitial = String(author.name || authorHandle).trim().slice(0, 1).toUpperCase() || "O";
  const postText = String(post.text || post.caption || "").trim();
  const postAge = ago(Number(post.created || post.createdAt) || Date.now());
  let sortMode = "default"; // "default" | "recent"
  let loading = Boolean(api.cloudPost(post.id));
  let sortOpen = false;
  let live = true;
  let entries = [];

  const seedLocalEntries = () => {
    const fresh = api.post(post.id) || post;
    const map = new Map();
    const pushUser = (uid, kind, ts, extra = {}) => {
      const resolved = (uid && api.user(uid)) || extra;
      const localId = resolved?.id || uid || extra.localId || "";
      if (!localId) return;
      const key = `${kind}:${localId}`;
      if (map.has(key)) return;
      const username = resolved?.username || extra.username || "member";
      const displayName = resolved?.name || resolved?.displayName || extra.displayName || username;
      const avatar = resolved?.avatar || resolved?.avatarReference || resolved?.avatarUrl || extra.avatar || "";
      const followersCount = Number(
        resolved?.followerCount ?? resolved?.followersCount ?? extra.followerCount ?? extra.followersCount ??
        (Array.isArray(resolved?.followers) ? resolved.followers.length : 0)
      ) || 0;
      map.set(key, {
        key,
        localId,
        kind,
        username,
        displayName,
        avatar,
        followersCount,
        createdAt: Number(ts) || Number(fresh.created || fresh.createdAt) || Date.now(),
        order: map.size,
      });
    };
    (Array.isArray(fresh.likes) ? fresh.likes : []).forEach((uid, idx) =>
      pushUser(uid, "like", Date.now() - (idx + 1) * 600000));
    (Array.isArray(fresh.reposts) ? fresh.reposts : []).forEach((uid, idx) =>
      pushUser(uid, "repost", Date.now() - (idx + 2) * 720000));
    (Array.isArray(fresh.repostedByPreview) ? fresh.repostedByPreview : []).forEach((person, idx) =>
      pushUser(person?.id, "repost", person?.createdAt || Date.now() - (idx + 1) * 900000, person));
    (Array.isArray(fresh.comments) ? fresh.comments : []).forEach(c =>
      pushUser(c?.author, "reply", c?.created || Date.now()));
    return [...map.values()];
  };

  entries = seedLocalEntries();

  const closeAll = () => {
    if (!live) return;
    live = false;
    sheet.classList.remove("on");
    sheet.innerHTML = "";
    sheet.onclick = null;
    sheet.onkeydown = null;
  };

  const goBack = () => {
    if (!live) return;
    live = false;
    if (typeof onBack === "function") onBack();
    else {
      sheet.classList.remove("on");
      sheet.innerHTML = "";
      sheet.onclick = null;
      sheet.onkeydown = null;
    }
  };

  const sortedEntries = () => {
    const copy = [...entries];
    if (sortMode === "recent") {
      copy.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    } else {
      copy.sort((a, b) => (b.followersCount - a.followersCount) || (a.order - b.order));
    }
    return copy;
  };

  const renderSortModal = () => {
    const existing = sheet.querySelector(".pa-sort-overlay");
    if (!sortOpen) { existing?.remove(); return; }
    if (existing) existing.remove();
    const overlay = document.createElement("div");
    overlay.className = "pa-sort-overlay";
    overlay.innerHTML = `<section class="pa-sort-sheet" role="dialog" aria-modal="true" aria-label="Sort post activity">
      <div class="pa-sort-grab" aria-hidden="true"></div>
      <div class="pa-sort-card" role="radiogroup" aria-label="Sort order">
        <button type="button" class="pa-sort-option${sortMode === "default" ? " is-selected" : ""}" role="radio" aria-checked="${sortMode === "default"}" data-pa-sort="default">
          <span>Default</span>
          <span class="pa-radio" aria-hidden="true"></span>
        </button>
        <button type="button" class="pa-sort-option${sortMode === "recent" ? " is-selected" : ""}" role="radio" aria-checked="${sortMode === "recent"}" data-pa-sort="recent">
          <span>Most recent</span>
          <span class="pa-radio" aria-hidden="true"></span>
        </button>
      </div>
    </section>`;
    overlay.onclick = event => {
      if (event.target === overlay) { sortOpen = false; renderSortModal(); }
    };
    overlay.querySelectorAll("[data-pa-sort]").forEach(btn => {
      btn.onclick = () => {
        sortMode = btn.dataset.paSort === "recent" ? "recent" : "default";
        sortOpen = false;
        renderSortModal();
        drawList();
      };
    });
    sheet.appendChild(overlay);
  };

  const drawList = () => {
    const host = sheet.querySelector("[data-pa-list]");
    if (!host || !live) return;
    const me = api.me();
    const items = sortedEntries();
    if (!items.length) {
      host.innerHTML = loading
        ? `<div class="pa-empty">Loading activity…</div>`
        : `<div class="pa-empty">No post activity yet. Likes, reposts, and replies will show up here.</div>`;
      return;
    }
    host.innerHTML = items.map(item => {
      const initial = String(item.displayName || item.username).trim().slice(0, 1).toUpperCase() || "O";
      const isSelf = item.localId === me?.id;
      const isFollowing = Boolean(me?.following?.includes(item.localId));
      const isRequested = (api.db().requests || []).some(r => r.from === me?.id && r.to === item.localId);
      const followLabel = isFollowing ? "Following" : isRequested ? "Requested" : "Follow";
      const badgeClass = item.kind === "repost" ? "pa-avatar-badge is-repost" : item.kind === "reply" ? "pa-avatar-badge is-reply" : "pa-avatar-badge is-like";
      const badgeIcon = item.kind === "repost" ? ic.repost : item.kind === "reply" ? ic.comment : ic.heartOn;
      const subDisplay = item.displayName && item.displayName.toLowerCase() !== item.username.toLowerCase() ? item.displayName : "";
      const followersLabel = item.followersCount > 0 ? `${fmt(item.followersCount)} ${item.followersCount === 1 ? "follower" : "followers"}` : "";
      return `<div class="pa-row">
        <button type="button" class="pa-row-person" data-pa-profile="${esc(item.localId)}" aria-label="Open @${esc(item.username)}'s profile">
          <span class="pa-avatar-wrap">
            ${item.avatar ? `<img ${profileMediaSource(item.avatar)} alt="" loading="lazy" />` : `<span class="pa-avatar-fallback">${esc(initial)}</span>`}
            <span class="${badgeClass}" aria-hidden="true">${badgeIcon}</span>
          </span>
          <span class="pa-row-copy">
            <span class="pa-row-top"><b>${esc(item.username)}</b><time>${esc(ago(item.createdAt))}</time></span>
            ${subDisplay ? `<span class="pa-row-name">${esc(subDisplay)}</span>` : ""}
            ${followersLabel ? `<span class="pa-row-followers">${esc(followersLabel)}</span>` : ""}
          </span>
        </button>
        ${!isSelf ? `<button type="button" class="pa-follow-btn${isFollowing || isRequested ? " is-following" : ""}" data-pa-follow="${esc(item.localId)}" aria-pressed="${isFollowing}">${followLabel}</button>` : ""}
      </div>`;
    }).join("");
    host.querySelectorAll("[data-pa-profile]").forEach(btn => {
      btn.onclick = () => {
        const uid = btn.dataset.paProfile;
        closeAll();
        navigateToProfile(uid);
      };
    });
    host.querySelectorAll("[data-pa-follow]").forEach(btn => {
      btn.onclick = async event => {
        event.preventDefault();
        event.stopPropagation();
        if (btn.disabled) return;
        btn.disabled = true;
        try { await follow(btn.dataset.paFollow, { rerender: false }); }
        finally { if (live) { btn.disabled = false; drawList(); } }
      };
    });
    void hydrateLocalMedia(host);
  };

  sheet.classList.add("on");
  sheet.innerHTML = `<section class="panel post-activity-panel" role="dialog" aria-modal="true" aria-labelledby="pa-title" tabindex="-1">
    <header class="pa-header">
      <button type="button" class="pa-back" data-pa-back aria-label="Back">${ic.back}</button>
      <h2 id="pa-title">Post activity</h2>
      <button type="button" class="pa-sort-trigger" data-pa-sort-open>Sort</button>
    </header>
    <div class="pa-scroll">
      <article class="pa-quote-card">
        <div class="pa-quote-author">
          <span class="pa-quote-avatar">${authorAvatar ? `<img ${profileMediaSource(authorAvatar)} alt="" />` : `<span>${esc(authorInitial)}</span>`}</span>
          <b>${esc(authorHandle)}</b>
          <time>${esc(postAge)}</time>
        </div>
        ${postText ? `<p class="pa-quote-text">${renderMentionText(postText, { tag: "span" })}</p>` : ""}
      </article>
      <div class="pa-list" data-pa-list aria-live="polite"></div>
    </div>
  </section>`;

  sheet.querySelector("[data-pa-back]")?.addEventListener("click", goBack);
  sheet.querySelector("[data-pa-sort-open]")?.addEventListener("click", () => {
    sortOpen = true;
    renderSortModal();
  });
  sheet.onclick = event => { if (event.target === sheet) closeAll(); };
  sheet.onkeydown = event => {
    if (event.key !== "Escape") return;
    if (sortOpen) { sortOpen = false; renderSortModal(); }
    else goBack();
  };

  drawList();
  void hydrateLocalMedia(sheet);

  if (api.cloudPost(post.id)) {
    void Promise.allSettled([
      requestCloudApi(`/api/posts/${encodeURIComponent(post.id)}/likes?limit=30&offset=0`),
      requestCloudApi(`/api/posts/${encodeURIComponent(post.id)}/reposts?limit=30&offset=0`),
    ]).then(([likesRes, repostsRes]) => {
      if (!live || api.me()?.id !== ownerId) return;
      const merged = new Map(entries.map(item => [item.key, item]));
      const addRemote = (list, kind) => {
        if (!Array.isArray(list)) return;
        list.forEach((person, idx) => {
          if (!person?.id || !person?.username) return;
          const localId = api.cloudAuthorId(person);
          const key = `${kind}:${localId}`;
          const existingUser = api.user(localId);
          const createdTs = Date.parse(person.createdAt || person.likedAt || person.repostedAt || "") || (Date.now() - (idx + 1) * 300000);
          merged.set(key, {
            key,
            localId,
            kind,
            username: person.username,
            displayName: person.displayName || existingUser?.name || person.username,
            avatar: existingUser?.avatar || person.avatar || person.avatarUrl || "",
            followersCount: Number(person.followerCount ?? person.followersCount ?? existingUser?.followers?.length ?? 0) || 0,
            createdAt: createdTs,
            order: merged.size,
          });
        });
      };
      if (likesRes.status === "fulfilled") addRemote(likesRes.value?.likes, "like");
      if (repostsRes.status === "fulfilled") addRemote(repostsRes.value?.reposts, "repost");
      entries = [...merged.values()];
      loading = false;
      drawList();
    });
  }
}

function openCommunityOriginalPostSheet(post, { focusReply = false } = {}) {
  const sheet = $("#sheet");
  if (!post || !sheet || !api.canSeePost(post)) return toast("Post unavailable");
  const postId = String(post.id);
  const owner = api.cloudAccountId();
  let live = true;
  let replySort = "top"; // "top" | "recent"
  let alertsOn = false;
  let loadingComments = Boolean(api.cloudPost(postId));
  let replyTarget = null; // { id, username }
  const expandedThreads = new Set();

  const isCurrent = () => live && Boolean(sheet.querySelector(".cpd-panel")) && api.cloudAccountId() === owner;

  const close = () => {
    if (!live) return;
    live = false;
    sheet.classList.remove("on");
    sheet.innerHTML = "";
    sheet.onclick = null;
    sheet.onkeydown = null;
  };

  const resolveAuthor = src => {
    const obj = src && typeof src === "object" ? src : {};
    const id = obj.id || (typeof src === "string" ? src : "");
    const resolved = (id && api.user(id)) || obj || {};
    const username = resolved.username || obj.username || "member";
    const name = resolved.name || resolved.displayName || username;
    const avatar = resolved.avatar || resolved.avatarReference || resolved.avatarUrl || "";
    const initial = String(name || username).trim().slice(0, 1).toUpperCase() || "O";
    return { id: resolved.id || id, username, name, avatar, initial };
  };

  const countReplies = items => (Array.isArray(items) ? items : []).reduce((n, item) => n + 1 + countReplies(item.replies), 0);

  const drawReplies = () => {
    const listEl = sheet.querySelector("[data-cpd-replies]");
    if (!listEl || !isCurrent()) return;
    const currentPost = api.post(postId) || post;
    const postAuthor = resolveAuthor(currentPost.author || currentPost.authorId);
    const me = api.me();
    const rawComments = Array.isArray(currentPost.comments) ? [...currentPost.comments] : [];
    if (replySort === "top") {
      rawComments.sort((a, b) => ((b.likes?.length || 0) + countReplies(b.replies)) - ((a.likes?.length || 0) + countReplies(a.replies)) || (Number(b.created || 0) - Number(a.created || 0)));
    } else {
      rawComments.sort((a, b) => Number(b.created || 0) - Number(a.created || 0));
    }

    if (!rawComments.length) {
      listEl.innerHTML = `<div class="cpd-empty-replies">${loadingComments ? "Loading replies…" : "No replies yet. Start the conversation below."}</div>`;
      return;
    }

    listEl.innerHTML = rawComments.map(comment => {
      const cAuthor = resolveAuthor(comment.author);
      const cLikes = Array.isArray(comment.likes) ? comment.likes : [];
      const cLiked = Boolean(me && cLikes.includes(me.id));
      const authorLiked = Boolean(postAuthor.id && cLikes.includes(postAuthor.id));
      const replies = Array.isArray(comment.replies) ? comment.replies : [];
      const nestedCount = countReplies(replies);
      const isExpanded = expandedThreads.has(comment.id);
      const shownReplies = isExpanded ? replies : replies.slice(0, 1);
      const remainingReplies = Math.max(0, replies.length - shownReplies.length);

      const renderChild = (reply, idx) => {
        const rAuthor = resolveAuthor(reply.author);
        const rLikes = Array.isArray(reply.likes) ? reply.likes : [];
        const rLiked = Boolean(me && rLikes.includes(me.id));
        const rAuthorLiked = Boolean(postAuthor.id && rLikes.includes(postAuthor.id));
        const hasMoreAfter = idx < shownReplies.length - 1 || remainingReplies > 0;
        return `<div class="cpd-child-reply${hasMoreAfter ? " has-next" : ""}">
          <div class="cpd-child-rail" aria-hidden="true">
            <button type="button" class="cpd-avatar-sm" data-cpd-profile="${esc(rAuthor.id)}" aria-label="Open @${esc(rAuthor.username)}'s profile">
              ${rAuthor.avatar ? `<img ${profileMediaSource(rAuthor.avatar)} alt="" loading="lazy" />` : `<span>${esc(rAuthor.initial)}</span>`}
            </button>
            ${hasMoreAfter ? `<span class="cpd-thread-stem"></span>` : ""}
          </div>
          <div class="cpd-reply-body">
            <div class="cpd-reply-head">
              <button type="button" class="cpd-reply-user" data-cpd-profile="${esc(rAuthor.id)}"><b>${esc(rAuthor.username)}</b></button>
              <time>${esc(ago(Number(reply.created) || Date.now()))}</time>
              <span class="cpd-reply-head-right">
                ${rAuthorLiked ? `<span class="cpd-author-liked" title="Liked by author"><span class="cpd-author-liked-heart">${ic.heartOn}</span>${postAuthor.avatar ? `<img ${profileMediaSource(postAuthor.avatar)} alt="" />` : `<i>${esc(postAuthor.initial)}</i>`}</span>` : ""}
              </span>
            </div>
            <p class="cpd-reply-text">${renderRichTextWithStickers(String(reply.body || ""), chunk => renderMentionText(chunk, { tag: "span" }), { singleSize: "comment" })}</p>
            <div class="cpd-reply-actions">
              <button type="button" class="cpd-act${rLiked ? " is-active" : ""}" data-cpd-clike="${esc(reply.id)}" aria-pressed="${rLiked}">${rLiked ? ic.heartOn : ic.heart}${rLikes.length ? `<span>${fmt(rLikes.length)}</span>` : ""}</button>
              <button type="button" class="cpd-act" data-cpd-reply-to="${esc(comment.id)}" data-cpd-reply-user="${esc(rAuthor.username)}">${ic.comment}</button>
              <button type="button" class="cpd-act" data-cpd-share-reply="${esc(reply.id)}">${ic.share}</button>
            </div>
          </div>
        </div>`;
      };

      const previewAvatars = replies.slice(0, 2).map(r => {
        const ra = resolveAuthor(r.author);
        return `<span class="cpd-mini-stack-av">${ra.avatar ? `<img ${profileMediaSource(ra.avatar)} alt="" />` : `<span>${esc(ra.initial)}</span>`}</span>`;
      }).join("");

      return `<article class="cpd-reply-thread${replies.length ? " has-children" : ""}">
        <div class="cpd-reply-main">
          <div class="cpd-reply-rail">
            <button type="button" class="cpd-avatar" data-cpd-profile="${esc(cAuthor.id)}" aria-label="Open @${esc(cAuthor.username)}'s profile">
              ${cAuthor.avatar ? `<img ${profileMediaSource(cAuthor.avatar)} alt="" loading="lazy" />` : `<span>${esc(cAuthor.initial)}</span>`}
            </button>
            ${replies.length ? `<span class="cpd-thread-curve" aria-hidden="true"></span>` : ""}
          </div>
          <div class="cpd-reply-body">
            <div class="cpd-reply-head">
              <button type="button" class="cpd-reply-user" data-cpd-profile="${esc(cAuthor.id)}"><b>${esc(cAuthor.username)}</b></button>
              <time>${esc(ago(Number(comment.created) || Date.now()))}</time>
              <span class="cpd-reply-head-right">
                ${authorLiked ? `<span class="cpd-author-liked" title="Liked by author"><span class="cpd-author-liked-heart">${ic.heartOn}</span>${postAuthor.avatar ? `<img ${profileMediaSource(postAuthor.avatar)} alt="" />` : `<i>${esc(postAuthor.initial)}</i>`}</span>` : ""}
              </span>
            </div>
            <p class="cpd-reply-text">${renderRichTextWithStickers(String(comment.body || ""), chunk => renderMentionText(chunk, { tag: "span" }), { singleSize: "comment" })}</p>
            <div class="cpd-reply-actions">
              <button type="button" class="cpd-act${cLiked ? " is-active" : ""}" data-cpd-clike="${esc(comment.id)}" aria-pressed="${cLiked}">${cLiked ? ic.heartOn : ic.heart}${cLikes.length ? `<span>${fmt(cLikes.length)}</span>` : ""}</button>
              <button type="button" class="cpd-act" data-cpd-reply-to="${esc(comment.id)}" data-cpd-reply-user="${esc(cAuthor.username)}">${ic.comment}${nestedCount ? `<span>${fmt(nestedCount)}</span>` : ""}</button>
              <button type="button" class="cpd-act" data-cpd-post-repost>${ic.repost}</button>
              <button type="button" class="cpd-act" data-cpd-share-reply="${esc(comment.id)}">${ic.share}</button>
            </div>
          </div>
        </div>
        ${shownReplies.length ? `<div class="cpd-children">${shownReplies.map(renderChild).join("")}</div>` : ""}
        ${remainingReplies > 0 ? `<button type="button" class="cpd-show-replies" data-cpd-expand="${esc(comment.id)}"><span class="cpd-mini-stack">${previewAvatars}<span class="cpd-mini-stack-arrow" aria-hidden="true">${ic.down}</span></span><span>Show ${remainingReplies === 1 ? "1 more reply" : `${remainingReplies} more replies`}</span></button>` : ""}
      </article>`;
    }).join("");

    listEl.querySelectorAll("[data-cpd-profile]").forEach(btn => {
      btn.onclick = () => { const uid = btn.dataset.cpdProfile; close(); navigateToProfile(uid); };
    });
    listEl.querySelectorAll("[data-cpd-clike]").forEach(btn => {
      btn.onclick = async () => {
        btn.disabled = true;
        try { await api.setCloudPostCommentReaction(postId, btn.dataset.cpdClike, "like"); drawReplies(); }
        catch (err) { toast(err?.message || "Couldn’t update like."); }
        finally { if (isCurrent()) btn.disabled = false; }
      };
    });
    listEl.querySelectorAll("[data-cpd-reply-to]").forEach(btn => {
      btn.onclick = () => {
        const cid = btn.dataset.cpdReplyTo;
        const uname = btn.dataset.cpdReplyUser || "member";
        replyTarget = { id: cid, username: uname };
        const input = sheet.querySelector("#cpd-reply-input");
        if (input) {
          input.placeholder = `Reply to @${uname}...`;
          input.focus();
        }
      };
    });
    listEl.querySelectorAll("[data-cpd-expand]").forEach(btn => {
      btn.onclick = () => { expandedThreads.add(btn.dataset.cpdExpand); drawReplies(); };
    });
    listEl.querySelectorAll("[data-cpd-post-repost]").forEach(btn => {
      btn.onclick = async () => { await repost(postId); if (isCurrent()) drawPost(); };
    });
    listEl.querySelectorAll("[data-cpd-share-reply]").forEach(btn => {
      btn.onclick = () => sharePost(postId);
    });
    void hydrateLocalMedia(listEl);
  };

  const drawPost = () => {
    const currentPost = api.post(postId) || post;
    const me = api.me();
    const author = resolveAuthor(currentPost.author || currentPost.authorId);
    const isSelf = author.id === me?.id;
    const isFollowing = Boolean(me?.following?.includes(author.id));
    const text = String(currentPost.text || currentPost.caption || "").trim();
    const media = profilePostMedia(currentPost);
    const liked = Array.isArray(currentPost.likes) && currentPost.likes.includes(me?.id);
    const reposted = Boolean(currentPost.repostedByMe) || (currentPost.reposts || []).includes(me?.id);
    const likeCount = Number(currentPost.likeCount ?? currentPost.likes?.length ?? 0);
    const replyCount = Math.max(countReplies(currentPost.comments), Number(currentPost.commentCount) || 0);
    const repostCount = Number(currentPost.repostCount ?? currentPost.reposts?.length ?? 0);
    const views = Number.isSafeInteger(currentPost.measuredViews) ? currentPost.measuredViews : Math.max(likeCount * 4 + replyCount * 3, 1);
    const saved = Boolean(currentPost.savedByMe || currentPost.saves?.includes(me?.id) || me?.savedPostIds?.includes(String(currentPost.id)));
    const saveCount = Math.max(Number(currentPost.saveCount ?? 0), Array.isArray(currentPost.saves) ? currentPost.saves.length : 0);
    const cpdTimestamp = formatCommunityTimestamp(currentPost.created || currentPost.createdAt);
    const meAvatar = me?.avatar || automaticAvatar(me);
    const prevVal = sheet.querySelector("#cpd-reply-input")?.value || "";

    sheet.classList.add("on");
    sheet.innerHTML = `<section class="panel cpd-panel community-original-post-panel" role="dialog" aria-modal="true" aria-labelledby="cpd-title" tabindex="-1">
      <header class="cpd-header">
        <button type="button" class="cpd-header-btn" data-cpd-close aria-label="Back">${ic.back}</button>
        <div class="cpd-header-center">
          <h2 id="cpd-title">Post</h2>
        </div>
        <button type="button" class="cpd-header-btn${alertsOn ? " is-on" : ""}" data-cpd-alerts aria-pressed="${alertsOn}" aria-label="${alertsOn ? "Turn off post notifications" : "Turn on post notifications"}">${ic.bell}</button>
      </header>
      <div class="cpd-scroll">
        <article class="cpd-main-post">
          <div class="cpd-main-head">
            <div class="cpd-main-head-left">
              <button type="button" class="cpd-main-avatar-wrap" data-cpd-main-profile aria-label="Open @${esc(author.username)}'s profile">
                ${author.avatar ? `<img ${profileMediaSource(author.avatar)} alt="" />` : `<span class="cpd-avatar-fallback">${esc(author.initial)}</span>`}
              </button>
              <button type="button" class="cpd-main-identity" data-cpd-main-profile>
                <b>${esc(author.name || author.username)}</b>
                <small>@${esc(author.username)}</small>
              </button>
            </div>
            ${!isSelf ? `<button type="button" class="cpd-follow-pill${isFollowing ? " is-following" : ""}" data-cpd-follow-pill aria-pressed="${isFollowing}">${isFollowing ? "Following" : "Follow"}</button>` : ""}
          </div>
          ${text ? `<p class="cpd-main-text">${renderMentionText(text, { tag: "span" })}</p>` : ""}
          ${media.length ? `<div class="cpd-main-media"><img ${profileMediaSource(media[0])} alt="" loading="lazy" /></div>` : ""}
          <div class="cpd-main-meta">
            <time>${esc(cpdTimestamp)}</time>${views > 0 ? `<span> · </span><strong>${fmt(views)}</strong><span> Views</span>` : ""}
          </div>
          <div class="cpd-main-actions" aria-label="Post actions">
            <button type="button" class="cpd-act" data-cpd-focus-reply aria-label="Reply">${ic.comment}${replyCount ? `<span>${fmt(replyCount)}</span>` : ""}</button>
            <button type="button" class="cpd-act${reposted ? " is-active" : ""}" data-cpd-repost aria-pressed="${reposted}" aria-label="${reposted ? "Remove repost" : "Repost"}">${ic.repost}${repostCount ? `<span>${fmt(repostCount)}</span>` : ""}</button>
            <button type="button" class="cpd-act${liked ? " is-active" : ""}" data-cpd-like aria-pressed="${liked}" aria-label="${liked ? "Unlike" : "Like"}">${liked ? ic.heartOn : ic.heart}${likeCount ? `<span>${fmt(likeCount)}</span>` : ""}</button>
            <button type="button" class="cpd-act${saved ? " is-active" : ""}" data-cpd-save aria-pressed="${saved}" aria-label="${saved ? "Remove saved post" : "Save post"}">${saved ? ic.bookmarkOn : ic.bookmark}${saveCount ? `<span>${fmt(saveCount)}</span>` : ""}</button>
            <button type="button" class="cpd-act" data-cpd-share aria-label="Share">${ic.share}</button>
          </div>
        </article>
        <div class="cpd-subbar">
          <button type="button" class="cpd-sort-btn" data-cpd-toggle-sort><span>${replySort === "top" ? "Top" : "Recent"}</span>${ic.down}</button>
          <button type="button" class="cpd-activity-btn" data-cpd-view-activity><span>View activity</span>${ic.chevronRight}</button>
        </div>
        <div class="cpd-replies" data-cpd-replies aria-live="polite"></div>
      </div>
      <form class="cpd-composer-bar" id="cpd-reply-form">
        <div class="cpd-composer-pill">
          <img class="cpd-composer-av" src="${esc(meAvatar)}" alt="" />
          <input type="text" id="cpd-reply-input" autocomplete="off" value="${esc(prevVal)}" placeholder="${replyTarget ? `Reply to @${esc(replyTarget.username)}...` : "Add your reply..."}" aria-label="Add your reply" />
          <button type="button" class="cpd-composer-tool" data-cpd-emoji aria-label="Stickers and emojis" title="Stickers &amp; Emojis">${PEEL_STICKER_ICON_SVG}</button>
          <button type="submit" class="cpd-composer-send" id="cpd-reply-send" aria-label="Send reply" ${prevVal.trim() ? "" : "hidden"}>${ic.sendUp}</button>
        </div>
      </form>
    </section>`;

    sheet.querySelector("[data-cpd-close]")?.addEventListener("click", close);
    sheet.querySelector("[data-cpd-alerts]")?.addEventListener("click", () => {
      alertsOn = !alertsOn;
      toast(alertsOn ? "Post notifications turned on." : "Post notifications turned off.");
      drawPost();
    });
    sheet.querySelector("[data-cpd-follow-pill]")?.addEventListener("click", async event => {
      event.stopPropagation();
      await follow(author.id, { rerender: false });
      if (isCurrent()) drawPost();
    });
    sheet.querySelectorAll("[data-cpd-main-profile]").forEach(btn => {
      btn.onclick = () => {
        close();
        navigateToProfile(author.id);
      };
    });
    sheet.querySelector("[data-cpd-like]")?.addEventListener("click", async () => {
      await like(postId, null, false);
      if (isCurrent()) drawPost();
    });
    sheet.querySelector("[data-cpd-repost]")?.addEventListener("click", async () => {
      await repost(postId);
      if (isCurrent()) drawPost();
    });
    sheet.querySelector("[data-cpd-save]")?.addEventListener("click", async () => {
      await save(postId);
      if (isCurrent()) drawPost();
    });
    sheet.querySelector("[data-cpd-share]")?.addEventListener("click", () => sharePost(postId));
    sheet.querySelector("[data-cpd-focus-reply]")?.addEventListener("click", () => {
      replyTarget = null;
      const input = sheet.querySelector("#cpd-reply-input");
      if (input) { input.placeholder = "Add your reply..."; input.focus(); }
    });
    sheet.querySelector("[data-cpd-toggle-sort]")?.addEventListener("click", () => {
      replySort = replySort === "top" ? "recent" : "top";
      drawPost();
    });
    sheet.querySelector("[data-cpd-view-activity]")?.addEventListener("click", () => {
      openPostActivitySheet(api.post(postId) || post, {
        onBack: () => openCommunityOriginalPostSheet(api.post(postId) || post),
      });
    });

    const input = sheet.querySelector("#cpd-reply-input");
    const sendBtn = sheet.querySelector("#cpd-reply-send");
    if (input && sendBtn) {
      input.oninput = () => { sendBtn.hidden = !input.value.trim(); };
    }
    sheet.querySelector("[data-cpd-emoji]")?.addEventListener("click", () => {
      if (input) {
        openEmojiPicker(input, () => { if (sendBtn) sendBtn.hidden = !input.value.trim(); }, {
          chat: true,
          defaultTab: "stickers",
          onSticker: async sticker => {
            if (!sendBtn || sendBtn.disabled) return;
            sendBtn.disabled = true;
            try {
              await api.createCloudPostComment(postId, { body: formatStickerToken(sticker), parentId: replyTarget?.id || null });
              if (!isCurrent()) return;
              if (replyTarget?.id) expandedThreads.add(replyTarget.id);
              replyTarget = null;
              drawPost();
            } catch (err) {
              toast(err?.message || "Couldn’t send your sticker reply.");
            } finally {
              if (isCurrent() && sendBtn) sendBtn.disabled = false;
            }
          },
        });
      }
    });
    sheet.querySelector("#cpd-reply-form")?.addEventListener("submit", async event => {
      event.preventDefault();
      const body = input?.value.trim() || "";
      if (!body || !sendBtn || sendBtn.disabled) return;
      sendBtn.disabled = true;
      try {
        await api.createCloudPostComment(postId, { body, parentId: replyTarget?.id || null });
        if (!isCurrent()) return;
        if (replyTarget?.id) expandedThreads.add(replyTarget.id);
        replyTarget = null;
        if (input) { input.value = ""; input.placeholder = "Add your reply..."; }
        sendBtn.hidden = true;
        drawPost();
      } catch (err) {
        toast(err?.message || "Couldn’t send your reply.");
      } finally {
        if (isCurrent() && sendBtn) sendBtn.disabled = false;
      }
    });

    sheet.onclick = event => { if (event.target === sheet) close(); };
    sheet.onkeydown = event => { if (event.key === "Escape") close(); };
    drawReplies();
    void hydrateLocalMedia(sheet);
  };

  drawPost();
  if (focusReply) requestAnimationFrame(() => sheet.querySelector("#cpd-reply-input")?.focus());
  if (api.cloudPost(postId)) {
    void api.loadCloudPostComments(postId).then(() => {
      loadingComments = false;
      if (isCurrent()) drawPost();
    }).catch(() => {
      loadingComments = false;
      if (isCurrent()) drawReplies();
    });
  }
}
function openNotifications() {
  if (tab === "notes") return;
  if (hasPendingSettingsChanges && !confirm("Discard your unsaved settings changes?")) return;
  hasPendingSettingsChanges = false;
  notificationsOrigin = captureNavigationState();
  notificationsReturnStack = [];
  tab = "notes";
  profileId = null;
  chatId = null;
  viewer = null;
  settingsView = "home";
  void Promise.all([loadAccountNotifications({ force: true }), api.refreshCloudRelationships({ force: true })])
    .then(() => { if (tab === "notes") render(); }).catch(() => { if (tab === "notes") render(); });
  render();
}
function backFromNotificationDetail() {
  const previous = notificationsReturnStack.pop();
  if (!previous) return false;
  restoreNavigationState(previous);
  render();
  return true;
}
function leaveNotifications() {
  const previous = notificationsOrigin || { tab: "updates", homeView, homeTopic, profileId: null, profileMode, chatId: null, profileReturnChatId: null, viewer: null, settingsView };
  notificationsOrigin = null;
  notificationsReturnStack = [];
  restoreNavigationState(previous);
  render();
}
let toolsOwner=null,toolsReady=false,toolsLoading=false,toolsAttempt=0;
function ensureAccountTools(){
  const account=api.cloudAccountId();
  if(account!==toolsOwner){toolsOwner=account;toolsReady=false;toolsLoading=false;toolsAttempt=0;resetAccountTools();}
  if(!account||toolsReady||toolsLoading||Date.now()-toolsAttempt<30000)return;
  toolsLoading=true;toolsAttempt=Date.now();
  void loadAccountTools().then(()=>{
    if(api.cloudAccountId()!==account)return;
    toolsReady=true;
    mutate(db=>{const user=db.users.find(u=>u.id===api.me()?.id);if(user)user.professional={...getAccountTools()};});
    render();
  }).catch(()=>{}).finally(()=>{if(api.cloudAccountId()===account)toolsLoading=false;});
}
window.addEventListener("oldtime-account-tools",()=>{
  if(!api.me())return;
  mutate(db=>{const user=db.users.find(u=>u.id===api.me().id);if(user)user.professional={...getAccountTools()};});
  // The switching screen controls its own navigation; do not unmount its
  // confirmation/success flow before the successful handler completes.
});
function navigateMainSection(section) {
  if (hasPendingSettingsChanges && !confirm("Discard your unsaved settings changes?")) return;
  hasPendingSettingsChanges = false;
  placesViewerReturnState = null;
  placesViewerReturnStackDepth = null;
  if (section === "blast") section = "communities";
  if (!["updates", "communities", "search", "chat", "notes", "stories", "story-page", "profile"].includes(section)) section = "updates";
  const nextTab = section === "profile" ? "updates" : section;
  if (tab !== nextTab || profileId || chatId || viewer) {
    navigationStack.push(captureNavigationState());
  }
  if (section === "updates" && homeView === "nearby") {
    selectedPlace = null;
    homeView = "following";
    homeTopic = "all";
    placeFeedRequestId++;
    disposePlaceDetailMap();
  }
  profileReturnChatId = null;
  notificationsOrigin = null;
  notificationsReturnStack = [];
  tab = nextTab;
  if (section !== "stories") {
    storiesSearchOpen = false;
    storiesSearchQuery = "";
  }
  settingsView = "home";
  viewer = null;
  viewerSource = "";
  if (section === "profile") { profileId = api.me().id; tab = "updates"; profileMode = "posts"; }
  else { chatId = null; profileId = null; }
  render();
}

bindSectionSwipes({
  root: app,
  current: () => tab === "updates" && !profileId ? homeView : app.querySelector(".nav:not(.nav-hidden) [data-tab].on")?.dataset.tab,
  sections: () => tab === "updates" && !profileId ? ["explore", "following", "nearby"] : ["updates", "communities", "chat", "story-page", "profile"],
  enabled: () => !!api.me() && !chatId && !viewer &&
    !!app.querySelector(".nav:not(.nav-hidden) [data-tab].on") &&
    !document.querySelector("#sheet.on,#storyview.on,.creative-editor,.app-drawer.on,.emoji-overlay,.gob,.ch-back,.pp-back,details[open]") &&
    !document.activeElement?.matches("input,textarea,select,[contenteditable=true]"),
  navigate: section => { if (tab === "updates" && !profileId) { homeView = section; render(); } else navigateMainSection(section); },
});

// Strict startup gate: prevent login screen, empty states, or wrong tabs from
// briefly flashing before initial auth/session and first-screen state resolve.
let isAppInitializing = true;
let feedPredictivePreloadCleanup = null;

function render() {
  if (isAppInitializing) return;
  storiesPreviewObserver?.disconnect();
  storiesPreviewObserver = null;
  profileMoreObserver?.disconnect();
  profileMoreObserver = null;
  feedPredictivePreloadCleanup?.();
  feedPredictivePreloadCleanup = null;
  if (tab !== "communities") unmountCommunityHub();
  try {
    return renderScreen();
  } catch (error) {
    console.error("An Oldtime screen could not be rendered.", error);
    const content = `<section class="screen on"><div class="screen-retry" role="alert"><h1>Couldn’t open this screen</h1><p>Your content hasn’t been changed.</p><button type="button" id="screen-retry">Try again</button></div></section>`;
    try { shell(content, "light"); }
    catch { app.innerHTML = content; }
    app.querySelector("#screen-retry").onclick = () => render();
  }
}
let activePasswordRecoveryToken = "";
let authNotice = "";
window.addEventListener("hashchange", () => {
  const recoveryToken = new URLSearchParams(location.hash.slice(1)).get("password-reset");
  if (!recoveryToken) return;
  activePasswordRecoveryToken = recoveryToken;
  render();
});
function liveRadioCallbacks() {
  return {
    getAuthToken: () => api.cloudAccessToken(),
    getCurrentUser: () => {
      const me = api.me();
      if (!me) return null;
      return {
        id: me.cloudAccountId || me.id,
        username: me.username || "",
        displayName: me.name || me.username || "Member",
        avatar: me.avatar || "",
      };
    },
    openFacepop: ({ stationId, save, onSaved }) => {
      const me = api.me() || {};
      const authorId = me.cloudAccountId || me.id || "";
      openFacepopCapture({
        postId: `radio-${stationId}`,
        author: {
          id: authorId,
          username: me.username || "member",
          name: me.name || me.username || "Member",
        },
        esc,
        openEmojiPicker,
        toast,
        saveRemotely: entry => save({ emoji: entry.emoji, photoDataUrl: entry.photoUrl }),
        onSaved,
      });
    },
    onOpenVerification: () => {
      void navigateFromDrawer("blue-badge");
    },
    onToast: message => toast(message),
  };
}
function liveRadioScreenKey() {
  return [
    tab,
    profileId || "",
    chatId || "",
    viewer?.id || "",
    tab === "updates" ? `${homeView}:${homeTopic}` : "",
    tab === "stories" ? storiesLibrarySection : "",
    tab === "settings" ? settingsView : "",
  ].join("|");
}
function renderScreen() {
  if (!activePasswordRecoveryToken) {
    const recoveryToken = new URLSearchParams(location.hash.slice(1)).get("password-reset");
    if (recoveryToken) {
      activePasswordRecoveryToken = recoveryToken;
      history.replaceState(history.state, "", `${location.pathname}${location.search}`);
    }
  }
  if (activePasswordRecoveryToken) return passwordRecoveryReset(activePasswordRecoveryToken);
  if (tab !== "search" && placeDetailMapHost?.hasAttribute("data-search-place-map")) disposePlaceDetailMap();
  if (libraryPage && !(tab === "settings" && ["saved","archive"].includes(settingsView))) {
    libraryPage.close(); libraryPage = null;
  }
  if (document.querySelector(".emoji-overlay")) {
    deferredEmojiRender = true;
    return;
  }
  chatRenderGeneration++;
  deferredEmojiRender = false;
  if (tab === "profile") tab = "updates";
  if (!["updates", "communities", "search", "chat", "stories", "story-page", "notes", "settings", "profile-edit", ...ACCOUNT_TOOL_ROUTES, ...CREATOR_TOOL_ROUTES].includes(tab)) {
    tab = "updates";
    profileId = null;
    chatId = null;
    viewer = null;
    settingsView = "home";
  }
  if (!app.dataset.carouselChangeListener) {
    app.addEventListener("creative-carousel-change", event => {
      const { id, index } = event.detail || {};
      if (id) carouselIndex[id] = Number(index) || 0;
    });
    app.dataset.carouselChangeListener = "true";
  }
  const relationshipAccount = api.cloudAccountId() || api.me()?.id || null;
  if (homeSessionOwnerId !== relationshipAccount) {
    homeSessionOwnerId = relationshipAccount;
    homeIgnoredPostIds = new Set();
    homeIgnoredCreatorIds = new Set();
    homeCloseFriendsOwnerId = "";
    homeCloseFriendsIds = [];
    homeCloseFriendsRequestOwnerId = "";
    homeCloseFriendsRequest = null;
    muted = readFeedSoundMuted(relationshipAccount);
    syncFeedSoundControls();
  }
  if (relationshipAccount && !api.cloudRelationshipsLoaded() && !api.cloudRelationshipsLoading()) {
    void api.refreshCloudRelationships().then(() => {
      if (relationshipAccount === api.cloudAccountId()) render();
    }).catch(() => {});
  }
  registerOwnActivityContent();
  void loadAccountNotifications().then(changed => { if (changed) render(); })
    .catch(() => { if (tab === "notes") render(); });
  const creatorAccount = api.cloudAccountId();
  if (creatorAccount !== creatorSessionAccount) {
    closeProfileShare?.();
    closeProfileShare = null;
    // Never greet an account with no follows with an empty Following screen.
    // This is only the account-entry default; explicit tab choices stay intact.
    homeView = defaultHomeView(api.me());
    resetCreatorScreenState();
    resetCreatorAnnouncements();
    if (peopleSearchTimer) clearTimeout(peopleSearchTimer);
    peopleSearchTimer = null;
    peopleSearchRequestId++;
    peopleSearch = { query: "", status: "idle", profiles: [], error: "" };
    searchQ = "";
    creatorSessionAccount = creatorAccount;
  }
    if (!api.me() || !api.cloudAccountId()) { unmountLiveRadio(); resetCreatorAnnouncements(); return auth(); }
  const stateOwner = api.cloudAccountId();
  if (stateOwner && !api.cloudAccountStateLoaded() && !api.cloudAccountStateLoading() &&
    app.dataset.accountStateAttempt !== stateOwner) {
    app.dataset.accountStateAttempt = stateOwner;
    void api.loadCloudAccountState().then(() => {
      if (api.cloudAccountId() === stateOwner) render();
    }).catch(error => toast(error.message || "Your saved account data could not be loaded."));
  }
  if (!app.dataset.accountStateErrorListener) {
    window.addEventListener("oldtime-account-state-error", event =>
      toast(event.detail?.message || "Saved account data could not be synchronized."));
    app.dataset.accountStateErrorListener = "true";
  }
   if (pendingProfileUsername) void resolvePendingProfileLink();
   if (pendingStoryId) void resolvePendingStoryLink();
   if(pendingPlaceId)queueMicrotask(resolvePendingPlaceLink);
  mountComms({ toast, esc });
  mountNewHeightsSocial({
    toast,
    openNewHeights: (opts) => launchOldTimePace(opts),
    sendRunCardToFriend: async (friend, cardPayload) => {
      if (!friend?.id || !cardPayload) return;
      try {
        const chatMod = loadedChatModule || (await loadChatModule());
        chatMod.sendDirectRunCard?.(friend.id, encodeRunChatCard(cardPayload));
      } catch {}
    },
  });
  homePullToRefreshCleanup?.();
  homePullToRefreshCleanup = null;
  syncLiveRadioMount(null, liveRadioCallbacks(), liveRadioScreenKey());
  if (viewer) return postViewer(viewer);
  const toolsContext = { shell, app, esc, toast, navigate: navigateFromDrawer,
    back: () => { if (!navigateBack()) navigateFromDrawer("settings"); } };
  if (ACCOUNT_TOOL_ROUTES.includes(tab)) return renderAccountToolsScreen(tab, toolsContext);
  if (CREATOR_TOOL_ROUTES.includes(tab)) return renderCreatorScreen(tab, toolsContext);
  if (tab === "notes") return notes();
  if (tab === "settings") return settings();
  if (tab === "updates" && profileId) return profile(profileId);
  if (tab === "updates") return updates();
  if (tab === "chat") return chatId ? thread(chatId) : chats();
  if (tab === "search") return search();
  if (tab === "stories") return storiesLibrary();
  if (tab === "story-page") return storyHubPage();
  if (tab === "communities") return communities();
  if (tab === "profile-edit") return editProfilePage();
  updates();
}
function storiesLibrarySearchResults(groups, query = "") {
  const normalizedQuery = String(query || "").trim().toLocaleLowerCase().replace(/^@/, "");
  const matches = groups.filter(group => {
    const username = String(group.person?.username || "").toLocaleLowerCase();
    const name = String(group.name || "").toLocaleLowerCase();
    return !normalizedQuery || name.includes(normalizedQuery) || username.includes(normalizedQuery);
  });
  if (!matches.length) {
    return `<p class="stories-search-empty" role="status">${normalizedQuery ? "No friends with active Stories match that search." : "No friends have active Stories right now."}</p>`;
  }
  return matches.map(group => {
    const username = String(group.person?.username || "");
    const newest = group.items[0];
    return `<button type="button" class="stories-search-person" data-stories-search-result="${esc(group.authorId)}" data-stories-search-item="${esc(newest?.id || "")}">
      <span class="stories-search-avatar">${profileNavigationAvatarMarkup(group.person)}</span>
      <span class="stories-search-person-copy"><b>${esc(group.name)}</b><small>${username ? `@${esc(username)} · ` : ""}${group.items.length} active ${group.items.length === 1 ? "Story" : "Stories"}</small></span>
    </button>`;
  }).join("");
}
function storyHubPage() {
  refreshCloudStoriesWhenNeeded();
  const me = api.me();
  const closeFriendsOwnerId = api.cloudAccountId();
  if (api.authMode() === "cloud" && closeFriendsOwnerId &&
      closeFriendsOwnerId !== homeCloseFriendsOwnerId &&
      homeCloseFriendsRequestOwnerId !== closeFriendsOwnerId) {
    homeCloseFriendsRequestOwnerId = closeFriendsOwnerId;
    homeCloseFriendsRequest = api.refreshCloudCloseFriends().then(ids => {
      if (api.cloudAccountId() !== closeFriendsOwnerId) return;
      homeCloseFriendsOwnerId = closeFriendsOwnerId;
      homeCloseFriendsIds = [...ids];
      if (tab === "story-page") render();
    }).catch(() => {}).finally(() => {
      if (homeCloseFriendsRequestOwnerId === closeFriendsOwnerId) {
        homeCloseFriendsRequestOwnerId = "";
        homeCloseFriendsRequest = null;
      }
    });
  }

  const storyItems = api.stories();
  const storyById = new Map(storyItems.map(story => [String(story.id), story]));
  const groups = buildHomeStoryGroups({
    stories: storyItems,
    me,
    user: id => api.user(id),
    isStoryActive,
    canSeeStory: story => api.canSeeStory(story),
    blocked: (a, b) => api.blocked(a, b),
    interactionAt: homeStoryInteractionAt,
  }).map(group => ({
    ...group,
    items: group.items.map(item => {
      const story = storyById.get(String(item.id));
      const media = story && !story.cloud && story.kind !== "video"
        ? resolveStoryMedia(story, id => api.post(id))
        : "";
      return { ...item, previewUrl: media };
    }),
  }));

  const closeFriendIds = new Set(api.authMode() === "cloud"
    ? api.cloudCloseFriends()
    : (me?.closeFriends || []));

  const closeFriendGroups = groups.map(group => ({
    ...group,
    items: group.items.filter(item => {
      const story = storyById.get(String(item.id));
      if (group.isMine) {
        const audience = String(story?.visibility || story?.audience || "").toLowerCase().replace(/_/g, "-");
        return audience === "close-friends";
      }
      return closeFriendIds.has(group.authorId);
    }),
  })).filter(group => group.items.length > 0);

  const discoverItems = (api.db().posts || [])
    .filter(post => {
      if (!post?.id || !post?.author) return false;
      if (post.hidden || post.archived) return false;
      if (isCommunitySurfacePost(post)) return false;
      if (api.blocked(me?.id, post.author) || api.blocked(post.author, me?.id)) return false;
      if (!api.canSee(post.author)) return false;
      const preview = post.poster || post.image || (Array.isArray(post.media) && post.media[0]?.url) || "";
      return Boolean(preview);
    })
    .sort((a, b) => (Number(b.created) || 0) - (Number(a.created) || 0))
    .slice(0, 12)
    .map(post => {
      const author = api.user(post.author);
      const rawPreview = post.poster || post.image || (Array.isArray(post.media) && post.media[0]?.url) || "";
      const previewUrl = renderMediaUrl(rawPreview) || rawPreview;
      return {
        id: String(post.id),
        authorId: String(post.author),
        author,
        authorName: author?.name || author?.username || "Member",
        caption: String(post.caption || post.title || post.text || "").trim(),
        previewUrl,
      };
    })
    .filter(item => Boolean(item.previewUrl));

  const noteFriends = (api.db().users || []).filter(person => {
    const id = String(person?.id || "");
    if (!id || id === String(me?.id || "")) return false;
    if (!hasActiveAvatarNote(person)) return false;
    if (api.blocked(me?.id, id) || api.blocked(id, me?.id) || !api.canSee(id)) return false;
    if (storyHubCloseFriendsOnly && !closeFriendIds.has(id)) return false;
    return true;
  });

  shell(renderStoryHubPage({
    me,
    groups,
    closeFriendGroups,
    noteFriends,
    discoverItems,
    closeFriendsOnly: storyHubCloseFriendsOnly,
    mediaSource: profileMediaSource,
    esc,
  }), "");
  syncLiveRadioMount(app.querySelector("#oldtime-radio-bar-mount"), liveRadioCallbacks(), liveRadioScreenKey());

  const openCreateStory = () => {
    import("./status-capture.js")
      .then(({ openStatusCapture }) => openStatusCapture({
        source: "camera",
        toast,
        onPosted: () => render(),
      }))
      .catch(error => {
        console.warn("Story camera could not open", error);
        toast("We couldn’t open the Story camera. Please try again.");
      });
  };

  app.querySelectorAll("[data-sh-open-profile]").forEach(btn => {
    btn.onclick = () => {
      const myId = api.me()?.id;
      if (myId) navigateToProfile(myId);
    };
  });
  app.querySelectorAll("[data-sh-open-places]").forEach(btn => {
    btn.onclick = () => openUnifiedPlacesFor(null);
  });
  app.querySelectorAll("[data-sh-open-live-sports]").forEach(btn => {
    btn.onclick = () => {
      const me = api.me();
      openLiveSportsFeed({
        currentUser: me ? { id: me.id, username: me.username, name: me.name, avatar: me.avatar } : null,
        onOpenProfile: () => {
          const myId = api.me()?.id;
          if (myId) navigateToProfile(myId);
        },
      });
    };
  });
  app.querySelectorAll("[data-sh-go-live], [data-go-on-air]").forEach(btn => {
    btn.onclick = () => openLiveRadioComposer();
  });
  app.querySelectorAll("[data-avatar-note-edit]").forEach(btn => {
    btn.onclick = event => {
      event.stopPropagation();
      editProfileNote();
    };
  });
  app.querySelectorAll("[data-avatar-note-view]").forEach(btn => {
    btn.onclick = event => {
      event.stopPropagation();
      const targetPerson = api.user(btn.dataset.avatarNoteView);
      if (!targetPerson) return;
      openAvatarNoteViewer({
        person: targetPerson,
        app,
        esc,
        mediaSource: avatarMediaSource,
        onOpenProfile: uid => navigateToProfile(uid),
        toast,
        onReply: async (target, replyText, noteText) => {
          const chatMod = loadedChatModule || (await loadChatModule());
          chatMod.sendDirectRunCard?.(target.id, `Replying to note “${noteText}”: ${replyText}`);
        },
      });
    };
  });
  app.querySelectorAll("[data-sh-create-story]").forEach(btn => {
    btn.onclick = openCreateStory;
  });
  app.querySelectorAll("[data-sh-toggle-close-friends]").forEach(btn => {
    btn.onclick = () => {
      storyHubCloseFriendsOnly = !storyHubCloseFriendsOnly;
      render();
    };
  });
  app.querySelectorAll("[data-sh-manage-close-friends]").forEach(btn => {
    btn.onclick = () => {
      navigationStack.push(captureNavigationState());
      settingsViewStack.length = 0;
      tab = "settings";
      settingsView = "close-friends";
      profileId = null;
      chatId = null;
      viewer = null;
      render();
    };
  });
  app.querySelectorAll("[data-sh-find-friends]").forEach(btn => {
    btn.onclick = () => {
      openFindFriendsScreen({
        api,
        me: api.me(),
        esc,
        mediaSource: profileMediaSource,
        dismissedSet: dismissedSuggestedAccounts,
        onFollow: id => follow(id, { rerender: false }),
        onProfile: id => navigateToProfile(id),
        onOpenPost: (postId, userId) => {
          const post = api.post(postId);
          if (post) {
            viewer = { id: postId, from: "story-page", userId };
            render();
          } else if (userId) {
            navigateToProfile(userId);
          }
        },
        onScanProfile: username => openProfileUsername(username),
        shareExternally,
        toast,
        onClose: () => render(),
      });
    };
  });
  app.querySelectorAll("[data-sh-open-story]").forEach(btn => {
    btn.onclick = () => {
      openStory(btn.dataset.shOpenStory, null, { source: "home" });
    };
  });
  app.querySelectorAll("[data-sh-open-post]").forEach(btn => {
    btn.onclick = () => {
      const postId = btn.dataset.shOpenPost || "";
      const authorId = btn.dataset.shPostAuthor || "";
      const post = api.post(postId);
      if (post) {
        viewer = { id: postId, from: "story-page", userId: authorId || post.author };
        render();
      } else if (authorId) {
        navigateToProfile(authorId);
      }
    };
  });

  const loadHubPreview = async card => {
    if (!card.isConnected || card.dataset.previewRequested) return;
    const story = storyById.get(String(card.dataset.shStoryCard || ""));
    if (!story?.cloud || !story.hasMedia || story.kind === "video") return;
    card.dataset.previewRequested = "true";
    try {
      const preview = await api.loadCloudStoryPreview(story.id);
      const url = preview?.thumbnailUrl || preview?.url || "";
      if (!card.isConnected || !url) return;
      const placeholder = card.querySelector(".sh-card-media--fallback");
      if (!placeholder) return;
      const image = document.createElement("img");
      image.className = "sh-card-media";
      image.alt = "";
      image.loading = "lazy";
      image.src = url;
      placeholder.replaceWith(image);
    } catch {}
  };
  const hubCards = [...app.querySelectorAll("[data-sh-story-card]")];
  if (typeof IntersectionObserver === "function" && hubCards.length) {
    storiesPreviewObserver = new IntersectionObserver(entries => {
      entries.filter(entry => entry.isIntersecting).forEach(entry => {
        storiesPreviewObserver?.unobserve(entry.target);
        loadHubPreview(entry.target);
      });
    }, { root: app.querySelector(".sh-scroll"), rootMargin: "160px 0px" });
    hubCards.forEach(card => storiesPreviewObserver.observe(card));
  } else {
    hubCards.forEach(loadHubPreview);
  }
}
function storiesLibrary() {
  refreshCloudStoriesWhenNeeded();
  const me = api.me();
  const closeFriendsOwnerId = api.cloudAccountId();
  if (api.authMode() === "cloud" && closeFriendsOwnerId &&
      closeFriendsOwnerId !== homeCloseFriendsOwnerId &&
      homeCloseFriendsRequestOwnerId !== closeFriendsOwnerId) {
    homeCloseFriendsRequestOwnerId = closeFriendsOwnerId;
    homeCloseFriendsRequest = api.refreshCloudCloseFriends().then(ids => {
      if (api.cloudAccountId() !== closeFriendsOwnerId) return;
      homeCloseFriendsOwnerId = closeFriendsOwnerId;
      homeCloseFriendsIds = [...ids];
      if (tab === "stories") render();
    }).catch(() => {
      if (api.cloudAccountId() === closeFriendsOwnerId) toast("Close Friends could not be loaded.");
    }).finally(() => {
      if (homeCloseFriendsRequestOwnerId === closeFriendsOwnerId) {
        homeCloseFriendsRequestOwnerId = "";
        homeCloseFriendsRequest = null;
      }
    });
  }
  const storyItems = api.stories();
  const storyById = new Map(storyItems.map(story => [String(story.id), story]));
  const groups = buildHomeStoryGroups({
    stories: storyItems,
    me,
    user: id => api.user(id),
    isStoryActive,
    canSeeStory: story => api.canSeeStory(story),
    blocked: (a, b) => api.blocked(a, b),
    interactionAt: homeStoryInteractionAt,
  }).map(group => ({
    ...group,
    items: group.items.map(item => {
      const story = storyById.get(String(item.id));
      const media = story && !story.cloud && story.kind !== "video"
        ? resolveStoryMedia(story, id => api.post(id))
        : "";
      return { ...item, previewUrl: media };
    }),
  }));
  const closeFriendIds = new Set(api.authMode() === "cloud"
    ? api.cloudCloseFriends()
    : (me?.closeFriends || []));
  const closeFriendGroups = groups.map(group => ({
    ...group,
    items: group.items.filter(item => {
      const story = storyById.get(String(item.id));
      if (group.isMine) {
        const audience = String(story?.visibility || story?.audience || "").toLowerCase().replace(/_/g, "-");
        return audience === "close-friends";
      }
      return closeFriendIds.has(group.authorId);
    }),
  })).filter(group => group.items.length > 0);
  const notePeople = new Map();
  if (me?.id && String(me.profileNote || "").trim()) notePeople.set(me.id, me);
  for (const person of api.db().users || []) {
    const id = String(person?.id || "");
    if (!id || !String(person.profileNote || "").trim()) continue;
    if (id !== me?.id && (api.blocked(me?.id, id) || api.blocked(id, me?.id) || !api.canSee(id))) continue;
    notePeople.set(id, person);
  }
  const notes = [...notePeople.values()]
    .map(person => ({
      id: String(person.id),
      ownerId: String(me?.id || ""),
      name: String(person.id === me?.id ? "You" : person.name || person.username || "Member"),
      username: String(person.username || ""),
      text: String(person.profileNote || "").trim(),
      person,
    }))
    .sort((a, b) => Number(b.id === b.ownerId) - Number(a.id === a.ownerId) ||
      a.name.localeCompare(b.name));
  const searchLayer = storiesSearchOpen ? `<div class="stories-friend-search" role="dialog" aria-modal="true" aria-labelledby="stories-search-title">
    <header class="stories-friend-search-header">
      <button type="button" data-stories-search-close aria-label="Back to Stories">${ic.back}</button>
      <h2 id="stories-search-title">Find Stories</h2>
      <button type="button" data-stories-search-close aria-label="Close Story search">${ic.close}</button>
    </header>
    <label class="stories-friend-search-field">${ic.search}<input id="stories-friend-search-input" type="search" maxlength="80" placeholder="Search friends with active Stories" aria-label="Search friends with active Stories" value="${esc(storiesSearchQuery)}" autocomplete="off" /></label>
    <p class="stories-friend-search-hint">People you follow with visible active Stories</p>
    <div class="stories-friend-search-results" role="list">${storiesLibrarySearchResults(groups, storiesSearchQuery)}</div>
  </div>` : "";
  shell(`<section class="screen on stories-library-screen" data-scroll-context="stories-library">
     ${renderStoriesLibrary({
       groups,
       closeFriendGroups,
       notes,
       me: api.me(),
       section: storiesLibrarySection,
       esc,
       avatarMarkup: person => profileNavigationAvatarMarkup(person),
     })}
    ${searchLayer}
  </section>`, "light");
  syncLiveRadioMount(app.querySelector("#oldtime-radio-bar-mount"), liveRadioCallbacks(), liveRadioScreenKey());

  const openStoryPageCamera = (opts = {}) => {
    return import("./status-capture.js")
      .then(({ openStatusCapture }) => openStatusCapture({
        source: "camera",
        toast,
        ...opts,
        onPosted: (...args) => {
          opts.onPosted?.(...args);
          render();
        },
      }))
      .catch(error => {
        console.warn("Story camera could not open", error);
        toast("We couldn’t open the Story camera. Please try again.");
      });
  };
  const createStory = () => openStoryPageCamera();
  app.querySelectorAll("[data-stories-create]").forEach(button => { button.onclick = createStory; });
  app.querySelectorAll("[data-go-on-air]").forEach(button => {
    button.onclick = () => {
      openLiveRadioComposer();
    };
  });
  const openStoriesFindFriends = () => {
    openFindFriendsScreen({
      api,
      me: api.me(),
      esc,
      mediaSource: profileMediaSource,
      dismissedSet: dismissedSuggestedAccounts,
      onFollow: id => follow(id, { rerender: false }),
      onProfile: id => navigateToProfile(id),
      onOpenPost: (postId, userId) => {
        const post = api.post(postId);
        if (post) {
          viewer = { id: postId, from: "profile", userId };
          render();
        } else if (userId) {
          navigateToProfile(userId);
        }
      },
      onScanProfile: username => openProfileUsername(username),
      shareExternally,
      toast,
      onClose: () => render(),
    });
  };
  app.querySelectorAll("[data-stories-map]").forEach(button => {
    button.onclick = () => {
      openUnifiedPlacesFor(null);
    };
  });
  app.querySelectorAll("[data-stories-find-friends]").forEach(button => {
    button.onclick = openStoriesFindFriends;
  });
  app.querySelectorAll("[data-stories-section]").forEach(button => {
    button.onclick = () => {
      storiesLibrarySection = button.dataset.storiesSection || "stories";
      render();
    };
  });
  app.querySelector("[data-stories-manage-close-friends]")?.addEventListener("click", () => {
    navigationStack.push(captureNavigationState());
    settingsViewStack.length = 0;
    tab = "settings";
    settingsView = "close-friends";
    profileId = null;
    chatId = null;
    viewer = null;
    render();
  });
  app.querySelectorAll("[data-stories-note-edit]").forEach(button => {
    button.onclick = () => editProfileNote();
  });
  app.querySelectorAll("[data-stories-note-profile]").forEach(button => {
    button.onclick = () => navigateToProfile(button.dataset.storiesNoteProfile);
  });
  if (storiesLibrarySection === "notes") {
    bindStashedNotesInteractions(app.querySelector(".stories-library"), {
      notes,
      me: api.me(),
      avatarMarkup: person => profileNavigationAvatarMarkup(person),
      openVideoNoteCamera: ({ onCaptured, onClose } = {}) => {
        void openStoryPageCamera({
          mode: "video-note",
          maxRecordMs: 20_000,
          onVideoNoteCaptured: payload => onCaptured?.(payload),
          onClose: info => { if (!info?.posted) onClose?.(); },
        });
      },
      openPlacePicker,
      onSyncProfileNote: async text => {
        const clean = String(text || "").trim().slice(0, 60);
        if (api.authMode() === "cloud") {
          const current = await api.loadCloudAccountState();
          const account = api.me();
          const displayName = account?.displayName || account?.name;
          if (current?.profile && account?.username && displayName && account?.email) {
            await api.updateCloudAccountProfile({
              username: account.username,
              displayName,
              email: account.email,
              profile: { ...current.profile, profileNote: clean },
            });
          }
        } else {
          mutate(db => {
            const meUser = (db.users || []).find(u => u.id === api.me()?.id);
            if (meUser) meUser.profileNote = clean;
          });
        }
      },
      onSendNoteReply: (targetNote, message) => {
        const myId = api.me()?.id;
        const targetId = targetNote?.authorId;
        if (myId && targetId && targetId !== myId) {
          mutate(db => {
            let room = db.convos.find(c => !c.group && c.members.length === 2 && c.members.includes(myId) && c.members.includes(targetId));
            if (!room) {
              room = { id: "cv" + crypto.randomUUID(), members: [myId, targetId], title: "", messages: [], draft: "", pinnedIds: [], disappear: "off", mutedUntil: 0, wallpaper: "", locked: false, group: null };
              db.convos.unshift(room);
            }
            room.messages.push({
              id: "m" + crypto.randomUUID(),
              kind: "text",
              body: `Replied to your note: "${message}"`,
              created: Date.now(),
              author: myId,
              status: "sent",
              reactions: {},
              editHistory: [],
            });
          });
        }
      },
      onOpenProfile: uid => navigateToProfile(uid),
      onChanged: () => render(),
      toast,
    });
  }
  app.querySelectorAll("[data-stories-open]").forEach(button => {
    button.onclick = () => {
      const targetId = button.dataset.storiesStack === "true" ? null : (button.dataset.storiesItem || null);
      openStory(button.dataset.storiesOpen, targetId, { source: "home" });
    };
  });
  app.querySelectorAll("[data-stories-search]").forEach(button => {
    button.onclick = () => {
      storiesSearchOpen = true;
      storiesSearchQuery = "";
      render();
      requestAnimationFrame(() => app.querySelector("#stories-friend-search-input")?.focus({ preventScroll: true }));
    };
  });
  const searchLayerElement = app.querySelector(".stories-friend-search");
  if (searchLayerElement) {
    const input = searchLayerElement.querySelector("#stories-friend-search-input");
    const results = searchLayerElement.querySelector(".stories-friend-search-results");
    const closeSearch = () => {
      storiesSearchOpen = false;
      storiesSearchQuery = "";
      render();
      requestAnimationFrame(() => app.querySelector("[data-stories-search]")?.focus({ preventScroll: true }));
    };
    searchLayerElement.querySelectorAll("[data-stories-search-close]").forEach(button => { button.onclick = closeSearch; });
    searchLayerElement.onclick = event => { if (event.target === searchLayerElement) closeSearch(); };
    input?.addEventListener("input", () => {
      storiesSearchQuery = input.value;
      results.innerHTML = storiesLibrarySearchResults(groups, storiesSearchQuery);
      bindSearchResults();
    });
    const bindSearchResults = () => {
      results.querySelectorAll("[data-stories-search-result]").forEach(button => {
        button.onclick = () => {
          const authorId = button.dataset.storiesSearchResult || "";
          const storyId = button.dataset.storiesSearchItem || null;
          storiesSearchOpen = false;
          storiesSearchQuery = "";
          openStory(authorId, storyId, { source: "home" });
        };
      });
    };
    bindSearchResults();
    searchLayerElement.onkeydown = event => {
      if (event.key === "Escape") closeSearch();
    };
  }

  const loadPreview = async card => {
    if (!card.isConnected || card.dataset.previewRequested) return;
    const story = storyById.get(String(card.dataset.storiesItem || ""));
    if (!story?.cloud || !story.hasMedia || story.kind === "video") return;
    card.dataset.previewRequested = "true";
    try {
      const preview = await api.loadCloudStoryPreview(story.id);
      const url = preview?.thumbnailUrl || preview?.url || "";
      if (!card.isConnected || !url) return;
      const placeholder = card.querySelector(".stories-library-photo--quiet");
      if (!placeholder) return;
      const image = document.createElement("img");
      image.className = "stories-library-photo";
      image.alt = "";
      image.loading = "lazy";
      image.src = url;
      placeholder.replaceWith(image);
    } catch {
      // The card stays usable with its neutral media placeholder if preview loading fails.
    }
  };
  const previewCards = [...app.querySelectorAll(".stories-library-card")];
  if (typeof IntersectionObserver === "function") {
    storiesPreviewObserver = new IntersectionObserver(entries => {
      entries.filter(entry => entry.isIntersecting).forEach(entry => {
        storiesPreviewObserver?.unobserve(entry.target);
        void loadPreview(entry.target);
      });
    }, { root: app.querySelector(".stories-library-scroll"), rootMargin: "180px" });
    previewCards.forEach(card => storiesPreviewObserver.observe(card));
  } else {
    previewCards.slice(0, 12).forEach(card => { void loadPreview(card); });
  }
}
function auth() {
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", "#ffffff");
  app.innerHTML = loginMarkup(brandArtUrl);
  $("#auth-status").textContent = authNotice;
  authNotice = "";
  $("#forgot-password").onclick = event => {
    event.preventDefault();
    passwordRecoveryRequest();
  };
  void mountCognitoAction($("#cognito-sign-in"), { onError: message => { if ($("#err")) $("#err").textContent = message; } });
  $("#login-form").onsubmit = async event => {
    event.preventDefault();
    const button = $("#login");
    const error = $("#err");
    button.disabled = true;
    error.textContent = "";
    try {
      const mode = await api.login($("#email").value.trim(), $("#pass").value);
      render();
    } catch (e) {
      error.textContent = e.message;
    } finally {
      if (button.isConnected) button.disabled = false;
    }
  };
  $("#signup").onclick = signup;
}
function passwordRecoveryRequest() {
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", "#ffffff");
  app.innerHTML = passwordRecoveryRequestMarkup(brandArtUrl);
  $("#recovery-back").onclick = auth;
  $("#password-recovery-form").onsubmit = async event => {
    event.preventDefault();
    const button = $("#recovery-submit");
    const error = $("#recovery-error");
    const status = $("#recovery-status");
    button.disabled = true;
    error.textContent = "";
    status.textContent = "";
    try {
      const result = await api.requestPasswordRecovery($("#recovery-email").value.trim());
      status.textContent = result.message ||
        "If an Oldtime account uses that email, reset instructions will be sent shortly.";
    } catch (requestError) {
      error.textContent = requestError.message || "The reset request could not be sent. Try again.";
    } finally {
      if (button.isConnected) button.disabled = false;
    }
  };
}
function passwordRecoveryReset(token) {
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", "#ffffff");
  app.innerHTML = passwordRecoveryResetMarkup(brandArtUrl);
  $("#recovery-back").onclick = () => {
    activePasswordRecoveryToken = "";
    auth();
  };
  $("#password-reset-form").onsubmit = async event => {
    event.preventDefault();
    const button = $("#recovery-submit");
    const error = $("#recovery-error");
    const password = $("#reset-password").value;
    const confirmation = $("#reset-password-confirm").value;
    error.textContent = "";
    if (password !== confirmation) {
      error.textContent = "Those passwords don’t match.";
      return;
    }
    button.disabled = true;
    try {
      await api.confirmPasswordRecovery(token, password);
      activePasswordRecoveryToken = "";
      api.logout();
      authNotice = "Your password has been reset. Sign in with your new password.";
      auth();
    } catch (resetError) {
      error.textContent = resetError.message || "This reset link could not be used. Request another.";
    } finally {
      if (button.isConnected) button.disabled = false;
    }
  };
}
function signup() {
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", "#ffffff");
  app.innerHTML = signupMarkup(brandArtUrl, PROFILE_INTERESTS);
  const signupInterests = new Set();
  const interestCount = $("#su-interest-count");
  const paintInterests = () => {
    interestCount.textContent = signupInterestsCountLabel(signupInterests.size);
    interestCount.classList.toggle("is-ready", signupInterests.size > 0);
    const next = document.querySelector(".signup-interests-step .signup-next");
    if (next) next.textContent = signupInterests.size ? "Continue" : "Skip for now";
  };
  bindInterestPicker({
    root: $(".signup-interest-dropdown"),
    selected: signupInterests,
    catalog: PROFILE_INTERESTS,
    max: SIGNUP_INTERESTS_MAX,
    min: 0,
    attribute: "data-signup-interest",
    optionClass: "signup-interest",
    onChange: () => {
      paintInterests();
      if ($("#err")) $("#err").textContent = "";
    },
  });
  void mountCognitoAction($("#cognito-sign-in"), { onError: message => { if ($("#err")) $("#err").textContent = message; } });
  $("#back").onclick = auth;
  const error = $("#err");
  const status = $("#signup-status");
  const steps = [...document.querySelectorAll(".signup-step")];
  const stepTitles = ["What’s your name?", "What’s your email?", "What’s your birthday?", "What are you into?", "Create a password"];
  const stepLedes = [
    "Enter the name you use in real life.",
    "Choose an email and a username for your account.",
    "Oldtime is for people 16 and older. Your birthday stays private.",
    "Interests are optional. Choose any now, or skip and add them later.",
    "Use at least 8 characters.",
  ];
  let currentStep = 0;
  let verificationPending = false;
  const stepBack = $("#signup-step-back");
  const title = $("#signup-title");
  const lede = $("#signup-lede");
  const showStep = index => {
    currentStep = index;
    steps.forEach((section, sectionIndex) => { section.hidden = sectionIndex !== currentStep; });
    title.textContent = stepTitles[currentStep];
    lede.textContent = stepLedes[currentStep];
    stepBack.hidden = currentStep === 0;
    error.textContent = "";
  };
  const validateStep = () => {
    const fields = [...steps[currentStep].querySelectorAll("input")];
    if (currentStep === 2) {
      const ageError = signupAgeError($("#su-birthday").value);
      if (ageError) {
        error.textContent = ageError;
        $("#su-birthday").focus();
        return false;
      }
    }
    if (steps[currentStep].classList.contains("signup-interests-step")) {
      const interestError = signupInterestsError(signupInterests, PROFILE_INTERESTS);
      if (interestError) {
        error.textContent = interestError;
        document.querySelector("[data-signup-interest]")?.focus();
        return false;
      }
    }
    const invalid = fields.find(field => !field.checkValidity());
    if (invalid) {
      error.textContent = invalid.validationMessage || "Check this detail and try again.";
      invalid.focus();
      return false;
    }
    return true;
  };
  const birthday = $("#su-birthday");
  document.querySelectorAll(".signup-next").forEach(button => {
    button.onclick = () => {
      if (validateStep()) showStep(Math.min(currentStep + 1, steps.length - 1));
    };
  });
  stepBack.onclick = () => showStep(Math.max(0, currentStep - 1));
  showStep(0);
  $("#signup-form").onsubmit = async event => {
    event.preventDefault();
    if (currentStep < steps.length - 1) {
      if (validateStep()) showStep(currentStep + 1);
      return;
    }
    if (!validateStep()) return;
    const interestError = signupInterestsError(signupInterests, PROFILE_INTERESTS);
    if (interestError) { showStep(steps.findIndex(step => step.classList.contains("signup-interests-step"))); error.textContent = interestError; return; }
    const button = $("#go");
    const username = $("#su-user").value.trim();
    button.disabled = true;
    error.textContent = "";
    status.textContent = "";
    try {
      const name = `${$("#su-first").value.trim()} ${$("#su-last").value.trim()}`.trim();
      const result = await api.signup({
        email: $("#su-email").value.trim(),
        username,
        name,
        birthday: birthday.value,
        password: $("#su-pass").value,
        interests: normalizeSignupInterests(signupInterests, PROFILE_INTERESTS),
        followOldtime: $("#su-follow-oldtime").checked === true,
      });
      if (result === "pending") {
        verificationPending = true;
        status.textContent = "Check your email and open the verification link to finish creating @oldtime. Then return here and log in.";
        button.textContent = "Email sent";
        return;
      }
      render();
    } catch (e) {
      error.textContent = e.message;
    } finally {
      if (button.isConnected) button.disabled = verificationPending;
    }
  };
}
function updates() {
  if (homeView !== "nearby") homeTopic = "all";
  feedPageObserver?.disconnect();
  feedPageObserver = null;
  homePullToRefreshCleanup?.();
  homePullToRefreshCleanup = null;
  const initialCloudStatus = api.cloudFeedStatus();
  if (api.authMode() === "cloud" && !initialCloudStatus.loaded && !initialCloudStatus.loading && !initialCloudStatus.error) {
    const feedStartedAt = performance.now();
    void api.refreshCloudFeed().then(() => {
      if (tab === "updates" && settingsView === "home") {
        const responseAt = performance.now();
        render();
        if (shouldMeasureClientPerformance()) requestAnimationFrame(() => {
          if (tab !== "updates" || settingsView !== "home") return;
          const paintedAt = performance.now();
          reportClientPerformance(requestCloudApi, "feed", {
            fetchMs: responseAt - feedStartedAt,
            renderMs: paintedAt - responseAt,
            totalMs: paintedAt - feedStartedAt,
            ...readFeedServerTimings(performance.getEntriesByType("resource"), feedStartedAt),
          }, "success");
        });
      }
    }).catch(() => {
      if (tab === "updates" && settingsView === "home") {
        const responseAt = performance.now();
        render();
        if (shouldMeasureClientPerformance()) requestAnimationFrame(() => {
          if (tab !== "updates" || settingsView !== "home") return;
          const paintedAt = performance.now();
          reportClientPerformance(requestCloudApi, "feed", {
            fetchMs: responseAt - feedStartedAt,
            renderMs: paintedAt - responseAt,
            totalMs: paintedAt - feedStartedAt,
          }, "failure");
        });
      }
    });
  }
  const me = api.me();
  refreshCloudStoriesWhenNeeded();
  const posts = homePosts();
  const openedPost = viewer ? api.post(viewer) : null;
  const openedPostIsRelated = openedPost && (homeView === "following"
    ? followedAuthorPosts([openedPost], me).length > 0
    : homeView === "close-friends"
      ? (api.authMode() === "cloud" ? api.cloudCloseFriends() : (me?.closeFriends || [])).includes(openedPost.author)
    : relationshipPosts([openedPost], me).length > 0);
  if (openedPost && openedPostIsRelated && isFeedHomePost(openedPost) && !posts.some(post => post.id === openedPost.id)) {
    posts.unshift(openedPost);
  }
  const rectangularHomeFeed = homeView === "following" || homeView === "explore" || homeView === "close-friends";
  const areas = nearbyAreas();
  const allAreaCount = areas.reduce((sum, area) => sum + area.count, 0);
  const cloudStatus = api.cloudFeedStatus();
  const cloudFeedPager = cloudStatus.hasMore
    ? `<div class="feed-page-status" role="status">${cloudStatus.loading || homeFeedMorePending
      ? "Loading more posts…"
      : cloudStatus.error
        ? `Couldn’t load more posts. <button type="button" class="feed-page-action" id="cloud-feed-more">Retry</button>`
        : `<button type="button" class="feed-page-action" id="cloud-feed-more">Load more posts</button>`}</div>`
    : "";
  const visibleCloudPosts = api.cloudPosts();
  const cloudEmpty = api.authMode() === "cloud" && !visibleCloudPosts.length
    ? (cloudStatus.loading || (!cloudStatus.loaded && !cloudStatus.error))
      ? `<div class="feed-loading-skeletons" role="status" aria-label="Loading posts"><div class="ot-duo-loader is-page"><span class="ot-duo-loader-stage" aria-hidden="true"><i class="ot-duo-dot is-a"></i><i class="ot-duo-dot is-b"></i></span></div></div>`
      : cloudStatus.error
        ? `<div class="empty" role="status"><p>Couldn’t load online posts.</p><button type="button" id="cloud-feed-retry">Try again</button></div>`
        : null
    : null;
  const placesMarkup = homeView === "nearby"
    ? selectedPlace
      ? renderPlaceDetail({
          place: selectedPlace,
          profile: placeProfile.owner === api.me()?.id && placeProfile.data
            ? { ...placeProfile.data, ownReview: placeReviewDraft?.owner === api.me()?.id && placeReviewDraft?.placeId === selectedPlace.id
                ? { ...placeProfile.data.ownReview, ...placeReviewDraft } : placeProfile.data.ownReview } : null,
          profileLoading: placeProfile.status === "loading",
          profileError: placeProfile.error,
          profileTab: placeProfileTab,
          reviewSaving: placeReviewSaving,
          posts: placeFeed.posts.map(placeCardPost),
          personForPost: placeCardPerson,
          loading: placeFeed.status === "loading",
          loadingMore: placeFeed.status === "loadingMore",
          error: placeFeed.status === "error",
          moreError: placeFeed.moreError,
          hasMore: placeFeed.hasMore,
          attribution: placeFeed.attribution || placesBrowse.attribution,
          mapVisible: placesMapVisible,
          returnToPlaces: placeReturnTo === "places",
        })
      : renderPlacesBrowse({
          landing: placesBrowse.landing || {loved:[],nearby:[],suggested:[],trending:[]},
          location: {status:nearbyLocationStatus==="located"?"granted":nearbyLocationStatus,label:placesBrowse.locationLabel},
          personForPost: placeCardPerson,
          places: placesBrowse.places.map(item => ({
            ...item,
            previewReference: item.previewReference || null,
          })),
          posts: placeFeed.posts.map(placeCardPost),
          loading: ["idle", "loading"].includes(placeFeed.status),
          error: placeFeed.status === "error",
          attribution: placeFeed.attribution || placesBrowse.attribution,
          searchQuery: placesSearch.query,
          searchResults: placesSearch.results,
          searchLoading: placesSearch.status === "loading",
          searchError: placesSearch.status === "error",
          mapVisible: true,
          mapAvailable: true,
          activeCategory: snapPlaceCategory,
          drawerState: snapDrawerState,
          savedPlaceIds: [...snapSavedPlaceIds],
        })
    : "";
  const homeEmpty = homeTopic === "interests"
    ? `<div class="interest-feed-empty"><div class="interest-feed-mark" aria-hidden="true">◎</div><b>${me.interests?.length ? "Your interests, your feed" : "Find posts around what you love"}</b><p>${me.interests?.length ? "There aren’t any posts matching your interests yet. Add another interest or check back soon." : "Choose a few interests to personalize this feed and find people who share them."}</p><button type="button" id="edit-home-interests">${me.interests?.length ? "Edit interests" : "Choose interests"}</button></div>`
    : homeView === "nearby"
      ? `<div class="nearby-feed-empty"><div class="interest-feed-mark" aria-hidden="true">⌖</div><b>${esc(homeEmptyMessage(me))}</b><p>Pick an area or switch to all areas to find more posts.</p><button type="button" data-nearby-area="all">Explore all areas</button></div>`
     : homeTopic === "all" && homeView === "close-friends"
       ? `<div class="relationship-feed-empty" role="status"><b>Your Close Friends feed starts here</b><p>Posts from people you add to Close Friends will appear here.</p><button type="button" data-manage-close-friends>Manage Close Friends</button></div>`
     : homeTopic === "all" && homeView === "following"
      ? `<div class="relationship-feed-empty" role="status"><b>Your Following feed starts here</b><p>Follow friends and creators to see their posts here. Public posts from other accounts are in Discovery.</p><button type="button" data-tab="search">Find people to follow</button></div>`
    : homeTopic === "all" && homeView === "explore"
      ? `<div class="relationship-feed-empty" role="status"><b>Your Interests feed is getting started</b><p>Public posts from creators across Oldtime will appear here, ranked around your interests and activity.</p><button type="button" data-tab="search">Browse Discovery</button></div>`
    : `<div class="empty">${esc(homeEmptyMessage(me))}</div>`;
  const feedContent = homeView === "nearby"
    ? placesMarkup
    : rectangularHomeFeed
      ? posts.map(post => homeTimelinePostCard(post)).join("") || cloudEmpty || homeEmpty
      : posts.map((post, index) => postCard(post, "main") + (index === 2 && posts.length >= 4 ? `<div class="ev-feed-slot" id="ev-feed-slot" data-ev-slot data-managed-slot></div>` : "")).join("") || cloudEmpty || homeEmpty;
      shell(`<section class="screen on home-screen" data-places-view="${homeView === "nearby"}" data-rectangle-feed="${rectangularHomeFeed}" data-home-reference-feed="${rectangularHomeFeed}" data-scroll-context="home:${homeView}:${homeTopic}">
        <div class="feed" id="feed" data-scroll-preserve="home-feed">${feedContent}${homeView === "nearby" ? "" : cloudFeedPager}</div>
    ${homeView === "nearby" ? "" : `<header class="home-discovery-header">
      <div class="home-primary-row">
        <nav class="home-view-tabs" role="tablist" aria-label="Home feed views">
           ${HOME_VIEWS.map(view => `<button type="button" role="tab" class="home-view-tab ${homeView === view.id ? "on" : ""}" data-home-view="${view.id}" aria-selected="${homeView === view.id}" title="${view.label}">${view.label}</button>`).join("")}
         </nav>
        <span class="home-header-actions">
          <button class="icon home-camera-button" id="create-open" type="button" aria-label="Create" title="Create" data-testid="button-nav-create">${ic.navCamera}</button>
          <button class="icon home-notifications-button" id="notifications-open" aria-label="Notifications" title="Notifications">${ic.bell}${notificationBadgeMarkup(unreadNotificationCount(accountNotifications(), api.db().requests, api.db().friendRequests, me.id))}</button>
        </span>
      </div>
    </header>`}
  </section>`);
  syncLiveRadioMount(null, liveRadioCallbacks(), liveRadioScreenKey());
  const feedScroller = $("#feed");
  if (rectangularHomeFeed) {
    app.querySelectorAll("[data-home-feed-search]").forEach(button => {
      button.onclick = () => navigateMainSection("search");
    });
  }
  app.querySelectorAll("[data-feed-not-interested]").forEach(button => {
    button.onclick = async () => {
      const postId = button.dataset.feedNotInterested;
      const authorId = button.dataset.feedbackAuthor;
      const ownerId = api.cloudAccountId();
      if (!postId || !authorId || !ownerId || button.disabled) return;
      button.disabled = true;
      try {
        const { requestCloudApi } = await import("./store.js");
        await requestCloudApi("/api/feed/feedback", { method: "POST", body: { postId } });
        if (api.cloudAccountId() !== ownerId) return;
        const scrollTop = feedScroller?.scrollTop || 0;
        homeIgnoredPostIds.add(postId);
        homeIgnoredCreatorIds.add(authorId);
        toast("We’ll show fewer posts from this creator.");
        render();
        const refreshedFeed = $("#feed");
        if (refreshedFeed) refreshedFeed.scrollTop = scrollTop;
        void api.refreshCloudFeed("main").then(() => {
          if (api.cloudAccountId() !== ownerId || tab !== "updates" || settingsView !== "home") return;
          render();
          const latestFeed = $("#feed");
          if (latestFeed) latestFeed.scrollTop = scrollTop;
        }).catch(() => {});
      } catch (error) {
        button.disabled = false;
        toast(error?.message || "That recommendation could not be updated.");
      }
    };
  });
  $("#cloud-feed-retry") && ($("#cloud-feed-retry").onclick = async () => {
    try {
      await api.refreshCloudFeed(homeView === "following" ? "following" : "main");
      render();
    }
    catch { render(); }
  });
  const loadMoreCloudPosts = async () => {
    const status = api.cloudFeedStatus();
    if (homeFeedMorePending || !status.hasMore) return;
    homeFeedMorePending = true;
    try {
      await api.loadMoreCloudFeed();
    }
    catch { /* The feed status retains the error and exposes a retry button. */ }
    finally {
      homeFeedMorePending = false;
      if (tab === "updates" && settingsView === "home") render();
    }
  };
  $("#cloud-feed-more")?.addEventListener("click", loadMoreCloudPosts);
  $("#edit-home-interests") && ($("#edit-home-interests").onclick = openEditProfile);
  app.querySelectorAll("[data-avatar-profile]").forEach(b => b.onclick = event => {
    event.stopPropagation();
    openPersonAvatar(b.dataset.avatarProfile);
  });
  const notificationsOpenButton = $("#notifications-open");
  if (notificationsOpenButton) notificationsOpenButton.onclick = openNotifications;
  const homeDrawerOpenButton = $("#home-drawer-open");
  if (homeDrawerOpenButton) homeDrawerOpenButton.onclick = openAppDrawer;
  app.querySelector("[data-manage-close-friends]")?.addEventListener("click", async () => {
    settingsView = "close-friends";
    await navigateFromDrawer("settings");
  });
  app.querySelectorAll("[data-home-view]").forEach(button => button.onclick = () => {
    const nextView = button.dataset.homeView;
    homeView = nextView;
    selectedPlace = null;
    placesMapVisible = true;
    placeFeedRequestId++;
    render();
  });
  app.querySelectorAll("[data-nearby-area]").forEach(button => button.onclick = () => {
    nearbyLocationRequestId++;
    nearbyCity = button.dataset.nearbyArea || "all";
    render();
  });
  app.querySelector("[data-nearby-locate]")?.addEventListener("click", requestNearbyLocation);
  bindPosts();
  bindPlacesActions();
  if (homeView !== "nearby") {
    if (feedScroller && posts.length) {
      feedPredictivePreloadCleanup = observeFeedPredictivePreload(feedScroller, posts, { ahead: 4 });
    }
  }
  if (homeView !== "nearby") mountEmailVerificationReminder(app.querySelector(".home-screen"), {
    isBusy: () => Boolean(storyUi || document.querySelector(".creative-editor") || $("#sheet")?.classList.contains("on") || tab !== "updates" || viewer),
    sheet: () => $("#sheet"), toast, esc,
  });
  if (homeView === "nearby" && !selectedPlace && placesBrowse.status === "idle") loadPlacesDiscovery();
  if (homeView === "nearby" && placeFeed.key !== activePlaceFeedKey()) loadPlaceFeed();
  const feedPager = $("#feed")?.querySelector(".feed-page-status");
  if (feedPager && cloudStatus.hasMore && !cloudStatus.loading && !cloudStatus.error &&
      api.authMode() === "cloud" && "IntersectionObserver" in window) {
    feedPageObserver = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) void loadMoreCloudPosts();
    }, { root: $("#feed"), rootMargin: feedPaginationRootMargin({ viewportHeight: window.innerHeight }) });
    feedPageObserver.observe(feedPager);
  }
  if (homeView !== "nearby" && feedScroller) {
    const homeScreenEl = app.querySelector(".home-screen");
    const homeHeaderEl = homeScreenEl?.querySelector(".home-discovery-header") || null;
    const activeView = homeView;
    const activeAccountId = api.cloudAccountId();
    homePullToRefreshCleanup = bindFeedPullToRefresh({
      screen: homeScreenEl,
      scroller: feedScroller,
      header: homeHeaderEl,
      isBusy: () => Boolean(
        storyUi ||
        document.querySelector(".creative-editor") ||
        $("#sheet")?.classList.contains("on") ||
        $("#storyview")?.classList.contains("on") ||
        document.querySelector(".app-drawer:not([hidden])") ||
        viewer
      ),
      onRefresh: async () => {
        const beforeIds = new Set(homePosts(activeView, homeTopic).map(post => post.id));
        const surface = activeView === "following" ? "following" : "main";
        if (api.authMode() === "cloud") {
          const tasks = [
            api.refreshCloudFeed(surface),
            api.refreshCloudStories().catch(() => {}),
          ];
          if (activeView === "close-friends") {
            tasks.push(api.refreshCloudCloseFriends().catch(() => {}));
          }
          await Promise.all(tasks);
        }
        const afterPosts = homePosts(activeView, homeTopic);
        const newCount = afterPosts.reduce((count, post) => count + (beforeIds.has(post.id) ? 0 : 1), 0);
        return {
          ok: true,
          newCount,
          label: newCount > 0
            ? `${newCount} new ${newCount === 1 ? "post" : "posts"}`
            : "Feed up to date",
        };
      },
      onSettled: result => {
        if (tab !== "updates" || settingsView !== "home" || homeView !== activeView || api.cloudAccountId() !== activeAccountId) return;
        if (!result?.ok) {
          toast(result?.error?.message || "Feed could not be refreshed.");
          return;
        }
        render();
        const freshFeed = $("#feed");
        if (freshFeed) freshFeed.scrollTop = 0;
      },
    });
  }
}
function observeVideos() {
  feedObserver?.disconnect();
  feedMetadataObserver?.disconnect();
  feedMetadataObserver = null;
  activeFeedVideo?.pause();
  activeFeedVideo = null;
  const vids = [...app.querySelectorAll(".clip video")];
  if (floatingVideoCleanup) { vids.forEach(video => video.pause()); return; }
  const feedRoot = $("#feed");
  let prefetchObserver = null;
  if (feedRoot && "IntersectionObserver" in window) {
    const queued = new Set();
    const queue = [];
    let pending = 0;
    const drainPrefetchQueue = () => {
      while (pending < 2 && queue.length) {
        const video = queue.shift();
        queued.delete(video);
        if (!video.isConnected) continue;
        prefetchObserver.unobserve(video);
        pending++;
        void prefetchFeedVideoMetadata(video, loadFeedVideo).finally(() => {
          pending--;
          drainPrefetchQueue();
        });
      }
    };
    prefetchObserver = new IntersectionObserver(entries => {
      if (!shouldPrefetchFeedVideo()) return;
      entries
        .filter(entry => entry.isIntersecting && !queued.has(entry.target))
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
        .forEach(entry => {
          queued.add(entry.target);
          queue.push(entry.target);
        });
      drainPrefetchQueue();
    }, {
      root: feedRoot,
      rootMargin: FEED_VIDEO_PREFETCH_ROOT_MARGIN,
      threshold: 0,
    });
    feedMetadataObserver = prefetchObserver;
  }
  const startPlayback = async v => {
    if (v.dataset.playbackStartPending === "true") return;
    v.dataset.playbackStartPending = "true";
    const measure = shouldMeasureClientPerformance() && !videoPerformanceSampleReported;
    const activatedAt = performance.now();
    let urlMs = 0;
    let playCallMs = null;
    let frameAt = null;
    let frameSignal = "none";
    let reportSent = false;
    let frameTimer = null;
    let playStartedAt = 0;
    const reportVideo = outcome => {
      if (!measure || reportSent || playCallMs === null) return;
      reportSent = true;
      videoPerformanceSampleReported = true;
      clearTimeout(frameTimer);
      const metrics = { urlMs, playCallMs };
      if (frameAt !== null) metrics.activeToFrameMs = frameAt - activatedAt;
      reportClientPerformance(requestCloudApi, "video", metrics, outcome, frameSignal);
    };
    const markFrame = signal => {
      if (reportSent) return;
      frameAt = performance.now();
      frameSignal = signal;
      reportVideo("frame");
    };
    try {
      if (isLocalMedia(v.dataset.localMedia) && !v.src) {
        const urlStartedAt = performance.now();
        let loaded = false;
        try {
          loaded = await loadFeedVideo(v);
          urlMs = performance.now() - urlStartedAt;
        } catch {
          urlMs = performance.now() - urlStartedAt;
          playCallMs = 0;
          reportVideo("url-error");
          return;
        }
        if (!loaded) {
          playCallMs = 0;
          reportVideo("url-error");
          return;
        }
      }
      if (activeFeedVideo !== v) return;
      playStartedAt = performance.now();
      if (measure) {
        if (typeof v.requestVideoFrameCallback === "function") {
          v.requestVideoFrameCallback(() => markFrame("video-frame"));
        } else if (v.readyState >= 2) {
          queueMicrotask(() => markFrame("loadeddata"));
        } else {
          v.addEventListener("loadeddata", () => markFrame("loadeddata"), { once: true });
        }
        v.addEventListener("error", () => {
          playCallMs ??= performance.now() - playStartedAt;
          reportVideo("media-error");
        }, { once: true });
        frameTimer = setTimeout(() => {
          playCallMs ??= performance.now() - playStartedAt;
          reportVideo("timeout");
        }, 15_000);
      }
      await v.play();
      playCallMs = performance.now() - playStartedAt;
      if (frameAt !== null) reportVideo("frame");
      if (activeFeedVideo !== v && !v.closest(".ot-video-float")) v.pause();
    } catch {
      playCallMs ??= performance.now() - playStartedAt;
      reportVideo("play-rejected");
      if (activeFeedVideo === v) activeFeedVideo = null;
    } finally {
      delete v.dataset.playbackStartPending;
    }
  };
  feedObserver = new IntersectionObserver(ents => {
    if (floatingVideoCleanup) return;
    const candidate = selectFeedVideoCandidate(ents);
    if (candidate) {
      if (activeFeedVideo && activeFeedVideo !== candidate) activeFeedVideo.pause();
      activeFeedVideo = candidate;
      candidate.muted = muted;
      void startPlayback(candidate);
    }
    for (const entry of ents) {
      const video = entry.target;
      if (video === candidate) continue;
      if (!entry.isIntersecting) {
        video.pause();
        if (activeFeedVideo === video) activeFeedVideo = null;
      } else if (candidate && video !== candidate) {
        // Multiple cards can cross the threshold in one frame; only the clearest one plays.
        video.pause();
        if (activeFeedVideo === video) activeFeedVideo = null;
      }
    }
  }, { threshold: 0.65 });
  vids.forEach(v => {
    const item=api.post(v.dataset.id);if(item)trackQualifiedView(item,v.closest(".clip")||v,"feed");
    prefetchObserver?.observe(v);
    feedObserver.observe(v);
    v.ontimeupdate = () => { const p = api.db().posts.find(p => p.id === v.dataset.id); if (p?.trim && v.currentTime >= p.trim) v.currentTime = 0; };
  });
}
function postCard(p, surface = "main", { mediaViewer = false } = {}) {
  p=getRepostView(p,api.db());
  const u = api.user(p.author);
  if (!u) return "";
  const placesViewer = viewerSource === "places" && surface === "detail";
  const profileViewer = viewerSource === "profile" && mediaViewer && surface === "detail";
  const homeMediaViewer = mediaViewer && ["home-following", "home-foryou"].includes(viewerSource);
  const communityPostContext = isCommunitySurfaceMediaPost(p) || tab === "communities" || (tab === "updates" && profileMode === "community");
  const me = api.me();
  const liked = p.likes.includes(me.id);
  const likeCount = Number.isFinite(p.likeCount) ? p.likeCount : p.likes.length;
  const saved = p.saves.includes(me.id);
  const saveCount = Number.isFinite(p.saveCount) ? p.saveCount : p.saves.length;
  const following = me.following.includes(u.id) || u.id === me.id;
  const caption = String(p.caption || "");
  const longCaption = caption.length > 120;
  const captionOpen = !!expandedCaptions[p.id];
  const postMedia = profilePostMedia(p);
  const renderKind = postMedia.length ? p.kind : "text";
  const viewerSourcePost = audioSource(p);
  const viewerSourceOwner = viewerSourcePost
    ? (api.user(viewerSourcePost.author) || viewerSourcePost.authorProfile || null)
    : null;
  const repostFaces = [
    renderTwitterRepostAttribution(p, {
      esc,
      account: api,
      repostIcon: ic.repost,
      surface: renderKind === "text" ? "light" : "overlay",
    }),
    renderTwitterFromAttribution({
      sourceOwner: viewerSourceOwner,
      authorId: u.id,
      esc,
      surface: renderKind === "text" ? "light" : "overlay",
    }),
  ].filter(Boolean).join("");
  const moreButton = longCaption ? `<button type="button" class="caption-more" data-caption-toggle="${esc(p.id)}" aria-expanded="${captionOpen}">${captionOpen ? "See less" : "See more"}</button>` : "";
  const threadAffordance = p.cloud && p.threadId && ["main", "detail"].includes(surface) && !mediaViewer
    ? `<button type="button" class="post-thread-affordance" data-thread-open="${esc(p.id)}" aria-label="View full post, part ${Number(p.threadPosition || 0) + 1}">${ic.messageCircle || ic.comment}<span>View post · Part ${Number(p.threadPosition || 0) + 1}</span></button>`
    : "";
  const captionMarkup = renderKind !== "text" && caption
    ? `<div class="cap ${longCaption && !captionOpen ? "is-collapsed" : longCaption ? "is-expanded" : ""}" data-caption-content="${esc(p.id)}">${renderMentionText(caption)}</div>${moreButton}`
    : "";
  const placeViewerLocation = String(postPlaceValue(p) || p.place?.label || "").trim();
  const placeViewerTag = placesViewer ? (selectedPlace?.id ? selectedPlace : p.place?.id ? p.place : null) : null;
  const placeViewerLabel = String(placeViewerTag?.label || placeViewerLocation || "").trim();
  const placeViewerChip = placesViewer && placeViewerLabel
    ? `<button type="button" class="post-viewer-place-location place-video-overlay" data-place-explore="${esc(placeViewerLabel)}" data-place-id="${esc(placeViewerTag?.id || `custom:${cityMatchKey(placeViewerLabel)}`)}" data-place-source="${esc(placeViewerTag?.source || "custom")}" data-place-category="${esc(placeViewerTag?.category || "")}" data-place-address="${esc(placeViewerTag?.address || "")}"${Number.isFinite(Number(placeViewerTag?.lat)) && placeViewerTag?.lat !== "" && placeViewerTag?.lat != null ? ` data-place-lat="${esc(placeViewerTag.lat)}"` : ""}${Number.isFinite(Number(placeViewerTag?.lon)) && placeViewerTag?.lon !== "" && placeViewerTag?.lon != null ? ` data-place-lon="${esc(placeViewerTag.lon)}"` : ""} aria-label="View ${esc(placeViewerLabel)}"><span class="place-overlay-icon">${ic.locationBadge}</span><span class="place-overlay-name">${esc(placeViewerLabel)}</span></button>`
    : "";
  const placeViewerRatingInfo = placesViewer ? (p.placeRating || placeFeed.posts.find(item => item.id === p.id)?.placeRating || null) : null;
  const placeViewerAvg = Number(placeViewerRatingInfo?.averageRating);
  const placeViewerRatingCount = Number(placeViewerRatingInfo?.ratingCount) || 0;
  const placeViewerRating = placeViewerRatingCount > 0 && placeViewerAvg > 0
    ? `<div class="post-viewer-place-rating" aria-label="Place rated ${esc(placeViewerAvg.toFixed(1))} out of 5 from ${fmt(placeViewerRatingCount)} ${placeViewerRatingCount === 1 ? "rating" : "ratings"}"><span aria-hidden="true">★</span><b>${esc(placeViewerAvg.toFixed(1))}</b><small>(${fmt(placeViewerRatingCount)})</small></div>`
    : "";
  const selectedSlide = Math.max(0, Math.min((postMedia.length || 1) - 1, carouselIndex[p.id] || 0));
  const selectedMedia = postMedia[selectedSlide] || postMedia[0] || "";
  const rawVideoPoster = p.mediaPosters?.[0];
  const videoPoster = isDefaultAvatarMediaReference(rawVideoPoster) ? "" : rawVideoPoster;
  const videoPosterAttr = isLocalMedia(videoPoster)
    ? `data-local-poster="${esc(videoPoster)}"`
    : videoPoster ? `poster="${esc(renderMediaUrl(videoPoster))}"` : "";
  const mediaAttrs = reference => isLocalMedia(reference)
    ? `data-local-media="${esc(reference)}" data-local-media-owner="${esc(p.author)}"`
    : `src="${esc(renderMediaUrl(reference))}"`;
  const rawCarousel = !p.creativeProject && renderKind !== "text" && postMedia.length > 1;
  // Per-attachment kind from declared MIME metadata, never from the post's first item or a remote extension.
  const selectedItem = communityMediaItems(p, postMedia)[selectedSlide];
  const selectedIsVideo = rawCarousel && Boolean(selectedItem?.video);
    const viewerMediaIsVideo = rawCarousel ? selectedIsVideo : p.kind === "video";
    const homeViewerAudioSource = homeMediaViewer && viewerMediaIsVideo ? audioSource(p) : null;
    const homeViewerAudioOwner = homeViewerAudioSource
      ? api.user(homeViewerAudioSource.author) || homeViewerAudioSource.authorProfile || u
      : u;
    const homeViewerCanReuseAudio = homeMediaViewer && viewerMediaIsVideo && canReuseAudio(p);
  const searchInsight = p.cloud && (!p.visibility || p.visibility === "public") && !u.private &&
    api.authMode() === "cloud" && Boolean(api.cloudAccountId()) && (p.kind === "video" || selectedIsVideo)
    ? renderVideoSearchInsightPill({
      videoId: p.id,
      keyword: videoSearchInsights.get(p.id)?.keyword || "",
      searchIcon: ic.search,
      esc,
    })
    : "";
  const selectedPoster = selectedItem?.poster && !isDefaultAvatarMediaReference(selectedItem.poster) ? selectedItem.poster : "";
  const selectedPosterAttr = isLocalMedia(selectedPoster) ? `data-local-poster="${esc(selectedPoster)}"` : selectedPoster ? `poster="${esc(renderMediaUrl(selectedPoster))}"` : "";
  const media = p.creativeProject ? creativeMediaMarkup(p, esc, false, false, selectedSlide) : renderKind === "video" && !rawCarousel
    ? `<video ${mediaAttrs(postMedia[0])} ${videoPosterAttr} data-id="${p.id}" data-dbl="${p.id}" loop playsinline preload="none" ${muted ? "muted" : ""}></video>`
    : renderKind === "text"
      ? `<div class="textpost ${threadAffordance ? "textpost-with-thread" : ""}" style="height:100%"><p class="textpost-caption ${longCaption && !captionOpen ? "is-collapsed" : longCaption ? "is-expanded" : ""}" data-caption-content="${esc(p.id)}">${renderMentionText(caption || p.text || "")}</p>${moreButton}${threadAffordance}</div>`
      : rawCarousel
        ? `<div class="post-carousel" data-post-carousel="${esc(p.id)}" data-count="${postMedia.length}">${selectedIsVideo
            ? `<video class="fullimg carousel-video" ${mediaAttrs(selectedMedia)} ${selectedPosterAttr} data-id="${p.id}" data-dbl="${p.id}" loop playsinline controls preload="metadata" ${muted ? "muted" : ""} aria-label="Video ${selectedSlide + 1} of ${postMedia.length}"></video>`
            : `<img class="fullimg" ${mediaAttrs(selectedMedia)} loading="lazy" decoding="async" alt="Photo ${selectedSlide + 1} of ${postMedia.length}" data-dbl="${p.id}" />`}<span class="carousel-count">${selectedSlide + 1}/${postMedia.length}</span></div>`
        : `<img class="fullimg" ${mediaAttrs(selectedMedia)} loading="lazy" decoding="async" alt="" data-dbl="${p.id}" />`;
   const viewerCanSeeLikeCount = p.likesVisible !== false || p.author === me.id;
   const likeCountControl = !viewerCanSeeLikeCount ? ""
     : p.cloud
       ? `<button type="button" class="act-count act-count-link" data-like-count="${esc(p.id)}" data-likes-open="${esc(p.id)}" aria-label="See ${fmt(likeCount)} people who liked this post">${fmt(likeCount)}</button>`
       : `<span class="act-count act-count-static" data-like-count="${esc(p.id)}">${fmt(likeCount)}</span>`;
     const likeIcon = liked ? ic.mediaHeartOn : ic.mediaHeart;
     const likeAction = `<div class="act-like-group">
         <button class="act ${liked ? "on" : ""}" data-like="${esc(p.id)}" aria-label="${liked ? "Unlike post" : "Like post"}" aria-pressed="${liked}">${likeIcon}</button>
       ${likeCountControl}
     </div>`;
    const saveAction = `<button class="act ${saved ? "on" : ""}" data-save="${esc(p.id)}" aria-label="${saved ? "Remove saved post" : "Save post"}" aria-pressed="${saved}">${saved ? ic.mediaBookmarkOn : ic.mediaBookmark}<span class="act-count">${fmt(saveCount)}</span></button>`;
    const legacySaveAction = mediaViewer ? "" : saveAction;
     const commentAction = `<button class="act" data-comment="${esc(p.id)}" aria-label="Comments">${ic.mediaComment}<span class="act-count">${fmt(p.cloud ? (p.commentCount || 0) : (p.comments?.length || 0))}</span></button>`;
    const shareIconButton = `<button class="act${homeMediaViewer ? " home-viewer-share" : ""}" data-share="${p.id}" aria-label="Share post">${ic.mediaShare}${homeMediaViewer ? '<span class="act-label">Share</span>' : ""}</button>`;
   const shareLabeledButton = `<button class="act" data-share="${p.id}" aria-label="Share post">${ic.mediaShare}<span class="act-label">Share</span></button>`;
   const shareAction = surface === "main" ? "" : placesViewer ? shareIconButton : shareLabeledButton;
    const homeViewerRemixAction = homeMediaViewer && viewerMediaIsVideo
      ? `<button type="button" class="act home-viewer-remix" data-audio-action="remix" data-audio-post="${esc(p.id)}" aria-label="${homeViewerCanReuseAudio ? "Remix this video" : "Remix unavailable for this sound"}" title="${homeViewerCanReuseAudio ? "Remix" : "Sound reuse is unavailable"}"${homeViewerCanReuseAudio ? "" : " disabled"}>${ic.remix}<span class="act-label">Remix</span></button>`
      : "";
    const communityRepostCount = Number(p.repostCount ?? (p.reposts || []).length);
    const communityReposted = Boolean(p.repostedByMe) || (p.reposts || []).includes(me.id);
    const communityRepostAction = communityPostContext
      ? `<button class="act ${communityReposted ? "on" : ""}" data-repost="${esc(p.id)}" aria-label="${communityReposted ? "Remove repost" : "Repost"}" aria-pressed="${communityReposted}">${ic.repost}<span class="act-count">${fmt(communityRepostCount)}</span></button>`
      : "";
     const unifiedMediaActions = renderKind !== "text" && (!communityPostContext || mediaViewer);
     const actions = homeMediaViewer
       ? `${likeAction}${commentAction}${shareIconButton}${homeViewerRemixAction}`
       : communityPostContext && !placesViewer
       ? `${commentAction}
        ${communityRepostAction}
        ${likeAction}
        ${saveAction}
        ${shareIconButton}`
       : unifiedMediaActions
       ? `${likeAction}
        ${commentAction}
        ${saveAction}
        ${shareIconButton}`
      : profileViewer
        ? `${likeAction}${shareIconButton}
          ${commentAction}`
        : placesViewer
          ? `${likeAction}
            ${commentAction}
            ${shareAction}`
          : p.cloud
            ? `${likeAction}
              ${commentAction}
              ${legacySaveAction}
              ${shareAction}`
            : `${likeAction}
              ${commentAction}
              ${legacySaveAction}
              ${shareAction}`;
    const viewerIsOwner = p.author === me.id;
    const viewerAuthorHandle = (api.user(p.author)?.username || p.authorUsername || "member");
    const viewerCanDownloadVideo = (p.kind === "video" || postHasVideo(p)) && p.allowDownloads !== false;
    const viewerSubtitle = viewerIsOwner
      ? "Your post"
      : ["home-foryou", "explore"].includes(viewerSource)
        ? "Inspired by your recent activity"
        : `Post by @${viewerAuthorHandle}`;
    const useOfficialVideoRail = renderKind !== "text";
    const mediaOptionsMenu = renderKind !== "text" && surface === "detail"
      ? renderPostActionsMenu({
          postId: p.id,
          archived: p.archivedAt != null,
          className: useOfficialVideoRail ? "ot-rail-options post-viewer-actions-menu" : "post-viewer-actions-menu media-post-options is-horizontal",
          owner: viewerIsOwner,
          allowDelete: viewerIsOwner,
          includeReport: !viewerIsOwner,
          includeNotInterested: !viewerIsOwner && viewerSource === "home-foryou",
          includeWhy: !viewerIsOwner && ["home-foryou", "explore", "search"].includes(viewerSource),
          includeInsights: true,
          insightsLabel: "Insights",
          includeDownloadVideo: viewerCanDownloadVideo,
          includeProfileCover: viewerIsOwner,
          previewMarkup: postOptionsPreviewMarkup(p, p.author),
          subtitle: viewerSubtitle,
          summaryAttrs: `data-testid="button-post-options-${esc(p.id)}"`,
          esc,
          icons: { ...ic, more: useOfficialVideoRail ? OFFICIAL_VIDEO_ICONS.moreDots : ic.moreHorizontal },
        }).replace(
          '<summary aria-label="Post actions" title="Post actions"',
          '<summary class="ot-rail-more-trigger" aria-label="More post options" title="More post options"',
        )
      : "";
     const viewerCommentCount = p.cloud ? (p.commentCount || 0) : (p.comments?.length || 0);
     const viewerAudioOwnerAvatar = homeViewerAudioOwner?.avatar || u.avatar || "";
     const viewerSoundArt = viewerAudioOwnerAvatar
       ? `<img ${profileMediaSource(viewerAudioOwnerAvatar)} alt="" loading="lazy" decoding="async" />`
       : `<span aria-hidden="true">${esc(String(homeViewerAudioOwner?.name || u.name || "O").trim().slice(0, 1).toUpperCase() || "O")}</span>`;
     const viewerFacepopAvatars = [
       ...(Array.isArray(p.likedBy) ? p.likedBy.map(person => person?.avatarUrl || person?.avatar || "") : []),
       u.avatar || "",
       me.avatar || "",
     ].filter(url => url && !isLocalMedia(url));
     const viewerPlaceLabel = typeof p.place === "string"
       ? p.place
       : String(p.place?.label || p.place?.name || p.location || "");
     const viewerPostTags = (Array.isArray(p.tags) ? p.tags : Array.isArray(p.hashtags) ? p.hashtags : [])
       .map(tag => typeof tag === "string" ? tag : String(tag?.label || tag?.name || ""))
       .filter(Boolean)
       .map(tag => tag.replace(/^#/, ""));
     const viewerCaptionTerms = String(p.caption || "").replace(/#/g, "").split(/\s+/).filter(Boolean).slice(0, 4).join(" ");
     const viewerSearchTerms = [viewerPlaceLabel, ...viewerPostTags].filter(Boolean).join(" ").slice(0, 42) || viewerCaptionTerms || u.name || u.username || "";
     const viewerSearchLabel = viewerSearchTerms ? `Search · ${viewerSearchTerms}` : "Search";
     const viewerAuthorAvatarMarkup = u.avatar
       ? `<img ${profileMediaSource(u.avatar)} alt="" loading="lazy" decoding="async" />`
       : `<span aria-hidden="true">${esc(String(u.name || u.username || "O").trim().slice(0, 1).toUpperCase() || "O")}</span>`;
     const viewerRailAvatar = renderRailCreatorAvatar({
       authorId: u.id,
       authorName: u.name || u.username,
       avatarMarkup: viewerAuthorAvatarMarkup,
       canFollow: Boolean(u.id && !following),
       liveAvatarId: u.cloudAccountId || u.id,
       esc,
     });
     const soundTitle = audioTitle(p);
     const soundLine = /^original audio(?:\s*[·-]\s*)?@?/i.test(soundTitle)
       ? soundTitle.replace(/^original audio(?:\s*[·-]\s*)?@?/i, "original sound - ")
       : soundTitle;
     const viewerSoundTile = renderSoundTile({
       postId: p.id,
       avatarHtml: viewerSoundArt,
       label: `Sound & Remix options: ${soundLine}`,
       esc,
     });
     const viewerOfficialRail = useOfficialVideoRail
       ? `<aside class="ot-video-official-rail ot-viewer-rail" aria-label="Post actions">
           ${renderFacepopsStack({
             postId: p.id,
             baseCount: Math.max(2, Math.min(99, (likeCount > 0 ? 1 : 0) + (viewerCommentCount > 0 ? 1 : 0) + 2)),
             avatars: viewerFacepopAvatars,
             esc,
           })}
           ${viewerRailAvatar}
           <button type="button" class="act ot-rail-btn${liked ? " on" : ""}" data-like="${esc(p.id)}" aria-label="${liked ? "Unlike post" : "Like post"}" aria-pressed="${liked}">${OFFICIAL_VIDEO_ICONS.heart}${viewerCanSeeLikeCount ? `<span class="act-count" data-like-count="${esc(p.id)}">${fmt(likeCount)}</span>` : ""}</button>
           <button type="button" class="act ot-rail-btn" data-comment="${esc(p.id)}" aria-label="Comments">${OFFICIAL_VIDEO_ICONS.comment}<span class="act-count">${fmt(viewerCommentCount)}</span></button>
           <button type="button" class="act ot-rail-btn${saved ? " on" : ""}" data-save="${esc(p.id)}" aria-label="${saved ? "Remove saved post" : "Save post"}" aria-pressed="${saved}">${OFFICIAL_VIDEO_ICONS.bookmark}<span class="act-count">${fmt(saveCount)}</span></button>
           <button type="button" class="act ot-rail-btn" data-share="${esc(p.id)}" aria-label="Share post">${OFFICIAL_VIDEO_ICONS.share}${communityRepostCount > 0 ? `<span class="act-count">${fmt(communityRepostCount)}</span>` : ""}</button>
           ${viewerSoundTile}
         </aside>`
       : "";
     const mediaViewerControls = useOfficialVideoRail
       ? viewerOfficialRail
       : `<div class="rail">
           ${(rawCarousel ? selectedIsVideo : p.kind === "video") ? `<button type="button" class="soundbar-toggle rail-sound-toggle" data-feed-sound-toggle="${esc(p.id)}" aria-label="${muted ? "Turn sound on" : "Mute sound"}" aria-pressed="${!muted}">${feedSoundGlyph(muted)}</button>` : ""}
           ${actions}
         </div>`;
    const visibleMediaId = p.mediaIds?.[selectedSlide] || p.mediaIds?.[0];
    const visiblePhotoTags = communityPostContext || selectedIsVideo
      ? []
      : (p.photoTags || []).filter(tag => tag.mediaId === visibleMediaId);
    const photoTagLayer = visiblePhotoTags.length
      ? `<div class="post-photo-tag-layer" aria-label="People tagged in this photo">${visiblePhotoTags.map(tag => {
          const person = tag.user || {};
          const taggedProfileId = person.id || tag.userId;
          return `<button type="button" class="post-photo-tag-bubble" data-profile="${esc(taggedProfileId)}" style="left:${Number(tag.x) * 100}%;top:${Number(tag.y) * 100}%" aria-label="Open @${esc(person.username || "member")}'s profile">@${esc(person.username || "member")}</button>`;
        }).join("")}</div>`
      : "";
    const viewerCollabPill = renderCollaboratorsByline({
      post: p,
      author: u,
      api,
      esc,
      mediaSource: profileMediaSource,
    });
    const viewerBottomDock = useOfficialVideoRail
      ? `<div class="ot-bottom-dock ${mediaViewer ? "ot-viewer-bottom-dock" : "ot-home-bottom-dock"} ot-immersive-search-dock">
          <button type="button" class="home-reference-search-chip" data-home-feed-search aria-label="${esc(viewerSearchLabel)}">
            ${ic.search}<span>${esc(viewerSearchLabel)}</span>
          </button>
          <div class="ot-immersive-search-dock-right">
            ${mediaOptionsMenu}
            <span class="ot-immersive-search-dock-chevron" aria-hidden="true">${ic.chevronRight}</span>
          </div>
        </div>`
      : "";
    const viewerSoundbar = useOfficialVideoRail
      ? ""
      : `<div class="soundbar">
          <button type="button" class="soundbar-main" data-audio-open="${esc(p.id)}" aria-label="Open sound details: ${esc(soundLine)}">
            <span class="soundbar-note" aria-hidden="true">♫</span>
            <span class="soundbar-copy">${esc(soundLine)}</span>
          </button>
        </div>`;
    const viewerRepostChip = useOfficialVideoRail
      ? `<button type="button" class="ot-repost-pill${communityReposted ? " is-active" : ""}" data-repost="${esc(p.id)}" aria-pressed="${communityReposted}" aria-label="${communityReposted ? "Remove repost" : "Repost to followers"}">${ic.repost}<span>${communityReposted ? "Reposted" : "Repost to followers"}</span></button>`
      : "";
    const viewerSoundInline = useOfficialVideoRail
      ? `<button type="button" class="ot-immersive-sound-line" data-audio-open="${esc(p.id)}" aria-label="Sound and remix options: ${esc(soundLine)}"><span class="ot-sound-note" aria-hidden="true">♫</span><span class="ot-sound-copy">${esc(soundLine)}</span></button>`
      : "";
    return `<article class="clip ${renderKind === "text" ? "is-text-post " : ""}${viewer && !p.creativeProject ? "post-detail" : ""}" data-id="${p.id}">${media}<div class="shade"></div>${photoTagLayer}
      ${renderKind === "video" ? `<button type="button" class="clip-float-control" data-video-float="${esc(p.id)}" aria-label="Continue video in a floating player" title="Continue video in a floating player">${videoFloatIcon}</button>` : ""}
    ${mediaViewerControls}
    ${useOfficialVideoRail ? "" : mediaOptionsMenu}
    ${rawCarousel ? `<div class="carousel-nav">${postMedia.map((_, i) => `<button data-dot="${p.id}:${i}" aria-label="${communityMediaItems(p, postMedia)[i]?.video ? "Video" : "Photo"} ${i + 1} of ${postMedia.length}" aria-pressed="${i === selectedSlide}" class="${i === selectedSlide ? "on" : ""}"></button>`).join("")}</div>` : ""}
    <div class="meta" tabindex="0" aria-label="Post details">
        ${placesViewer
          ? `${repostFaces}
             ${viewerRepostChip}
             <div class="ot-immersive-author-row">
               <button type="button" class="ot-immersive-author-btn feed-author-name post-viewer-place-creator" id="post-viewer-profile" data-profile="${esc(u.id)}" aria-label="Open ${esc(u.name)}'s profile"><span class="ot-immersive-author-name">${esc(u.name)}</span>${blueBadgeMarkup(u.cloudAccountId || u.id, esc)}</button>
               ${viewerCollabPill}
             </div>
             ${captionMarkup}
             ${placeViewerChip}
             ${placeViewerRating}
             ${searchInsight}
             ${viewerSoundInline}`
           : `${repostFaces}
              ${postPlaceCard(p, { videoOverlay: renderKind !== "text" })}
              ${searchInsight}
              ${viewerRepostChip}
              <div class="ot-immersive-author-row">
                <button type="button" class="ot-immersive-author-btn feed-author-name" data-profile="${esc(u.id)}" aria-label="Open ${esc(u.name)}'s profile"><span class="ot-immersive-author-name">${esc(u.name)}</span>${blueBadgeMarkup(u.cloudAccountId || u.id, esc)}</button>
                ${viewerCollabPill}
              </div>
              ${captionMarkup}
              ${String(p.caption || p.text || "").trim() ? renderInlineTranslateControl({ id: `viewer-${p.id}`, text: String(p.caption || p.text || "").trim(), surface: "overlay", label: "Translate post" }) : ""}
              ${p.creativeProject ? creativeAttribution(p, esc) : ""}
              ${viewerSoundInline}`}
    </div>
     ${viewerSoundbar}
     ${viewerBottomDock}
  </article>`;
}
function postPlaceValue(post) {
  return String(post?.location || post?.place?.label || post?.place?.name || "").trim();
}
function postPlaceCard(post, { videoOverlay = false } = {}) {
  const place = postPlaceValue(post);
  if (!place) return "";
  const placeTag = post.place?.id
    ? post.place
    : { id: `custom:${cityMatchKey(place)}`, label: place, source: "custom" };
  const hasPin = Number.isFinite(placeTag.lat) && Number.isFinite(placeTag.lon);
  const ratingCount = Number(post.placeRating?.ratingCount) || 0;
  const ratingAverage = Number(post.placeRating?.averageRating);
  const rating = ratingCount > 0 && Number.isFinite(ratingAverage) && ratingAverage > 0
    ? `<small><span data-place-rating-id="${esc(placeTag.id)}">★ ${ratingAverage.toFixed(1)} · ${ratingCount}</span></small>`
    : "";
  if (videoOverlay) {
    const rawCity = String(placeTag.city || "").trim()
      || (() => {
        const parts = String(placeTag.address || "").split(",").map(s => s.trim()).filter(Boolean);
        return parts.length > 1 ? parts[parts.length - 2] || parts[parts.length - 1] : "";
      })();
    const showCity = rawCity && rawCity.toLowerCase() !== place.toLowerCase();
    return `<button type="button" class="ot-place-feed-pill" data-place-explore="${esc(place)}"
      data-place-id="${esc(placeTag.id)}" data-place-source="${esc(placeTag.source || "custom")}"
      data-place-category="${esc(placeTag.category || "")}" data-place-address="${esc(placeTag.address || "")}"
      ${Number.isFinite(placeTag.lat) ? `data-place-lat="${esc(placeTag.lat)}"` : ""}
      ${Number.isFinite(placeTag.lon) ? `data-place-lon="${esc(placeTag.lon)}"` : ""}
      aria-label="Open place ${esc(place)}">
      <span class="ot-place-feed-pill-pin" aria-hidden="true">
        <svg viewBox="0 0 24 24"><path d="M12 21s-6.5-5.8-6.5-11a6.5 6.5 0 1 1 13 0c0 5.2-6.5 11-6.5 11Z"/><circle cx="12" cy="10" r="2.2"/></svg>
      </span>
      <span class="ot-place-feed-pill-text">${esc(place)}</span>
      ${showCity ? `<span class="ot-place-feed-pill-city">· ${esc(rawCity)}</span>` : ""}
    </button>`;
  }
  const placeCopy = `<span class="clip-place-copy"><b>${esc(place)}</b>${rating || `<small>${hasPin ? "View place" : "Place"}</small>`}</span>`;
  return `<div class="clip-place">
    <button type="button" class="clip-place-card" data-place-explore="${esc(place)}"
      data-place-id="${esc(placeTag.id)}" data-place-source="${esc(placeTag.source || "custom")}"
      data-place-category="${esc(placeTag.category || "")}" data-place-address="${esc(placeTag.address || "")}"
      ${Number.isFinite(placeTag.lat) ? `data-place-lat="${esc(placeTag.lat)}"` : ""}
      ${Number.isFinite(placeTag.lon) ? `data-place-lon="${esc(placeTag.lon)}"` : ""}
      aria-label="${hasPin ? `Show ${esc(place)} on the map` : `View location ${esc(place)}`}">
      <span class="clip-place-icon">${ic.location}</span>
      ${placeCopy}
    </button>
  </div>`;
}
function head(u, following, p) {
  return `<div class="handle"><button type="button" class="feed-author-avatar" data-avatar-profile="${esc(u.id)}" aria-label="Open @${esc(u.username)}'s story or profile"><img src="${esc(u.avatar || "")}" alt="" style="width:28px;height:28px;border-radius:50%;object-fit:cover" /></button> <button class="feed-author-name" type="button" data-profile="${esc(u.id)}">@${esc(u.username)}</button>${blueBadgeMarkup(u.cloudAccountId || u.id, esc)} ${feedFollowButton({author:u,me:api.me(),following,requests:api.db().requests,className:"followchip",esc})}</div>`;
}
function rail(p, liked, saved) {
  return `<div class="rail">
    <button class="act ${liked ? "on" : ""}" data-like="${p.id}" aria-label="Like post" aria-pressed="${liked}">${liked ? ic.mediaHeartOn : ic.mediaHeart}${fmt(p.likes.length)}</button>
    <button class="act" data-comment="${p.id}" aria-label="Comments">${ic.mediaComment}${fmt(p.comments.length)}</button>
    <button class="act ${saved ? "on" : ""}" data-save="${p.id}" aria-label="${saved ? "Remove saved post" : "Save post"}" aria-pressed="${saved}">${saved ? ic.mediaBookmarkOn : ic.mediaBookmark}<span class="act-count">${fmt(p.saves.length)}</span></button>
    <button type="button" class="rail-avatar" data-avatar-profile="${esc(p.author)}" aria-label="Open author's story or profile"><img class="avatar" ${avatarMediaSource(api.user(p.author)?.avatar)} alt="" /></button>
  </div>`;
}
function bindPostDeleteActions(root = app, { onDeleted } = {}) {
  root.querySelectorAll("[data-delete-post]").forEach(button => button.onclick = async event => {
    event.preventDefault();
    event.stopPropagation();
    const postId = button.dataset.deletePost;
    const owner = api.me()?.id;
    let post = api.post(postId);
    if (!post) {
      try { post = await api.loadCloudPost(postId); }
      catch (error) {
        if (api.me()?.id === owner) toast(error.message || "The post could not be loaded for deletion.");
        return;
      }
    }
    if (api.me()?.id !== owner) return;
    if (!post || !owner || post.author !== owner) {
      toast("You can only delete your own posts.");
      return;
    }
    if (!confirm("Permanently delete this post and its replies, likes, and shared copies? This cannot be undone.")) return;
    const media = (post.media || []).filter(isLocalMedia);
    button.disabled = true;
    try {
      await api.deleteOwnPost(postId);
      if (api.me()?.id !== owner) return;
      let cleanupFailed = false;
      for (const item of media) {
        const referenced = [...api.db().posts, ...api.db().stories].some(candidate =>
          Array.isArray(candidate.media) ? candidate.media.includes(item) : candidate.media === item
        );
        if (!referenced) {
          try { await deleteLocalMedia(item); }
          catch (error) { cleanupFailed = true; console.warn("Deleted post media could not be cleared from device storage.", error); }
        }
      }
      if (onDeleted) onDeleted(post);
      else { viewer = null; render(); }
      toast(cleanupFailed ? "Post deleted. Some device media could not be cleared." : "Post deleted");
    } catch (error) {
      if (api.me()?.id === owner) toast(error.message || "The post could not be deleted.");
      if (button.isConnected) button.disabled = false;
    }
  });
}

function bindPostArchiveActions(root = app) {
  root.querySelectorAll("[data-post-archive]").forEach(button => button.onclick = async event => {
    event.preventDefault();
    event.stopPropagation();
    const owner = api.me()?.id;
    let post = api.post(button.dataset.postArchive);
    if (!post) {
      try { post = await api.loadCloudPost(button.dataset.postArchive); }
      catch (error) {
        if (api.me()?.id === owner) toast(error.message || "The post could not be loaded for archiving.");
        return;
      }
    }
    if (api.me()?.id !== owner) return;
    if (!post || !owner || post.author !== owner) {
      toast("You can only archive your own posts.");
      return;
    }
    const archived = post.archivedAt != null;
    button.disabled = true;
    try {
      await api.setOwnPostArchived(post.id, !archived);
      if (api.me()?.id !== owner) return;
      render();
      toast(archived ? "Post restored" : "Post archived");
    } catch (error) {
      if (api.me()?.id === owner) toast(error.message || "The post could not be updated.");
      if (button.isConnected) button.disabled = false;
    }
  });
}

function closePostEditSheet(sheet) {
  sheet.classList.remove("on");
  sheet.innerHTML = "";
}

async function openPostEditSheet(postId) {
  let post = api.post(postId);
  if (!post) {
    try { post = await api.loadCloudPost(postId); }
    catch (error) {
      toast(error.message || "The post could not be loaded for editing.");
      return;
    }
  }
  const owner = api.me()?.id;
  if (!post || !owner || post.author !== owner) {
    toast("You can only edit your own posts.");
    return;
  }
  const sheet = $("#sheet");
  let place = post.place ? { ...post.place } : post.location
    ? { id: "custom:existing", label: String(post.location), source: "custom" }
    : null;
  const isArchived = post.archivedAt != null;
  const visibility = ["public", "connections", "close-friends"].includes(post.visibility) ? post.visibility : "public";
  const canUseCloseFriends = Array.isArray(api.me()?.closeFriends) && api.me().closeFriends.length > 0;
  let photoTags = (post.photoTags || []).map(tag => ({ ...tag, userId: tag.userId || tag.user?.id }));
  let collaboratorIds = (post.collaborators || [])
    .map(item => item.user?.cloudAccountId || item.user?.id).filter(Boolean);
  sheet.innerHTML = `<div class="panel post-edit-panel" role="dialog" aria-modal="true" aria-labelledby="post-edit-title">
    <div class="grab"></div>
    <div class="post-edit-header">
      <h2 id="post-edit-title">${isArchived ? "Archived post" : "Edit post"}</h2>
      <div class="post-edit-header-actions">
        <details class="post-edit-menu">
          <summary aria-label="More post actions" title="Post options">${ic.more}</summary>
          <div class="post-edit-menu-items" role="menu">
            <button type="button" role="menuitem" data-post-archive="${esc(post.id)}">${ic.archive}<span>${isArchived ? "Restore from archive" : "Archive post"}</span></button>
            <button type="button" role="menuitem" class="is-destructive" data-delete-post="${esc(post.id)}">${ic.trash}<span>Delete post</span></button>
          </div>
        </details>
        <button type="button" data-edit-close aria-label="Close">${ic.close}</button>
      </div>
    </div>
    ${isArchived ? `<p class="post-archive-note">Only you can see this post while it’s archived. Restore it to edit or share it again.</p>` : `
      <label class="post-edit-field"><span>Caption</span><textarea data-edit-caption maxlength="1000" rows="4" placeholder="Write a caption">${esc(post.caption || post.text || "")}</textarea></label>
      <label class="post-edit-field" for="post-edit-visibility"><span>Who can see this post?</span>
        <select id="post-edit-visibility" data-edit-visibility>
          <option value="public" ${visibility === "public" ? "selected" : ""}>Everyone</option>
          <option value="connections" ${visibility === "connections" ? "selected" : ""}>Friends &amp; Followers</option>
          <option value="close-friends" ${visibility === "close-friends" ? "selected" : ""} ${canUseCloseFriends || visibility === "close-friends" ? "" : "disabled"}>Close Friends</option>
        </select>
      </label>
      <div class="post-edit-location-row">
        <button type="button" class="post-edit-place" data-edit-place>${ic.location}<span data-edit-place-label></span></button>
      </div>
      <fieldset class="post-edit-settings">
        <legend>Post interactions</legend>
        <label class="post-edit-setting"><input type="checkbox" data-edit-comments ${post.commentsEnabled !== false ? "checked" : ""} /><span>Allow comments</span></label>
        <label class="post-edit-setting"><input type="checkbox" data-edit-hide-likes ${post.likesVisible === false ? "checked" : ""} /><span>Hide like count</span></label>
      </fieldset>`}
      ${isArchived ? "" : `<div class="post-edit-people">
        <button type="button" data-edit-photo-tags ${post.cloud ? "" : "disabled"}><span>Tag people in photos</span><small data-photo-tag-count>${photoTags.length ? `${photoTags.length} tagged` : "Optional"}</small></button>
        <button type="button" data-edit-collaborators ${post.cloud ? "" : "disabled"}><span>Collaborators</span><small data-collaborator-count>${collaboratorIds.length ? `${collaboratorIds.length} selected` : "Invite people"}</small></button>
      </div>`}
    <div class="post-edit-actions">
      <button type="button" class="post-edit-cancel" data-edit-close>${isArchived ? "Close" : "Cancel"}</button>
      ${isArchived ? "" : `<button type="button" class="post-edit-save" data-edit-save>Save changes</button>`}
    </div>
  </div>`;
  sheet.classList.add("on");
  const caption = sheet.querySelector("[data-edit-caption]");
  const placeButton = sheet.querySelector("[data-edit-place]");
  if (placeButton) {
    const placeButtonLabel = placeButton.querySelector("[data-edit-place-label]");
    const updatePlaceLabel = () => {
      placeButtonLabel.textContent = place?.label || "Add location";
      placeButton.setAttribute("aria-label", place ? `Change location: ${place.label}` : "Add a location");
    };
    updatePlaceLabel();
    placeButton.onclick = () => openPlacePicker({
      value: place,
      toast,
      onSelect: selected => { place = selected; updatePlaceLabel(); },
      onRemove: () => { place = null; updatePlaceLabel(); },
    });
  }
  const updatePeopleCounts = () => {
    const tagCount = sheet.querySelector("[data-photo-tag-count]");
    const collaboratorCount = sheet.querySelector("[data-collaborator-count]");
    if (tagCount) tagCount.textContent = photoTags.length ? `${photoTags.length} tagged` : "Optional";
    if (collaboratorCount) collaboratorCount.textContent = collaboratorIds.length ? `${collaboratorIds.length} selected` : "Invite people";
  };
  sheet.querySelector("[data-edit-photo-tags]")?.addEventListener("click", () => openPhotoTagEditor({
    sheet, post, tags: photoTags, api, esc, mediaUrl: renderMediaUrl,
    onChange: next => { photoTags = next; updatePeopleCounts(); },
  }));
  sheet.querySelector("[data-edit-collaborators]")?.addEventListener("click", () => openCollaboratorPicker({
    sheet, post, selectedIds: collaboratorIds, api, esc,
    onChange: next => { collaboratorIds = next; updatePeopleCounts(); },
  }));
  sheet.querySelectorAll("[data-edit-close]").forEach(button => {
    button.onclick = () => closePostEditSheet(sheet);
  });
  sheet.onclick = event => {
    if (event.target === sheet) closePostEditSheet(sheet);
  };
  sheet.querySelector("[data-post-archive]").onclick = async event => {
    const button = event.currentTarget;
    button.disabled = true;
    try {
      await api.setOwnPostArchived(post.id, !isArchived);
      closePostEditSheet(sheet);
      render();
      toast(isArchived ? "Post restored" : "Post archived");
    } catch (error) {
      toast(error.message || "The post could not be updated.");
      if (button.isConnected) button.disabled = false;
    }
  };
  sheet.querySelector("[data-edit-save]")?.addEventListener("click", async event => {
    const button = event.currentTarget;
    const text = caption.value.trim();
    const visibility = sheet.querySelector("[data-edit-visibility]").value;
    const commentsEnabled = sheet.querySelector("[data-edit-comments]").checked;
    const likesVisible = !sheet.querySelector("[data-edit-hide-likes]").checked;
    if (text.length > 1000) {
      toast("Captions must be 1,000 characters or fewer.");
      caption.focus();
      return;
    }
    button.disabled = true;
    try {
      await api.updateOwnPost(post.id, {
        text, place, visibility, commentsEnabled, likesVisible,
        photoTags: photoTags.map(tag => ({
          mediaId: tag.mediaId, userId: tag.userId || tag.user?.id, x: tag.x, y: tag.y,
        })),
        collaboratorIds,
      });
      closePostEditSheet(sheet);
      render();
      toast("Post updated");
    } catch (error) {
      toast(error.message || "The post could not be updated.");
      if (button.isConnected) button.disabled = false;
    }
  });
  bindPostDeleteActions(sheet, {
    onDeleted: () => {
      closePostEditSheet(sheet);
      viewer = null;
      render();
    },
  });
  caption?.focus();
}

function bindPostViewerDownloadActions(root = app) {
  root.querySelectorAll("[data-post-viewer-download]").forEach(button => {
    button.onclick = async event => {
      event.preventDefault();
      event.stopPropagation();
      if (button.disabled) return;
      const postId = button.dataset.postViewerDownload;
      const downloadPost = api.post(postId);
      if (!downloadPost) return toast("This post is no longer available.");
      if (downloadPost.allowDownloads === false) return toast("This creator has turned off downloads.");
      const screen = button.closest(".screen") || app;
      if (!screen) return;
      button.disabled = true;
      const labelEl = button.querySelector(".co-row-label");
      const originalLabel = labelEl ? labelEl.textContent : "";
      const buttonMarkup = button.innerHTML;
      const setProgressText = text => {
        if (labelEl) labelEl.textContent = text;
        else button.textContent = text;
      };
      setProgressText("Downloading 0%");
      const Constructor = window.AudioContext || window.webkitAudioContext;
      let context;
      try {
        if (Constructor) { context = new Constructor(); void context.resume().catch(() => {}); }
        const { downloadPostVideo } = await import("./post-video-download.js");
        await downloadPostVideo({
          reference: profilePostMedia(downloadPost)[0],
          audioSession: context ? { context } : null,
          alive: () => screen.isConnected,
          onProgress: fraction => {
            const pct = Math.round(fraction * 100);
            setProgressText(`Downloading ${pct}%`);
            button.setAttribute("aria-label", `Preparing watermarked video ${pct}%`);
          },
        });
        button.closest("[data-post-actions-menu]")?.removeAttribute("open");
        if (screen.isConnected) toast("Watermarked video prepared for download.");
      } catch (error) {
        if (screen.isConnected) toast(error.message || "Couldn't save this video. Try again.");
      } finally {
        button.disabled = false;
        if (labelEl) labelEl.textContent = originalLabel || "Download video";
        else button.innerHTML = buttonMarkup;
        button.setAttribute("aria-label", "Download video with Oldtime watermark");
        await context?.close().catch(() => {});
      }
    };
  });
}

function bindPostEditActions(root = app) {
  const syncOpenPostMenuState = () => {
    const anyOpen = Boolean(app.querySelector("[data-profile-post-menu][open], [data-post-actions-menu][open]"));
    app.classList.toggle("has-open-post-menu", anyOpen);
  };
  root.querySelectorAll("[data-profile-post-menu], [data-post-actions-menu]").forEach(menu => {
    const summary = menu.querySelector(":scope > summary");
    summary?.setAttribute("aria-haspopup", "menu");
    summary?.setAttribute("aria-expanded", String(menu.open));
    if (menu.dataset.postActionsToggleBound === "true") return;
    menu.dataset.postActionsToggleBound = "true";
    menu.addEventListener("toggle", () => {
      menu.querySelector(":scope > summary")?.setAttribute("aria-expanded", String(menu.open));
      if (menu.open) {
        root.querySelectorAll("[data-profile-post-menu], [data-post-actions-menu]").forEach(other => {
          if (other !== menu) {
            other.open = false;
            other.querySelector(":scope > summary")?.setAttribute("aria-expanded", "false");
          }
        });
      }
      syncOpenPostMenuState();
    });
  });
  syncOpenPostMenuState();
  if (root === app && !app.dataset.postActionsMenuDismissBound) {
    document.addEventListener("click", event => {
      const target = event.target instanceof Element ? event.target : null;
      const closeBtn = target?.closest("[data-post-menu-close]");
      if (closeBtn) {
        event.preventDefault();
        event.stopPropagation();
        const ownerMenu = closeBtn.closest("[data-profile-post-menu], [data-post-actions-menu]");
        if (ownerMenu) {
          ownerMenu.open = false;
          ownerMenu.querySelector(":scope > summary")?.setAttribute("aria-expanded", "false");
        }
        syncOpenPostMenuState();
        return;
      }
      const clickedOpenDetailsScrim = target?.matches("[data-profile-post-menu][open], [data-post-actions-menu][open]");
      if (clickedOpenDetailsScrim) {
        event.preventDefault();
        event.stopPropagation();
        target.open = false;
        target.querySelector(":scope > summary")?.setAttribute("aria-expanded", "false");
        syncOpenPostMenuState();
        return;
      }
      if (target && target.closest("[data-profile-post-menu], [data-post-actions-menu]")) return;
      app.querySelectorAll("[data-profile-post-menu][open], [data-post-actions-menu][open]").forEach(menu => {
        menu.open = false;
        menu.querySelector(":scope > summary")?.setAttribute("aria-expanded", "false");
      });
      syncOpenPostMenuState();
    });
    app.dataset.postActionsMenuDismissBound = "true";
  }
  root.querySelectorAll("[data-post-edit]").forEach(button => {
    button.onclick = event => {
      event.preventDefault();
      event.stopPropagation();
      button.closest("[data-profile-post-menu], [data-post-actions-menu]")?.removeAttribute("open");
      openPostEditSheet(button.dataset.postEdit);
    };
  });
  root.querySelectorAll("[data-post-cover-edit]").forEach(button => {
    button.onclick = event => {
      event.preventDefault();
      event.stopPropagation();
      button.closest("[data-profile-post-menu], [data-post-actions-menu]")?.removeAttribute("open");
      const post = api.post(button.dataset.postCoverEdit);
      const owner = post && api.user(post.author);
      if (post && owner?.id === api.me()?.id) openProfilePostCoverEditor(owner, post);
    };
  });
  root.querySelectorAll("[data-post-viewer-why]").forEach(button => {
    button.onclick = event => {
      event.preventDefault();
      event.stopPropagation();
      button.closest("[data-post-actions-menu]")?.removeAttribute("open");
      if (viewerSource === "home-foryou") exploreEco.openHomeWhy(button.dataset.postViewerWhy, button);
      else exploreEco.openWhy(button.dataset.postViewerWhy, button);
    };
  });
  root.querySelectorAll("[data-post-report]").forEach(button => {
    button.onclick = async event => {
      event.preventDefault();
      event.stopPropagation();
      button.closest("[data-post-actions-menu]")?.removeAttribute("open");
      const postId = button.dataset.postReport;
      const post = api.post(postId);
      if (!post || api.authMode() !== "cloud") {
        toast("Sign in to report this post.");
        return;
      }
      const reason = await requestReportReason({ minLength: 10 });
      if (!reason) return;
      const author = api.user(typeof post.author === "string" ? post.author : post.author?.id);
      const targetUserId = author?.cloudAccountId || post.authorCloudId || post.authorId || "";
      const report = {
        kind: "post",
        category: "Post",
        postId: String(postId),
        reason: reason.slice(0, 1000),
        ...( /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(targetUserId)
          ? { targetUserId } : {}),
      };
      button.disabled = true;
      try {
        await api.submitCloudReport(report);
        toast("Report received by Oldtime.");
      } catch (error) {
        toast(error.message || "Couldn’t submit this report.");
        if (button.isConnected) button.disabled = false;
      }
    };
  });
  root.querySelectorAll("[data-post-not-interested]").forEach(button => {
    button.onclick = async event => {
      event.preventDefault();
      event.stopPropagation();
      button.closest("[data-post-actions-menu]")?.removeAttribute("open");
      const postId = button.dataset.postNotInterested;
      const post = api.post(postId);
      const owner = api.cloudAccountId();
      if (!post || !owner || post.author === api.me()?.id) {
        toast("This post can’t be removed from your recommendations.");
        return;
      }
      button.disabled = true;
      try {
        await requestCloudApi("/api/feed/feedback", { method: "POST", body: { postId } });
        if (api.cloudAccountId() !== owner) return;
        homeIgnoredPostIds.add(String(postId));
        const authorId = typeof post.author === "string" ? post.author : post.author?.id;
        if (authorId) homeIgnoredCreatorIds.add(String(authorId));
        if (viewer === postId) $("#post-viewer-back")?.click();
        else render();
        toast("We’ll show fewer posts like this.");
      } catch (error) {
        toast(error.message || "This post could not be removed from your recommendations.");
        if (button.isConnected) button.disabled = false;
      }
    };
  });
  bindPostViewerDownloadActions(root);
  bindPostArchiveActions(root);
  bindPostDeleteActions(root);
}

function measureHomeCaptions() {
  app.querySelectorAll(".home-reference-caption-wrap").forEach(wrapper => {
    const caption = wrapper.querySelector(".home-reference-caption");
    const button = wrapper.querySelector(".home-reference-caption-toggle");
    if (!caption || !button || button.getAttribute("aria-expanded") === "true") return;
    button.hidden = caption.scrollHeight <= caption.clientHeight + 1;
  });
}
window.addEventListener("resize", measureHomeCaptions, { passive: true });

function bindPosts({ observe = true } = {}) {
  bindCommunityTextPostOpen();
  bindInlineTranslations(app, { esc, toast });
  bindVideoSearchInsights();
  app.querySelectorAll("article.clip").forEach(element=>{
    if(element.querySelector("video"))return;
    const item=api.post(element.dataset.id);if(item)trackQualifiedView(item,element,tab==="communities"?"community":"feed");
  });
  if (observe) observeVideos();
  void hydrateLocalMedia(app);
  mountCreativeViewers(app, { onSource: openPostViewer, muted });
  const useAudioInCreate=({source,title})=>{
    const creator=source.authorProfile||api.user(source.author);
    openUniversalCreation({
      startCamera:true,
      initialProject:{
        audioTracks:[{
          id:`sound-${crypto.randomUUID()}`,media:source.media[0],title,
          sourcePostId:source.soundId?null:(source.sourcePostId||source.id),
          sourceSoundId:source.soundId||null,avatar:creator?.avatar||"",volume:.8,offset:0,loop:true,
        }],
      },
    });
  };
  app.querySelectorAll("[data-audio-open]").forEach(button => button.onclick = event => {
    event.stopPropagation();
    button.closest("[data-post-actions-menu]")?.removeAttribute("open");
    openAudioPanel({
      postId: button.dataset.audioOpen, sheet: $("#sheet"), esc, icons: ic, toast, onClose: render,
      onUseSound:useAudioInCreate,
      onPosted: () => { tab = "updates"; profileId = null; viewer = null; render(); }
    });
  });
  app.querySelectorAll("[data-audio-action]").forEach(button => button.onclick = event => {
    event.stopPropagation();
    openAudioPanel({
      postId: button.dataset.audioPost,
      initialMode: button.dataset.audioAction,
      sheet: $("#sheet"), esc, icons: ic, toast, onClose: render,
      onUseSound:useAudioInCreate,
      onPosted: () => { tab = "updates"; profileId = null; viewer = null; render(); }
    });
  });
  app.querySelectorAll("[data-home-feed-search]").forEach(button => button.onclick = event => {
    event.stopPropagation();
    viewer = null;
    navigateMainSection("search");
  });
  app.querySelectorAll("[data-open-camera-create]").forEach(button => button.onclick = event => {
    event.stopPropagation();
    openCameraLanding();
  });
  app.querySelectorAll("[data-facepops-open]").forEach(button => button.onclick = event => {
    event.stopPropagation();
    openFacepopsPicker({ trigger: button, postId: button.dataset.facepopsOpen });
  });
  app.querySelectorAll("[data-home-camera-post]").forEach(button => button.onclick = event => {
    event.stopPropagation();
    const postId = button.dataset.homeCameraPost;
    const post = api.post(postId);
    if (post && (post.kind === "video" || postHasVideo(post))) {
      openAudioPanel({
        postId,
        initialMode: "use",
        sheet: $("#sheet"), esc, icons: ic, toast, onClose: render,
        onUseSound: useAudioInCreate,
        onPosted: () => { tab = "updates"; profileId = null; viewer = null; render(); },
      });
    } else {
      openCreate();
    }
  });
  app.querySelectorAll("[data-open-collaborators]").forEach(trigger => {
    trigger.onclick = event => {
      event.stopPropagation();
      const postId = trigger.dataset.openCollaborators;
      const post = api.post(postId);
      if (!post) return;
      const authorSource = post.author && typeof post.author === "object" ? post.author : {};
      const authorId = String(authorSource.id || post.authorId || (typeof post.author === "string" ? post.author : ""));
      const author = (authorId && api.user(authorId)) || authorSource;
      openCollaboratorsSheet({
        post,
        author,
        sheet: $("#sheet"),
        api,
        esc,
        mediaSource: profileMediaSource,
        blueBadgeMarkup,
        onFollow: async id => {
          const open = $("#sheet");
          await follow(id, { rerender: false });
          const fresh = $("#sheet");
          if (open && fresh && fresh !== open && open.classList.contains("on")) fresh.replaceWith(open);
        },
        onProfile: id => navigateToProfile(id),
        toast,
      });
    };
  });
  bindPostEditActions();
  app.querySelectorAll("[data-like]").forEach(b => b.onclick = event => {
    event.stopPropagation();
    const id = b.dataset.like;
    const isPlaceViewer = Boolean(b.closest(".post-viewer-place"));
    const isMediaViewer = Boolean(b.closest(".post-viewer-media"));
    if (b.matches(".home-reference-action, .ot-rail-btn")) {
      b.classList.remove("like-bounce");
      void b.offsetWidth;
      b.classList.add("like-bounce");
      window.setTimeout(() => b.classList.remove("like-bounce"), 320);
    }
    const post = api.post(id);
    if (isPlaceViewer && !post?.likes?.includes(api.me()?.id)) {
      const clip = b.closest(".clip");
      showPostHeart(id, clip ? clip.clientWidth * .62 : 0, clip ? clip.clientHeight * .66 : 0);
    }
    void like(id, null, !isPlaceViewer && !isMediaViewer);
  });
  app.querySelectorAll("[data-save]").forEach(b => b.onclick = (e) => {
    e.stopPropagation();
    b.closest("[data-post-actions-menu]")?.removeAttribute("open");
    save(b.dataset.save);
  });
  app.querySelectorAll("[data-comment]").forEach(b => b.onclick = (e) => {
    e.stopPropagation();
    const targetPost = api.post(b.dataset.comment);
    if (b.closest(".community-post-card") && targetPost) {
      openCommunityOriginalPostSheet(targetPost);
      return;
    }
    comments(b.dataset.comment);
  });
  app.querySelectorAll("[data-post-viewer-comment-prompt]").forEach(button => button.onclick = event => {
    event.stopPropagation();
    comments(button.dataset.postViewerCommentPrompt);
    requestAnimationFrame(() => $("#cbody")?.focus());
  });
  app.querySelectorAll("[data-share]").forEach(b => b.onclick = (e) => {
    e.stopPropagation();
    void sharePost(b.dataset.share, {
      allowRepost: !Boolean(b.closest(".community-post-actions")),
      communityPost: Boolean(b.closest(".community-post-card")),
    });
  });
  app.querySelectorAll("[data-repost]").forEach(b => b.onclick = (e) => { e.stopPropagation(); repost(b.dataset.repost); });
  app.querySelectorAll("[data-repost-note]").forEach(b => b.onclick = (e) => {
    e.stopPropagation();
    openRepostNote(b.dataset.repostNote, { esc, toast, onSaved: () => render() });
  });
  app.querySelectorAll("[data-follow]").forEach(b => b.onclick = (e) => {
    e.stopPropagation();
    void follow(b.dataset.follow, { rerender: !Boolean(b.closest(".post-viewer-media")) });
  });
  app.querySelectorAll("[data-place-explore]").forEach(b => b.onclick = e => {
    e.stopPropagation();
    selectPlace({
      id: b.dataset.placeId || `custom:${cityMatchKey(b.dataset.placeExplore)}`,
      label: b.dataset.placeExplore,
      source: b.dataset.placeSource,
      category: b.dataset.placeCategory,
      address: b.dataset.placeAddress,
      lat: b.dataset.placeLat,
      lon: b.dataset.placeLon,
    });
  });
  app.querySelectorAll("[data-avatar-profile]").forEach(b => b.onclick = e => {
    e.stopPropagation();
    openPersonAvatar(b.dataset.avatarProfile);
  });
  app.querySelectorAll("[data-profile]").forEach(b => b.onclick = e => {
    e.stopPropagation();
    navigateToProfile(b.dataset.profile);
  });
  app.querySelectorAll("[data-dot]").forEach(b => b.onclick = (e) => {
    e.stopPropagation();
    const [id, n] = b.dataset.dot.split(":");
    carouselIndex[id] = +n;
    const canvas = b.closest(".clip")?.querySelector("canvas[data-creative-carousel]");
    if (canvas) canvas.dispatchEvent(new CustomEvent("creative-carousel-index", { detail: +n }));
    else render();
  });
  app.querySelectorAll("[data-caption-toggle]").forEach(button => button.onclick = event => {
    event.stopPropagation();
    const expanded = button.getAttribute("aria-expanded") === "true";
    const body = button.parentElement?.querySelector("[data-caption-content]");
    if (!body) return;
    body.classList.toggle("is-expanded", !expanded);
    body.classList.toggle("is-collapsed", expanded);
    button.setAttribute("aria-expanded", String(!expanded));
    button.textContent = expanded ? "See more" : "See less";
    expandedCaptions[button.dataset.captionToggle] = !expanded;
  });
  requestAnimationFrame(measureHomeCaptions);
  app.querySelectorAll("[data-post-carousel]").forEach(stage => {
    let start = null;
    stage.onpointerdown = event => { start = { x: event.clientX, y: event.clientY }; };
    stage.onpointercancel = () => { start = null; };
    stage.onpointerup = event => {
      if (!start) return;
      const dx = event.clientX - start.x, dy = event.clientY - start.y;
      start = null;
      if (Math.abs(dx) < 40 || Math.abs(dx) <= Math.abs(dy)) return;
      const id = stage.dataset.postCarousel, count = Number(stage.dataset.count) || 1;
      carouselIndex[id] = Math.max(0, Math.min(count - 1, (carouselIndex[id] || 0) + (dx < 0 ? 1 : -1)));
      stage.dataset.suppressClickUntil = String(Date.now() + 350);
      event.preventDefault(); event.stopPropagation(); render();
    };
    stage.addEventListener("click", event => {
      if (Date.now() < Number(stage.dataset.suppressClickUntil || 0)) { event.preventDefault(); event.stopImmediatePropagation(); }
    }, true);
  });
  app.querySelectorAll("#feed .clip video").forEach(video => {
    video.addEventListener("click", () => {
      if (!video.muted) return;
      video.muted = false;
      const playback = video.play();
      playback?.then(() => { muted = false; syncFeedSoundControls(); }).catch(failure => {
        video.muted = true;muted = true;syncFeedSoundControls();
        toast(`${failure?.name||"PlaybackError"}: ${failure?.message||"Sound could not start."}`);
      });
    });
  });
  app.querySelectorAll("#feed [data-feed-sound-toggle], .post-viewer-feed [data-feed-sound-toggle]").forEach(button => {
    button.onclick = event => {
      event.preventDefault();
      event.stopPropagation();
      const video = button.closest(".clip")?.querySelector("video");
      if (!video) return;
      if (!muted) {
        muted = saveFeedSoundMuted(true, feedPreferenceOwnerId());
        app.querySelectorAll("#feed .clip video, .post-viewer-feed .clip video").forEach(item => { item.muted = true; });
        syncFeedSoundControls();
        return;
      }
      video.muted = false;
      let playback;
      try {
        playback = video.play();
      } catch {
        video.muted = true;
        muted = saveFeedSoundMuted(true, feedPreferenceOwnerId());
        syncFeedSoundControls();
        toast("Sound could not start on this device.");
        return;
      }
      muted = saveFeedSoundMuted(false, feedPreferenceOwnerId());
      syncFeedSoundControls();
      playback?.catch(failure => {
        video.muted = true;
        muted = saveFeedSoundMuted(true, feedPreferenceOwnerId());
        syncFeedSoundControls();
        toast(`${failure?.name||"PlaybackError"}: ${failure?.message||"Sound could not start."}`);
      });
    };
  });
  app.querySelectorAll("[data-dbl]").forEach(el => {
    let lastTap = 0;
    let singleTapTimer = null;
    el.onclick = event => {
      event.preventDefault();
      const now = Date.now();
      if (now - lastTap <= 320) {
        clearTimeout(singleTapTimer);
        lastTap = 0;
        const clip = el.closest(".clip");
        const bounds = clip?.getBoundingClientRect();
        const x = bounds ? Math.max(24, Math.min(bounds.width - 24, event.clientX - bounds.left)) : 0;
        const y = bounds ? Math.max(48, Math.min(bounds.height - 48, event.clientY - bounds.top)) : 0;
        like(el.dataset.dbl, true, false);
        showPostHeart(el.dataset.dbl, x, y);
        return;
      }
      lastTap = now;
      singleTapTimer = window.setTimeout(() => {
        lastTap = 0;
        if (el instanceof HTMLVideoElement && el.isConnected) {
          if (el.paused) el.play().catch(() => {});
          else el.pause();
        }
      }, 320);
    };
  });
}

function showPostHeart(id, x, y) {
  const clip = [...app.querySelectorAll(".clip")].find(item => item.dataset.id === id);
  if (!clip) return;
  const heart = document.createElement("span");
  heart.className = "post-heart-burst";
  heart.style.left = `${x || clip.clientWidth / 2}px`;
  heart.style.top = `${y || clip.clientHeight / 2}px`;
  heart.innerHTML = ic.mediaHeartOn;
  heart.setAttribute("aria-hidden", "true");
  clip.appendChild(heart);
  window.setTimeout(() => heart.remove(), 1050);
}
const pendingCloudLikeIds = new Set();
function syncCloudLikeButtons(id, post, me, pending = false) {
  const declaredCount = Number(post?.likeCount);
  const likes = Array.isArray(post?.likes) ? post.likes : [];
  const count = Math.max(
    Number.isSafeInteger(declaredCount) && declaredCount >= 0 ? declaredCount : 0,
    new Set(likes).size,
  );
  app.querySelectorAll("[data-like-count]").forEach(counter => {
    if (counter.dataset.likeCount !== id) return;
    counter.textContent = fmt(count);
    if (counter.tagName === "BUTTON") counter.setAttribute("aria-label", `See ${fmt(count)} people who liked this post`);
  });
  app.querySelectorAll("[data-like]").forEach(button => {
    if (button.dataset.like !== id) return;
    const liked = Boolean(post?.likes?.includes(me.id));
    const isCommunityPost = Boolean(button.closest(".community-post-card"));
    const isOfficialRail = Boolean(button.closest(".ot-video-official-rail"));
    const isHomeAction = button.matches(".home-reference-action[data-like]") || isOfficialRail;
    button.classList.toggle(isCommunityPost ? "is-active" : "on", liked);
    button.classList.toggle("like-pending", pending && liked);
    if (pending) button.setAttribute("aria-busy", "true");
    else button.removeAttribute("aria-busy");
    button.setAttribute("aria-pressed", String(liked));
    button.setAttribute("aria-label", isHomeAction
      ? `${liked ? "Unlike post" : "Like post"}, ${fmt(count)}`
      : liked ? "Unlike post" : "Like post");
    const heartIcon = isCommunityPost
      ? (liked ? ic.heartOn : ic.heart)
      : isOfficialRail
        ? OFFICIAL_VIDEO_ICONS.heart
        : (liked ? ic.mediaHeartOn : ic.mediaHeart);
    if (isCommunityPost) button.innerHTML = `${heartIcon}<span>${count > 0 ? fmt(count) : ""}</span>`;
    else if (isHomeAction) {
      button.innerHTML = `${heartIcon}<span class="act-count" data-like-count="${esc(id)}">${fmt(count)}</span>`;
    } else button.innerHTML = heartIcon;
  });
}
async function like(id, forceLike = null, rerender = true) {
  const me = api.me();
  const cloudPost = api.cloudPost(id);
  if (cloudPost) {
    const wasLiked = cloudPost.likes.includes(me.id);
    const shouldLike = forceLike === null ? !wasLiked : forceLike;
    if (shouldLike === wasLiked || pendingCloudLikeIds.has(id)) return;
    const previous = {
      likes: [...cloudPost.likes],
      likeCount: cloudPost.likeCount,
      likedBy: Array.isArray(cloudPost.likedBy) ? [...cloudPost.likedBy] : null,
    };
    pendingCloudLikeIds.add(id);
    cloudPost.likes = shouldLike
      ? [...cloudPost.likes, me.id]
      : cloudPost.likes.filter(personId => personId !== me.id);
    const previousCount = Number(previous.likeCount);
    const currentCount = Math.max(
      Number.isSafeInteger(previousCount) && previousCount >= 0 ? previousCount : 0,
      new Set(previous.likes).size,
    );
    cloudPost.likeCount = Math.max(
      new Set(cloudPost.likes).size,
      Math.max(0, currentCount + (shouldLike ? 1 : -1)),
    );
    if (Array.isArray(cloudPost.likedBy)) {
      cloudPost.likedBy = cloudPost.likedBy.filter(person => person?.id !== me.id);
      if (shouldLike) cloudPost.likedBy.unshift({
        id: me.id, displayName: me.name, avatarUrl: me.avatar || "",
      });
    }
    if (rerender) render();
    syncCloudLikeButtons(id, cloudPost, me, true);
    try {
      await api.setCloudLike(id, shouldLike);
      if (shouldLike) recordActivity("like", cloudPost);
      if (rerender) render();
    } catch (error) {
      cloudPost.likes = previous.likes;
      cloudPost.likeCount = previous.likeCount;
      if (previous.likedBy) cloudPost.likedBy = previous.likedBy;
      if (rerender) render();
      toast(error.message || "Couldn’t update this like");
    } finally {
      pendingCloudLikeIds.delete(id);
      syncCloudLikeButtons(id, api.cloudPost(id) || cloudPost, me);
    }
    return;
  }
  mutate(db => {
    const p = db.posts.find(x => x.id === id);
    if (!p) return;
    const i = p.likes.indexOf(me.id);
    const shouldLike = forceLike === null ? i < 0 : forceLike;
    if (shouldLike && i < 0) {
      p.likes.push(me.id);
      recordActivity("like",p);
      (p.tags || []).forEach(t => db.interests[t] = (db.interests[t] || 0) + 1);
      if (p.author !== me.id) notify(db, { id: "n" + Date.now(), user: p.author, kind: "like", actor: me.id, post: id, body: "liked your post", created: Date.now(), read: false });
    } else if (!shouldLike && i >= 0) p.likes.splice(i, 1);
  });
  if (rerender) render();
  else {
    const post = api.db().posts.find(item => item.id === id);
    app.querySelectorAll("[data-like-count]").forEach(counter => {
      if (counter.dataset.likeCount === id) counter.textContent = fmt(post?.likes.length || 0);
    });
    app.querySelectorAll("[data-like]").forEach(button => {
      if (button.dataset.like !== id) return;
      const liked = post?.likes.includes(me.id) || false;
      button.classList.toggle("on", liked);
      button.setAttribute("aria-pressed", String(liked));
      button.setAttribute("aria-label", liked ? "Unlike post" : "Like post");
      const isCommunityPost = Boolean(button.closest(".community-post-card"));
      const isOfficialRail = Boolean(button.closest(".ot-video-official-rail"));
      const isHomeAction = button.matches(".home-reference-action[data-like]") || isOfficialRail;
      const heartIcon = isCommunityPost
        ? (liked ? ic.heartOn : ic.heart)
        : isOfficialRail
          ? OFFICIAL_VIDEO_ICONS.heart
          : (liked ? ic.mediaHeartOn : ic.mediaHeart);
      const localLikeCount = post?.likes.length || 0;
      if (isCommunityPost) button.innerHTML = `${heartIcon}<span>${localLikeCount > 0 ? fmt(localLikeCount) : ""}</span>`;
      else if (isHomeAction) button.innerHTML = `${heartIcon}<span class="act-count" data-like-count="${esc(id)}">${fmt(post?.likes.length || 0)}</span>`;
      else button.innerHTML = heartIcon;
    });
  }
}
const savingPostIds = new Set();
function syncSaveButtons(id, saved, count) {
  app.querySelectorAll("[data-save]").forEach(button => {
    if (button.dataset.save !== id) return;
    button.classList.toggle(button.closest(".community-post-card") ? "is-active" : "on", saved);
    button.setAttribute("aria-pressed", String(saved));
    button.setAttribute("aria-label", saved ? "Remove saved post" : "Save post");
    const isCommunityPost = Boolean(button.closest(".community-post-card"));
    const isOfficialRail = Boolean(button.closest(".ot-video-official-rail"));
    const mark = isCommunityPost
      ? (saved ? ic.bookmarkOn : ic.bookmark)
      : isOfficialRail
        ? OFFICIAL_VIDEO_ICONS.bookmark
        : (saved ? ic.mediaBookmarkOn : ic.mediaBookmark);
    if (isCommunityPost) button.innerHTML = `${mark}<span>${count > 0 ? fmt(count) : ""}</span>`;
    else if (button.closest(".post-viewer-actions-menu")) button.innerHTML = `${mark}<span>${saved ? "Remove saved post" : "Save post"}</span>`;
    else if (isOfficialRail || button.closest(".home-reference-action[data-save]")) {
      button.innerHTML = `${mark}<span class="act-count">${fmt(count)}</span>`;
      button.setAttribute("aria-label", `${saved ? "Remove saved post" : "Save post"}, ${fmt(count)} saves`);
    } else if (button.closest(".rail")) button.innerHTML = `<span class="bubble">${mark}</span><span class="act-count">${fmt(count)}</span>`;
    else button.innerHTML = `${mark}<span class="act-count">${fmt(count)}</span>`;
  });
}
async function save(id) {
  const me = api.me();
  const post = api.post(id);
  if (!me || !post) return toast("This post is unavailable. Try again.");
  if (savingPostIds.has(id)) return;
  const wasSaved = Boolean(post.saves?.includes(me.id) || me.savedPostIds?.includes(id));
  const nextSaved = !wasSaved;
  const previousCount = Math.max(
    Number.isSafeInteger(Number(post.saveCount)) && Number(post.saveCount) >= 0 ? Number(post.saveCount) : 0,
    new Set(Array.isArray(post.saves) ? post.saves : []).size,
  );
  const optimisticCount = Math.max(0, previousCount + (nextSaved ? 1 : -1));
  const initialButtons = [...app.querySelectorAll("[data-save]")].filter(button => button.dataset.save === id);
  savingPostIds.add(id);
  // 0ms optimistic UI update before waiting for the backend response.
  syncSaveButtons(id, nextSaved, optimisticCount);
  initialButtons.forEach(button => { button.setAttribute("aria-busy", "true"); });
  try {
    await setPostSaved(id, nextSaved);
    const updated = api.post(id) || post;
    const saved = Boolean(updated.saves?.includes(me.id) || api.me()?.savedPostIds?.includes(id));
    const declaredCount = Number(updated.saveCount);
    const count = Math.max(
      Number.isSafeInteger(declaredCount) && declaredCount >= 0 ? declaredCount : 0,
      new Set(Array.isArray(updated.saves) ? updated.saves : []).size,
    );
    syncSaveButtons(id, saved, count);
    toast(saved ? "Saved" : "Removed from saved");
  } catch (error) {
    // Revert optimistic bookmark state cleanly on failure.
    syncSaveButtons(id, wasSaved, previousCount);
    toast(error.message || "Could not update Saved. Try again.");
  } finally {
    savingPostIds.delete(id);
    initialButtons.forEach(button => {
      button.removeAttribute("aria-busy");
    });
  }
}
function showSocialSheet(id, mode, options = {}) {
  const communityPost = options.communityPost === true;
  openSocialSheet({
    id, mode, allowRepost: options.allowRepost !== false, sheet: $("#sheet"), esc, icons: ic, toast,
    communityPost,
    onClose: options.onClose || render,
    onExternal: sharePostExternally,
    onStory: (postId, commentId = "") => addSharedContentToStory(postId, commentId, { communityPost }),
    onRepost: repost,
  });
}
function syncFollowButtons(id) {
  const me = api.me();
  const author = api.user(id);
  if (!me || !author) return;
  const following = me.following.includes(id);
  const requested = api.db().requests.some(request => request.from === me.id && request.to === id);
  const label = following ? "Following" : requested ? "Requested" : "Follow";
  app.querySelectorAll("[data-follow]").forEach(button => {
    if (button.dataset.follow !== id) return;
    if (button.classList.contains("rail-avatar-follow")) {
      button.hidden = following;
      button.textContent = requested ? "✓" : "+";
      button.classList.toggle("is-requested", requested);
      button.setAttribute("aria-pressed", String(following));
      button.setAttribute("aria-label", requested
        ? `Cancel follow request for ${author.name || author.username || ""}`.trim()
        : `Follow ${author.name || author.username || ""}`.trim());
      return;
    }
    button.textContent = label;
    button.setAttribute("aria-pressed", String(following));
    button.setAttribute("aria-label", `${label} ${author.name || author.username || ""}`.trim());
  });
}
async function clearFollowNotificationPreference(id) {
  const me = api.me();
  const profile = api.user(id);
  const key = profile?.cloudAccountId || profile?.id || id;
  const preferences = { ...(me.followNotificationProfiles || {}) };
  if (!Object.prototype.hasOwnProperty.call(preferences, key)) return;
  delete preferences[key];
  if (api.authMode() === "cloud") {
    await api.updateCloudAccountState({ followNotificationProfiles: preferences });
    return;
  }
  mutate(db => {
    const current = db.users.find(user => user.id === me.id);
    if (current) current.followNotificationProfiles = preferences;
  });
}
async function follow(id, { rerender = true, quiet = false } = {}) {
  const me = api.me();
  const u = api.user(id);
  const wasFollowing=me.following.includes(id);
  if (api.blocked(me.id, id)) return toast("Unblock this user before following");
  if (api.authMode() === "cloud") {
    try {
      await api.refreshCloudRelationships();
      const current = api.me();
      const following = current.following.includes(id);
      const requested = api.db().requests.some(request => request.from === current.id && request.to === id);
      await api.setCloudFollow(id, !following && !requested);
      const nowFollowing = api.me().following.includes(id);
      const nowRequested = api.db().requests.some(request => request.from === api.me().id && request.to === id);
      if (following && !nowFollowing) {
        try { await clearFollowNotificationPreference(id); }
        catch (error) { toast(error.message || "Follow notifications could not be cleared."); }
      }
      if (rerender) render();
      else syncFollowButtons(id);
      if (!quiet) toast(nowFollowing ? "Following" : nowRequested ? "Follow request sent" : wasFollowing ? "Unfollowed" : "Follow request canceled");
    } catch (error) {
      toast(error.message || "Follow settings could not be updated.");
    }
    return;
  }
  mutate(db => {
    const meU = db.users.find(x => x.id === me.id);
    const them = db.users.find(x => x.id === id);
    if (meU.following.includes(id)) {
      meU.following = meU.following.filter(x => x !== id);
      them.followers = them.followers.filter(x => x !== me.id);
      db.requests = db.requests.filter(r => !(r.from === me.id && r.to === id));
    } else if (them.private) {
      if (db.requests.some(r => r.from === me.id && r.to === id)) db.requests = db.requests.filter(r => !(r.from === me.id && r.to === id));
      else db.requests.push({ from: me.id, to: id, at: Date.now() });
    } else {
      meU.following.push(id); them.followers.push(me.id);
      notify(db, { id: "n" + Date.now(), user: id, kind: "follow", actor: me.id, body: "started following you", created: Date.now(), read: false });
    }
  });
  if (wasFollowing) {
    try { await clearFollowNotificationPreference(id); }
    catch (error) { toast(error.message || "Follow notifications could not be cleared."); }
  }
  if(!u.private)recordActivity(api.me().following.includes(id)?"follow":"unfollow",{author:id,id:null},"profile");
  if (rerender) render();
  else syncFollowButtons(id);
  const following=api.me().following.includes(id);
  const requested=api.db().requests.some(r=>r.from===me.id&&r.to===id);
  if (!quiet) toast(following?"Following":requested?"Requested":wasFollowing?"Unfollowed":"Follow request canceled");
}
async function friend(id) {
  const me = api.me();
  const them = api.user(id);
  if (!them || them.id === me.id || api.blocked(me.id, them.id)) {
    return toast("Unblock this user before adding them as a Friend");
  }
  if (api.authMode() === "cloud") {
    try {
      await api.refreshCloudRelationships();
      if (api.areFriends(me.id, them.id)) {
        if (!confirm(`Remove @${them.username} from Friends?`)) return;
        await api.removeCloudFriend(them.id);
        render();
        toast("Friend removed");
        return;
      }
      const incoming = api.db().friendRequests.some(request => request.from === them.id && request.to === me.id);
      const outgoing = api.db().friendRequests.some(request => request.from === me.id && request.to === them.id);
      if (incoming) {
        await api.respondCloudFriendRequest(them.id, true);
        render();
        toast("You’re now Friends");
      } else if (outgoing) {
        await api.respondCloudFriendRequest(them.id, false);
        render();
        toast("Friend request canceled");
      } else {
        const status = await api.sendCloudFriendRequest(them.id);
        render();
        toast(status === "friends" ? "You’re now Friends" : "Friend request sent");
      }
    } catch (error) {
      toast(error.message || "Friend settings could not be updated.");
    }
    return;
  }
  const alreadyFriends = api.areFriends(me.id, them.id);
  if (alreadyFriends && !confirm(`Remove @${them.username} from Friends?`)) return;
  let message = "Friend request sent";
  mutate(db => {
    db.friendRequests = Array.isArray(db.friendRequests) ? db.friendRequests : [];
    const current = db.users.find(user => user.id === me.id);
    const other = db.users.find(user => user.id === them.id);
    if (!current || !other) return;
    current.friends = Array.isArray(current.friends) ? current.friends : [];
    other.friends = Array.isArray(other.friends) ? other.friends : [];
    const outgoing = db.friendRequests.some(request => request.from === me.id && request.to === them.id);
    const incoming = db.friendRequests.some(request => request.from === them.id && request.to === me.id);
    if (alreadyFriends) {
      current.friends = current.friends.filter(friendId => friendId !== them.id);
      other.friends = other.friends.filter(friendId => friendId !== me.id);
      message = "Friend removed";
    } else if (incoming) {
      if (!current.friends.includes(them.id)) current.friends.push(them.id);
      if (!other.friends.includes(me.id)) other.friends.push(me.id);
      db.friendRequests = db.friendRequests.filter(request =>
        !((request.from === me.id && request.to === them.id) || (request.from === them.id && request.to === me.id))
      );
      notify(db, { id: "n" + Date.now(), user: them.id, kind: "friend-accepted", actor: me.id, body: "accepted your Friend request", created: Date.now(), read: false });
      message = "You’re now Friends";
    } else if (outgoing) {
      db.friendRequests = db.friendRequests.filter(request => !(request.from === me.id && request.to === them.id));
      message = "Friend request canceled";
    } else {
      db.friendRequests.push({ from: me.id, to: them.id, at: Date.now() });
      notify(db, { id: "n" + Date.now(), user: them.id, kind: "friend-request", actor: me.id, body: "sent you a Friend request", created: Date.now(), read: false });
    }
  });
  render();
  toast(message);
}
async function toggleCloseFriend(id) {
  const me = api.me();
  const target = api.user(id);
  if (!target || target.id === me.id || api.blocked(me.id, target.id)) {
    return toast("Unblock this user before adding them to Close Friends");
  }
  if (api.authMode() === "cloud") {
    try {
      await Promise.all([api.refreshCloudCloseFriends(), api.refreshCloudBlocks()]);
      const selected = new Set(api.cloudCloseFriends());
      if (selected.has(target.id)) selected.delete(target.id);
      else selected.add(target.id);
      await api.replaceCloudCloseFriends([...selected]);
      render();
      toast(selected.has(target.id) ? "Added to Close Friends" : "Removed from Close Friends");
    } catch (error) {
      toast(error.message || "Close Friends could not be updated.");
    }
    return;
  }
  if (!api.areFriends(me.id, target.id)) return toast("Become Friends first before adding them to Close Friends");
  let added = false;
  mutate(db => {
    const current = db.users.find(user => user.id === me.id);
    current.closeFriends = Array.isArray(current.closeFriends) ? current.closeFriends : [];
    const index = current.closeFriends.indexOf(target.id);
    if (index >= 0) current.closeFriends.splice(index, 1);
    else { current.closeFriends.push(target.id); added = true; }
  });
  render();
  toast(added ? "Added to Close Friends" : "Removed from Close Friends");
}
async function respondToFriendRequest(from, accept) {
  const me = api.me();
  if (api.authMode() === "cloud") {
    try {
      await api.respondCloudFriendRequest(from, accept);
      render();
      toast(accept ? "Friend request accepted" : "Friend request declined");
    } catch (error) {
      toast(error.message || "Friend request could not be updated.");
    }
    return;
  }
  mutate(db => {
    db.friendRequests = Array.isArray(db.friendRequests) ? db.friendRequests : [];
    const request = db.friendRequests.find(item => item.from === from && item.to === me.id);
    const other = db.users.find(user => user.id === from);
    const current = db.users.find(user => user.id === me.id);
    if (request && accept && other && current) {
      current.friends = Array.isArray(current.friends) ? current.friends : [];
      other.friends = Array.isArray(other.friends) ? other.friends : [];
      if (!current.friends.includes(from)) current.friends.push(from);
      if (!other.friends.includes(me.id)) other.friends.push(me.id);
      notify(db, { id: "n" + Date.now(), user: from, kind: "friend-accepted", actor: me.id, body: "accepted your Friend request", created: Date.now(), read: false });
    }
    db.friendRequests = db.friendRequests.filter(item => !(item.from === from && item.to === me.id));
  });
  render();
}
function sharePost(id, options = {}) {
  showSocialSheet(id, "share", options);
}
async function sharePostExternally(id, action = "external") {
  const p = api.post(id);
  if (!p || !api.canSeePost(p)) return toast("Post unavailable");
  const author = api.user(p.author);
  const link = postPublicLink(id);
  const text = p.caption?.trim() || `View @${author?.username || "someone"}'s post on Oldtime.`;
  if (action === "copylink") {
    if (!await copyShareLink(link.href)) throw new Error("Couldn't copy this link.");
    toast("Post link copied");
    return {completed:true,kind:"copied"};
  }
  const result = await shareExternally({
    title: `@${author?.username || "someone"} on Oldtime`,
    text,
    url: link.href
  });
  if (result === "cancelled") return;
  if (result === "failed") return toast("Couldn't share this post");
  if (result === "shared") {
    recordActivity("share",p,"shared-link");
    const me = api.me();
    mutate(db => {
      const post = db.posts.find(item => item.id === id);
      if (!post) return;
      post.shares = (post.shares || 0) + 1;
      if (post.author !== me.id) notify(db, { id: "n" + Date.now(), user: post.author, kind: "share", actor: me.id, post: id, body: "shared your post", created: Date.now(), read: false });
    });
  }
  toast(result === "shared" ? "Post shared" : "Post link copied");
  return {completed:true,kind:result==="shared"?"shared":"copied"};
}
function addSharedContentToStory(id, commentId = "", { communityPost = false } = {}) {
  const post = api.post(id);
  if (!post || !api.canSeePost(post)) throw new Error("Post unavailable.");
  const comment = findSharedComment(post, commentId);
  if (commentId && !comment) throw new Error("Comment unavailable.");
  // Sharing must not turn another person's restricted content into a public snapshot.
  if (!api.canSeePost(post, null)) throw new Error("Only public posts can be added to your status.");
  queueMicrotask(async () => {
    try {
      const { prepareStatusShare } = await import("./status-sharing.js");
      const seed = await prepareStatusShare(id, commentId, {
        communityPost,
        viewerId: api.me()?.id || "",
        icons: ic,
      });
      await openUniversalCreation({ destination: "story", ...seed, shareText: postPublicLink(id, commentId).href });
    } catch (error) { toast(error.message || "Couldn't prepare this Status. Please try again."); }
  });
  return true;
}
const pendingRepostRequests = new Set();
const pendingRepostConfirmations = new Map();
function isRepostConfirmationActive(id) {
  return pendingRepostConfirmations.get(id)?.ownerId === api.me()?.id;
}
function clearRepostConfirmation(id) {
  const confirmation = pendingRepostConfirmations.get(id);
  if (!confirmation) return;
  clearTimeout(confirmation.timer);
  pendingRepostConfirmations.delete(id);
}
function finishRepostConfirmation(id, confirmation) {
  if (pendingRepostConfirmations.get(id) !== confirmation) return;
  pendingRepostConfirmations.delete(id);
}
function showRepostConfirmation(id, ownerId) {
  clearRepostConfirmation(id);
  const confirmation = { ownerId, timer: null };
  pendingRepostConfirmations.set(id, confirmation);
  render();
  confirmation.timer = setTimeout(() => finishRepostConfirmation(id, confirmation), 1800);
}
async function repost(id) {
  if (pendingRepostRequests.has(id)) return false;
  const me = api.me(), post = api.post(id);
  if (!me || !post || !post.cloud) {
    toast("This post hasn’t been uploaded yet. Only online posts can be reposted.");
    return false;
  }
  const remove = Boolean(post.repostedByMe) || (post.reposts || []).includes(me.id);
  pendingRepostRequests.add(id);
  try {
    await api.setCloudRepost(id, !remove, post.repostNote || post.repostNotes?.[me.id] || "");
    if (api.me()?.id !== me.id) return false;
    if (remove) {
      clearRepostConfirmation(id);
      render();
    } else {
      showRepostConfirmation(id, me.id);
    }
    return true;
  } catch (error) {
    if (api.me()?.id === me.id) toast(error.message || "Could not save your repost.");
    return false;
  } finally {
    pendingRepostRequests.delete(id);
  }
}

function openCommentCreative(postId, commentId, destination = "post", startCamera = false, onClose = () => comments(postId, commentId)) {
  if (destination === "story") {
    try { return addSharedContentToStory(postId, commentId); }
    catch (error) { toast(error.message || "Couldn't prepare this Status."); return false; }
  }
  const sheet = $("#sheet");
  sheet.classList.remove("on"); sheet.innerHTML = ""; sheet.onclick = null; sheet.onkeydown = null;
  openCreativeEditor({ postId, commentId, destination, startCamera, responseStudio: true, esc, icons: ic, toast,
    onClose,
    onPosted: (id, story) => {
      tab = "updates"; profileId = null; viewer = null; render();
      if (story) openStory(api.me().id); else openPostViewer(id);
    }
  });
}
function comments(id, focusedCommentId = "") {
  const sheet = $("#sheet");
  const owner = api.cloudAccountId();
  let panel = null;
  const isCurrent = () => panel?.isConnected && sheet.querySelector(".comment-panel") === panel && api.cloudAccountId() === owner;
  let loadingComments = Boolean(api.cloudPost(id)), commentLoadFailed = false;
  const trigger = document.activeElement;
  let enteringCommentId = "";
  let actionLayer = null;
  let mentionCleanup = () => {};
  const expandedReplies = new Set();
  const openFeedbackCommentIds = new Set();
  const COMMENT_FEEDBACK_STORAGE_KEY = "oldtime_comment_feedback_v1";
  const COMMENT_FEEDBACK_REASONS = [
    "Disagree with the opinion",
    "Unwanted",
    "Repeated spam",
    "Suspected marketing",
    "Clickbait",
    "Inappropriate content",
  ];
  const COMMENT_DISLIKE_IDLE_SVG = `<svg class="ot-dislike-face-svg is-idle" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.2" fill="none" stroke="currentColor" stroke-width="1.75"/><path d="M7.6 10.1c.6.85 1.85.85 2.45 0M13.95 10.1c.6.85 1.85.85 2.45 0M9.3 15.1h5.4" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const COMMENT_DISLIKE_ACTIVE_SVG = `<svg class="ot-dislike-face-svg is-active" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.2" fill="#f5823d"/><path d="M7.5 10.1c.65.95 2.05.95 2.7 0M13.8 10.1c.65.95 2.05.95 2.7 0" fill="none" stroke="#5a2608" stroke-width="2" stroke-linecap="round"/><path d="M8.8 15.8c1.9-1.55 4.5-1.55 6.4 0" fill="none" stroke="#5a2608" stroke-width="2.05" stroke-linecap="round"/></svg>`;
  const COMMENT_SPINNER_HTML = `<div class="comment-loading-spinner" role="status" aria-label="Loading comments"><span class="comment-spinner-wheel" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span></div>`;
  const readCommentFeedbackMap = () => {
    try {
      const raw = localStorage.getItem(COMMENT_FEEDBACK_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
    } catch { return {}; }
  };
  const writeCommentFeedbackMap = map => {
    try { localStorage.setItem(COMMENT_FEEDBACK_STORAGE_KEY, JSON.stringify(map)); } catch {}
  };
  const commentFeedbackKey = commentId => `${id}:${commentId}`;
  const commentFeedbackMap = readCommentFeedbackMap();
  let facepopsCollapsed = false;
  const totalCount = comments => comments.reduce((total, comment) => total + 1 + totalCount(comment.replies || []), 0);
  const commentTimeLabel = value => {
    if (value == null || value === "") return "";
    const numeric = Number(value);
    const timestamp = Number.isFinite(numeric) && numeric > 0 ? numeric : Date.parse(String(value));
    if (!Number.isFinite(timestamp)) return "";
    const label = ago(timestamp);
    return label === "now" ? label : `${label} ago`;
  };
  const renderPostPreviewStage = post => {
    if (!post) return "";
    const postAuthor = api.user(post.author) || { username: "member", name: "Member", avatar: "" };
    const postMedia = profilePostMedia(post);
    const rawPoster = post.mediaPosters?.[0];
    const safePoster = post.kind === "video" && rawPoster && !isDefaultAvatarMediaReference(rawPoster) ? rawPoster : "";
    const mediaRef = post.profileCoverUri || safePoster || postMedia[0] || "";
    const isVideoNoPoster = post.kind === "video" && !safePoster && !post.profileCoverUri && Boolean(postMedia[0]);
    const captionText = String(post.caption || post.text || "").trim();
    const thumbMarkup = mediaRef
      ? isVideoNoPoster
        ? `<video ${profileMediaSource(mediaRef)} muted playsinline preload="metadata"></video>`
        : `<img ${profileMediaSource(mediaRef)} alt="" loading="lazy" decoding="async" />`
      : `<img ${avatarMediaSource(postAuthor.avatar)} alt="" loading="lazy" decoding="async" />`;
    return `<div class="comment-post-stage">
      <div class="comment-post-thumb ${post.kind === "video" ? "is-video" : ""}">${thumbMarkup}${post.kind === "video" ? `<span class="comment-post-thumb-play" aria-hidden="true">${ic.play}</span>` : ""}</div>
      <div class="comment-post-meta">
        <div class="comment-post-author-row"><b>${esc(postAuthor.name || postAuthor.username)}</b><span>@${esc(postAuthor.username || "member")}</span></div>
        ${captionText ? `<p class="comment-post-caption">${esc(captionText)}</p>` : `<p class="comment-post-caption is-muted">Tap a FacePop or join the conversation below</p>`}
      </div>
    </div>`;
  };
  let pendingPhoto = null;
  const clearPendingPhoto = () => {
    if (pendingPhoto?.previewUrl) {
      try { URL.revokeObjectURL(pendingPhoto.previewUrl); } catch {}
    }
    pendingPhoto = null;
  };
  const close = () => {
    clearPendingPhoto();
    actionLayer?.remove();
    actionLayer = null;
    sheet.classList.remove("on");
    sheet.classList.remove("official-comment-sheet");
    sheet.innerHTML = "";
    sheet.onclick = null;
    sheet.onkeydown = null;
    mentionCleanup();
    if (trigger?.isConnected) trigger.focus();
  };
  const commentAttachmentMarkup = (attachment, altText) => {
    const url = String(attachment?.url || "").trim();
    if (!url) return "";
    if (isLocalMedia(url)) {
      return `<img class="comment-attachment" data-local-media="${esc(url)}" alt="${esc(altText)}" loading="lazy" />`;
    }
    return `<img class="comment-attachment" src="${esc(url)}" alt="${esc(altText)}" loading="lazy" />`;
  };
  function showCommentActions(commentId, triggerButton) {
    const post = api.post(id);
    const comment = findSharedComment(post, commentId);
    if (!comment) return;
    actionLayer?.remove();
    const author = api.user(comment.author) || { username: "member", name: "Member" };
    const parsed = extractCommentAttachment(comment.body);
    const cleanCommentText = parsed.body || "";
    const copyText = cleanCommentText || "Photo comment";
    const meId = api.me().id;
    const isMine = comment.author === meId;
    const canDelete = isMine || post.author === meId;
    const commentsEnabled = post.commentsEnabled !== false;
    const commentPanel = $(".comment-panel", sheet);
    commentPanel?.setAttribute("aria-hidden", "true");
    if (commentPanel) commentPanel.inert = true;
    actionLayer = document.createElement("div");
    actionLayer.className = "comment-action-overlay";
    actionLayer.innerHTML = `<section class="comment-action-panel comment-options-card-sheet" role="dialog" aria-modal="true" aria-label="Comment options" tabindex="-1">
      <div class="tk-sheet-grab" aria-hidden="true"></div>
      <header class="comment-action-header"><h2>Comment options</h2><button type="button" data-action-close aria-label="Close comment actions">${ic.close}</button></header>
      <div class="comment-options-grouped-card">
        ${commentsEnabled ? `<button type="button" class="co-comment-row" data-action-reply><span class="co-comment-ic" aria-hidden="true">${ic.reply}</span><span>Reply</span></button>` : ""}
        <button type="button" class="co-comment-row" data-action-copy><span class="co-comment-ic" aria-hidden="true">${ic.copy}</span><span>Copy comment</span></button>
        ${!isMine && comment.author ? `<button type="button" class="co-comment-row" data-action-profile><span class="co-comment-ic" aria-hidden="true">${ic.user}</span><span>View profile</span></button>` : ""}
        ${canDelete ? `<button type="button" class="co-comment-row is-destructive" data-action-delete><span class="co-comment-ic" aria-hidden="true">${ic.trash}</span><span>Delete comment</span></button>` : ""}
        ${!isMine ? `<button type="button" class="co-comment-row is-destructive" data-action-report><span class="co-comment-ic" aria-hidden="true">${ic.circleAlert || ic.flag}</span><span>Report comment</span></button>` : ""}
      </div>
      <button type="button" class="tk-sheet-cancel" data-action-cancel>Cancel</button>
    </section>`;
    sheet.appendChild(actionLayer);
    const dialog = $(".comment-action-panel", actionLayer);
    const dismiss = () => {
      actionLayer?.remove();
      actionLayer = null;
      if (commentPanel?.isConnected) {
        commentPanel.removeAttribute("aria-hidden");
        commentPanel.inert = false;
      }
      if (triggerButton?.isConnected) triggerButton.focus();
    };
    $("[data-action-close]", actionLayer).onclick = dismiss;
    $("[data-action-cancel]", actionLayer)?.addEventListener("click", dismiss);
    actionLayer.onclick = event => { if (event.target === actionLayer) dismiss(); };
    $("[data-action-reply]", actionLayer)?.addEventListener("click", () => {
      dismiss();
      const input = $("#cbody", sheet);
      if (!input) return;
      input.value = author?.username ? `@${author.username} ` : "";
      input.dataset.reply = comment.id;
      input.placeholder = `Reply to @${author?.username || "member"}`;
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.focus();
    });
    $("[data-action-copy]", actionLayer).onclick = async () => {
      try {
        const copied = await copyShareLink(copyText);
        toast(copied ? "Comment copied." : "Couldn’t copy comment.");
        if (copied) dismiss();
      } catch (error) { toast(error.message || "Couldn’t copy comment."); }
    };
    $("[data-action-profile]", actionLayer)?.addEventListener("click", () => {
      dismiss();
      close();
      if (comment.author) navigateToProfile(comment.author);
    });
    $("[data-action-delete]", actionLayer)?.addEventListener("click", async () => {
      try {
        await api.deleteCloudPostComment(id, comment.id);
        expandedReplies.delete(comment.id);
        toast("Comment deleted.");
        dismiss();
        drawList();
      } catch (error) { toast(error.message || "Couldn’t delete this comment."); }
    });
    $("[data-action-report]", actionLayer)?.addEventListener("click", async () => {
      try {
        const targetAuthor = api.user(comment.author);
        const targetUserId = targetAuthor?.cloudAccountId || comment.author;
        if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(targetUserId)) {
          throw new Error("This comment is not linked to an online account, so it cannot be reported.");
        }
        await api.submitCloudReport({
          kind: "comment",
          category: "Comment",
          targetUserId,
          postId: String(id),
          commentId: String(comment.id),
          reason: "Reported comment for review.",
        });
        toast("Report received by Oldtime.");
        dismiss();
      } catch (error) { toast(error.message || "Couldn’t save this report."); }
    });
    dialog.onkeydown = event => {
      if (event.key !== "Tab") return;
      const focusable = [...dialog.querySelectorAll("button:not([disabled])")];
      if (!focusable.length) return;
      if (event.shiftKey && document.activeElement === focusable[0]) {
        event.preventDefault();
        focusable.at(-1).focus();
      } else if (!event.shiftKey && document.activeElement === focusable.at(-1)) {
        event.preventDefault();
        focusable[0].focus();
      }
    };
    dialog.focus();
  }
  const launchFacepopCapture = (initialEmoji = "😂") => {
    const me = api.me() || {};
    openFacepopCapture({
      postId: id,
      author: { id: me.id || "", username: me.username || "member", name: me.name || me.username || "Member" },
      initialEmoji,
      esc,
      openEmojiPicker,
      toast,
      onSaved: () => { if (isCurrent()) drawList(); },
    });
  };
  const drawList = () => {
    if (!isCurrent()) return;
    const post = api.post(id);
    if (!post || !api.canSeePost(post)) return close();
    const commentsEnabled = post.commentsEnabled !== false;
    const list = $("#clist", sheet);
    const facepopSlot = $("#facepop-strip-slot", sheet);
    const facepopCount = getPostFacepops(id).length;
    const facepopToggleBtn = $("[data-facepop-toggle]", sheet);
    if (facepopToggleBtn) {
      facepopToggleBtn.classList.toggle("is-collapsed", facepopsCollapsed);
      facepopToggleBtn.setAttribute("aria-expanded", String(!facepopsCollapsed));
      facepopToggleBtn.innerHTML = `<span class="comment-fp-toggle-dot" aria-hidden="true"></span><span>FacePops${facepopCount ? ` · ${facepopCount}` : ""}</span>`;
    }
    if (facepopSlot) {
      facepopSlot.hidden = facepopsCollapsed;
      facepopSlot.innerHTML = facepopsCollapsed ? "" : renderFacepopStrip({ postId: id, esc, canAdd: commentsEnabled });
      facepopSlot.querySelector("[data-facepop-add]")?.addEventListener("click", () => launchFacepopCapture("😂"));
      facepopSlot.querySelectorAll("[data-facepop-open]").forEach(btn => {
        btn.onclick = () => {
          openFacepopViewer({
            postId: id,
            startId: btn.dataset.facepopOpen || "",
            meId: api.me()?.id || "",
            esc,
            toast,
            onNavigateProfile: authorId => { close(); navigateToProfile(authorId); },
            onRetake: emoji => launchFacepopCapture(emoji || "😂"),
            onAddNew: emoji => launchFacepopCapture(emoji || "😂"),
            onDeleted: () => { if (isCurrent()) drawList(); },
          });
        };
      });
    }
    const visibleComments = [...(post.comments || [])]
      .sort((a, b) => (b.created || 0) - (a.created || 0));
    const count = Math.max(totalCount(post.comments || []), Number(post.commentCount) || 0);
    const headerCountEl = $("#comment-count", sheet);
    if (headerCountEl) headerCountEl.textContent = `${fmt(count)} comment(s)`;
    const sectionCountEl = $("#comment-section-count", sheet);
    if (sectionCountEl) sectionCountEl.textContent = fmt(count);
    app.querySelectorAll("[data-comment]").forEach(button => {
      if (button.dataset.comment !== id) return;
      const label = button.querySelector("span");
      if (label) label.textContent = fmt(count);
      button.setAttribute("aria-label", `Comments, ${fmt(count)}`);
    });
    list.innerHTML = visibleComments.map(comment => {
      const author = api.user(comment.author) || { username: "member", avatar: "" };
      const replies = comment.replies || [];
      const replyCount = totalCount(replies);
      const expanded = expandedReplies.has(comment.id);
      const liked = (comment.likes || []).includes(api.me().id);
      const savedFeedbackReason = commentFeedbackMap[commentFeedbackKey(comment.id)] || "";
      const disliked = (comment.dislikes || []).includes(api.me().id) || openFeedbackCommentIds.has(comment.id) || Boolean(savedFeedbackReason);
      const showFeedbackGrid = openFeedbackCommentIds.has(comment.id);
      const parsedComment = extractCommentAttachment(comment.body);
      const displayCommentBody = parsedComment.body;
      const commentPhoto = comment.attachment || parsedComment.attachment;
      const renderReply = reply => {
        const replyAuthor = api.user(reply.author) || { username: "member", avatar: "" };
        const nested = reply.replies || [];
        const parsedReply = extractCommentAttachment(reply.body);
        const displayReplyBody = parsedReply.body;
        const replyPhoto = reply.attachment || parsedReply.attachment;
        return `<div class="comment-reply ${reply.id === enteringCommentId ? "comment-item-entering" : ""}" id="reply-${esc(reply.id)}">
          <img ${avatarMediaSource(replyAuthor.avatar)} alt="" class="comment-reply-avatar" />
          <div class="comment-reply-content">
            <div class="comment-reply-meta"><b>@${esc(replyAuthor.username)}</b><time class="comment-date">${esc(commentTimeLabel(reply.created))}</time></div>
            ${displayReplyBody ? `<span>${renderRichTextWithStickers(displayReplyBody, chunk => renderMentionText(chunk), { singleSize: "comment" })}</span>` : ""}
            ${commentAttachmentMarkup(replyPhoto, "Photo attached to reply")}
            <small>${commentsEnabled ? `<button type="button" class="comment-reply-action" data-reply="${esc(reply.id)}">${ic.reply}<span>Reply</span></button>` : ""}<button type="button" class="comment-more" data-cmore="${esc(reply.id)}" aria-label="Reply actions">${ic.more}</button>${reply.author === api.me().id ? `<button type="button" class="comment-delete" data-rdel="${esc(comment.id)}:${esc(reply.id)}">${ic.trash}<span>Delete</span></button>` : ""}</small>
            ${nested.length ? `<div class="comment-replies comment-replies-nested">${nested.map(renderReply).join("")}</div>` : ""}
          </div>
        </div>`;
      };
      const replyMarkup = replies.map(renderReply).join("");
      const feedbackPanelMarkup = showFeedbackGrid
        ? `<div class="comment-feedback-grid" role="group" aria-label="Tell us why you disliked this comment">
            ${COMMENT_FEEDBACK_REASONS.map(reason => `<button type="button" class="comment-feedback-option ${savedFeedbackReason === reason ? "is-selected" : ""}" data-cfeedback-reason="${esc(comment.id)}" data-reason="${esc(reason)}">${esc(reason)}</button>`).join("")}
          </div>`
        : savedFeedbackReason
          ? `<div class="comment-feedback-noted" role="status">
              <span>Feedback noted · <b>${esc(savedFeedbackReason)}</b></span>
              <span class="comment-feedback-noted-actions">
                <button type="button" data-cfeedback-change="${esc(comment.id)}">Change</button>
                <button type="button" data-cfeedback-undo="${esc(comment.id)}">Undo</button>
              </span>
            </div>`
          : "";
      return `<article class="comment-item official-comment-item ${replyCount ? "has-replies" : ""} ${comment.id === enteringCommentId ? "comment-item-entering" : ""}" id="comment-${esc(comment.id)}">
        <img class="comment-avatar" ${avatarMediaSource(author.avatar)} alt="" loading="lazy" />
        <div class="comment-content">
          <div class="comment-meta">
            <div class="comment-author-line"><b>${esc(author.name || author.username)}${blueBadgeMarkup(author.cloudAccountId || author.id, esc)}</b><time class="comment-date">${esc(commentTimeLabel(comment.created))}</time></div>
          </div>
          ${displayCommentBody ? `<div class="comment-body"><span>${renderRichTextWithStickers(displayCommentBody, chunk => renderMentionText(chunk), { singleSize: "comment" })}</span></div>` : ""}
          ${commentAttachmentMarkup(commentPhoto, "Photo attached to comment")}
          <div class="comment-footer">
            ${commentsEnabled ? `<button type="button" class="comment-reply-action" data-reply="${esc(comment.id)}">${ic.reply}<span>Reply</span></button>` : ""}
            ${comment.author === api.me().id || post.author === api.me().id ? `<button type="button" class="comment-delete" data-cdel="${esc(comment.id)}">${ic.trash}<span>Delete</span></button>` : ""}
            <button type="button" class="comment-more" data-cmore="${esc(comment.id)}" aria-label="Comment actions">${ic.more}</button>
            <span class="comment-votes">
               <button type="button" class="comment-vote ${liked ? "on" : ""}" data-clike="${esc(comment.id)}" aria-label="${liked ? "Unlike" : "Like"} comment" aria-pressed="${liked}">${liked ? ic.heartOn : ic.heart}<small>${(comment.likes || []).length || ""}</small></button>
               <button type="button" class="comment-vote comment-vote-dislike ${disliked ? "on" : ""}" data-cdislike="${esc(comment.id)}" aria-label="${disliked ? "Remove dislike" : "Dislike comment and give feedback"}" aria-pressed="${disliked}">${disliked ? COMMENT_DISLIKE_ACTIVE_SVG : COMMENT_DISLIKE_IDLE_SVG}</button>
            </span>
          </div>
          ${feedbackPanelMarkup}
          ${replyCount ? `<button type="button" class="comment-view-replies" data-toggle-replies="${esc(comment.id)}" aria-label="${expanded ? "Hide" : "View"} ${replyCount} ${replyCount === 1 ? "reply" : "replies"}" aria-expanded="${expanded}"><span>${expanded ? "Hide replies" : `View ${replyCount} ${replyCount === 1 ? "reply" : "replies"}`}</span>${expanded ? ic.up : ic.down}</button>` : ""}
          ${expanded ? `<div class="comment-replies">${replyMarkup}</div>` : ""}
        </div>
      </article>`;
    }).join("") || `<div class="comment-empty">${loadingComments ? COMMENT_SPINNER_HTML : commentLoadFailed ? 'Comments could not be loaded. <button type="button" data-comments-retry>Try again</button>' : "No comments yet. Start the conversation."}</div>`;
    list.querySelector("[data-comments-retry]")?.addEventListener("click", () => void loadComments());
    list.querySelectorAll("[data-reply]").forEach(button => button.onclick = () => {
      const comment = findSharedComment(api.post(id), button.dataset.reply);
      if (!comment) return;
      const author = api.user(comment.author);
      const input = $("#cbody", sheet);
      input.value = author ? `@${author.username} ` : "";
      input.dataset.reply = comment.id;
      input.placeholder = `Reply to @${author?.username || "member"}`;
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.focus();
    });
    list.querySelectorAll("[data-cmore]").forEach(button => button.onclick = () => showCommentActions(button.dataset.cmore, button));
    list.querySelectorAll("[data-toggle-replies]").forEach(button => button.onclick = () => {
      const commentId = button.dataset.toggleReplies;
      if (expandedReplies.has(commentId)) expandedReplies.delete(commentId);
      else expandedReplies.add(commentId);
      drawList();
    });
    hydrateLocalMedia(sheet);
    void hydrateBlueBadges(sheet);
    list.querySelectorAll("[data-clike]").forEach(button => button.onclick = async () => {
      button.disabled = true;
      try { await api.setCloudPostCommentReaction(id, button.dataset.clike, "like"); drawList(); }
      catch (error) { toast(error.message || "Couldn’t update the comment reaction online."); }
      finally { button.disabled = false; }
    });
    list.querySelectorAll("[data-cdislike]").forEach(button => button.onclick = async () => {
      const commentId = button.dataset.cdislike;
      if (!commentId) return;
      const currentPost = api.post(id);
      const targetComment = findSharedComment(currentPost, commentId);
      const fbKey = commentFeedbackKey(commentId);
      const wasServerDisliked = Boolean((targetComment?.dislikes || []).includes(api.me().id));
      const wasActive = wasServerDisliked || openFeedbackCommentIds.has(commentId) || Boolean(commentFeedbackMap[fbKey]);
      if (wasActive) {
        openFeedbackCommentIds.delete(commentId);
        if (commentFeedbackMap[fbKey]) {
          delete commentFeedbackMap[fbKey];
          writeCommentFeedbackMap(commentFeedbackMap);
        }
        drawList();
        if (wasServerDisliked) {
          try { await api.setCloudPostCommentReaction(id, commentId, "dislike"); drawList(); }
          catch {}
        }
        return;
      }
      openFeedbackCommentIds.add(commentId);
      drawList();
      if (!wasServerDisliked) {
        try { await api.setCloudPostCommentReaction(id, commentId, "dislike"); drawList(); }
        catch {}
      }
    });
    list.querySelectorAll("[data-cfeedback-reason]").forEach(button => button.onclick = () => {
      const commentId = button.dataset.cfeedbackReason;
      const reason = button.dataset.reason || "";
      if (!commentId || !reason) return;
      commentFeedbackMap[commentFeedbackKey(commentId)] = reason;
      writeCommentFeedbackMap(commentFeedbackMap);
      openFeedbackCommentIds.delete(commentId);
      drawList();
      toast(`Feedback noted: ${reason}`);
    });
    list.querySelectorAll("[data-cfeedback-change]").forEach(button => button.onclick = () => {
      const commentId = button.dataset.cfeedbackChange;
      if (!commentId) return;
      openFeedbackCommentIds.add(commentId);
      drawList();
    });
    list.querySelectorAll("[data-cfeedback-undo]").forEach(button => button.onclick = async () => {
      const commentId = button.dataset.cfeedbackUndo;
      if (!commentId) return;
      const currentPost = api.post(id);
      const targetComment = findSharedComment(currentPost, commentId);
      const wasServerDisliked = Boolean((targetComment?.dislikes || []).includes(api.me().id));
      openFeedbackCommentIds.delete(commentId);
      delete commentFeedbackMap[commentFeedbackKey(commentId)];
      writeCommentFeedbackMap(commentFeedbackMap);
      drawList();
      if (wasServerDisliked) {
        try { await api.setCloudPostCommentReaction(id, commentId, "dislike"); drawList(); }
        catch {}
      }
    });
    list.querySelectorAll("[data-cdel]").forEach(button => button.onclick = async () => {
      button.disabled = true;
      try { await api.deleteCloudPostComment(id, button.dataset.cdel); }
      catch (error) { toast(error.message || "Couldn’t delete the comment online."); return; }
      expandedReplies.delete(button.dataset.cdel);
      openFeedbackCommentIds.delete(button.dataset.cdel);
      drawList();
    });
    list.querySelectorAll("[data-rdel]").forEach(button => button.onclick = async () => {
      const [commentId, replyId] = button.dataset.rdel.split(":");
      try { await api.deleteCloudPostComment(id, replyId); }
      catch (error) { toast(error.message || "Couldn’t delete the reply online."); return; }
      drawList();
    });
  };
  const loadComments = async () => {
    loadingComments = true;
    commentLoadFailed = false;
    try {
      await api.loadCloudPostComments(id);
      if (!isCurrent()) return;
      if (focusedCommentId) {
        const parent = api.post(id)?.comments?.find(comment => comment.replies?.some(reply => reply.id === focusedCommentId));
        if (parent) expandedReplies.add(parent.id);
      }
    } catch (error) {
      console.warn("Comments refresh failed.", error);
      commentLoadFailed = true;
    } finally {
      loadingComments = false;
      if (isCurrent()) drawList();
    }
  };
  sheet.classList.add("on");
  sheet.classList.add("official-comment-sheet");
  const draw = () => {
    const p = api.post(id);
    if (!p || !api.canSeePost(p)) return close();
    const commentsEnabled = p.commentsEnabled !== false;
    const previousBody = $("#cbody", sheet)?.value || "";
    const previousReply = $("#cbody", sheet)?.dataset.reply || "";
    sheet.innerHTML = `<section class="panel comment-panel official-comment-panel" role="dialog" aria-modal="true" aria-label="Comments">
      <div class="grab" aria-hidden="true"></div>
      <div class="comment-header comment-header-clean">
        <h2 class="comment-sheet-count" id="comment-count">0 comment(s)</h2>
        <div class="comment-header-actions">
          <button type="button" class="comment-fp-toggle" data-facepop-toggle aria-expanded="${!facepopsCollapsed}" title="Show or hide FacePops"></button>
          <button type="button" class="comment-close" id="comment-close" aria-label="Close comments">${ic.close}</button>
        </div>
      </div>
      <div class="comment-scroll-body" id="comment-scroll-body">
        ${renderPostPreviewStage(p)}
        <div class="facepop-strip-slot" id="facepop-strip-slot"></div>
        <div class="comment-section-head">
          <h3>Comments</h3>
          <span class="comment-section-count" id="comment-section-count">0</span>
        </div>
        <div class="comment-list" id="clist" aria-label="Comments"></div>
      </div>
      ${commentsEnabled ? `<div class="comment-quick-reactions" role="group" aria-label="Quick reactions">
        ${[["❤️", "Add heart"], ["🙌", "Add raised hands"], ["🔥", "Add fire"], ["👏", "Add applause"], ["😢", "Add crying face"], ["😍", "Add heart eyes"], ["😮", "Add surprised face"], ["😂", "Add laughing face"]]
          .map(([emoji, label]) => `<button type="button" data-comment-quick="${emoji}" aria-label="${label}">${renderModernEmojiHtml(emoji)}</button>`).join("")}
      </div>` : ""}
      ${commentsEnabled ? `<form id="cform" class="comment-composer">
        <div class="comment-photo-preview" id="comment-photo-preview" hidden>
          <img id="comment-photo-thumb" alt="Selected comment photo" />
          <button type="button" id="comment-photo-remove" aria-label="Remove photo">${ic.close}</button>
        </div>
        <input type="file" id="comment-photo-input" accept="image/*" hidden />
        <img class="comment-composer-avatar" ${avatarMediaSource(api.me().avatar)} alt="" />
        <div class="comment-composer-pill">
          <input class="comment-input" id="cbody" value="${esc(previousBody)}" data-reply="${esc(previousReply)}" placeholder="${previousReply ? "Reply to…" : "Add a comment..."}" autocomplete="off" aria-label="${previousReply ? "Write a reply" : "Add a comment"}" />
          <button type="button" class="comment-tool comment-photo-action" id="comment-photo-btn" title="Add a photo" aria-label="Add a photo">${ic.image}</button>
          <button type="button" class="comment-tool" id="comment-emoji" title="Stickers &amp; Emojis" aria-label="Stickers and emojis">${PEEL_STICKER_ICON_SVG}</button>
          <button class="comment-send" type="submit" aria-label="Send comment" hidden>${ic.sendUp}</button>
        </div>
        <button type="button" class="comment-extra-action comment-facepop-trigger" id="comment-facepop" title="Add a Facepop" aria-label="Add a Facepop">${ic.camera}</button>
      </form>` : `<div class="comment-composer comment-composer-disabled" role="status">Comments are turned off for this post.</div>`}
    </section>`;
    panel = sheet.querySelector(".comment-panel");
    $("#comment-close", sheet)?.addEventListener("click", close);
    $("[data-facepop-toggle]", sheet)?.addEventListener("click", () => {
      facepopsCollapsed = !facepopsCollapsed;
      drawList();
    });
    mentionCleanup();
    mentionCleanup = () => {};
    if (commentsEnabled) {
      const commentInput = $("#cbody", sheet);
      const photoInput = $("#comment-photo-input", sheet);
      const photoPreview = $("#comment-photo-preview", sheet);
      const photoThumb = $("#comment-photo-thumb", sheet);
      const updateSendVisibility = () => {
        const sendBtn = $("#cform .comment-send", sheet);
        if (sendBtn) sendBtn.hidden = !commentInput.value.trim() && !pendingPhoto;
      };
      const syncPhotoPreview = () => {
        if (!photoPreview || !photoThumb) return;
        if (pendingPhoto?.previewUrl) {
          photoThumb.src = pendingPhoto.previewUrl;
          photoPreview.hidden = false;
        } else {
          photoThumb.removeAttribute("src");
          photoPreview.hidden = true;
        }
        updateSendVisibility();
      };
      commentInput.addEventListener("input", updateSendVisibility);
      syncPhotoPreview();
      $("#comment-photo-btn", sheet).onclick = () => photoInput?.click();
      $("#comment-photo-remove", sheet).onclick = () => {
        clearPendingPhoto();
        syncPhotoPreview();
      };
      photoInput.onchange = async () => {
        const file = photoInput.files?.[0];
        photoInput.value = "";
        if (!file) return;
        if (!file.type.startsWith("image/")) {
          toast("Please choose an image file.");
          return;
        }
        try {
          const dataUrl = await compressImageFileToDataUrl(file, { maxSize: 840, squareCrop: false, quality: 0.82 });
          clearPendingPhoto();
          pendingPhoto = { file, previewUrl: URL.createObjectURL(file), dataUrl };
          syncPhotoPreview();
        } catch (error) {
          toast(error?.message || "Couldn’t load that picture.");
        }
      };
      $("#comment-emoji", sheet).onclick = () => openEmojiPicker(commentInput, () => updateSendVisibility(), {
        chat: true,
        defaultTab: "stickers",
        onSticker: sticker => {
          commentInput.value = formatStickerToken(sticker);
          updateSendVisibility();
          $("#cform", sheet)?.requestSubmit();
        },
      });
      $("#comment-facepop", sheet).onclick = () => launchFacepopCapture("😂");
      sheet.querySelectorAll("[data-comment-quick]").forEach(button => button.onclick = () => {
        const input = $("#cbody", sheet);
        const emoji = button.dataset.commentQuick;
        if (!input || !emoji) return;
        const isFocused = document.activeElement === input;
        const start = isFocused && typeof input.selectionStart === "number" ? input.selectionStart : input.value.length;
        const end = isFocused && typeof input.selectionEnd === "number" ? input.selectionEnd : start;
        const prefix = start > 0 && !/\s/.test(input.value[start - 1]) ? " " : "";
        const insertText = `${prefix}${emoji}`;
        try {
          if (typeof input.setRangeText === "function") {
            input.setRangeText(insertText, start, end, "end");
          } else {
            input.value = input.value.slice(0, start) + insertText + input.value.slice(end);
          }
        } catch {
          input.value = input.value.slice(0, start) + insertText + input.value.slice(end);
        }
        rememberRecentEmoji(emoji);
        input.dispatchEvent(new Event("input", { bubbles: true }));
        input.focus();
      });
      const mentionButton = $("#comment-mention", sheet);
      if (mentionButton) mentionButton.onclick = () => {
        const input = $("#cbody", sheet);
        const start = input.selectionStart ?? input.value.length;
        input.setRangeText("@", start, input.selectionEnd ?? start, "end");
        input.focus();
      };
      mentionCleanup = bindMentionAutocomplete($("#cbody", sheet), { api });
      $("#cform", sheet).onsubmit = async e => {
      e.preventDefault();
      if ($("#cform button[type=submit]", sheet)?.disabled) return;
      const input = $("#cbody", sheet);
      const textBody = input.value.trim();
      if (!textBody && !pendingPhoto) return input.focus();
      const parent = input.dataset.reply;
      const send = $("#cform button[type=submit]", sheet);
      send.disabled = true;
      try {
        let photoRef = "";
        if (pendingPhoto) {
          try {
            const uploadedRef = await putLocalMedia(pendingPhoto.file, undefined, undefined, { scope: "public" });
            photoRef = uploadedRef || saveLocalCommentPhoto(pendingPhoto.dataUrl);
          } catch {
            photoRef = saveLocalCommentPhoto(pendingPhoto.dataUrl);
          }
        }
        const body = encodeCommentBodyWithPhoto(textBody, photoRef);
        const created = await api.createCloudPostComment(id, { body, parentId: parent || null });
        if (!isCurrent() || !input.isConnected) return;
        if (parent) expandedReplies.add(parent);
        enteringCommentId = created?.id || "";
        input.value = "";
        clearPendingPhoto();
        syncPhotoPreview();
        delete input.dataset.reply;
        input.placeholder = "Add a comment...";
        drawList();
        enteringCommentId = "";
        $("#cbody", sheet).focus();
      } catch (error) { toast(error.message || "Couldn’t add your comment online."); }
      finally { send.disabled = false; }
      };
    }
    drawList();
    sheet.onclick = event => { if (event.target === sheet) close(); };
    sheet.onkeydown = event => {
      if (event.key !== "Escape") return;
      if (actionLayer) {
        event.stopPropagation();
        $("[data-action-close]", actionLayer)?.click();
      } else close();
    };
  };
  draw();
  if (api.cloudPost(id)) {
    void loadComments();
  }
  if (focusedCommentId) {
    const source = api.post(id);
    const parent = source?.comments?.find(comment => comment.replies?.some(reply => reply.id === focusedCommentId));
    if (parent) { expandedReplies.add(parent.id); drawList(); }
    const target = document.getElementById(`comment-${focusedCommentId}`) || document.getElementById(`reply-${focusedCommentId}`);
    if (target) {
      target.classList.add("shared-comment-highlight");
      target.setAttribute("tabindex", "-1");
      target.scrollIntoView?.({ block: "center" });
      target.focus({ preventScroll: true });
    } else toast("Comment unavailable");
  }
}

function openStory(authorId, storyId = null, { source = "direct" } = {}) {
  let visibleStories = api.stories()
    .filter(s => isStoryActive(s) && api.canSeeStory(s))
    .sort((a, b) => (Number(b.createdAt || b.created) || 0) - (Number(a.createdAt || a.created) || 0));
  if (source === "home") {
    const homeGroups = buildHomeStoryGroups({
      stories: visibleStories,
      me: api.me(),
      user: id => api.user(id),
      isStoryActive,
      canSeeStory: story => api.canSeeStory(story),
      blocked: (a, b) => api.blocked(a, b),
      interactionAt: homeStoryInteractionAt,
    });
    const order = new Map(homeGroups.map((group, index) => [group.authorId, index]));
    const authorIdOf = story => String(story.author?.id || story.author || "");
    visibleStories = visibleStories
      .filter(story => order.has(authorIdOf(story)))
      .sort((a, b) => (order.get(authorIdOf(a)) - order.get(authorIdOf(b))) ||
        (Number(b.createdAt || b.created) || 0) - (Number(a.createdAt || a.created) || 0));
  }
  const targetStory = storyId ? visibleStories.find(story => String(story.id) === String(storyId)) : null;
  if (storyId && !targetStory) {
    if (source === "home" && authorId) return navigateToProfile(String(authorId?.id || authorId));
    return toast("Story unavailable");
  }
  authorId = String(targetStory?.author?.id || targetStory?.author || authorId?.id || authorId || "");
  const authorIdOf = story => String(story.author?.id || story.author || "");
  const authors = [...new Set(visibleStories.map(authorIdOf))];
  // Snapchat-style stack: each person's stories play chronologically (oldest -> newest) inside their stack.
  const groups = authors.map(author => ({
    author,
    stories: visibleStories
      .filter(story => authorIdOf(story) === author)
      .sort((a, b) => (Number(a.createdAt || a.created) || 0) - (Number(b.createdAt || b.created) || 0)),
  }));
  let groupIndex = groups.findIndex(group => String(group.author?.id || group.author) === String(authorId?.id || authorId));
  if (groupIndex < 0) {
    if (source === "home" && authorId) return navigateToProfile(authorId);
    if (authorId !== api.me()?.id) return toast("Story unavailable");
    return toast("Story creation is being rebuilt.");
  }
  let list = groups[groupIndex].stories;
  let i = storyId ? Math.max(0, list.findIndex(story => String(story.id) === String(storyId))) : 0;
  if (targetStory && String(targetStory.author?.id || targetStory.author) !== String(api.me()?.id || "")) {
    homeStoryRecentViews.set(`${api.me()?.id || ""}:${String(targetStory.author?.id || targetStory.author)}`, Date.now());
  }
  const view = $("#storyview");
  view.classList.add("on");
  let touchOrigin = null;
  let disposeStickerUi = () => {};
  let show;
  const close = ({ refreshHome = false } = {}) => {
    disposeStickerUi();
    storyUi?.dispose(); storyUi = null;
    view.removeEventListener("touchstart", onTouchStart);
    view.removeEventListener("touchend", onTouchEnd);
    view.classList.remove("on"); view.innerHTML = ""; clearInterval(storyTimer);
    if (refreshHome && source === "home") render();
  };
  const changeAuthor = direction => {
    const next = groupIndex + direction;
    if (next < 0 || next >= groups.length) return close({ refreshHome: source === "home" });
    groupIndex = next;
    list = groups[groupIndex].stories;
    i = direction > 0 ? 0 : list.length - 1;
    show();
  };
  const moveStory = direction => {
    const next = i + direction;
    if (next >= list.length) return changeAuthor(1);
    if (next < 0) return changeAuthor(-1);
    i = next;
    show();
  };
  const onTouchStart = event => {
    if (event.touches.length !== 1 || event.target.closest("button,a,input,textarea,select,.story-bar,.story-comments-sheet,.story-comment-popup,.story-more-menu,.story-action-backdrop")) {
      touchOrigin = null;
      return;
    }
    touchOrigin = { x: event.touches[0].clientX, y: event.touches[0].clientY };
  };
  const onTouchEnd = event => {
    if (!touchOrigin || !event.changedTouches.length) return;
    const dx = event.changedTouches[0].clientX - touchOrigin.x;
    const dy = event.changedTouches[0].clientY - touchOrigin.y;
    touchOrigin = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 52) return;
    event.preventDefault();
    event.stopPropagation();
    if (Math.abs(dy) > Math.abs(dx)) changeAuthor(dy < 0 ? 1 : -1);
    else moveStory(dx < 0 ? 1 : -1);
  };
  view.addEventListener("touchstart", onTouchStart, { passive: true });
  view.addEventListener("touchend", onTouchEnd, { passive: false });
  show = async () => {
    clearInterval(storyTimer);
    const s = list[i];
    disposeStickerUi(); disposeStickerUi = () => {};
    storyUi?.dispose(); storyUi = null;
    if (!s) { if (groupIndex < groups.length - 1) changeAuthor(1); else close({ refreshHome: source === "home" }); return; }
    if (!isStoryActive(s) || !api.canSeeStory(s)) { i++; show(); return; }
    const nextStory = list[i + 1];
    // Warm only the immediately following image when it is already in the
    // authorized Story list. Do not broaden access or eagerly fetch a sequence.
    const preloadStoryImage = story => {
      if (!story || !isStoryActive(story) || !api.canSeeStory(story)) return;
      const source = resolveStoryMedia(story, id => api.post(id));
      if (!source || story.kind === "video" || String(source).startsWith("data:video")) return;
      const image = new Image();
      image.decoding = "async";
      image.src = source;
      image.decode?.().catch(() => {});
    };
    preloadStoryImage(nextStory);
    if (nextStory?.cloud && nextStory.hasMedia && !nextStory.media && !nextStory.creativeProject) {
      void api.loadCloudStoryMedia(nextStory.id).then(url => {
        if (!url || !view.classList.contains("on") || list[i + 1]?.id !== nextStory.id
          || !isStoryActive(nextStory) || !api.canSeeStory(nextStory)) return;
        nextStory.media = url;
        preloadStoryImage(nextStory);
      }).catch(() => {});
    }
    const needsCloudMedia = Boolean(s.cloud && s.hasMedia && !s.media && !s.creativeProject);
    const cloudMediaRequest = needsCloudMedia ? api.loadCloudStoryMedia(s.id) : null;
    let mediaPending = needsCloudMedia;
    const mediaSource = resolveStoryMedia(s, id => api.post(id));
        const author = api.user(s.author?.id || s.author) || {};
       const authorId = String(s.author?.id || s.author || "");
       const isOwnStory = Boolean(api.me()?.id && authorId === String(api.me()?.id));
       view.classList.toggle("is-owner-story", isOwnStory);
       const creatorName = author.username || author.name || author.displayName || "Oldtime member";
       const creatorDisplay = author.name || author.displayName || author.username || "Oldtime member";
       const headerTitle = isOwnStory ? "Your story" : creatorName;
       const age = ago(s.created || s.createdAt);
       const ageLabel = age === "now" ? "Just now" : age;
       const sharedTarget = sharedStatusTarget(s.text);
       const commentCardTarget = Boolean(sharedTarget?.commentId && s.creativeProject);
       const stageAppearance = storyStageAppearance(s);
       const sourceHitbox = sharedStatusLayerHitbox(s.creativeProject);
       const sourceHitClass = commentCardTarget ? "story-comment-source" : sourceHitbox ? "story-post-source" : "story-stage-source";
       const sourceHitStyle = sourceHitbox
         ? `style="left:${sourceHitbox.left}%;top:${sourceHitbox.top}%;width:${sourceHitbox.width}%;height:${sourceHitbox.height}%;--story-source-rotation:${sourceHitbox.rotation}deg"`
         : "";
       const sourceHitMarkup = sharedTarget
         ? `<button type="button" id="story-source" class="${sourceHitClass}" ${sourceHitStyle} aria-label="Open original ${sharedTarget.commentId ? "comment" : "post"}"></button>`
         : "";
       const storyTextIsRenderedInMedia = Boolean(s.creativeProject || (Array.isArray(s.stickers) && s.stickers.length));
       const storyCaption = storyTextIsRenderedInMedia
         ? (s.caption && s.caption !== s.text ? s.caption : "")
         : (s.text || s.caption || "");
       const storyCreativeTexts = Array.isArray(s.creativeProject?.layers)
         ? s.creativeProject.layers
             .filter(layer => layer && (layer.type === "text" || typeof layer.text === "string"))
             .map(layer => String(layer.text || "").trim())
             .filter(Boolean)
         : [];
       const storyTranslatableText = [
         storyCaption,
         !sharedTarget ? (s.text || "") : "",
         s.caption || "",
         ...storyCreativeTexts,
       ]
         .map(t => String(t || "").trim())
         .filter((t, idx, arr) => t.length >= 2 && arr.indexOf(t) === idx)
         .join("\n");
       const avatarMarkup = author.avatar
         ? `<img ${profileMediaSource(author.avatar)} alt="" />`
         : `<span class="story-creator-avatar-fallback" aria-hidden="true">${esc(String(creatorName).trim().slice(0,1).toUpperCase() || "O")}</span>`;
       const storyTranslateButtonMarkup = storyTranslatableText
         ? `<button type="button" id="story-see-translation" class="ot-story-see-translation" aria-label="See translation"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 2H4a2 2 0 0 0-2 2v18l4-4h14a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2z"/></svg><span>See translation</span><span aria-hidden="true">›</span></button>`
         : "";
       view.innerHTML = `<div class="progress story-progress" role="group" aria-label="Story ${i + 1} of ${list.length}">${list.map((_, index) => `<span class="progress-segment${index < i ? " is-complete" : ""}${index === i ? " is-active" : ""} story-progress-segment" aria-hidden="true"><b${index === i ? ' id="bar"' : ""}></b></span>`).join("")}</div>
         <div class="story-header"><div class="story-creator-wrap" style="flex-direction:column;align-items:flex-start;gap:2px;"><div style="display:flex;align-items:center;gap:8px;">${isOwnStory ? `<button type="button" id="story-add-own" class="story-creator-avatar-btn" aria-label="Add to your story">${avatarMarkup}<span class="story-creator-plus-badge" aria-hidden="true">${ic.plus}</span></button>` : ""}<button type="button" id="story-profile" class="story-creator" aria-label="Open ${esc(author.username || "member")} profile">${!isOwnStory ? avatarMarkup : ""}<span class="story-creator-copy"><b>${esc(headerTitle)}</b><small>${esc(ageLabel)}</small></span></button></div>${storyTranslateButtonMarkup}</div><div class="story-header-actions"></div></div>
        <button type="button" id="sclose" aria-label="Close Story">${ic.close}</button>
          <div class="story-stage${stageAppearance.isLight ? " is-light-background" : ""}" style="background:${esc(stageAppearance.color)}">${s.creativeProject ? creativeMediaMarkup(s, esc, true) : mediaSource ? (String(mediaSource).startsWith("data:video") || s.kind === "video" ? `<video class="story-stage-media" src="${esc(mediaSource)}" autoplay muted playsinline></video>` : `<img class="story-stage-media" src="${esc(mediaSource)}" alt="" />`) : needsCloudMedia ? `<div class="story-stage-media-pending" aria-hidden="true"></div>` : `<div class="story-stage-empty" role="status">Text Story</div>`}${sourceHitMarkup}<div class="story-caption">${sharedTarget ? "" : renderMentionText(storyCaption)}${s.creativeProject ? creativeAttribution(s, esc) : ""}</div></div>`;
     $("#story-source", view)?.addEventListener("click", async event => {
       event.stopPropagation();
       const button = event.currentTarget;
       button.disabled = true;
       try {
         await api.loadCloudPost(sharedTarget.postId);
         if (sharedTarget.commentId) await api.loadCloudPostComments(sharedTarget.postId);
         if (!view.classList.contains("on") || list[i]?.id !== s.id) return;
          const originalPost = api.post(sharedTarget.postId);
         close();
          const textOnlyCommunityPost = !sharedTarget.commentId && isCommunitySurfacePost(originalPost)
            && !profilePostMedia(originalPost).length && !originalPost?.creativeProject;
          if (textOnlyCommunityPost) openCommunityOriginalPostSheet(originalPost);
          else {
            openPostViewer(sharedTarget.postId);
            if (sharedTarget.commentId) comments(sharedTarget.postId, sharedTarget.commentId);
          }
       } catch (error) {
         console.warn("Shared Status source unavailable.", error);
         toast("The original post or comment is no longer available.");
       } finally { button.disabled = false; }
     });
     const storyStage = view.querySelector(".story-stage");
      storyStage?.classList.toggle("is-text-story", !s.creativeProject && !mediaSource && !needsCloudMedia);
      if (storyStage) {
        storyStage.tabIndex = 0;
        storyStage.setAttribute("aria-label", "Story. Tap left for next, right to go back. Swipe vertically to change person.");
        storyStage.addEventListener("keydown", event => {
          if (event.key === "ArrowLeft") { event.preventDefault(); moveStory(1); }
          else if (event.key === "ArrowRight") { event.preventDefault(); moveStory(-1); }
        });
      }
     const attachStoryMediaError = media => media?.addEventListener("error", () => {
       media.remove();
       storyStage?.classList.add("is-media-unavailable");
       const notice = document.createElement("div");
       notice.className = "story-stage-empty";
       notice.setAttribute("role", "status");
       notice.textContent = "Story media unavailable";
       storyStage?.prepend(notice);
     }, { once: true });
     attachStoryMediaError(storyStage?.querySelector(".story-stage-media"));
     if (cloudMediaRequest) {
       void cloudMediaRequest.then(url => {
         if (!view.classList.contains("on") || list[i]?.id !== s.id || !url) return;
         s.media = url;
         const resolvedMedia = resolveStoryMedia(s, id => api.post(id));
         storyUi?.setPreviewMedia?.(resolvedMedia || url);
         const placeholder = storyStage?.querySelector(".story-stage-media-pending");
         if (!storyStage || !placeholder || !resolvedMedia) {
           mediaPending = false;
           return;
         }
         const mediaMarkup = String(resolvedMedia).startsWith("data:video") || s.kind === "video"
           ? `<video class="story-stage-media" src="${esc(resolvedMedia)}" autoplay muted playsinline></video>`
           : `<img class="story-stage-media" src="${esc(resolvedMedia)}" alt="" />`;
         placeholder.outerHTML = mediaMarkup;
         storyStage.classList.remove("is-text-story", "is-media-unavailable");
         const loadedMedia = storyStage.querySelector(".story-stage-media");
         attachStoryMediaError(loadedMedia);
         if (loadedMedia?.tagName === "VIDEO") void loadedMedia.play?.().catch(() => {});
         mediaPending = false;
       }).catch(error => {
         if (!view.classList.contains("on") || list[i]?.id !== s.id) return;
         mediaPending = false;
         const placeholder = storyStage?.querySelector(".story-stage-media-pending");
         if (placeholder) {
           const notice = document.createElement("div");
           notice.className = "story-stage-empty";
           notice.setAttribute("role", "status");
           notice.textContent = "Story media unavailable";
           placeholder.replaceWith(notice);
         }
         storyStage?.classList.add("is-media-unavailable");
         toast(error.message || "Story media could not be loaded.");
       });
     }
    if (s.creativeProject) mountCreativeViewers(view, { onSource: (postId, commentId) => {
      close(); openPostViewer(postId, commentId);
    } });
    trackQualifiedView(s,view.lastElementChild,"content");
    let paused = false;
    const storyVideo = () => view.querySelector("video");
    $("#story-see-translation", view)?.addEventListener("click", event => {
      event.preventDefault();
      event.stopPropagation();
      openStoryTranslationSheet({
        storyText: storyTranslatableText,
        parent: view,
        esc,
        toast,
        onOpen: () => {
          view.dataset.stickerOpen = "true";
          storyVideo()?.pause?.();
        },
        onClose: () => {
          delete view.dataset.stickerOpen;
          if (!paused) void storyVideo()?.play?.().catch(() => {});
        },
      });
    });
     if (s.cloud && s.author !== api.me()?.id) {
       void api.recordCloudStoryView(s.id).catch(error => {
         if (list[i] === s) toast(error.message || "Story view could not be recorded.");
       });
     }
     const openOwnStatusCapture = async () => {
       try {
         const { openStatusCapture } = await import("./status-capture.js");
         close();
         openStatusCapture({ source: "stories", toast, onPosted: () => render() });
       } catch (error) {
         toast(error.message || "Couldn't open the Status editor.");
       }
     };
     storyUi = mountStoryInteractions({
       view,
       story: s,
       api,
       toast,
       author: {
         id: authorId,
         name: creatorDisplay,
         username: author.username || creatorName,
         avatar: author.avatar || "",
       },
       storyPreview: {
         url: mediaSource || "",
         kind: s.kind || "",
         bg: stageAppearance.color || "#111318",
         text: storyCaption || "",
       },
       viewerAvatarMarkup: (() => {
         const viewerAvatar = resolveProfileAvatar(api.me() || {}, "");
         return viewerAvatar && !isDefaultAvatarMediaReference(viewerAvatar)
           ? `<img class="story-viewer-avatar" ${profileMediaSource(viewerAvatar)} alt="" aria-hidden="true" />`
           : "";
       })(),
       onOpenProfile: uid => {
         if (!uid) return;
         close();
         navigateToProfile(String(uid));
       },
       onAddStory: openOwnStatusCapture,
       onDirectReply: async body => {
         const recipientId = String(s.author?.id || s.author || "");
         if (!recipientId || recipientId === api.me()?.id) return;
         const chatMod = await loadChatModule();
         chatMod.sendStoryDirectReply(recipientId, s.id, body);
       },
       onCopyLink: async () => {
         const url = new URL(location.href);
         url.search = "";
         url.hash = "";
         url.searchParams.set("story", s.id);
         const copied = await copyShareLink(url.href);
         toast(copied ? "Story link copied" : "Story link could not be copied.");
       },
       onBlock: async () => {
         const targetId = String(s.author?.id || s.author || "");
         const me = api.me();
         if (!targetId || !me || targetId === me.id) return;
         if (api.authMode() === "cloud") {
           try {
             await api.refreshCloudBlocks();
             const selected = new Set(api.cloudBlocks());
             selected.add(targetId);
             await api.replaceCloudBlocks([...selected]);
           } catch (error) {
             toast(error.message || "Block settings could not be updated.");
             return;
           }
         } else {
           save(db => {
             if (!db.blocks.some(block => block.by === me.id && block.who === targetId)) {
               db.blocks.push({ by: me.id, who: targetId });
             }
           });
         }
         close({ refreshHome: true });
         toast(`Blocked @${author.username || creatorName}`);
       },
       onReport: async () => {
         const targetId = String(s.author?.id || s.author || "");
         const me = api.me();
         if (!me || targetId === me.id) return;
         const details = await requestReportReason({
           title: "Report Story",
           subject: `@${author.username || creatorName}'s Story`,
         });
         if (!details) return;
         if (api.authMode() === "cloud") {
           try {
             const targetUserId = api.user(targetId)?.cloudAccountId || author.cloudAccountId || targetId;
             await api.submitCloudReport({
               kind: "story",
               category: details.category || "Inappropriate content",
               targetId: s.id,
               targetUserId,
               reason: details.reason || "Story reported by viewer.",
             });
             toast("Report received by Oldtime.");
             return;
           } catch (error) {
             toast(error.message || "Couldn’t submit this report.");
             return;
           }
         }
         save(db => db.reports.push({
           id: "r" + Date.now(),
           by: me.id,
           target: s.id,
           reason: details.reason || details.category || "story",
           at: Date.now(),
         }), "Report received by Oldtime.");
       },
       onShare: async () => {
         const url = new URL(location.href);
         url.search = "";
         url.hash = "";
         url.searchParams.set("story", s.id);
         return shareExternally({
           title: `${creatorDisplay}'s Oldtime Story`,
           text: `View ${creatorDisplay}'s Story on Oldtime.`,
           url: url.href,
         });
       },
       pause: () => { paused = true; storyVideo()?.pause(); },
       resume: () => { paused = false; storyVideo()?.play?.().catch(() => {}); },
       onNavigate: point => {
         const stageBounds = storyStage?.getBoundingClientRect();
         const viewBounds = view.getBoundingClientRect();
         if (stageBounds?.width > 0) {
           const midpoint = stageBounds.left - viewBounds.left + stageBounds.width / 2;
           moveStory(point[0] < midpoint ? 1 : -1);
         }
       },
       onSave: async () => {
         await api.saveStory(s.id, !s.savedToProfile);
         s.savedToProfile = !s.savedToProfile;
       },
       onDelete: async () => {
         const owner = api.me()?.id;
         if (!owner || s.author !== owner) { toast("You can only delete your own Story."); return; }
         if (!confirm("Delete this Story? This cannot be undone.")) return;
         try {
           await api.deleteOwnStory(s.id);
           if (api.me()?.id !== owner) return;
           list = list.filter(story => story.id !== s.id);
           let cleanupFailed = false;
           if (isLocalMedia(s.media)) {
             const stillUsed = [...api.db().posts, ...api.db().stories].some(item =>
               Array.isArray(item.media) ? item.media.includes(s.media) : item.media === s.media
             );
             if (!stillUsed) try { await deleteLocalMedia(s.media); }
             catch (error) { cleanupFailed = true; console.warn("Deleted Story media could not be cleared from device storage.", error); }
           }
           toast(cleanupFailed ? "Story deleted. Its device media could not be cleared." : "Story deleted");
           if (!list.length) close(); else { i = Math.min(i, list.length - 1); show(); }
         } catch (error) { toast(error.message || "The Story could not be deleted."); }
       },
     });
    disposeStickerUi = mountStoryStickerInteractions(view, s, {
      toast,
      onCreate: async options => {
        try {
          const { openStatusCapture } = await import("./status-capture.js");
          close();
          openStatusCapture({ source: options.source || "landing", ...options, toast, onPosted: () => render() });
        } catch (error) { toast(error.message || "Couldn't open the Status editor."); }
      },
      onOpenStory: (author, id) => { close(); openStory(author, id); },
    });
    $("#sclose").onclick = () => close({ refreshHome: source === "home" });
     $("#story-profile").onclick = () => { close(); navigateToProfile(String(s.author?.id || s.author)); };
     $("#story-add-own", view)?.addEventListener("click", event => {
       event.stopPropagation();
       void openOwnStatusCapture();
     });
    let w = 0;
    clearInterval(storyTimer);
    const progressBar = $("#bar");
    const advanceStory = () => { if (list[i] === s) { i++; show(); } };
    let lastTick = Date.now();
    let backgroundPaused = false;
    storyTimer = setInterval(() => {
      if (list[i] !== s) return;
      if (!isStoryActive(s) || !api.canSeeStory(s) || !api.stories().some(item => item.id === s.id)) { advanceStory(); return; }
      const video = storyVideo();
      if (document.hidden) {
        if (video && !video.paused) { video.pause(); backgroundPaused = true; }
        lastTick = Date.now();
        return;
      }
      if (backgroundPaused) {
        backgroundPaused = false;
        if (!paused && video) void video.play?.().catch(() => {});
      }
      if (paused || mediaPending || view.dataset.stickerOpen === "true") { lastTick = Date.now(); return; }
      if (video) {
        if (Number.isFinite(video.duration) && video.duration > 0 && progressBar) {
          progressBar.style.width = Math.min(100, video.currentTime / video.duration * 100) + "%";
        }
        if (video.ended) advanceStory();
        return; // Follow the real media clock; do not run a competing photo countdown.
      }
      const now = Date.now();
      const elapsed = Math.max(0, now - lastTick);
      lastTick = now;
      const duration = s.creativeProject ? Math.max(1000, Number(s.trim || s.creativeProject.duration || 5) * 1000) : 5000;
      w = Math.min(100, w + elapsed / duration * 100);
      if (progressBar) progressBar.style.width = w + "%";
      if (w >= 100) advanceStory();
    }, 90);
  };
  show();
}

function openProfilePostPlayback(authorId, posts) {
  const list = posts.slice();
  if (!list.length) return toast("No posts to play");
  if (!api.canSee(authorId)) return toast("This account is private");
  const view = $("#storyview");
  let index = 0;

  const close = () => {
    clearInterval(storyTimer);
    storyTimer = null;
    view.classList.remove("on");
    view.innerHTML = "";
  };
  const move = direction => {
    if (direction > 0) {
      if (index >= list.length - 1) return close();
      index += 1;
    } else if (index > 0) index -= 1;
    show();
  };
  const startPhotoTimer = progress => {
    clearInterval(storyTimer);
    const started = Date.now();
    storyTimer = setInterval(() => {
      const amount = Math.min(100, ((Date.now() - started) / 5000) * 100);
      if (progress.isConnected) progress.style.width = `${amount}%`;
      if (amount >= 100) move(1);
    }, 90);
  };
  const show = () => {
    clearInterval(storyTimer);
    storyTimer = null;
    if (!api.canSee(authorId)) {
      close();
      toast("This account is private");
      return;
    }
    const post = list[index];
    const author = api.user(authorId);
    if (!post || !author) return close();
    const media = profilePostMedia(post)[0] || "";
    const isVideo = Boolean(media) && (post.kind === "video" || String(media).startsWith("data:video"));
    const content = post.creativeProject ? creativeMediaMarkup(post, esc) : media
      ? (isVideo
        ? `<video id="profile-play-video" ${profileMediaSource(media)} autoplay muted playsinline aria-label="${esc(post.caption || "Profile video")}"></video>`
        : `<img src="${esc(media)}" alt="${esc(post.caption || "Profile post")}" />`)
      : `<div class="profile-play-text">${esc(post.caption || "Post")}</div>`;
    view.classList.add("on");
    view.innerHTML = `
      <div class="profile-play-progress" aria-hidden="true">
        ${list.map((_, i) => `<span class="${i < index ? "done" : i === index ? "active" : ""}"><i></i></span>`).join("")}
      </div>
      <div class="profile-play-header">
        <img src="${esc(author.avatar || "")}" alt="" />
        <div><b>@${esc(author.username)}</b><small>${index + 1} of ${list.length} posts</small></div>
      </div>
      <button type="button" class="profile-play-close" id="profile-play-close" aria-label="Close playback">${ic.close}</button>
      <div class="profile-play-media">${content}</div>
      ${isVideo ? `<button type="button" class="clip-float-control profile-play-float" data-video-profile data-video-float="${esc(post.id)}" aria-label="Continue video in a floating player">${videoFloatIcon}</button>` : ""}
      ${post.creativeProject ? creativeAttribution(post, esc) : ""}
      ${media && post.caption ? `<div class="profile-play-caption">${esc(post.caption)}</div>` : ""}
      <button type="button" class="profile-play-zone profile-play-zone-left" id="profile-play-prev" aria-label="Previous post"></button>
      <button type="button" class="profile-play-zone profile-play-zone-right" id="profile-play-next" aria-label="Next post"></button>
    `;
    if (post.creativeProject) mountCreativeViewers(view, { onSource: (id, commentId) => { close(); openPostViewer(id, commentId); } });
    $("#profile-play-close", view).onclick = close;
    $("#profile-play-prev", view).onclick = () => move(-1);
    $("#profile-play-next", view).onclick = () => move(1);

    const progress = $(".profile-play-progress .active i", view);
    trackQualifiedView(post,$(".profile-play-media",view),"profile");
    const video = $("#profile-play-video", view);
    void hydrateLocalMedia(view);
    if (!video) {
      startPhotoTimer(progress);
      return;
    }
    const started = Date.now();
    let lastTime = video.currentTime;
    let lastAdvance = started;
    video.addEventListener("ended", () => move(1), { once: true });
    video.addEventListener("error", () => move(1), { once: true });
    video.addEventListener("timeupdate", () => {
      if (Number.isFinite(video.duration) && video.duration > 0 && progress.isConnected) {
        progress.style.width = `${Math.min(100, (video.currentTime / video.duration) * 100)}%`;
      }
    });
    storyTimer = setInterval(() => {
      if (video.currentTime > lastTime) {
        lastTime = video.currentTime;
        lastAdvance = Date.now();
      }
      if (Date.now() - lastAdvance > 15000) move(1);
    }, 500);
    const attempt = video.play();
    if (attempt?.catch) attempt.catch(() => startPhotoTimer(progress));
  };

  show();
}

function openHomeCreate(initialChoice = null) {
  const tabAtOpen = tab;
  const settingsViewAtOpen = settingsView;
  const destination = tabAtOpen === "communities" ? "community" : "main";
  const ownerId = api.cloudAccountId();
  const publishedIds = [];
  const partKeys = [];
  let refreshAfterThread = false;
  const me = api.me() || {};
  const avatar = String(me.avatar || me.avatarReference || "");
  const pickerOptions = {
    host: $("#sheet"),
    icons: ic,
    toast,
    author: {
      name: me.name || me.displayName || "You",
      username: me.username || "",
      avatar: avatar.startsWith("oldtime-media:") ? "" : avatar,
    },
    onClose: () => {
      const threadWasPublished = refreshAfterThread;
      refreshAfterThread = false;
      if (threadWasPublished) {
        if (tab === tabAtOpen && settingsView === settingsViewAtOpen) {
          const previousFeed = $("#feed");
          const previousScrollTop = previousFeed?.scrollTop || 0;
          const previousScrollContext = previousFeed?.dataset.scrollPreserve || "";
          render();
          const nextFeed = $("#feed");
          if (nextFeed && previousScrollContext && nextFeed.dataset.scrollPreserve === previousScrollContext) {
            nextFeed.scrollTop = previousScrollTop;
          }
        }
        toast("Posts published.");
      }
      $("#create-open")?.focus({ preventScroll: true });
    },
    onCamera: () => openUniversalCreation({
      destination: "post",
      startCamera: true,
      onCreateMode: mode => mode === "thread" && openHomeCreate(mode),
    }),
    onMedia: (files, { kind, startShare }) => openSelectedPostMedia(files, { kind, startShare }),
    onThread: async (parts, { markPartLocked = () => {}, markPartPublished = () => {} } = {}) => {
      if (!ownerId) throw new Error("Sign in to publish posts.");
      if (api.cloudAccountId() !== ownerId) throw new Error("Your account changed. Reopen Create to continue.");
      if (parts.length < 2 || parts.some(part => !String(part || "").trim())) {
        throw new Error("Add text to at least two parts before publishing.");
      }
      for (const [index, text] of parts.entries()) {
        if (publishedIds[index]) {
          markPartPublished(index);
          continue;
        }
        partKeys[index] ||= crypto.randomUUID();
        markPartLocked(index);
        const published = await api.createCloudPost(text, { destination }, { idempotencyKey: partKeys[index] });
        if (!published?.id) throw new Error("A part could not be confirmed. Retry Post All to finish.");
        publishedIds[index] = published.id;
        markPartPublished(index);
        if (api.cloudAccountId() !== ownerId) throw new Error("Your account changed. Reopen Create to continue.");
      }
      if (api.cloudAccountId() !== ownerId) throw new Error("Your account changed. Reopen Create to continue.");
      await api.linkCloudPostThread(publishedIds[0], publishedIds.slice(1));
      if (api.cloudAccountId() !== ownerId) throw new Error("Your account changed. Reopen Create to continue.");
      refreshAfterThread = true;
    },
    onText: ({ text, color }) => {
      try {
        return openUniversalCreation({ destination: "post", initialProject: createTextPostProject(text, color) });
      } catch (error) {
        toast(error.message || "Couldn't start a text post.");
      }
    },
  };
  if (initialChoice) return openCreateFlowPicker({ ...pickerOptions, initialChoice });
  return openUniversalCreation({
    destination: "post",
    startCamera: true,
    onCreateMode: mode => mode === "thread" && openHomeCreate(mode),
    onClose: () => $("#create-open")?.focus({ preventScroll: true }),
  });
}

function openSelectedPostMedia(files, { kind = "photo", startShare = false } = {}) {
  if (!files.length) return;
  if (kind === "photo" && files.length > 1) {
    let selection;
    try {
      selection = createPhotoCarouselProject(files);
    } catch (error) {
      toast(error.message || "Couldn't prepare those photos.");
      return;
    }
    let released = false;
    const release = () => {
      if (released) return;
      released = true;
      selection.release();
    };
    const opening = openUniversalCreation({
      destination: "post",
      initialProject: selection.project,
      startShare,
      onClose: release,
      onPosted: release,
    });
    void Promise.resolve(opening).then(editor => { if (!editor) release(); }, release);
    return opening;
  }
  const file = files[0];
  if (!file || !/^(image|video)\//.test(file.type)) {
    toast("Choose a supported photo or video.");
    return;
  }
  return openUniversalCreation({
    destination: "post",
    background: { media: file, kind: kind === "video" ? "video" : "photo" },
    startShare,
  });
}

function openShareDetailsWhenReady(editorResult) {
  if (!editorResult) return;
  const editor = document.querySelector(".creative-editor.is-create-v2");
  const next = editor?.querySelector("#ce-next-action");
  if (!editor || !next) return;
  let timer;
  const stop = () => {
    observer.disconnect();
    clearTimeout(timer);
  };
  const attempt = () => {
    if (!editor.isConnected) return stop();
    if (!next.disabled) {
      stop();
      next.click();
    }
  };
  const observer = new MutationObserver(attempt);
  observer.observe(next, { attributes: true, attributeFilter: ["disabled"] });
  timer = setTimeout(stop, 20000);
  attempt();
}

function openCameraLanding() {
  stopCameraLanding();
  legacyCameraLanding();
}
function legacyCameraLanding() {
  stopCameraLanding();
  cameraFacing = "environment";
  cameraMode = "post";
  shell(`<section class="screen on camera-screen" aria-label="Camera">
    <div class="camera-feed"><video id="camera-preview" autoplay playsinline muted></video><div class="camera-vignette"></div></div>
    <header class="camera-top-controls">
      <button type="button" class="camera-top-button" id="camera-close" aria-label="Close">${ic.close}</button>
      <button type="button" class="camera-top-button" id="camera-flash" aria-label="Flash" disabled>
        ${ic.zap}
      </button>
      <span></span>
    </header>
    <div class="camera-bottom-controls">
      <div class="camera-capture-row">
        <button type="button" class="camera-side-button" id="camera-gallery" aria-label="Choose a photo from your library" title="Choose a photo">${ic.image}</button>
        <button type="button" class="camera-shutter" id="camera-shutter" aria-label="Take photo"><span></span></button>
        <button type="button" class="camera-side-button" id="camera-flip" aria-label="Flip camera">${ic.flip}</button>
      </div>
      <nav class="camera-modes" role="tablist" aria-label="Create type">
        ${[["post","POST"],["story","STORY"]].map(([id,label]) => `<button type="button" role="tab" data-camera-mode="${id}" aria-selected="${id === cameraMode}" class="${id === cameraMode ? "on" : ""}">${label}</button>`).join("")}
      </nav>
    </div>
    <input id="camera-file" type="file" accept="image/*" hidden />
  </section>`, undefined, { hideNav: true });

  const preview = $("#camera-preview");
  const generation = cameraGeneration;
  connectCamera(preview, generation).then(available => {
    if (!available && generation === cameraGeneration && preview.isConnected) toast("Camera unavailable");
  });
  $("#camera-close").onclick = () => { stopCameraLanding(); render(); };
  $("#camera-flash").onclick = toggleCameraFlash;
  $("#camera-flip").onclick = flipCamera;
  $("#camera-gallery").onclick = () => $("#camera-file").click();
  $("#camera-file").onchange = async () => {
    const file = $("#camera-file").files?.[0];
    $("#camera-file").value = "";
    if (!file) return;
    try {
      const media = preparePendingMedia(file);
      if (!$("#camera-preview")) return;
      const kind = cameraMode === "story" ? "story" : "photo";
      createKind = kind;
      stopCameraLanding();
      render();
      openCreate([media], kind);
    } catch (error) {
      toast(error.message || "Couldn't read media");
    }
  };
  $("#camera-shutter").onclick = () => {
    captureCameraPhoto();
  };
  app.querySelectorAll("[data-camera-mode]").forEach(button => button.onclick = () => {
    cameraMode = button.dataset.cameraMode;
    app.querySelectorAll("[data-camera-mode]").forEach(modeButton => {
      const active = modeButton.dataset.cameraMode === cameraMode;
      modeButton.classList.toggle("on", active);
      modeButton.setAttribute("aria-selected", active);
    });
    $("#camera-shutter").setAttribute("aria-label", "Take photo");
    $("#camera-gallery").disabled = false;
  });
}

async function connectCamera(preview, generation) {
  if (!preview?.isConnected || !navigator.mediaDevices?.getUserMedia) return false;
  const video = { facingMode: { ideal: cameraFacing }, width: { ideal: 1280 }, height: { ideal: 1920 } };
  let next;
  try {
    next = await navigator.mediaDevices.getUserMedia({ video, audio: true });
  } catch {
    try { next = await navigator.mediaDevices.getUserMedia({ video, audio: false }); }
    catch { return false; }
  }
  if (generation !== cameraGeneration || !preview.isConnected) {
    next.getTracks().forEach(track => track.stop());
    return false;
  }
  cameraStream = next;
  preview.srcObject = next;
  try { await preview.play(); } catch {}
  updateFlashButton();
  return true;
}

function updateFlashButton() {
  const button = $("#camera-flash");
  const track = cameraStream?.getVideoTracks()[0];
  if (!button) return;
  const available = Boolean(track?.getCapabilities?.().torch);
  button.disabled = !available;
  button.classList.toggle("active", cameraFlashOn);
  button.setAttribute("aria-label", available ? (cameraFlashOn ? "Turn flash off" : "Turn flash on") : "Flash unavailable");
}

async function toggleCameraFlash() {
  const track = cameraStream?.getVideoTracks()[0];
  if (!track?.getCapabilities?.().torch) return;
  cameraFlashOn = !cameraFlashOn;
  try {
    await track.applyConstraints({ advanced: [{ torch: cameraFlashOn }] });
    updateFlashButton();
  } catch {
    cameraFlashOn = false;
    updateFlashButton();
  }
}

async function flipCamera() {
  cameraFacing = cameraFacing === "environment" ? "user" : "environment";
  cameraFlashOn = false;
  cameraStream?.getTracks().forEach(track => track.stop());
  cameraStream = null;
  const preview = $("#camera-preview");
  if (preview) preview.srcObject = null;
  const generation = ++cameraGeneration;
  const available = await connectCamera(preview, generation);
  if (!available && generation === cameraGeneration && preview?.isConnected) toast("Camera unavailable");
}

function stopCameraLanding() {
  cameraGeneration++;
  cameraStream?.getTracks().forEach(track => track.stop());
  cameraStream = null;
  cameraFlashOn = false;
}

async function captureCameraPhoto() {
  const preview = $("#camera-preview");
  if (!cameraStream || !preview?.videoWidth || !preview.videoHeight) {
    $("#camera-file").click();
    return;
  }
  const generation = cameraGeneration;
  const scale = Math.min(1, 1600 / Math.max(preview.videoWidth, preview.videoHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(preview.videoWidth * scale);
  canvas.height = Math.round(preview.videoHeight * scale);
  const context = canvas.getContext("2d");
  if (!context) return toast("Camera capture unavailable");
  context.drawImage(preview, 0, 0, canvas.width, canvas.height);
  canvas.toBlob(async blob => {
    if (!blob || generation !== cameraGeneration || !preview.isConnected) return;
    try {
      const media = preparePendingMedia(new File([blob], `camera-${Date.now()}.jpg`, { type: "image/jpeg" }));
      const kind = cameraMode === "story" ? "story" : "photo";
      createKind = kind;
      stopCameraLanding();
      render();
      openCreate([media], kind);
    } catch (error) {
      toast(error.message || "Couldn't read media");
    }
  }, "image/jpeg", .82);
}

window.addEventListener("pagehide", stopCameraLanding);

function showPlaceCommentOffer(id){
  document.querySelector(".place-comment-offer")?.remove();
  const offer=document.createElement("div");offer.className="place-comment-offer";offer.setAttribute("role","status");
  const text=document.createElement("span");text.textContent="Posted.";
  const button=document.createElement("button");button.type="button";button.textContent="Share what it was like";
  button.onclick=()=>{offer.remove();comments(id)};
  const close=document.createElement("button");close.type="button";close.textContent="×";close.setAttribute("aria-label","Dismiss");
  close.onclick=()=>offer.remove();offer.append(text,button,close);document.body.append(offer);
  setTimeout(()=>offer.remove(),10000);
}
function openUniversalCreation({startCamera=false,mediaPicker=false,startText=false,startShare=false,initialProject=null,background=null,destination="post",caption="",location="",shareText="",validateSource,sourcePostId="",nativeVideoSource="",nativeVideoOverlayDataUrl="",onClose:afterClose,onPosted:afterPosted,onCreateMode}={}) {
  if(destination==="story"){
    const returnFocus=document.activeElement;
    const originTab=tab;
    const sheet=$("#sheet");sheet?.classList.remove("on");
    return import("./status-capture.js").then(({openStatusCapture})=>openStatusCapture({
      source:startText?"text":mediaPicker?"gallery":"landing",background,initialProject,shareText,validateSource,
      sourcePostId,nativeVideoSource,nativeVideoOverlayDataUrl,toast,
      onClose:()=>{afterClose?.();if(returnFocus?.isConnected)returnFocus.focus({preventScroll:true});},
      onPosted:(...args)=>{afterPosted?.(...args);if(tab===originTab)render();},
    })).catch(error=>{console.warn("Status could not open",error);toast("We couldn’t open status. Please try again.");});
  }
  const storyOverMessages = destination === "story" && tab === "chat";
  const returnFocus = document.activeElement;
  const sheet=$("#sheet");if(sheet){sheet.classList.remove("on");sheet.innerHTML="";}
  const opening = openCreativeEditor({startCamera,mediaPicker,startText,startShare:false,initialProject,background,caption,location,destination,onCreateMode,
    editorVersion:"v2",esc,icons:ic,toast,
    onClose:()=>{
      afterClose?.();
      if(storyOverMessages && returnFocus?.isConnected) returnFocus.focus({preventScroll:true});
    },
    onPosted:(id,story,toCommunity)=>{
      afterPosted?.(id,story,toCommunity);
      if(storyOverMessages && story){
        if(tab === "chat") render();
        toast("Story posted");
        return;
      }
      viewer=null;profileId=null;tab=toCommunity?"communities":"updates";render();
      if(story)openStory(api.me().id);else if(!toCommunity)openPostViewer(id);
      if(!story&&api.cloudPost(id)?.place)showPlaceCommentOffer(id);
    }
  });
  if (startShare) void Promise.resolve(opening).then(openShareDetailsWhenReady);
  return opening;
}
if (import.meta.env.DEV && new URLSearchParams(location.search).get("create-editor") === "v2") {
  window.__oldtimeOpenCreatePreview = () => openHomeCreate();
}
function preparePendingMedia(file) {
  return {
    blob: file,
    url: URL.createObjectURL(file),
    video: file.type.startsWith("video/"),
    name: file.name || "media",
  };
}
function openCreate(initialMedia = [], initialKind = null) {
  const media = initialMedia[0];
  if (!media) return openHomeCreate();
  return openUniversalCreation({
    destination: initialKind === "story" ? "story" : "post",
    background: { media: media.url, kind: media.video ? "video" : "photo" },
  });
}
function legacyCreateForm(initialMedia = [], initialKind = null) {
  const returnToCommunity = tab === "communities" && initialKind === "text";
  pending = initialMedia;
  if (initialKind) createKind = initialKind;
  const sheet = $("#sheet");
  sheet.classList.add("on");
  const kinds = [["video", "Video"], ["photo", "Photo"], ["carousel", "Carousel"], ["story", "Story"]];
  sheet.innerHTML = `<div class="panel" style="max-height:94%"><div class="grab"></div><b>Create</b>
    <div class="seg" id="kinds">
      ${kinds.map(([kind, label]) => `<button data-k="${kind}">${label}</button>`).join("")}
    </div>
    <textarea class="field" id="cap" placeholder="Caption"></textarea>
    <button class="icon" id="caption-emoji" aria-label="Add emoji to caption">${ic.smile}</button>
    <input class="field" id="loc" placeholder="Location (optional)" style="margin-top:8px" />
     <select class="field" id="vis" style="margin-top:8px"><option value="public">Public</option><option value="followers">Followers</option><option value="friends">Friends</option><option value="close-friends">Close Friends</option></select>
     <div class="sub close-friends-hint" id="close-friends-hint" hidden><span id="close-friends-hint-text"></span> <button type="button" class="close-friends-manage" id="manage-close-friends">Manage Close Friends</button></div>
    <div id="create-media-tools">
      <div class="row" style="margin:8px 0;flex-wrap:wrap"><button class="btn ghost small" id="pick">Upload</button><button class="btn ghost small" id="rec">Record</button><input id="file" type="file" accept="image/*,video/*" multiple hidden /><input id="cam" type="file" accept="video/*,image/*" capture="environment" hidden /><span class="sub" id="picked">No file yet</span></div>
      <video id="prev" controls style="width:100%;max-height:160px;display:none;border-radius:12px"></video>
      <img id="pimg" style="width:100%;max-height:160px;object-fit:cover;display:none;border-radius:12px" />
      <label class="sub" id="trim-row">Trim end <input class="field" id="trim" type="number" min="1" placeholder="Seconds" /></label>
    </div>
    <button class="btn ghost" id="create-layer-editor" style="margin-top:10px">Open layer editor</button>
    <button class="btn" id="post" style="margin-top:10px">Post</button></div>`;
  const paint = () => {
    sheet.querySelectorAll("#kinds button").forEach(b => b.classList.toggle("on", b.dataset.k === createKind));
    $("#create-media-tools").hidden = false;
    $("#rec").hidden = createKind !== "video";
    $("#trim-row").hidden = createKind !== "video";
    $("#cap").placeholder = "Caption";
    const closeFriendsOption = $("#vis").querySelector('option[value="close-friends"]');
    const cloudMode = api.authMode() === "cloud";
    const hasCloseFriends = cloudMode ? api.cloudCloseFriends().length > 0 : (api.me().closeFriends || []).length > 0;
    const visibilitySelect = $("#vis");
    visibilitySelect.querySelectorAll('option[value="followers"], option[value="friends"]').forEach(option => {
      option.hidden = cloudMode;
      option.disabled = cloudMode;
    });
    const publicOption = visibilitySelect.querySelector('option[value="public"]');
    publicOption.disabled = cloudMode && api.me()?.private === true;
    if (publicOption.disabled && visibilitySelect.value === "public") visibilitySelect.value = "close-friends";
    closeFriendsOption.disabled = !hasCloseFriends;
    $("#close-friends-hint-text").textContent = hasCloseFriends
      ? "Only people on your list can see this."
      : "Add people to Close Friends before sharing privately.";
    $("#close-friends-hint").hidden = $("#vis").value !== "close-friends" && !(createKind === "story" && !hasCloseFriends);
  };
  paint();
  if (api.authMode() === "cloud") {
    void Promise.all([api.syncCloudPrivacy(), api.refreshCloudCloseFriends(), api.refreshCloudBlocks()])
      .then(() => { if (sheet.classList.contains("on")) paint(); })
      .catch(error => toast(error.message || "Online story settings could not be loaded."));
  }
  $("#vis").onchange = paint;
  const showPending = () => {
    const picked = $("#picked"), prev = $("#prev"), pimg = $("#pimg");
    if (!picked?.isConnected) return;
    picked.textContent = pending.length ? `${pending.length} ready` : "No file yet";
    prev.style.display = "none";
    pimg.style.display = "none";
    if (pending[0]?.video) { prev.style.display = "block"; prev.src = pending[0].url; }
    else if (pending[0]) { pimg.style.display = "block"; pimg.src = pending[0].url; }
  };
  showPending();
  $("#caption-emoji").onclick = () => openEmojiPicker($("#cap"));
  $("#create-layer-editor").onclick = () => {
    const files = pending.slice(), kind = createKind, caption = $("#cap").value, location = $("#loc").value, visibility = $("#vis").value;
    sheet.classList.remove("on"); sheet.innerHTML = "";
    openCreativeEditor({ destination: kind === "story" ? "story" : "post", background: files[0] ? { media: files[0].url, kind: files[0].video ? "video" : "photo" } : null,
      esc, icons: ic, toast,
      onClose: () => { openCreate(files, kind); $("#cap").value = caption; $("#loc").value = location; $("#vis").value = visibility; },
      onPosted: (id, story) => { viewer = null; profileId = null; tab = "updates"; render(); if (story) openStory(api.me().id); else openPostViewer(id); }
    });
  };
  sheet.querySelector("#kinds").onclick = (e) => { const b = e.target.closest("[data-k]"); if (!b) return; createKind = b.dataset.k; paint(); };
  $("#pick").onclick = () => $("#file").click();
  $("#rec").onclick = () => $("#cam").click();
  const take = async (files) => {
    const post = $("#post");
    post.disabled = true;
    try {
      pending = [];
      for (const f of files) {
        if (!/^(image|video)\//.test(f.type)) throw new Error("Choose photos or videos");
        pending.push(preparePendingMedia(f));
      }
    } catch (e) { pending = []; toast(e.message || "Couldn't read media"); return; }
    finally { post.disabled = false; }
    showPending();
  };
  $("#file").onchange = () => take([...$("#file").files]);
  $("#cam").onchange = () => take([...$("#cam").files]);
  $("#post").onclick = async () => {
    const caption = $("#cap").value.trim();
    const tags = [...caption.matchAll(/#([a-z0-9_]+)/gi)].map(m => m[1].toLowerCase());
    if (createKind === "text" && !caption) return toast("Add text");
    if (createKind === "story" && !caption && !pending.length) return toast("Add text or media");
    if (["video", "photo", "carousel"].includes(createKind) && !pending.length) return toast("Add a photo or video");
    if (createKind === "video" && (pending.length !== 1 || !pending[0].video)) return toast("Choose one video");
    if (createKind === "photo" && (pending.length !== 1 || pending[0].video)) return toast("Choose one photo");
    if (createKind === "carousel" && (pending.length < 2 || pending.some(p => p.video))) return toast("Choose at least two photos");
    if (createKind === "story" && pending.length > 1) return toast("Choose one story image or video");
    const visibility = $("#vis").value;
    const hasCloseFriends = api.authMode() === "cloud"
      ? api.cloudCloseFriends().length > 0
      : (api.me().closeFriends || []).length > 0;
    if (visibility === "close-friends" && !hasCloseFriends) {
      return toast("Add people to Close Friends before sharing with them");
    }
    const trim = Number($("#trim").value) || 0;
    if (api.authMode() === "cloud" && createKind === "story") {
      try {
        await api.createCloudStory({
          text: caption,
          visibility,
          mediaDataUrl: pending[0]?.url || "",
        });
      } catch (error) {
        toast(error.message || "Couldn’t publish your Story");
        return;
      }
    } else if (api.authMode() === "cloud" && ["photo", "video", "carousel"].includes(createKind)) {
      // Do not tell a signed-in user that media is online when this legacy
      // feed path would still write the file into browser-local storage.
      return toast("Cloud photo and video posts are not ready yet. Use Story to publish media online.");
    } else if (api.authMode() === "cloud" && createKind === "text") {
      if (visibility !== "public") return toast("Online text posts currently support public visibility only. Nothing was posted.");
      try { await api.createCloudPost(caption); }
      catch (error) { toast(error.message || "Couldn’t publish your post"); return; }
    } else {
      try { mutate(db => {
        if (createKind === "story") db.stories.unshift({ id: "s" + Date.now(), author: api.me().id, kind: pending[0]?.video ? "video" : (pending[0] ? "photo" : "text"), media: pending[0]?.url || "", text: caption, visibility, created: Date.now(), color: "#111922" });
        else db.posts.unshift({ id: "p" + Date.now(), author: api.me().id, kind: createKind, caption: caption || " ", tags, media: createKind === "text" ? [] : pending.map(p => p.url), sound: "Original audio", location: $("#loc").value.trim(), visibility, trim, likes: [], comments: [], saves: [], created: Date.now(), views: 0, shares: 0, color: "linear-gradient(160deg,#111922,#1a2330)" });
      }); } catch (e) { toast(e.message); return; }
    }
    pending = []; sheet.classList.remove("on");
    if ($("#camera-preview")) stopCameraLanding();
    tab = returnToCommunity ? "communities" : "updates"; profileId = null;
    render(); toast("Posted");
  };
  $("#manage-close-friends").onclick = () => {
    sheet.classList.remove("on");
    tab = "settings";
    settingsView = "close-friends";
    render();
  };
  sheet.onclick = (e) => { if (e.target === sheet) sheet.classList.remove("on"); };
}

function automaticProfileCover(user) {
  return "";
}

// Development-only hook for the isolated profile layout fixture (profile-header.browser.test.js).
if (import.meta.env.DEV) window.__oldtimeOpenProfilePreview = id => navigateToProfile(id);
function profilePostMedia(post) {
  const stored = postMediaReferences(post);
  if (stored.length) return stored;
  const project = post?.creativeProject;
  const projectMedia = [project?.background?.media, ...(project?.layers || []).filter(layer => layer.kind === "image").map(layer => layer.media)]
    .filter(value => typeof value === "string" && value && !isDefaultAvatarMediaReference(value));
  return projectMedia.slice(0, 1);
}

const DEFAULT_PROFILE_AVATAR = new URL("./avatar.svg", import.meta.url).href;

function profileMediaSource(value) {
  const media = String(value || "");
  return /^oldtime-media:[\w-]+$/i.test(media)
    ? `data-local-media="${esc(media)}"`
    : `src="${esc(media)}"`;
}

function avatarMediaSource(value) {
  const media = String(value || "").trim();
  return profileMediaSource(media || DEFAULT_PROFILE_AVATAR);
}

function profileNavigationAvatarMarkup(user) {
  const avatar = user?.avatar || user?.avatarReference || (user?.id ? api.user(user.id)?.avatar : "") || "";
  const liveAvatarId = user?.cloudAccountId || user?.id || "";
  return avatar
    ? `${ic.user}<img class="nav-profile-avatar ot-live-avatar-target" data-live-avatar-user-id="${esc(liveAvatarId)}" ${profileMediaSource(avatar)} alt="" />`
    : ic.user;
}

function profileCoverPickerMarkup(prefix, { title = "", uri = "", template = "", position = {} } = {}) {
  const x = Math.max(0, Math.min(100, Number(position.x) || 50));
  const y = Math.max(0, Math.min(100, Number(position.y) || 50));
  const zoom = Math.max(1, Math.min(2, Number(position.zoom) || 1));
  const photo = uri ? `<img data-cover-image ${profileMediaSource(uri)} alt="" style="object-position:${x}% ${y}%;transform:scale(${zoom})" />` : "";
  const art = template ? `<span data-cover-template-preview class="ot-profile-cover-template is-${esc(template)}"><b>${esc(title || "Your collection")}</b><small>OLDTIME · ${template === "night" ? "MEMORIES" : "ALBUM"}</small></span>` : "";
  return `<div class="ot-cover-picker" data-cover-picker="${esc(prefix)}" data-cover-title="${esc(title)}">
    <div class="ot-cover-preview" data-cover-preview>${photo}${art}<span data-cover-placeholder ${uri || template ? "hidden" : ""}>Cover preview</span></div>
    <label class="ot-cover-upload" for="${esc(prefix)}-file">${uri ? "Change photo" : "Choose photo"}</label>
    <input id="${esc(prefix)}-file" class="ot-cover-file" type="file" accept="image/*" aria-label="Choose and crop a cover image" />
    <div class="ot-cover-templates" role="group" aria-label="Cover templates">
      <button type="button" data-cover-template="mono" aria-pressed="${template === "mono"}">Mono</button>
      <button type="button" data-cover-template="red" aria-pressed="${template === "red"}">Red</button>
      <button type="button" data-cover-template="night" aria-pressed="${template === "night"}">Night</button>
    </div>
    <div class="ot-cover-crop-controls" ${uri ? "" : "hidden"}>
      <label>Horizontal <input type="range" min="0" max="100" value="${x}" data-cover-x></label>
      <label>Vertical <input type="range" min="0" max="100" value="${y}" data-cover-y></label>
      <label>Zoom <input type="range" min="100" max="200" value="${Math.round(zoom * 100)}" data-cover-zoom></label>
    </div>
    ${uri || template ? `<button type="button" class="ot-cover-remove" data-cover-remove>Remove cover</button>` : ""}
  </div>`;
}

function bindProfileCoverPicker(root, prefix) {
  const picker = root.querySelector(`[data-cover-picker="${prefix}"]`);
  if (!picker) throw new Error("Cover editor is unavailable.");
  const coverTitle = picker.dataset.coverTitle || "Your collection";
  const image = picker.querySelector("[data-cover-image]");
  const templatePreview = picker.querySelector("[data-cover-template-preview]");
  const placeholder = picker.querySelector("[data-cover-placeholder]");
  const fileInput = picker.querySelector(".ot-cover-file");
  const cropControls = picker.querySelector(".ot-cover-crop-controls");
  let file = null;
  let objectUrl = "";
  let uri = image?.dataset.localMedia || image?.getAttribute("src") || "";
  let template = templatePreview?.classList.contains("is-red") ? "red"
    : templatePreview?.classList.contains("is-night") ? "night"
      : templatePreview ? "mono" : "";
  const position = { x: Number(picker.querySelector("[data-cover-x]")?.value || 50), y: Number(picker.querySelector("[data-cover-y]")?.value || 50), zoom: Number(picker.querySelector("[data-cover-zoom]")?.value || 100) / 100 };
  const updateCrop = () => {
    const activeImage = picker.querySelector("[data-cover-image]");
    if (activeImage) {
      activeImage.style.objectPosition = `${position.x}% ${position.y}%`;
      activeImage.style.transform = `scale(${position.zoom})`;
    }
  };
  [["x", "data-cover-x"], ["y", "data-cover-y"], ["zoom", "data-cover-zoom"]].forEach(([key, selector]) => {
    picker.querySelector(`[${selector}]`)?.addEventListener("input", event => {
      position[key] = key === "zoom" ? Number(event.target.value) / 100 : Number(event.target.value);
      updateCrop();
    });
  });
  const clearObjectUrl = () => { if (objectUrl) URL.revokeObjectURL(objectUrl); objectUrl = ""; };
  fileInput?.addEventListener("change", () => {
    const selected = fileInput.files?.[0];
    if (!selected) return;
    if (!selected.type.startsWith("image/")) { toast("Choose an image file"); fileInput.value = ""; return; }
    clearObjectUrl();
    file = selected;
    uri = "";
    template = "";
    objectUrl = URL.createObjectURL(selected);
    const preview = picker.querySelector("[data-cover-preview]");
    preview.innerHTML = `<img data-cover-image alt="" />`;
    const nextImage = preview.querySelector("[data-cover-image]");
    nextImage.src = objectUrl;
    nextImage.style.objectPosition = `${position.x}% ${position.y}%`;
    nextImage.style.transform = `scale(${position.zoom})`;
    placeholder.hidden = true;
    cropControls.hidden = false;
    picker.querySelectorAll("[data-cover-template]").forEach(button => button.setAttribute("aria-pressed", "false"));
    picker.querySelector("[data-cover-remove]")?.remove();
    fileInput.closest(".ot-cover-picker").querySelector(".ot-cover-upload").textContent = "Change photo";
  });
  picker.querySelectorAll("[data-cover-template]").forEach(button => button.addEventListener("click", () => {
    clearObjectUrl();
    file = null;
    uri = "";
    template = button.dataset.coverTemplate;
    const preview = picker.querySelector("[data-cover-preview]");
    preview.innerHTML = `<span data-cover-template-preview class="ot-profile-cover-template is-${template}"><b>${esc(coverTitle)}</b><small>OLDTIME · ${template === "night" ? "MEMORIES" : "ALBUM"}</small></span>`;
    picker.querySelectorAll("[data-cover-template]").forEach(option => option.setAttribute("aria-pressed", String(option === button)));
    placeholder.hidden = true;
    cropControls.hidden = true;
    if (!picker.querySelector("[data-cover-remove]")) picker.insertAdjacentHTML("beforeend", `<button type="button" class="ot-cover-remove" data-cover-remove>Remove cover</button>`);
  }));
  picker.addEventListener("click", event => {
    if (!event.target.closest("[data-cover-remove]")) return;
    clearObjectUrl();
    file = null;
    uri = "";
    template = "";
    picker.querySelector("[data-cover-preview]").innerHTML = `<span data-cover-placeholder>Cover preview</span>`;
    placeholder.hidden = false;
    cropControls.hidden = true;
    picker.querySelectorAll("[data-cover-template]").forEach(button => button.setAttribute("aria-pressed", "false"));
    picker.querySelector("[data-cover-remove]")?.remove();
    fileInput.value = "";
  });
  if (uri) {
    cropControls.hidden = false;
    picker.querySelector(".ot-cover-upload").textContent = "Change photo";
    updateCrop();
  }
  const read = async () => ({
    uri: file ? await putLocalMedia(file) : uri,
    template: file || uri ? "" : template,
    position: { ...position },
  });
  return { read, dispose: clearObjectUrl };
}

function openProfilePostCoverEditor(user, post) {
  if (!post || post.author !== user?.id || user?.id !== api.me()?.id) return;
  const sheet = $("#sheet");
  if (!sheet) return;
  const saved = user.profilePostCovers?.[post.id] || {};
  const currentUri = post.profileCoverUri || saved.uri || "";
  const currentTemplate = post.profileCoverTemplate || saved.template || "";
  const currentPosition = post.profileCoverPosition || saved.position || {};
  const title = post.caption || post.text || "Profile post";
  sheet.classList.add("on");
  sheet.innerHTML = `<div class="panel ot-collection-create-panel ot-post-cover-panel" role="dialog" aria-modal="true" aria-labelledby="ot-post-cover-title">
    <div class="grab"></div><div class="row ot-collection-form-head"><b id="ot-post-cover-title">Profile post cover</b><button type="button" class="icon" data-cover-cancel aria-label="Close">×</button></div>
    <p class="sub">Choose a photo, adjust the crop, or select a template. This only changes how the post appears on your profile.</p>
    ${profileCoverPickerMarkup("post-cover", { title, uri: currentUri, template: currentTemplate, position: currentPosition })}
    <button type="button" class="btn primary" id="ot-post-cover-save">Save cover</button>
  </div>`;
  const picker = bindProfileCoverPicker(sheet, "post-cover");
  const close = () => { picker.dispose(); sheet.classList.remove("on"); sheet.innerHTML = ""; };
  sheet.querySelector("[data-cover-cancel]").onclick = close;
  void hydrateLocalMedia(sheet);
  sheet.querySelector("#ot-post-cover-save").onclick = async () => {
    let cover;
    try { cover = await picker.read(); }
    catch (error) { toast(error.message || "Could not save the cover"); return; }
    mutate(db => {
      const localPost = db.posts.find(item => item.id === post.id && item.author === user.id);
      const owner = db.users.find(item => item.id === user.id);
      if (localPost) {
        localPost.profileCoverUri = cover.uri || undefined;
        localPost.profileCoverTemplate = cover.template || undefined;
        localPost.profileCoverPosition = cover.position;
      }
      if (owner) {
        if (!owner.profilePostCovers) owner.profilePostCovers = {};
        if (cover.uri || cover.template) owner.profilePostCovers[post.id] = { uri: cover.uri, template: cover.template, position: cover.position };
        else delete owner.profilePostCovers[post.id];
      }
    });
    close();
    render();
    toast("Profile cover updated");
  };
}

let profileRefreshTimer = null;
function scheduleProfileRefresh(expectedUserId, expectedMode = null) {
  if (profileRefreshTimer) clearTimeout(profileRefreshTimer);
  profileRefreshTimer = setTimeout(() => {
    profileRefreshTimer = null;
    if (profileId !== expectedUserId) return;
    if (expectedMode && !expectedMode.includes(profileMode)) return;
    // Never wipe/rebuild Profile while the user is interacting with a sheet, menu, or text field
    if (document.querySelector(".sheet.on, .profile-action-dropdown.on, .profile-notification-sheet.on, .ot-history-overlay")) {
      return;
    }
    const active = document.activeElement;
    if (active && /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName)) return;
    const scroller = document.querySelector(".profile-page, .profile-screen .scroll");
    const savedScroll = scroller ? scroller.scrollTop : 0;
    render();
    if (savedScroll > 0) {
      requestAnimationFrame(() => {
        const nextScroller = document.querySelector(".profile-page, .profile-screen .scroll");
        if (nextScroller) nextScroller.scrollTop = savedScroll;
      });
    }
  }, 240);
}

function profile(id) {
  const u = api.user(id);
  const me = api.me();
  if (!u) { profileId = null; profileReturnChatId = null; return updates(); }
  if (u.id !== me?.id && profileMode === "archived") profileMode = "posts";
  if (profileMoreOwner !== u.id || profileMoreMode !== profileMode) {
    profileMoreOwner = u.id;
    profileMoreMode = profileMode;
    profileMoreCount = 8;
  }
  const profileStatsComplete = ["followerCount", "followingCount", "viewCount", "likeCount", "saveCount"].every(key =>
    Number.isSafeInteger(u.stats?.[key]) && u.stats[key] >= 0
  ) && (Number.isSafeInteger(u.profilePostCount) && u.profilePostCount >= 0 ||
    Number.isSafeInteger(u.stats?.postCount) && u.stats.postCount >= 0);
  const profileStatsMissing = api.authMode() === "cloud" && !profileStatsComplete && !u.statsError;
  if (api.authMode() === "cloud" && u.username && !u.statsLoading &&
      (profileStatsMissing || Date.now() - (u.statsFetchedAt || 0) >= 30_000)) {
    const owner = api.cloudAccountId();
    void api.refreshCloudProfileStats(u.id, u.username).then(stats => {
      if (stats && owner === api.cloudAccountId() && profileId === u.id) scheduleProfileRefresh(u.id);
    }).catch(() => {
      u.statsFetchedAt = Date.now();
      u.statsError = true;
    });
  }
  // Owner card previews reuse the viewer's own readable relationship list (GET /api/relationships, cached).
  // Other members' lists are never fetched; their cards stay count-only unless ids are already known.
  if (u.id === me?.id && api.authMode() === "cloud" && profileRelationsRequestedFor !== api.cloudAccountId()) {
    const owner = profileRelationsRequestedFor = api.cloudAccountId();
    void api.refreshCloudRelationships({ force: false, importLegacy: false }).then(() => {
      if (owner === api.cloudAccountId() && profileId === u.id) scheduleProfileRefresh(u.id);
    }).catch(() => {});
  }
  const cloudBlocksReady = api.authMode() !== "cloud" || api.cloudBlocksLoaded();
  if (!cloudBlocksReady) {
    const owner = api.cloudAccountId();
    void api.refreshCloudBlocks().then(() => {
      if (api.cloudAccountId() === owner && profileId === u.id) scheduleProfileRefresh(u.id);
    }).catch(() => {});
  }
  const locked = !api.canSee(u.id);
  const mine = u.id === me.id;
  let profileRepostStatus = api.authMode() === "cloud" ? api.cloudProfileRepostsStatus(u.id) : null;
  if (["posts","reposts"].includes(profileMode) && !locked && api.authMode() === "cloud" &&
      u.username && !profileRepostStatus.loaded && !profileRepostStatus.loading && !profileRepostStatus.error) {
    const owner = api.cloudAccountId();
    const load = api.refreshCloudProfileReposts(u.id, u.username);
    profileRepostStatus = api.cloudProfileRepostsStatus(u.id);
    void load.then(() => {
      if (api.cloudAccountId() === owner && profileId === u.id && ["posts","reposts"].includes(profileMode)) {
        scheduleProfileRefresh(u.id, ["posts", "reposts"]);
      }
    }).catch(() => {
      if (api.cloudAccountId() === owner && profileId === u.id && ["posts","reposts"].includes(profileMode)) {
        scheduleProfileRefresh(u.id, ["posts", "reposts"]);
      }
    });
  }
  let archiveStatus = mine && api.authMode() === "cloud" ? api.cloudArchivedPostsStatus() : null;
  if (mine && profileMode === "archived" && api.authMode() === "cloud" &&
      !archiveStatus.loaded && !archiveStatus.loading && !archiveStatus.error) {
    const owner = api.cloudAccountId();
    const load = api.refreshCloudArchivedPosts();
    archiveStatus = api.cloudArchivedPostsStatus();
    void load.then(() => {
      if (api.cloudAccountId() === owner && profileId === u.id && profileMode === "archived") {
        scheduleProfileRefresh(u.id, ["archived"]);
      }
    }).catch(() => {
      if (api.cloudAccountId() === owner && profileId === u.id && profileMode === "archived") {
        scheduleProfileRefresh(u.id, ["archived"]);
      }
    });
  }
  const profilePostStatus = api.authMode() === "cloud" ? api.cloudProfilePostsStatus(u.id) : null;
  const posts = api.profilePosts(u.id).filter(isProfileSurfacePost);
  const archivedPosts = mine
    ? [...new Map([
        ...api.cloudArchivedPosts(),
        ...api.db().posts.filter(post => post.author === u.id && post.archivedAt != null),
      ].map(post => [post.id, post])).values()]
    : [];
  const coverImage = u.cover || "";
  const videos = posts.filter(p => p.kind === "video" && profilePostMedia(p).length);
  const photos = posts.filter(p => p.kind !== "video" && (profilePostMedia(p).length || p.profileCoverUri || p.creativeProject));
    const saved = listSavedPosts().filter(isProfileSurfacePost);
   const reposts = api.authMode() === "cloud"
     ? api.cloudProfileReposts(u.id)
      : api.posts().filter(p => isProfileSurfacePost(p) && (p.reposts || []).includes(u.id) && (p.author === me.id || api.canSeePost(p)));
   const visibleReposts = reposts.filter(isProfileSurfacePost);
   const archiveMode = mine && profileMode === "archived";
   const mainPostGrid = [...new Map([...posts, ...visibleReposts]
     .map(p => [p.id, p])).values()].sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || (b.created || b.time || b.createdAt || 0) - (a.created || a.time || a.createdAt || 0));
   const grid = locked ? [] : archiveMode ? archivedPosts : profileMode === "videos" ? videos
     : profileMode === "photos" ? photos
     : profileMode === "reposts" ? visibleReposts
      : profileMode === "saved" && mine ? saved : mainPostGrid;
   const profileModes = mine
     ? (archiveMode ? ["posts", "videos", "photos", "saved", "community", "archived"] : ["posts", "videos", "photos", "saved", "community"])
     : ["posts", "videos", "photos", "reposts", "community"];
   const profileModeLabels = { posts: "Posts", videos: "Videos", photos: "Photos", reposts: "Reposts", saved: "Likes & Saves", archived: "Archived", community: "Community" };
   const profileModeIcons = {
     posts: ic.profileTabGrid,
     videos: ic.profileTabVideo,
     photos: ic.profileTabPhotos,
     reposts: ic.profileTabHeart,
     saved: ic.profileTabHeart,
     community: ic.profileTabCommunity,
     archived: ic.archive,
   };
   const gridTitle = archiveMode ? "Archived posts" : profileMode === "saved" ? "Saved posts" : profileMode === "reposts" ? "Reposts" : profileMode === "videos" ? "Videos" : profileMode === "photos" ? "Photos" : "Posts";
   const renderEditorialPostCard = (p, fallbackUser = u) => {
     const savedCover = fallbackUser?.profilePostCovers?.[p.id] || {};
     const coverUri = p.profileCoverUri || savedCover.uri || "";
     const coverTemplate = p.profileCoverTemplate || savedCover.template || "";
     const crop = p.profileCoverPosition || savedCover.position || {};
     const postMedia = profilePostMedia(p);
     const cropStyle = `object-position:${Math.max(0, Math.min(100, Number(crop.x) || 50))}% ${Math.max(0, Math.min(100, Number(crop.y) || 50))}%;transform:scale(${Math.max(1, Math.min(2, Number(crop.zoom) || 1))})`;
     const rawPoster = p.mediaPosters?.[0];
     const mediaPreviewPoster = p.kind === "video" && rawPoster && !isDefaultAvatarMediaReference(rawPoster) ? rawPoster : "";
     const postAuthorSource = p.author && typeof p.author === "object" ? p.author : {};
     const postAuthorId = String(postAuthorSource.id || p.authorId || p.authorLocalId || (typeof p.author === "string" ? p.author : ""));
     const postAuthor = (postAuthorId ? api.user(postAuthorId) : null) ||
       ([postAuthorSource.name, postAuthorSource.displayName, postAuthorSource.username, postAuthorSource.avatar].some(Boolean)
         ? postAuthorSource
         : [p.authorName, p.authorDisplayName, p.authorUsername, p.authorAvatar].some(Boolean)
           ? { id: postAuthorId, name: p.authorName || p.authorDisplayName || "", username: p.authorUsername || "", avatar: p.authorAvatar || "" }
           : fallbackUser);
     let visual;
     if (coverTemplate) {
       visual = `<span class="ot-profile-cover-template is-${esc(coverTemplate)}"><b>${esc(p.caption || p.text || "A moment")}</b><small>OLDTIME</small></span>`;
     } else if (coverUri) {
       visual = `<img ${profileMediaSource(coverUri)} alt="" style="${cropStyle}" />`;
     } else if (p.creativeProject) {
       visual = creativeMediaMarkup(p, esc, false, true);
     } else if (postMedia[0]) {
       const mediaReference = postMedia[0];
       const poster = mediaPreviewPoster;
       visual = p.kind === "video" && !poster
         ? `<video ${profileMediaSource(mediaReference)} muted playsinline preload="metadata"></video>`
         : `<img ${profileMediaSource(poster || mediaReference)} alt="" loading="lazy" decoding="async" />`;
     } else {
       visual = `<span class="profile-post-text-preview">${esc(p.text || p.caption || "A post")}</span>`;
     }
     const archived = p.archivedAt != null;
     const openPostAttributes = archived ? "" : `data-open="${esc(p.id)}"`;
     const postCaption = String(p.caption || p.text || "").trim();
     const hasInlineMedia = Boolean(postMedia[0] || coverUri || coverTemplate || p.creativeProject);
     const authorName = postAuthor?.name || postAuthor?.displayName || postAuthor?.username || "Oldtime member";
     const authorAvatar = postAuthor?.avatar || fallbackUser?.avatar || "";
     const pinLiked = Array.isArray(p.likes) && p.likes.includes(me.id);
     const pinLikeCount = Number.isSafeInteger(p.likeCount) ? p.likeCount : (Array.isArray(p.likes) ? p.likes.length : 0);
     return `<article class="profile-post-card ot-ep-card ${!hasInlineMedia ? "is-text-pin" : ""}">
       <${archived ? "div" : "button"} ${archived ? `role="img" aria-label="Archived post preview"` : `type="button" aria-label="Open ${esc(postCaption || "post")}"`} class="profile-post-media ot-ep-card-media ${archived ? "is-archived" : ""} ${!hasInlineMedia ? "is-text" : ""}" ${openPostAttributes}>
         ${p.pinned ? `<span class="ot-ep-pinned-tag">Pinned</span>` : ""}
         ${visual}
       </${archived ? "div" : "button"}>
       <div class="ot-ep-card-body">
         ${hasInlineMedia && postCaption ? `<p class="ot-ep-card-title" ${openPostAttributes}>${esc(postCaption)}</p>` : ""}
         <div class="ot-ep-card-foot">
           <span class="ot-ep-card-author">
             ${authorAvatar ? `<img class="ot-ep-card-avatar" ${profileMediaSource(authorAvatar)} alt="" loading="lazy" decoding="async" />` : ""}
             <span class="ot-ep-card-name">${esc(authorName)}</span>
           </span>
           ${!archived ? `<button type="button" class="ot-ep-card-like ${pinLiked ? "is-liked" : ""}" data-pin-like="${esc(p.id)}" aria-pressed="${pinLiked}" aria-label="${pinLiked ? "Unlike" : "Like"} post">${ic.heart}<span>${pinLikeCount > 0 ? fmt(pinLikeCount) : ""}</span></button>` : ""}
         </div>
       </div>
     </article>`;
   };
   const profileGridMarkup = grid.slice(0, profileMoreCount).map(p => renderEditorialPostCard(p, u)).join("");
   const profileGridEmptyMessage = archiveMode
     ? archiveStatus?.loading ? "Loading archived posts…"
       : archiveStatus?.error ? "Your archive could not be loaded. Try again."
         : "Posts you archive will appear here."
     : profileMode === "reposts"
       ? profileRepostStatus?.loading ? "Loading reposts…"
         : profileRepostStatus?.error ? "Reposts could not be loaded. Try again."
           : mine ? "Posts you repost will appear here." : "No reposts to show yet."
       : profileMode === "saved" ? "Posts you save stay private and appear here."
         : profileMode === "photos" ? (mine ? "Share your first photo moment." : "No photos to show yet.")
         : profileMode === "videos" ? mine ? "Share your first video moment." : "No videos to show yet."
           : mine ? "Share your first moment on Oldtime." : "No posts to show yet.";
   const profileStatsLoading = api.authMode() === "cloud" && !profileStatsComplete && !u.statsError;
   const profileStatsUnavailable = api.authMode() === "cloud" && !profileStatsComplete && Boolean(u.statsError);
   const profileCountCard = (kind, label, count) => {
     const listHidden = !mine && !canSeeProfileList(kind, { visibility: listVisibilityOf(u) });
     const stateClass = profileStatsLoading ? " is-count-loading" : profileStatsUnavailable ? " is-count-unavailable" : "";
     const stateLabel = profileStatsLoading ? `Loading ${label.toLowerCase()} count`
       : profileStatsUnavailable ? `${label} count unavailable` : "";
     const title = listHidden ? hiddenListMessage(kind, u.name || "This member")
       : profileStatsUnavailable ? "Profile totals could not be loaded." : "";
     const ariaLabel = listHidden ? `${count} ${label}. ${hiddenListMessage(kind, u.name || "This member")}` : stateLabel;
     return `<button type="button" class="profile-count-card${listHidden ? " is-list-private" : ""}${stateClass}" data-profile-list="${kind}" data-testid="profile-count-${kind}"${title ? ` title="${esc(title)}"` : ""}${ariaLabel ? ` aria-label="${esc(ariaLabel)}"` : ""}><span class="profile-count-text"><b>${count}</b><small>${label}</small></span></button>`;
   };
   const loadingCount = profileStatsLoading ? "…" : "—";
   const followerCount = api.authMode() === "cloud" ? (Number.isSafeInteger(u.stats?.followerCount) ? fmt(u.stats.followerCount) : loadingCount) : fmt(u.followers.length);
   const followingCount = api.authMode() === "cloud" ? (Number.isSafeInteger(u.stats?.followingCount) ? fmt(u.stats.followingCount) : loadingCount) : fmt(u.following.length);
   const followingCountMarkup = profileCountCard("following", "Following", followingCount);
   const followerCountMarkup = profileCountCard("followers", "Followers", followerCount);
   const profileEngagementTotal = api.authMode() === "cloud"
     ? Number.isSafeInteger(u.stats?.likeCount) && u.stats.likeCount >= 0 &&
       Number.isSafeInteger(u.stats?.saveCount) && u.stats.saveCount >= 0
       ? u.stats.likeCount + u.stats.saveCount : null
     : api.profilePosts(u.id).reduce((total, post) => total
       + (Number.isSafeInteger(post.likeCount) && post.likeCount >= 0 ? post.likeCount : Array.isArray(post.likes) ? post.likes.length : 0)
       + (Number.isSafeInteger(post.saveCount) && post.saveCount >= 0 ? post.saveCount : Array.isArray(post.saves) ? post.saves.length : 0), 0);
   const engagementCount = profileEngagementTotal == null ? loadingCount : fmt(profileEngagementTotal);
   const profileEngagementMarkup = `<div class="profile-count-card profile-likes-count${profileStatsLoading ? " is-count-loading" : profileStatsUnavailable ? " is-count-unavailable" : ""}" data-testid="profile-like-count" aria-label="${profileStatsLoading ? "Loading Likes and Saves count" : profileStatsUnavailable ? "Likes and Saves count unavailable" : `${engagementCount} Likes and Saves`}"><span class="profile-count-text"><b>${engagementCount}</b><small>Likes</small></span></div>`;
   const profileThemeKey = "oldtime_profile_theme_v3";
   let profileTheme = "dark";
   try {
     const storedTheme = localStorage.getItem(profileThemeKey);
     if (storedTheme === "light" || storedTheme === "dark") profileTheme = storedTheme;
   } catch {}
   const totalPostsCount = api.authMode() === "cloud"
     ? (Number.isSafeInteger(u.profilePostCount) ? fmt(u.profilePostCount)
         : Number.isSafeInteger(u.stats?.postCount) ? fmt(u.stats.postCount)
         : fmt(posts.length))
     : fmt(posts.length);
   const postsCountMarkup = `<button type="button" class="profile-count-card profile-posts-count" data-profile-jump="posts" data-testid="profile-count-posts" aria-label="${totalPostsCount} Posts"><span class="profile-count-text"><b>${totalPostsCount}</b><small>Posts</small></span></button>`;
   const profileStatsMarkup = postsCountMarkup + followerCountMarkup + followingCountMarkup;
   const requested = api.db().requests.some(r => r.from === me.id && r.to === u.id);
   const activeProfileStories = api.stories().filter(story =>
     story.author === u.id && isStoryActive(story) && api.canSeeStory(story)
   );
   const hasProfileStory = activeProfileStories.length > 0;
   const hasCloseFriendsStory = activeProfileStories.some(story => story.audience === "close-friends" || story.closeFriendsOnly);
   const profileActiveNote = !locked ? getActiveAvatarNote(u) : null;
   const visibleNote = Boolean(profileActiveNote);
   const profileTargetAccountId = api.user(u.id)?.cloudAccountId || u.cloudAccountId || u.id;
   const profileIsFollowing = me.following.includes(u.id);
   const profileNotificationSince = Number(me.followNotificationProfiles?.[profileTargetAccountId]) || 0;
   const profileNotificationsEnabled = profileIsFollowing && profileNotificationSince > 0;
   const profileStoryRestricted = Array.isArray(me.storyHideFromUserIds) && me.storyHideFromUserIds.includes(profileTargetAccountId);
   const profileIsBlocked = (api.authMode() === "cloud"
     ? api.cloudBlocks()
     : api.db().blocks.filter(block => block.by === me.id).map(block => block.who)).includes(u.id);
   const visibleCity = !locked && (mine || u.profileVisibility?.city !== false);
   const showcaseStorageKey = `oldtime_profile_showcase_v1:${u.cloudAccountId || u.id || "me"}`;
   let savedShowcase = { left: "", right: "" };
   try {
     const rawSc = JSON.parse(localStorage.getItem(showcaseStorageKey) || "{}");
     if (rawSc && typeof rawSc === "object") {
       savedShowcase = {
         left: typeof rawSc.left === "string" ? rawSc.left : "",
         right: typeof rawSc.right === "string" ? rawSc.right : "",
       };
     }
   } catch {}
   const autoSidePool = [];
   const seenAutoSrc = new Set([savedShowcase.left, savedShowcase.right].filter(Boolean));
   if (!locked) {
     for (const p of posts) {
       if (autoSidePool.length >= 2) break;
       const savedC = u?.profilePostCovers?.[p.id] || {};
       const cUri = p.profileCoverUri || savedC.uri || "";
       const pMedia = profilePostMedia(p);
       const rawP = p.mediaPosters?.[0];
       const poster = p.kind === "video" && rawP && !isDefaultAvatarMediaReference(rawP) ? rawP : "";
       const pick = cUri || (p.kind === "video" ? poster : pMedia[0]);
       if (pick && !seenAutoSrc.has(pick)) {
         seenAutoSrc.add(pick);
         autoSidePool.push({ src: pick, postId: p.id, isMedia: true });
       }
     }
   }
   const pickSideCard = customSrc => {
     if (customSrc && !customSrc.startsWith("/community-media/")) {
       return { src: customSrc, postId: "", isMedia: true };
     }
     if (autoSidePool.length) return autoSidePool.shift();
     return { src: "", postId: "", isMedia: false };
   };
   const fanSideCards = [
     pickSideCard(savedShowcase.left),
     pickSideCard(savedShowcase.right),
   ];
   const hasRealAvatar = Boolean(u.avatar && !isDefaultAvatarMediaReference(u.avatar));
   const backdropSrc = (hasRealAvatar ? u.avatar : "") || fanSideCards[0].src || fanSideCards[1].src || "";
   const backdropIsAvatar = Boolean(hasRealAvatar && backdropSrc === u.avatar);
   const formatEditorialTag = raw => {
     const cleaned = String(raw || "")
       .replace(/^#+/, "")
       .replace(/[^a-zA-Z0-9\s_-]/g, "")
       .trim();
     if (!cleaned) return "";
     const pascal = cleaned
       .split(/[\s_-]+/)
       .filter(Boolean)
       .map(w => w.charAt(0).toUpperCase() + w.slice(1))
       .join("");
     return pascal ? `#${pascal.slice(0, 18)}` : "";
   };
   const bioHashMatches = String(u.bio || "").match(/#[a-zA-Z0-9_]+/g) || [];
   const visibleInterests = !locked && (mine || u.profileVisibility?.interests !== false);
   const rawTagCandidates = [
     ...bioHashMatches,
     ...(visibleInterests && Array.isArray(u.interests)
       ? u.interests.map(item => (typeof item === "string" ? item : item?.label || item?.name || item?.id || ""))
       : []),
   ];
   if (!rawTagCandidates.length && u.city && visibleCity) rawTagCandidates.push(u.city);
   const editorialTags = [...new Set(rawTagCandidates.map(formatEditorialTag).filter(Boolean))].slice(0, 3);
   const cleanBioText = String(u.bio || "")
     .replace(/(^|\s)#[a-zA-Z0-9_]+/g, " ")
     .replace(/\s{2,}/g, " ")
     .trim();
   const epSunIcon = `<svg viewBox="0 0 24 24" aria-hidden="true" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2.2M12 19.8V22M4.93 4.93l1.56 1.56M17.51 17.51l1.56 1.56M2 12h2.2M19.8 12H22M4.93 19.07l1.56-1.56M17.51 6.49l1.56-1.56"/></svg>`;
   const epMoonIcon = `<svg viewBox="0 0 24 24" aria-hidden="true" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/></svg>`;
   const suggestedProfiles = mine && !profileRecommendedDismissed
     ? (api.db().users || [])
         .filter(candidate =>
           candidate?.id &&
           candidate.id !== me.id &&
           !me.following.includes(candidate.id) &&
           !api.blocked(me.id, candidate.id) &&
           !dismissedSuggestedAccounts.has(candidate.id)
         )
         .slice(0, 10)
     : [];
   const epMenuIcon = `<svg viewBox="0 0 24 24" aria-hidden="true" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>`;
   const epBackIcon = `<svg viewBox="0 0 24 24" aria-hidden="true" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>`;
   const epPencilIcon = `<svg viewBox="0 0 24 24" aria-hidden="true" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>`;
   const epClockIcon = `<svg viewBox="0 0 24 24" aria-hidden="true" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2"/></svg>`;
   const epCopyIcon = `<svg viewBox="0 0 24 24" aria-hidden="true" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`;
   const epSearchIcon = `<svg viewBox="0 0 24 24" aria-hidden="true" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>`;
   const epEmptyFramesIcon = `<svg viewBox="0 0 24 24" aria-hidden="true" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="7" width="13.5" height="13.5" rx="1.4"/><path d="M3.5 17.8 7.5 14 10.1 16.5 13.4 12.2 17 16.3"/><path d="M6.6 7 7.1 4.1a1.1 1.1 0 0 1 1.25-.9l11.1 1.85a1.1 1.1 0 0 1 .9 1.25l-1.9 11.4a1.1 1.1 0 0 1-1.25.9l-.2-.04"/></svg>`;
   const recommendedStripMarkup = suggestedProfiles.length
     ? `<div class="ot-ep-rec-box" id="profile-rec-box">
         <div class="ot-ep-rec-head">
           <span class="ot-ep-rec-title">Recommended for You</span>
           <button type="button" class="ot-ep-rec-dismiss" id="profile-rec-dismiss" aria-label="Dismiss recommendations">×</button>
         </div>
         <div class="ot-ep-rec-track">
           ${suggestedProfiles.map(person => {
             const pFollowers = Array.isArray(person.followers) ? person.followers.length : Number(person.stats?.followerCount) || 0;
             const pFollowing = me.following.includes(person.id);
             return `<div class="ot-ep-rec-item">
               <button type="button" class="ot-ep-rec-profile" data-rec-profile="${esc(person.id)}">
                 <img class="ot-ep-rec-avatar" ${avatarMediaSource(person.avatar)} alt="" loading="lazy" decoding="async" />
                 <span class="ot-ep-rec-name">${esc(person.name || person.username)}</span>
                 <span class="ot-ep-rec-meta">Followers ${fmt(pFollowers)}</span>
               </button>
               <button type="button" class="ot-ep-rec-follow ${pFollowing ? "is-following" : ""}" data-rec-follow="${esc(person.id)}" aria-pressed="${pFollowing}">${pFollowing ? "Following" : "Follow"}</button>
             </div>`;
           }).join("")}
         </div>
       </div>`
     : "";
   const epPlusIcon = `<svg viewBox="0 0 24 24" aria-hidden="true" stroke-width="1.9" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>`;
   const renderFanSide = (card, sideClass) => {
     if (!card.src) {
       if (!mine) return "";
       return `<button type="button" class="ot-fan-card ${sideClass} is-empty" data-edit-fan-photos="1" aria-label="Add profile picture"><span class="ot-fan-empty-plus">${epPlusIcon}</span></button>`;
     }
     const imgAttr = card.isMedia ? profileMediaSource(card.src) : `src="${esc(card.src)}"`;
     if (mine && !card.postId) {
       return `<button type="button" class="ot-fan-card ${sideClass}" data-edit-fan-photos="1" aria-label="Change profile pictures"><img ${imgAttr} alt="" loading="lazy" decoding="async" /></button>`;
     }
     const tag = card.postId ? "button" : "div";
     const openAttr = card.postId ? `type="button" data-open="${esc(card.postId)}" aria-label="Open featured post"` : `aria-hidden="true"`;
     return `<${tag} class="ot-fan-card ${sideClass}" ${openAttr}><img ${imgAttr} alt="" loading="lazy" decoding="async" /></${tag}>`;
   };
   shell(`<section class="screen on profile-screen ot-editorial-profile ot-clean-profile ot-gallery-profile" data-profile-theme="${profileTheme}"><div class="scroll profile-page">
      <div class="ot-ep-hero${coverImage ? "" : " is-no-cover"}">
        ${backdropSrc ? `<div class="ot-fan-backdrop" aria-hidden="true">
          <img ${backdropIsAvatar ? avatarMediaSource(backdropSrc) : profileMediaSource(backdropSrc)} alt="" />
        </div>` : ""}
        <div class="ot-ep-topbar ot-fan-topbar">
          ${mine
            ? `<button type="button" class="ot-ep-icon-btn ot-theme-switch-btn" id="profile-theme-toggle" aria-label="${profileTheme === "dark" ? "Switch to light mode" : "Switch to dark mode"}" title="${profileTheme === "dark" ? "Light mode" : "Dark mode"}">${profileTheme === "dark" ? epSunIcon : epMoonIcon}</button>`
            : `<button type="button" class="ot-ep-icon-btn" id="back" aria-label="Back">${epBackIcon}</button>`}
          <div class="ot-ep-topbar-right">
            ${mine
              ? `<button type="button" class="ot-ep-icon-btn ot-ep-pace-btn" id="profile-pace-open" aria-label="Open New Heights" title="New Heights · 3D Route Studio">${PACE_ICON_SVG}</button>
                 <button type="button" class="ot-ep-icon-btn is-group-icon" id="profile-find-friends" aria-label="Find friends" title="Find friends">${ic.officialFriendsGroup}</button>
                 <button type="button" class="ot-ep-icon-btn" id="sharep" aria-label="Share profile" title="Share profile">${ic.share}</button>`
              : `<button type="button" class="ot-ep-icon-btn ot-theme-switch-btn" id="profile-theme-toggle" aria-label="${profileTheme === "dark" ? "Switch to light mode" : "Switch to dark mode"}" title="${profileTheme === "dark" ? "Light mode" : "Dark mode"}">${profileTheme === "dark" ? epSunIcon : epMoonIcon}</button>
                 <button type="button" class="ot-ep-icon-btn" id="sharep" aria-label="Share @${esc(u.username)}" title="Share profile">${ic.share}</button>
                 <button type="button" class="ot-ep-icon-btn${profileNotificationsEnabled ? " is-enabled" : ""}" id="profile-notifications-open"
                   aria-label="${profileIsFollowing ? `${profileNotificationsEnabled ? "Turn off" : "Turn on"} notifications for @${esc(u.username)}` : `Follow @${esc(u.username)} to set up notifications`}"
                   title="${profileNotificationsEnabled ? "Turn off notifications" : "Notifications"}" aria-pressed="${profileNotificationsEnabled}" ${api.blocked(me.id, u.id) ? "disabled" : ""}>${ic.bell}</button>
                 <button type="button" class="ot-ep-icon-btn" id="profile-actions-open" aria-label="Open profile actions" title="More options" aria-expanded="false">${ic.moreHorizontal}</button>`}
          </div>
        </div>

        <div class="ot-ep-hero-inner">
          <div class="ot-ep-identity">
            <div class="ot-fan-stage${mine || visibleNote ? " has-avnote" : ""}">
              ${renderFanSide(fanSideCards[0], "is-left")}
              ${renderFanSide(fanSideCards[1], "is-right")}
              <div class="ot-fan-card is-center ot-ep-avatar-wrap${hasProfileStory ? ` is-story-active${hasCloseFriendsStory ? " is-close-friends" : ""}` : ""}${mine || visibleNote ? " has-avnote" : ""}">
                ${mine || visibleNote
                  ? renderAvatarNoteBubble({
                      note: profileActiveNote,
                      isMine: mine,
                      userId: u.id,
                      theme: profileTheme,
                      esc,
                    })
                  : ""}
                <img class="ot-ep-avatar" ${avatarMediaSource(u.avatar)} alt="" />
              </div>
            </div>

            <div class="ot-ep-identity-copy">
              <div class="ot-ep-name-row">
                <h1 class="ot-ep-name" title="${esc(u.name)}">${esc(u.name)}</h1>
                ${blueBadgeMarkup(u.cloudAccountId || u.id, esc)}
              </div>
              <div class="ot-ep-handle-row">
                <button type="button" class="ot-ep-copy-handle" id="profile-copy-handle" title="Copy username">
                  <span>${esc(u.username)}</span>
                </button>
                ${u.city && visibleCity ? `<span class="ot-ep-meta-sep" aria-hidden="true">·</span><span class="ot-ep-meta-city">${esc(u.city)}${mine && u.profileVisibility?.city === false ? ` <small>Only you</small>` : ""}</span>` : ""}
              </div>
            </div>

            ${editorialTags.length
              ? `<div class="ot-fan-tags" aria-label="Profile tags">
                  ${editorialTags.map(tag => `<span class="ot-fan-tag">${esc(tag)}</span>`).join("")}
                </div>`
              : mine
                ? `<div class="ot-fan-tags"><button type="button" class="ot-fan-tag is-add" id="profile-tags-add">#AddTags</button></div>`
                : ""}

            <div class="ot-ep-bio-wrap">
              ${cleanBioText
                ? `<p class="ot-ep-bio">${esc(cleanBioText)}</p>`
                : u.bio?.trim()
                  ? ""
                  : mine ? `<button type="button" class="ot-ep-bio-add" id="profile-bio-add">Add a short bio</button>` : ""}
            </div>
          </div>

          <div class="profile-stats ot-ep-stats" aria-live="polite">${profileStatsMarkup}</div>

          ${mine
            ? `<div class="ot-ep-owner-pills">
                 <button type="button" class="ot-ep-pill-primary" id="profile-edit-open">Edit profile</button>
                 <button type="button" class="ot-ep-pill-outline" id="profile-share-pill">Share profile</button>
               </div>`
            : `<div class="ot-ep-visitor-actions">
                 <button type="button" class="profile-follow-button${profileIsFollowing ? " is-following" : ""}" id="pfollow" aria-pressed="${profileIsFollowing}" ${api.blocked(me.id, u.id) ? "disabled" : ""}><span>${profileIsFollowing ? "Following" : requested ? "Requested" : "Follow"}</span></button>
                 <button type="button" id="pmsg" aria-label="Message @${esc(u.username)}" title="Message" ${api.blocked(me.id, u.id) ? "disabled" : ""}><span>Message</span></button>
               </div>`}

          ${mine
            ? `<div class="ot-ep-quick-cards has-avatar-card">
                 <button type="button" class="ot-ep-quick-card" id="profile-avatar-studio-open">
                   <span class="ot-ep-quick-head"><svg viewBox="0 0 24 24" aria-hidden="true" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M5.5 20a6.5 6.5 0 0 1 13 0"/><path d="M18.5 4.5l.8 1.7 1.7.8-1.7.8-.8 1.7-.8-1.7-1.7-.8 1.7-.8z"/></svg><span>Avatar</span></span>
                   <span class="ot-ep-quick-sub">${hasCreatedUserAvatar() ? "Stickers & outfits" : "Create yours"}</span>
                 </button>
                 <button type="button" class="ot-ep-quick-card" id="profile-history-open">
                   <span class="ot-ep-quick-head">${epClockIcon}<span>History</span></span>
                   <span class="ot-ep-quick-sub">Recently viewed</span>
                 </button>
                 <button type="button" class="ot-ep-quick-card" id="profile-settings-open">
                   <span class="ot-ep-quick-head">${ic.gear}<span>Settings</span></span>
                   <span class="ot-ep-quick-sub">Account &amp; privacy</span>
                 </button>
                </div>
               ${recommendedStripMarkup}`
            : ""}

          ${(() => {
            const listedProfileGroups = getProfileListedGroups(u.id, u.username);
            if (!listedProfileGroups.length && !mine) return "";
            const joinReqMap = getJoinRequestMap();
            const myConvos = (api.db().convos || []).filter(c => Array.isArray(c.members) && c.members.includes(me.id));
            return `<section class="ot-ep-groups-section" aria-label="Profile group chats">
              <div class="ot-ep-groups-head">
                <div class="ot-ep-groups-title-wrap">
                  <span class="ot-ep-groups-title">Group Chats</span>
                  ${listedProfileGroups.length ? `<span class="ot-ep-groups-count">${listedProfileGroups.length}</span>` : ""}
                </div>
                ${mine ? `<button type="button" class="ot-ep-groups-new" id="profile-create-group">+ New group</button>` : ""}
              </div>
              ${listedProfileGroups.length
                ? `<div class="ot-ep-groups-list">
                    ${listedProfileGroups.map(g => {
                      const existingConvo = myConvos.find(c => c.id === g.convoId || c.group?.plazaId === g.id);
                      const reqEntry = joinReqMap[g.id];
                      const isPending = reqEntry && reqEntry.status === "pending";
                      const isOwner = mine || g.ownerId === me.id;
                      const pendingCount = Array.isArray(g.pendingRequests) ? g.pendingRequests.length : 0;
                      const badge = g.joinMode === "approval" ? "Approval required" : "Instant join";
                      const btnLabel = existingConvo || isOwner ? "Open" : isPending ? "Requested" : g.joinMode === "approval" ? "Request" : "Join";
                      const btnClass = existingConvo || isOwner ? "is-open" : isPending ? "is-pending" : "is-primary";
                      return `<div class="ot-ep-group-card">
                        <div class="ot-ep-group-av" style="background:${esc(g.accent || "#ff2442")}">${esc((g.name || "G").slice(0, 1).toUpperCase())}</div>
                        <div class="ot-ep-group-copy">
                          <div class="ot-ep-group-name-row">
                            <b class="ot-ep-group-name">${esc(g.name)}</b>
                            <span class="ot-ep-group-policy">${esc(badge)}</span>
                          </div>
                          <span class="ot-ep-group-meta">${esc(categoryLabelFor(g.category))} · ${g.memberCount || 1} ${(g.memberCount || 1) === 1 ? "member" : "members"}${isOwner && pendingCount > 0 ? ` · ${pendingCount} pending` : ""}</span>
                          ${g.notice ? `<span class="ot-ep-group-notice">${esc(g.notice)}</span>` : ""}
                        </div>
                        <button type="button" class="ot-ep-group-btn ${btnClass}" data-profile-group-action="${esc(g.id)}">${esc(btnLabel)}</button>
                      </div>`;
                    }).join("")}
                  </div>`
                : `<div class="ot-ep-groups-empty">
                    <span>List a group chat on your profile so people can join instantly or request approval.</span>
                  </div>`}
            </section>`;
          })()}
        </div>
      </div>

      <div class="ot-ep-sheet">
        <div class="ot-ep-tabs-bar">
          <div class="ot-ep-tabs-inner">
            <div class="profile-section-tabs ot-ep-tabs ot-ep-icon-tabs" role="tablist" aria-label="Profile sections">
              ${profileModes.map(mode => `<button type="button" role="tab" id="profile-tab-${mode}" data-m="${mode}" class="profile-section-tab ${profileMode === mode ? "on" : ""}" aria-label="${profileModeLabels[mode]}" title="${profileModeLabels[mode]}" aria-selected="${profileMode === mode}" aria-controls="profile-content-grid" tabindex="${profileMode === mode ? "0" : "-1"}"><span class="ot-ep-tab-icon" aria-hidden="true">${profileModeIcons[mode] || ic.profileTabGrid}</span><span class="profile-section-label">${profileModeLabels[mode]}</span></button>`).join("")}
            </div>
          </div>
        </div>

        ${!locked && profileMode === "community" ? (() => {
          const pc = profileCommunity.userId === u.id && profileCommunity.owner === (api.cloudAccountId() || "") ? profileCommunity : { status: "idle", posts: [], hasMore: false };
          if (pc.status === "idle") queueMicrotask(() => loadProfileCommunity(u.id));
          const cards = pc.posts.map(post => communityPostCard(post)).filter(Boolean).join("");
          return `<div id="profile-content-grid" class="profile-community-timeline" role="tabpanel" aria-labelledby="profile-tab-community">
            ${(pc.status === "loading" || pc.status === "idle") && !pc.posts.length ? `<div class="ot-duo-loader" role="status" aria-label="Loading Community posts"><span class="ot-duo-loader-stage" aria-hidden="true"><i class="ot-duo-dot is-a"></i><i class="ot-duo-dot is-b"></i></span></div>` : ""}
            ${pc.status === "error" ? `<div class="profile-community-state" role="alert">${esc(pc.error)} <button type="button" id="profile-community-retry">Try again</button></div>` : ""}
            ${pc.status === "success" && !pc.posts.length ? `<div class="ot-ep-empty"><span class="ot-ep-empty-icon">${epEmptyFramesIcon}</span><p>${mine ? "Your Community posts will appear here." : "No Community posts to show yet."}</p></div>` : ""}
            ${cards}
            ${profileInfiniteControl("community", pc.hasMore, { loading: pc.status === "loading", error: pc.status === "error", label: "Load more Community posts", fallbackId: "profile-community-more" })}
          </div>`;
        })() : locked ? `<div id="profile-content-grid" role="tabpanel" aria-labelledby="profile-tab-${profileMode}"><div class="ot-ep-empty"><span class="ot-ep-empty-icon">${epEmptyFramesIcon}</span><p>This account is private.</p></div></div>` : `<div id="profile-content-grid" role="tabpanel" aria-labelledby="profile-tab-${profileMode}">
          ${profileGridMarkup
            ? `<div class="profile-post-grid ot-ep-grid">${profileGridMarkup}</div>`
            : `<div class="ot-ep-empty">
                 <span class="ot-ep-empty-icon">${epEmptyFramesIcon}</span>
                 <p>${["posts","videos","photos"].includes(profileMode) && profilePostStatus?.loading ? "Loading posts…" : ["posts","videos","photos"].includes(profileMode) && profilePostStatus?.error ? "Profile posts could not be loaded. Try again." : profileGridEmptyMessage}</p>
                 ${mine && ["posts", "videos", "photos"].includes(profileMode) && !profilePostStatus?.loading && !profilePostStatus?.error
                   ? `<button type="button" class="ot-ep-empty-cta" id="profile-empty-create">Create a post</button>` : ""}
               </div>`}
          ${["posts","videos","photos"].includes(profileMode) && profilePostStatus?.error ? `<button type="button" class="profile-grid-more" id="profile-posts-retry">Try again</button>` : ""}
          ${profileMode === "reposts" && profileRepostStatus?.error ? `<button type="button" class="profile-grid-more" id="profile-reposts-retry">Try again</button>` : ""}
          ${archiveMode && archiveStatus?.error ? `<button type="button" class="profile-grid-more" id="profile-archive-retry">Try again</button>` : ""}
          ${profileInfiniteControl("grid", grid.length > profileMoreCount, { label: `See more ${gridTitle.toLowerCase()}`, fallbackId: "more" })}
          ${profileInfiniteControl("posts", ["posts","videos","photos"].includes(profileMode) && profilePostStatus?.hasMore, { loading: profilePostStatus?.loading, error: profilePostStatus?.error, label: "Load more posts", fallbackId: "profile-posts-more" })}
          ${profileInfiniteControl("reposts", ["posts","reposts"].includes(profileMode) && profileRepostStatus?.hasMore, { loading: profileRepostStatus?.loading, error: profileRepostStatus?.error, label: "Load more reposts", fallbackId: "profile-reposts-more" })}
          ${profileInfiniteControl("archived", archiveMode && archiveStatus?.hasMore, { loading: archiveStatus?.loading, error: archiveStatus?.error, label: "Load more archived posts", fallbackId: "profile-archive-more" })}
        </div>`}
      </div>
     </div>
     ${mine ? "" : `
     <div class="profile-action-dropdown" id="profile-actions-sheet" aria-hidden="true">
      <div class="profile-action-dropdown-panel" role="menu" aria-label="Profile actions" tabindex="-1">
        <div class="tk-sheet-grab" aria-hidden="true"></div>
        <div class="tk-sheet-head">
          <span class="tk-sheet-title">Profile options</span>
          <button type="button" class="tk-sheet-close" id="profile-actions-close" aria-label="Close profile actions">${ic.close}</button>
        </div>
        <div class="tk-profile-actions-row">
          <button type="button" class="profile-action-dropdown-item" id="prestrict" role="menuitem" aria-pressed="${profileStoryRestricted}"><span class="tk-action-orb tk-orb-amber" aria-hidden="true">${ic.eyeOff}</span><span class="tk-action-label">Restrict</span>${profileStoryRestricted ? `<span class="profile-action-selected" aria-label="Enabled">${ic.check}</span>` : ""}</button>
          <button type="button" class="profile-action-dropdown-item is-destructive" id="pblock" role="menuitem" aria-pressed="${profileIsBlocked}" ${cloudBlocksReady ? "" : "disabled"}><span class="tk-action-orb tk-orb-danger" aria-hidden="true">${ic.blocked}</span><span class="tk-action-label">${profileIsBlocked ? "Unblock" : "Block"}</span></button>
          <button type="button" class="profile-action-dropdown-item is-report is-destructive" id="prep" role="menuitem"><span class="tk-action-orb tk-orb-danger" aria-hidden="true">${ic.flag}</span><span class="tk-action-label">Report</span></button>
        </div>
        <button type="button" class="tk-sheet-cancel" id="profile-actions-cancel">Cancel</button>
      </div>
     </div>
     <div class="profile-notification-sheet" id="profile-notifications-sheet" aria-hidden="true">
      <section class="profile-notification-panel" role="dialog" aria-modal="true" aria-labelledby="profile-notification-title" tabindex="-1">
        <div class="profile-notification-heading"><b id="profile-notification-title">${esc(u.username)}</b><button type="button" id="profile-notification-close" aria-label="Close">${ic.close}</button></div>
        <img class="profile-notification-avatar" ${avatarMediaSource(u.avatar)} alt="" />
         <p>${requested ? "Your follow request is pending. You can turn on notifications after it is approved." : `Follow ${esc(u.username)} to set up notifications`}</p>
        <button type="button" class="profile-notification-follow" id="profile-notification-follow" ${requested ? "disabled" : ""}>${requested ? "Requested" : "Follow"}</button>
      </section>
     </div>`}
     </section>`, profileTheme);
   bindPostEditActions(app);
   const profileThemeBtn = $("#profile-theme-toggle");
   if (profileThemeBtn) profileThemeBtn.onclick = () => {
     const nextTheme = profileTheme === "dark" ? "light" : "dark";
     try { localStorage.setItem(profileThemeKey, nextTheme); } catch {}
     render();
   };
   const profileTagsAddBtn = $("#profile-tags-add");
   if (profileTagsAddBtn) profileTagsAddBtn.onclick = openEditProfile;
   app.querySelectorAll("[data-edit-fan-photos]").forEach(btn => {
     btn.onclick = openEditProfile;
   });
   const profileBackBtn = $("#back");
   if (profileBackBtn) profileBackBtn.onclick = () => {
     if (backFromNotificationDetail()) return;
     if (navigateBack()) return;
     profileId = null;
     if (profileReturnChatId) {
       const previousChat = profileReturnChatId;
       profileReturnChatId = null;
       tab = "chat";
       chatId = previousChat;
     }
     render();
   };
   const profileDrawerBtn = $("#profile-drawer-open");
   if (profileDrawerBtn) profileDrawerBtn.onclick = openAppDrawer;
   const copyHandleBtn = $("#profile-copy-handle");
   if (copyHandleBtn) copyHandleBtn.onclick = async () => {
     try {
       await navigator.clipboard?.writeText(`@${u.username}`);
       toast(`Copied @${u.username}`);
     } catch {
       toast(`@${u.username}`);
     }
   };
   const bioAddBtn = $("#profile-bio-add");
   if (bioAddBtn) bioAddBtn.onclick = openEditProfile;
   const profileEditOpenBtn = $("#profile-edit-open");
   if (profileEditOpenBtn) profileEditOpenBtn.onclick = openEditProfile;
   const profileSharePillBtn = $("#profile-share-pill");
   if (profileSharePillBtn) profileSharePillBtn.onclick = () => $("#sharep")?.click();
   app.querySelectorAll("[data-profile-jump]").forEach(btn => {
     btn.onclick = () => {
       const targetMode = btn.dataset.profileJump;
       if (targetMode && profileMode !== targetMode) {
         profileMode = targetMode;
         render();
       }
     };
   });
   const emptyCreateBtn = $("#profile-empty-create");
   if (emptyCreateBtn) emptyCreateBtn.onclick = () => openUniversalCreation({ destination: "post" });
   const recDismissBtn = $("#profile-rec-dismiss");
   if (recDismissBtn) recDismissBtn.onclick = () => {
     profileRecommendedDismissed = true;
     render();
   };
   app.querySelectorAll("[data-rec-profile]").forEach(btn => {
     btn.onclick = () => {
       const targetId = btn.dataset.recProfile;
       if (targetId) navigateToProfile(targetId);
     };
   });
   app.querySelectorAll("[data-rec-follow]").forEach(btn => {
     btn.onclick = async event => {
       event.stopPropagation();
       const targetId = btn.dataset.recFollow;
       if (!targetId) return;
       await follow(targetId, { rerender: false });
       const nowFollowing = (api.me()?.following || []).includes(targetId);
       btn.classList.toggle("is-following", nowFollowing);
       btn.setAttribute("aria-pressed", String(nowFollowing));
       btn.textContent = nowFollowing ? "Following" : "Follow";
     };
   });
   const profilePaceBtn = $("#profile-pace-open");
   if (profilePaceBtn) profilePaceBtn.onclick = () => launchOldTimePace();
   app.querySelectorAll("[data-avatar-note-edit]").forEach(btn => {
     btn.onclick = event => {
       event.stopPropagation();
       editProfileNote();
     };
   });
   app.querySelectorAll("[data-avatar-note-view]").forEach(btn => {
     btn.onclick = event => {
       event.stopPropagation();
       const targetPerson = api.user(btn.dataset.avatarNoteView);
       if (!targetPerson) return;
       openAvatarNoteViewer({
         person: targetPerson,
         app,
         esc,
         mediaSource: avatarMediaSource,
         toast,
         onReply: async (target, replyText, noteText) => {
           const chatMod = loadedChatModule || (await loadChatModule());
           chatMod.sendDirectRunCard?.(target.id, `Replying to note “${noteText}”: ${replyText}`);
         },
       });
     };
   });
   const applyProfileAvatarImage = async (pngFile, fallbackDataUrl, successMsg = "Profile photo updated") => {
     try {
       const uploaded = pngFile ? await putLocalMedia(pngFile) : fallbackDataUrl;
       if (api.cloudAccountId()) {
         await api.updateCloudAccountProfile({
           username: me.username,
           displayName: me.name,
           email: me.email,
           profile: {
             bio: me.bio || "",
             city: me.city || "",
             birthday: me.birthday || "",
             interests: Array.isArray(me.interests) ? me.interests : [],
             avatar: uploaded,
             cover: me.cover || null,
             profileVisibility: {
               city: me.profileVisibility?.city !== false,
               interests: me.profileVisibility?.interests !== false,
             },
           },
         });
       }
       render();
       toast(successMsg);
     } catch (err) {
       toast(err?.message || "Saved");
     }
   };
   const avatarStudioBtn = $("#profile-avatar-studio-open");
   if (avatarStudioBtn) avatarStudioBtn.onclick = () => {
     openAvatarStudio({
       onSave: () => {
         render();
         toast("Avatar saved");
       },
       onApplyProfilePhoto: async (cfg, dataUrl) => {
         const pngFile = await avatarToPngFile(cfg, 512);
         await applyProfileAvatarImage(pngFile, dataUrl, "Avatar set as your profile photo");
       },
     });
   };
   const profileCreateGroupBtn = $("#profile-create-group");
   if (profileCreateGroupBtn) profileCreateGroupBtn.onclick = async () => {
     try {
       const chatMod = loadedChatModule || (await loadChatModule());
       if (chatMod?.openGroupCreator) {
         chatMod.openGroupCreator({
           shell, toast, esc, ago, app, $: (q) => $(q), render,
           setChat: (nextId) => { profileId = null; tab = "chat"; chatId = nextId; render(); },
           openProfile: uid => navigateToProfile(uid, { fromChat: true }),
           openSharedPost: openPostViewer,
           openPace: launchOldTimePace,
         });
       } else {
         profileId = null;
         tab = "chat";
         chatId = null;
         render();
       }
     } catch {
       profileId = null;
       tab = "chat";
       chatId = null;
       render();
     }
   };
   app.querySelectorAll("[data-profile-group-action]").forEach(btn => {
     btn.onclick = () => {
       const gid = btn.dataset.profileGroupAction;
       if (!gid) return;
       const listed = getProfileListedGroups(u.id, u.username);
       const item = listed.find(g => g.id === gid);
       if (!item) return;
       const myConvos = (api.db().convos || []).filter(c => Array.isArray(c.members) && c.members.includes(me.id));
       const existing = myConvos.find(c => c.id === item.convoId || c.group?.plazaId === item.id);
       if (existing) {
         profileId = null;
         tab = "chat";
         chatId = existing.id;
         render();
         return;
       }
       const reqMap = getJoinRequestMap();
       if (reqMap[item.id]?.status === "pending") {
         cancelJoinRequest(item.id, me.id);
         toast(`Withdrew request for ${item.name}`);
         render();
         return;
       }
       if (item.joinMode === "approval" && !mine && item.ownerId !== me.id) {
         requestJoinProfileGroup(item.id, me);
         toast(`Join request sent to ${item.hostName || u.name}`);
         render();
         return;
       }
       const convoId = item.convoId || ("cv" + crypto.randomUUID());
       mutate(db => {
         let convo = db.convos.find(c => c.id === convoId || c.group?.plazaId === item.id);
         if (!convo) {
           const members = [...new Set([me.id, u.id].filter(Boolean))];
           convo = {
             id: convoId,
             members,
             title: item.name,
             messages: [{
               id: "m" + crypto.randomUUID(),
               sender: u.id,
               text: item.notice || `Welcome to ${item.name}!`,
               created: Date.now(),
             }],
             draft: "",
             pinnedIds: [],
             disappear: "off",
             mutedUntil: 0,
             wallpaper: "",
             locked: false,
             group: {
               name: item.name,
               avatar: "",
               description: item.notice || "",
               notice: item.notice || "",
               category: item.category || "campus",
               joinMode: item.joinMode || "open",
               listOnProfile: true,
               plazaId: item.id,
               admins: [u.id],
               allowMemberInvite: item.joinMode !== "approval",
             },
           };
           db.convos.unshift(convo);
         } else if (!convo.members.includes(me.id)) {
           convo.members.push(me.id);
         }
       });
       toast(`Joined ${item.name}`);
       profileId = null;
       tab = "chat";
       chatId = convoId;
       render();
     };
   });
   const historyOpenBtn = $("#profile-history-open");
   if (historyOpenBtn) historyOpenBtn.onclick = () => {
     document.querySelector(".ot-history-overlay")?.remove();
     let historyQuery = "";
     let historySearchOpen = false;
     const overlay = document.createElement("div");
     overlay.className = "ot-history-overlay";
     overlay.setAttribute("role", "dialog");
     overlay.setAttribute("aria-modal", "true");
     overlay.setAttribute("aria-label", "History");
     const collectHistoryPosts = () => {
       const storedIds = readViewHistoryIds();
       const combinedIds = [...new Set([...storedIds, ...watchedPosts])];
       const resolved = combinedIds
         .map(id => api.post(id))
         .filter(p => p && api.canSeePost(p));
       if (resolved.length) return resolved;
       return [...api.posts()]
         .filter(p => api.canSeePost(p) && ((p.likes || []).includes(me.id) || (p.saves || []).includes(me.id)))
         .slice(0, 24);
     };
     const trashIcon = `<svg viewBox="0 0 24 24" aria-hidden="true" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/></svg>`;
     const renderHistory = () => {
       const allItems = collectHistoryPosts();
       const needle = historyQuery.trim().toLowerCase();
       const visibleItems = needle
         ? allItems.filter(p => `${p.caption || ""} ${p.text || ""} ${api.user(p.author)?.name || ""}`.toLowerCase().includes(needle))
         : allItems;
       overlay.innerHTML = `
         <header class="ot-history-header">
           <button type="button" class="ot-history-icon-btn" id="ot-history-close" aria-label="Back">${epBackIcon}</button>
           <h2 class="ot-history-title">History</h2>
           <div class="ot-history-actions">
             <button type="button" class="ot-history-icon-btn" id="ot-history-search-toggle" aria-label="Search history">${epSearchIcon}</button>
             <button type="button" class="ot-history-icon-btn" id="ot-history-clear" aria-label="Clear history" title="Clear history">${trashIcon}</button>
           </div>
         </header>
         ${historySearchOpen ? `<div class="ot-history-search-row"><input type="search" class="ot-history-search-input" id="ot-history-search-input" placeholder="Search viewed posts…" value="${esc(historyQuery)}" autocomplete="off" /></div>` : ""}
         <div class="ot-history-scroll">
           ${visibleItems.length
             ? `<div class="ot-history-section-label">Today</div><div class="ot-ep-grid">${visibleItems.map(p => renderEditorialPostCard(p, api.user(p.author) || u)).join("")}</div>`
             : `<div class="ot-history-empty"><span class="ot-ep-empty-icon">${epEmptyFramesIcon}</span><b>${needle ? "No matching history" : "No viewed posts yet"}</b><p>${needle ? "Try a different search term." : "Posts you open across Oldtime will appear here for easy access."}</p></div>`}
         </div>
       `;
       void hydrateLocalMedia(overlay);
       overlay.querySelector("#ot-history-close").onclick = () => overlay.remove();
       overlay.querySelector("#ot-history-search-toggle").onclick = () => {
         historySearchOpen = !historySearchOpen;
         if (!historySearchOpen) historyQuery = "";
         renderHistory();
         if (historySearchOpen) requestAnimationFrame(() => overlay.querySelector("#ot-history-search-input")?.focus());
       };
       overlay.querySelector("#ot-history-clear").onclick = () => {
         clearViewHistory();
         toast("Viewing history cleared");
         renderHistory();
       };
       const histInput = overlay.querySelector("#ot-history-search-input");
       if (histInput) {
         histInput.oninput = () => {
           historyQuery = histInput.value;
           const pos = histInput.selectionStart;
           renderHistory();
           requestAnimationFrame(() => {
             const fresh = overlay.querySelector("#ot-history-search-input");
             if (fresh) {
               fresh.focus();
               if (pos != null) fresh.setSelectionRange(pos, pos);
             }
           });
         };
       }
       overlay.querySelectorAll("[data-open]").forEach(btn => {
         btn.onclick = () => {
           const postId = btn.dataset.open;
           overlay.remove();
           if (postId) openPostViewer(postId, "", { source: "explore", sourcePostIds: visibleItems.map(item => String(item.id)) });
         };
       });
       overlay.querySelectorAll("[data-pin-like]").forEach(btn => {
         btn.onclick = event => {
           event.stopPropagation();
           const postId = btn.dataset.pinLike;
           const wasLiked = btn.classList.contains("is-liked");
           btn.classList.toggle("is-liked", !wasLiked);
           btn.setAttribute("aria-pressed", String(!wasLiked));
           const countEl = btn.querySelector("span");
           const post = api.post(postId);
           const currentCount = Number.isSafeInteger(post?.likeCount) ? post.likeCount : (Array.isArray(post?.likes) ? post.likes.length : 0);
           const nextCount = Math.max(0, currentCount + (wasLiked ? -1 : 1));
           if (countEl) countEl.textContent = nextCount > 0 ? fmt(nextCount) : "";
           void like(postId, null, false);
         };
       });
     };
     document.body.appendChild(overlay);
     renderHistory();
   };
   const profileActionSheet = $("#profile-actions-sheet");
  const profileNotificationsSheet = $("#profile-notifications-sheet");
  let profileActionReturnFocus = null;
  const closeProfileActionSheet = () => {
    if (!profileActionSheet) return;
    profileActionSheet.classList.remove("on");
    profileActionSheet.setAttribute("aria-hidden", "true");
    $("#profile-actions-open")?.setAttribute("aria-expanded", "false");
    const focusTarget = profileActionReturnFocus?.isConnected ? profileActionReturnFocus : $("#profile-actions-open");
    focusTarget?.focus({ preventScroll: true });
    profileActionReturnFocus = null;
  };
  const closeProfileNotificationsSheet = () => {
    if (!profileNotificationsSheet) return;
    profileNotificationsSheet.classList.remove("on");
    profileNotificationsSheet.setAttribute("aria-hidden", "true");
    $("#profile-notifications-open")?.focus({ preventScroll: true });
  };
  const persistProfileAccountState = async patch => {
    if (api.authMode() === "cloud") {
      await api.updateCloudAccountState(patch);
      return;
    }
    mutate(db => {
      const current = db.users.find(user => user.id === me.id);
      if (current) Object.assign(current, structuredClone(patch));
    });
  };
  const setProfileNotifications = async enabled => {
    const current = api.me();
    const next = { ...(current.followNotificationProfiles || {}) };
    if (enabled) next[profileTargetAccountId] = Date.now();
    else delete next[profileTargetAccountId];
    await persistProfileAccountState({ followNotificationProfiles: next });
  };
  const openProfileSettings = () => {
    closeProfileActionSheet();
    settingsView = "home";
    navigateFromDrawer("settings");
  };
  const ownerSettingsButton = app.querySelector("#profile-settings-open");
  if (ownerSettingsButton) ownerSettingsButton.onclick = openProfileSettings;
  const profileFindFriendsBtn = app.querySelector("#profile-find-friends");
  if (profileFindFriendsBtn) profileFindFriendsBtn.onclick = () => {
    openFindFriendsScreen({
      api,
      me: api.me(),
      esc,
      mediaSource: profileMediaSource,
      dismissedSet: dismissedSuggestedAccounts,
      onFollow: id => follow(id, { rerender: false }),
      onProfile: id => navigateToProfile(id),
      onOpenPost: (postId, userId) => {
        const post = api.post(postId);
        if (post) {
          viewer = { id: postId, from: "profile", userId };
          render();
        } else if (userId) {
          navigateToProfile(userId);
        }
      },
      onScanProfile: username => openProfileUsername(username),
      shareExternally,
      toast,
      onClose: () => render(),
    });
  };
  app.querySelectorAll("#sharep, [data-profile-share]").forEach(profileShareButton => {
    profileShareButton.onclick = () => {
    closeProfileActionSheet();
    void shareProfile(u);
    };
  });
  $("#profile-actions-open") && ($("#profile-actions-open").onclick = () => {
    if (!profileActionSheet) return;
    if (profileActionSheet.classList.contains("on")) {
      closeProfileActionSheet();
      return;
    }
    profileActionReturnFocus = document.activeElement;
    profileActionSheet.setAttribute("aria-hidden", "false");
    profileActionSheet.classList.add("on");
    $("#profile-actions-open")?.setAttribute("aria-expanded", "true");
    profileActionSheet.querySelector('[role="menu"]')?.focus({ preventScroll: true });
  });
  if (profileActionSheet) {
    profileActionSheet.onclick = event => { if (event.target === profileActionSheet) closeProfileActionSheet(); };
    profileActionSheet.onkeydown = event => { if (event.key === "Escape") closeProfileActionSheet(); };
    $("#profile-actions-close")?.addEventListener("click", closeProfileActionSheet);
    $("#profile-actions-cancel")?.addEventListener("click", closeProfileActionSheet);
  }
  const restrictButton = $("#prestrict");
  if (restrictButton) restrictButton.onclick = async () => {
    closeProfileActionSheet();
    try {
      const current = api.me();
      const hiddenFrom = new Set(Array.isArray(current.storyHideFromUserIds) ? current.storyHideFromUserIds : []);
      const wasRestricted = hiddenFrom.has(profileTargetAccountId);
      if (wasRestricted) hiddenFrom.delete(profileTargetAccountId);
      else hiddenFrom.add(profileTargetAccountId);
      await persistProfileAccountState({ storyHideFromUserIds: [...hiddenFrom] });
      render();
      toast(wasRestricted
        ? `Your Stories are visible to @${u.username} again.`
        : `Your Stories are hidden from @${u.username}. They can still visit your profile.`);
    } catch (error) {
      toast(error.message || "Story visibility could not be updated.");
    }
  };
  const notificationsButton = $("#profile-notifications-open");
  if (notificationsButton) notificationsButton.onclick = async () => {
    if (!profileIsFollowing) {
      profileNotificationsSheet?.classList.add("on");
      profileNotificationsSheet?.setAttribute("aria-hidden", "false");
      profileNotificationsSheet?.querySelector('[role="dialog"]')?.focus({ preventScroll: true });
      return;
    }
    try {
      const enabled = !profileNotificationsEnabled;
      await setProfileNotifications(enabled);
      render();
      toast(enabled ? `Notifications on for @${u.username}.` : `Notifications off for @${u.username}.`);
    } catch (error) {
      toast(error.message || "Notification settings could not be updated.");
    }
  };
  if (profileNotificationsSheet) {
    profileNotificationsSheet.onclick = event => {
      if (event.target === profileNotificationsSheet || event.target.closest("#profile-notification-close")) closeProfileNotificationsSheet();
    };
    profileNotificationsSheet.onkeydown = event => {
      if (event.key === "Escape") closeProfileNotificationsSheet();
    };
  }
  const followForNotificationsButton = $("#profile-notification-follow");
  if (followForNotificationsButton && !requested) followForNotificationsButton.onclick = async () => {
    closeProfileNotificationsSheet();
    await follow(u.id, { rerender: false, quiet: true });
    const current = api.me();
    if (current.following.includes(u.id)) {
      try {
        await setProfileNotifications(true);
        render();
        toast(`Notifications on for @${u.username}.`);
      } catch (error) {
        toast(error.message || "Notification settings could not be updated.");
      }
      return;
    }
    const requestPending = api.db().requests.some(request => request.from === current.id && request.to === u.id);
    if (requestPending) {
      render();
      toast("Follow request sent. Notifications are available after approval.");
    }
  }
  void hydrateLocalMedia(app);
  bindPostDeleteActions();
  mountCreativeViewers(app, { onSource: (postId, commentId) => openPostViewer(postId, commentId, {
    source: "profile",
    sourcePostIds: grid.map(post => String(post.id)),
    sourceProfileId: u.id,
    sourceProfileMode: profileMode,
  }), muted: true });
  app.querySelector("[data-profile-story]")?.addEventListener("click", () => navigateToProfile(u.id));
  $("#playall") && ($("#playall").onclick = () => {
    closeProfileActionSheet();
    if (locked) return toast("This account is private");
    openProfilePostPlayback(u.id, posts);
  });
  $("#more") && ($("#more").onclick = () => {
    profileMoreCount = Math.min(grid.length, profileMoreCount + 8);
    render();
  });
  $("#profile-posts-more")?.addEventListener("click", async () => {
    const owner = api.cloudAccountId();
    const load = api.loadMoreCloudProfilePosts(u.id, u.username);
    render();
    try { await load; } catch (error) { toast(error.message || "More profile posts could not be loaded."); }
    if (api.cloudAccountId() === owner && profileId === u.id && ["posts","videos"].includes(profileMode)) render();
  });
  $("#profile-posts-retry")?.addEventListener("click", async () => {
    const owner = api.cloudAccountId();
    const load = api.refreshCloudProfileStats(u.id, u.username, { force: true });
    render();
    try { await load; } catch { /* Preserve confirmed content and show the retry state. */ }
    if (api.cloudAccountId() === owner && profileId === u.id) render();
  });
  $("#profile-reposts-retry")?.addEventListener("click", async () => {
    const owner = api.cloudAccountId();
    const load = api.refreshCloudProfileReposts(u.id, u.username);
    render();
    try { await load; } catch { /* The profile shows the retry state. */ }
    if (api.cloudAccountId() === owner && profileId === u.id && profileMode === "reposts") render();
  });
  $("#profile-reposts-more")?.addEventListener("click", async () => {
    const owner = api.cloudAccountId();
    const load = api.loadMoreCloudProfileReposts(u.id, u.username);
    render();
    try { await load; } catch (error) { toast(error.message || "More reposts could not be loaded."); }
    if (api.cloudAccountId() === owner && profileId === u.id && profileMode === "reposts") render();
  });
  $("#profile-archive-retry")?.addEventListener("click", async () => {
    const owner = api.cloudAccountId();
    const load = api.refreshCloudArchivedPosts({ force: true });
    render();
    try { await load; } catch { /* The archive shows the retry state. */ }
    if (api.cloudAccountId() === owner && profileId === u.id && profileMode === "archived") render();
  });
  $("#profile-archive-more")?.addEventListener("click", async () => {
    const owner = api.cloudAccountId();
    const load = api.loadMoreCloudArchivedPosts();
    render();
    try { await load; } catch (error) { toast(error.message || "More archived posts could not be loaded."); }
    if (api.cloudAccountId() === owner && profileId === u.id && profileMode === "archived") render();
  });
  $("#logout") && ($("#logout").onclick = () => { closeProfileActionSheet(); logoutAccount(); settingsView = "home"; tab = "updates"; chatId = null; profileId = null; profileReturnChatId = null; viewer = null; render(); });
  if (profileMode === "community" && app.querySelector(".profile-community-timeline")) {
    bindPosts();
    app.querySelectorAll(".profile-community-timeline [data-stories-post]").forEach(button => button.onclick = () => openPostViewer(button.dataset.storiesPost));
    $("#profile-community-retry")?.addEventListener("click", () => loadProfileCommunity(u.id));
    $("#profile-community-more")?.addEventListener("click", () => loadProfileCommunity(u.id, { append: true }));
  }
  app.querySelectorAll(".profile-section-tab[data-m]").forEach((button, index, buttons) => {
    const activateMode = mode => {
      profileMode = mode;
      profileMoreOwner = u.id;
      profileMoreMode = mode;
      profileMoreCount = 8;
      render();
      requestAnimationFrame(() => $(`#profile-tab-${mode}`)?.focus({ preventScroll: true }));
    };
    button.onclick = () => activateMode(button.dataset.m);
    button.onkeydown = event => {
      let nextIndex = index;
      if (event.key === "ArrowRight") nextIndex = (index + 1) % buttons.length;
      else if (event.key === "ArrowLeft") nextIndex = (index - 1 + buttons.length) % buttons.length;
      else if (event.key === "Home") nextIndex = 0;
      else if (event.key === "End") nextIndex = buttons.length - 1;
      else return;
      event.preventDefault();
      activateMode(buttons[nextIndex].dataset.m);
    };
  });
  $("#pfollow") && ($("#pfollow").onclick = () => follow(u.id));
  // Followers/Following counts open the server-backed list (server decides privacy; owner always allowed).
  app.querySelectorAll(".profile-stats [data-profile-list]").forEach(button => button.onclick = () => openProfileListSheet({
    sheet: $("#sheet"), kind: button.dataset.profileList, profile: u, isOwner: u.id === api.me()?.id,
    esc, mediaSource: profileMediaSource, toast,
    onProfile: id => navigateToProfile(id),
    // follow() re-renders the shell (which recreates #sheet); keep the open list sheet node in place.
    onFollow: async id => { const open = $("#sheet"); await follow(id); const fresh = $("#sheet"); if (open && fresh && fresh !== open && open.classList.contains("on")) fresh.replaceWith(open); },
    isFollowing: id => (api.me()?.following || []).includes(id),
    isRequested: id => api.db().requests.some(r => r.from === api.me()?.id && r.to === id),
    onClose: () => button.isConnected && button.focus(),
  }));
  $("#pmsg") && ($("#pmsg").onclick = async () => {
    profileReturnChatId = null;
    const request = ++chatRenderGeneration;
    try {
      const module = await loadChatModule();
      if (request !== chatRenderGeneration || tab !== "updates" || profileId !== u.id) return;
      chatId = module.ensureConvo([u.id]);
      tab = "chat";
      render();
    } catch (error) {
      toast(error.message || "Messages could not be opened.");
    }
  });
  $("#pfriend") && ($("#pfriend").onclick = () => { closeProfileActionSheet(); friend(u.id); });
  $("#pclosefriend") && ($("#pclosefriend").onclick = () => { closeProfileActionSheet(); toggleCloseFriend(u.id); });
  $("#pblock") && ($("#pblock").onclick = async () => {
    closeProfileActionSheet();
    if (api.authMode() === "cloud") {
      try {
        await api.refreshCloudBlocks();
        const selected = new Set(api.cloudBlocks());
        if (selected.has(u.id)) selected.delete(u.id);
        else selected.add(u.id);
        await api.replaceCloudBlocks([...selected]);
        render();
        toast(selected.has(u.id) ? "Account blocked" : "Account unblocked");
      } catch (error) { toast(error.message || "Block settings could not be updated."); }
      return;
    }
    mutate(db => {
      const i = db.blocks.findIndex(b => b.by === me.id && b.who === u.id);
      if (i >= 0) db.blocks.splice(i, 1);
      else db.blocks.push({ by: me.id, who: u.id });
    });
    render();
  });
  $("#prep") && ($("#prep").onclick = async () => {
    closeProfileActionSheet();
    try {
      const targetUserId = api.user(u.id)?.cloudAccountId || u.cloudAccountId || u.id;
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(targetUserId)) {
        throw new Error("This profile is not linked to an online account, so it cannot be reported.");
      }
      await api.submitCloudReport({
        kind: "profile",
        category: "Profile",
        targetUserId,
        reason: "Reported profile for review.",
      });
      toast("Report received by Oldtime. Review status is not available yet.");
    } catch (error) { toast(error.message || "Couldn’t submit this report."); }
  });
  $("#edit") && ($("#edit").onclick = openEditProfile);
  $("#edit-interests") && ($("#edit-interests").onclick = openEditProfile);
  app.querySelectorAll("[data-open]").forEach(b => b.onclick = () => openPostViewer(b.dataset.open, "", {
    source: "profile",
    sourcePostIds: grid.map(post => String(post.id)),
    sourceProfileId: u.id,
    sourceProfileMode: profileMode,
  }));
  app.querySelectorAll("[data-pin-like]").forEach(button => {
    button.onclick = event => {
      event.stopPropagation();
      const postId = button.dataset.pinLike;
      const wasLiked = button.classList.contains("is-liked");
      button.classList.toggle("is-liked", !wasLiked);
      button.setAttribute("aria-pressed", String(!wasLiked));
      const countEl = button.querySelector("span");
      const post = api.post(postId);
      const currentCount = Number.isSafeInteger(post?.likeCount) ? post.likeCount : (Array.isArray(post?.likes) ? post.likes.length : 0);
      const nextCount = Math.max(0, currentCount + (wasLiked ? -1 : 1));
      if (countEl) countEl.textContent = nextCount > 0 ? fmt(nextCount) : "";
      void like(postId, null, false);
    };
  });
  app.querySelectorAll("[data-pin-comment]").forEach(button => {
    button.onclick = event => {
      event.stopPropagation();
      comments(button.dataset.pinComment);
    };
  });
  app.querySelectorAll("[data-pin-share]").forEach(button => {
    button.onclick = event => {
      event.stopPropagation();
      sharePost(button.dataset.pinShare);
    };
  });
  observeProfileInfiniteScroll({ userId: u.id, mode: profileMode, gridLength: grid.length });
}
async function shareProfile(user) {
  const owner = api.cloudAccountId();
  const me = api.me();
  const avatarReference = user?.avatar || user?.avatarReference || (user?.id ? api.user(user.id)?.avatar : "")
    || (user?.id === me?.id ? me?.avatar : "");
  let avatar = avatarReference;
  if (isLocalMedia(avatarReference)) {
    try { avatar = await mediaUrl(avatarReference); } catch { avatar = ""; }
  }
  if (owner !== api.cloudAccountId()) return;
  const link = new URL("/", "https://www.heyoldtime.com");
  link.searchParams.set("user", user.username);
  closeProfileShare?.();
  closeProfileShare = openUnifiedQrStage({
    user: { ...user, avatar },
    url: link.href,
    shareExternally,
    toast,
    onScanProfile: username => openProfileUsername(username, owner),
  });
}
async function openProfileUsername(username, owner = api.cloudAccountId()) {
  if (!owner) throw new Error("Sign in to open this profile.");
  const normalized = String(username || "").trim().replace(/^@/, "");
  if (!/^[A-Za-z0-9_.]{1,30}$/.test(normalized)) throw new Error("This profile code is invalid.");
  const own = api.me();
  let person = own?.username?.toLowerCase() === normalized.toLowerCase() ? own : api.user(normalized);
  if (!person) {
    const matches = await api.searchCloudUsers(normalized);
    const exact = matches.find(profile => profile.username?.toLowerCase() === normalized.toLowerCase());
    if (exact) person = api.user(exact.localId || exact.id);
  }
  if (owner !== api.cloudAccountId()) throw new Error("Your account changed. Open the code again.");
  if (!person) throw new Error("This profile could not be found or is unavailable.");
  navigateToProfile(person.id);
}
function openEditProfile() {
  navigationStack.push(captureNavigationState());
  tab = "profile-edit";
  profileId = null;
  chatId = null;
  viewer = null;
  render();
}

function editProfilePage() {
  const me = api.me();
  const selectedInterests = new Set((Array.isArray(me.interests) ? me.interests : []).filter(id => typeof id === "string"));
  const showcaseStorageKey = `oldtime_profile_showcase_v1:${me.cloudAccountId || me.id || "me"}`;
  let initialShowcase = { left: "", right: "" };
  try {
    const rawSc = JSON.parse(localStorage.getItem(showcaseStorageKey) || "{}");
    if (rawSc && typeof rawSc === "object") {
      initialShowcase = {
        left: typeof rawSc.left === "string" ? rawSc.left : "",
        right: typeof rawSc.right === "string" ? rawSc.right : "",
      };
    }
  } catch {}
  let avatarObjectUrl = "", leftObjectUrl = "", rightObjectUrl = "";
  let pickedAvatarFile = null, pickedLeftFile = null, pickedRightFile = null;
  let clearedLeft = false, clearedRight = false;
  shell(`<section class="screen on edit-profile-screen ep-redesign">
    <header class="profile-editor-header ep-header">
      <button type="button" id="profile-editor-back" class="profile-editor-back ep-back" data-testid="button-profile-editor-back" aria-label="Back">${ic.back}</button>
      <b class="ep-title">Edit profile</b>
      <button type="button" id="profile-editor-preview" class="ep-preview-btn" aria-label="Preview profile">Preview</button>
    </header>
    <div class="edit-profile-scroll ep-scroll">
      <section class="profile-editor-avatar-section ep-avatar-hero ep-three-hero" aria-label="Profile pictures">
        <div class="ep-three-photos">
          <div class="ep-three-slot is-side is-left">
            <label class="ep-three-card" for="fan-left-file" aria-label="Choose left profile picture">
              <img id="profile-fan-left-preview" class="ep-three-img" ${initialShowcase.left ? profileMediaSource(initialShowcase.left) : "hidden"} alt="Left profile picture" />
              <span class="ep-three-placeholder" id="profile-fan-left-empty" ${initialShowcase.left ? "hidden" : ""}>${ic.camera}</span>
              <span class="ep-three-badge" aria-hidden="true">${ic.camera}</span>
            </label>
            <button type="button" class="ep-three-clear" id="fan-left-clear" aria-label="Remove left picture" ${initialShowcase.left ? "" : "hidden"}>×</button>
            <span class="ep-three-label">Left</span>
          </div>

          <div class="ep-three-slot is-main">
            <label class="ep-three-card" id="ep-dual-photo-btn" data-testid="button-profile-photo-upload" for="avatar-file" aria-label="Change main profile picture">
              <img id="profile-avatar-preview" class="profile-editor-avatar ep-three-img" ${avatarMediaSource(me.avatar)} alt="Main profile picture" />
              <span class="ep-three-badge is-accent" aria-hidden="true">${ic.camera}</span>
            </label>
            <span class="ep-three-label is-main">Main</span>
          </div>

          <div class="ep-three-slot is-side is-right">
            <label class="ep-three-card" for="fan-right-file" aria-label="Choose right profile picture">
              <img id="profile-fan-right-preview" class="ep-three-img" ${initialShowcase.right ? profileMediaSource(initialShowcase.right) : "hidden"} alt="Right profile picture" />
              <span class="ep-three-placeholder" id="profile-fan-right-empty" ${initialShowcase.right ? "hidden" : ""}>${ic.camera}</span>
              <span class="ep-three-badge" aria-hidden="true">${ic.camera}</span>
            </label>
            <button type="button" class="ep-three-clear" id="fan-right-clear" aria-label="Remove right picture" ${initialShowcase.right ? "" : "hidden"}>×</button>
            <span class="ep-three-label">Right</span>
          </div>
        </div>
        <p class="ep-three-hint">3 profile pictures</p>
        <input id="avatar-file" type="file" accept="image/*" data-testid="input-profile-photo" aria-label="Choose main profile picture" />
        <input id="fan-left-file" type="file" accept="image/*" aria-label="Choose left profile picture" />
        <input id="fan-right-file" type="file" accept="image/*" aria-label="Choose right profile picture" />
      </section>

      <div class="profile-editor-fields ep-card-stack">
        <section class="ep-card" aria-label="Profile identity">
          <label class="profile-editor-field ep-row">
            <span class="ep-label">Name</span>
            <input id="nm" class="ep-input" data-testid="input-profile-name" value="${esc(me.name)}" placeholder="Add your name" autocomplete="name" />
            <span class="ep-chevron" aria-hidden="true">${ic.chevronRight}</span>
          </label>
          <label class="profile-editor-field ep-row">
            <span class="ep-label">Username</span>
            <input id="un" class="ep-input" data-testid="input-profile-username" value="${esc(me.username)}" placeholder="username" autocomplete="username" autocapitalize="none" />
            <span class="ep-chevron" aria-hidden="true">${ic.chevronRight}</span>
          </label>
        </section>

        <section class="ep-card" aria-label="Bio">
          <div class="profile-editor-bio ep-row ep-row-bio">
            <label for="bio" class="ep-label">Bio</label>
            <textarea id="bio" class="ep-textarea" rows="2" data-testid="input-profile-bio" placeholder="Introduce yourself">${esc(me.bio || "")}</textarea>
            <button type="button" class="profile-editor-emoji ep-bio-emoji" id="bio-emoji" aria-label="Add emoji to bio">${ic.smile}</button>
            <span class="ep-chevron" aria-hidden="true">${ic.chevronRight}</span>
          </div>
        </section>

        <section class="ep-card" aria-label="Personal details">
          <label class="profile-editor-field ep-row">
            <span class="ep-label">Email</span>
            <span class="ep-email-cell">
              <input id="em" class="ep-input" data-testid="input-profile-email" type="email" value="${esc(me.email || "")}" placeholder="Add email" autocomplete="email" />
              ${emailManualActionAvailable() ? `<button type="button" class="profile-editor-email-verify ep-verify-link" data-ev-editor-open data-testid="button-editor-verify-email">Confirm</button>` : ""}
            </span>
            <span class="ep-chevron" aria-hidden="true">${ic.chevronRight}</span>
          </label>
          <label class="profile-editor-field ep-row">
            <span class="ep-label">Birthday</span>
            <input id="birthday" class="ep-input ep-date-input" data-testid="input-profile-birthday" type="date" value="${esc(me.birthday || "")}" />
            <span class="ep-chevron" aria-hidden="true">${ic.chevronRight}</span>
          </label>
          <label class="profile-editor-field ep-row">
            <span class="ep-label">City</span>
            <input id="city" class="ep-input" data-testid="input-profile-city" value="${esc(me.city || "")}" placeholder="Edit city" autocomplete="address-level2" />
            <span class="ep-chevron" aria-hidden="true">${ic.chevronRight}</span>
          </label>
        </section>
      </div>

      <section class="profile-editor-interests ep-card ep-interests-card" aria-label="Interests">
        <button type="button" class="ep-interests-trigger" id="ep-open-interests" data-testid="button-open-interests">
          <div class="ep-interests-head">
            <span class="ep-label">Interests</span>
            <span class="ep-interests-meta">
              <span class="ep-interests-count" id="ep-interests-count">${selectedInterests.size} / ${INTEREST_MAX_DEFAULT}</span>
              <span class="ep-chevron" aria-hidden="true">${ic.chevronRight}</span>
            </span>
          </div>
          <div class="ep-interests-preview" id="ep-interests-preview">
            ${selectedInterests.size
              ? `<div class="ep-interest-pill-list">${renderSelectedInterestPills(selectedInterests, { maxPreview: INTEREST_MAX_DEFAULT })}</div>`
              : `<p class="ep-interests-empty">Add what you&rsquo;re into — up to ${INTEREST_MAX_DEFAULT} interests</p>`}
          </div>
        </button>
      </section>
    </div>
    <footer class="profile-editor-footer ep-footer">
      <button type="button" class="profile-editor-save ep-save-btn" id="savep" data-testid="button-save-profile">Save changes</button>
    </footer>
  </section>`, "light");
  $("#bio-emoji").onclick = () => openEmojiPicker($("#bio"));
  // Explicit email confirmation from Edit profile: opens the send sheet only; editor fields are untouched.
  app.querySelector("[data-ev-editor-open]")?.addEventListener("click", event => { event.preventDefault(); event.stopPropagation(); void openEmailVerificationSheet({ sheet: $("#sheet"), toast, esc }); });
  const paintEditProfileInterests = () => {
    const countNode = $("#ep-interests-count");
    const previewNode = $("#ep-interests-preview");
    if (countNode) countNode.textContent = `${selectedInterests.size} / ${INTEREST_MAX_DEFAULT}`;
    if (previewNode) {
      previewNode.innerHTML = selectedInterests.size
        ? `<div class="ep-interest-pill-list">${renderSelectedInterestPills(selectedInterests, { maxPreview: INTEREST_MAX_DEFAULT })}</div>`
        : `<p class="ep-interests-empty">Add what you&rsquo;re into — up to ${INTEREST_MAX_DEFAULT} interests</p>`;
    }
  };
  $("#ep-open-interests").onclick = () => {
    openInterestPickerSheet({
      host: app.querySelector(".phone") || app,
      selected: selectedInterests,
      max: INTEREST_MAX_DEFAULT,
      title: "Interests",
      onSave: nextList => {
        selectedInterests.clear();
        for (const id of nextList.slice(0, INTEREST_MAX_DEFAULT)) selectedInterests.add(id);
        paintEditProfileInterests();
      },
    });
  };
  const avatarInput = $("#avatar-file");
  const fanLeftInput = $("#fan-left-file");
  const fanRightInput = $("#fan-right-file");
  const releasePreviews = () => {
    if (avatarObjectUrl) URL.revokeObjectURL(avatarObjectUrl);
    if (leftObjectUrl) URL.revokeObjectURL(leftObjectUrl);
    if (rightObjectUrl) URL.revokeObjectURL(rightObjectUrl);
    avatarObjectUrl = "";
    leftObjectUrl = "";
    rightObjectUrl = "";
  };

  avatarInput.onchange = async () => {
    const file = avatarInput.files?.[0];
    if (!file) return;
    try {
      const croppedFile = await openProfileImageCropper(file, "avatar");
      if (!croppedFile) return;
      pickedAvatarFile = croppedFile;
      if (avatarObjectUrl) URL.revokeObjectURL(avatarObjectUrl);
      avatarObjectUrl = URL.createObjectURL(croppedFile);
      const preview = $("#profile-avatar-preview");
      if (preview) {
        preview.removeAttribute("data-local-media");
        preview.src = avatarObjectUrl;
      }
    } catch (error) {
      toast(error.message);
    } finally {
      avatarInput.value = "";
    }
  };

  const bindSidePhotoSlot = ({ input, previewId, emptyId, clearId, onPick, onClear }) => {
    if (input) {
      input.onchange = async () => {
        const file = input.files?.[0];
        if (!file) return;
        try {
          const croppedFile = await openProfileImageCropper(file, "avatar");
          if (!croppedFile) return;
          const url = onPick(croppedFile);
          const img = $(previewId);
          const empty = $(emptyId);
          const clearBtn = $(clearId);
          if (img) {
            img.removeAttribute("data-local-media");
            img.src = url;
            img.hidden = false;
          }
          if (empty) empty.hidden = true;
          if (clearBtn) clearBtn.hidden = false;
        } catch (error) {
          toast(error.message);
        } finally {
          input.value = "";
        }
      };
    }
    const clearBtn = $(clearId);
    if (clearBtn) {
      clearBtn.onclick = event => {
        event.preventDefault();
        event.stopPropagation();
        onClear();
        const img = $(previewId);
        const empty = $(emptyId);
        if (img) {
          img.removeAttribute("data-local-media");
          img.removeAttribute("src");
          img.hidden = true;
        }
        if (empty) empty.hidden = false;
        clearBtn.hidden = true;
      };
    }
  };

  bindSidePhotoSlot({
    input: fanLeftInput,
    previewId: "#profile-fan-left-preview",
    emptyId: "#profile-fan-left-empty",
    clearId: "#fan-left-clear",
    onPick: file => {
      pickedLeftFile = file;
      clearedLeft = false;
      if (leftObjectUrl) URL.revokeObjectURL(leftObjectUrl);
      leftObjectUrl = URL.createObjectURL(file);
      return leftObjectUrl;
    },
    onClear: () => {
      pickedLeftFile = null;
      clearedLeft = true;
      if (leftObjectUrl) URL.revokeObjectURL(leftObjectUrl);
      leftObjectUrl = "";
    },
  });

  bindSidePhotoSlot({
    input: fanRightInput,
    previewId: "#profile-fan-right-preview",
    emptyId: "#profile-fan-right-empty",
    clearId: "#fan-right-clear",
    onPick: file => {
      pickedRightFile = file;
      clearedRight = false;
      if (rightObjectUrl) URL.revokeObjectURL(rightObjectUrl);
      rightObjectUrl = URL.createObjectURL(file);
      return rightObjectUrl;
    },
    onClear: () => {
      pickedRightFile = null;
      clearedRight = true;
      if (rightObjectUrl) URL.revokeObjectURL(rightObjectUrl);
      rightObjectUrl = "";
    },
  });

  const leaveEditor = () => {
    releasePreviews();
    if (!navigateBack()) {
      tab = "updates";
      profileId = me.id;
      render();
    }
  };
  $("#profile-editor-back").onclick = leaveEditor;
  const previewBtn = $("#profile-editor-preview");
  if (previewBtn) previewBtn.onclick = () => {
    releasePreviews();
    tab = "updates";
    profileId = me.id;
    render();
  };
  const profileSaveButtons = [$("#savep")];
  const profileSaveLabels = profileSaveButtons.map(button => button.textContent);
  let savingProfile = false;
  const saveProfile = async () => {
    if (savingProfile) return;
    const username = $("#un").value.trim().toLowerCase();
    if (!/^[a-z0-9_]{3,24}$/.test(username)) return toast("Bad username");
    if (api.db().users.some(u => u.username === username && u.id !== me.id)) return toast("Username taken");
    const email = $("#em").value.trim().toLowerCase();
    const emailError = profileEmailValidationMessage(email, me.email, value => api.emailInUse(value, me.id));
    if (emailError) return toast(emailError);
    const file = pickedAvatarFile;
    const changes = { name: $("#nm").value.trim() || username, username, email, bio: $("#bio").value.trim(), city: $("#city").value.trim(), birthday: $("#birthday").value, interests: [...selectedInterests] };
    let emailChangeNeedsVerification = false;
    let profileWasSaved = false;
    try {
      savingProfile = true;
      profileSaveButtons.forEach(button => {
        button.disabled = true;
        button.textContent = "Saving…";
      });
      if (file && !file.type.startsWith("image/")) return toast("Choose an image");
      if (pickedLeftFile && !pickedLeftFile.type.startsWith("image/")) return toast("Choose an image");
      if (pickedRightFile && !pickedRightFile.type.startsWith("image/")) return toast("Choose an image");
      const nextLeft = pickedLeftFile ? await putLocalMedia(pickedLeftFile) : clearedLeft ? "" : initialShowcase.left;
      const nextRight = pickedRightFile ? await putLocalMedia(pickedRightFile) : clearedRight ? "" : initialShowcase.right;
      try {
        localStorage.setItem(showcaseStorageKey, JSON.stringify({ left: nextLeft || "", right: nextRight || "" }));
      } catch {}
      const avatar = file ? await putLocalMedia(file) : api.me()?.avatar || me.avatar;
      if (api.cloudAccountId()) {
        const profile = {
          bio: changes.bio,
          city: changes.city,
          birthday: changes.birthday,
          interests: changes.interests,
          avatar,
          cover: null,
          profileVisibility: {
            city: me.profileVisibility?.city !== false,
            interests: me.profileVisibility?.interests !== false,
          },
          ...(file ? { avatarPreset: null } : {}),
        };
        const savedProfile = await api.updateCloudAccountProfile({
          username: changes.username,
          displayName: changes.name,
          email: changes.email,
          profile,
        });
        profileWasSaved = true;
        emailChangeNeedsVerification = savedProfile.emailChangeNeedsVerification === true;
        if (emailChangeNeedsVerification) {
          await api.requestCloudEmailChange(changes.email);
        }
      } else {
        mutate(db => {
          const target = db.users.find(u => u.id === me.id);
          if (!target) return;
          target.name = changes.name;
          target.username = changes.username;
          target.email = changes.email;
          target.bio = changes.bio;
          target.city = changes.city;
          target.birthday = changes.birthday;
          target.interests = changes.interests;
          target.avatar = avatar;
          target.cover = "";
        });
        profileWasSaved = true;
      }
    } catch (e) {
      toast(profileWasSaved
        ? `Profile saved, but email verification could not be sent: ${e.message}`
        : e.message);
      return;
    }
    finally {
      savingProfile = false;
      profileSaveButtons.forEach((button, index) => {
        button.disabled = false;
        button.textContent = profileSaveLabels[index];
      });
    }
    releasePreviews();
    if (!navigateBack()) {
      tab = "updates";
      profileId = me.id;
    }
    render();
    toast(emailChangeNeedsVerification
      ? `Verification link sent to ${changes.email}. Your current email stays active until you confirm.`
      : "Profile updated");
  };
  profileSaveButtons.forEach(button => { button.onclick = saveProfile; });
}

function editProfileNote() {
  const syncCloudProfileNote = async profileNote => {
    if (api.authMode() !== "cloud") return;
    const current = await api.loadCloudAccountState();
    const account = api.me();
    const displayName = account?.displayName || account?.name;
    if (!current?.profile || !account?.username || !displayName || !account?.email) return;
    await api.updateCloudAccountProfile({
      username: account.username,
      displayName,
      email: account.email,
      profile:{...current.profile,profileNote},
    });
    if (api.me()?.profileNote!==profileNote) {
      throw new Error("The server did not confirm your note update.");
    }
  };
  openAvatarNoteComposer({
    api,
    mutate,
    app,
    esc,
    mediaSource: avatarMediaSource,
    openPlacePicker,
    onSyncCloudNote: syncCloudProfileNote,
    toast,
    onSaved: () => render(),
  });
}
// Full-screen media browsing uses the browser's vertical scroll and snap behavior.
function bindExploreViewerSwipe(id, source = "explore") {
  bindExploreViewerSwipe.offKey?.();
  bindExploreViewerSwipe.offKey = null;
  const screen = app.querySelector(".post-viewer-screen");
  const feed = screen?.querySelector(".post-viewer-feed");
  if (!screen || !feed) return;
  const mediaViewer = screen.classList.contains("post-viewer-media");
  let activeId = id;
  const places = source === "places";
  const scopedMediaSource = ["explore", "search", "home-following", "home-foryou", "home-community", "profile"].includes(source);
  if (places) screen.classList.add("post-viewer-place-swipe");
  else if (scopedMediaSource) screen.classList.add("post-viewer-explore");
  // Places: browse placeFeed.posts plus a viewer-only queue of extra ids (global feed untouched).
  const placeKey = placeFeed.key;
  if (places && bindExploreViewerSwipe.placeQueue?.key !== placeKey) {
    bindExploreViewerSwipe.placeQueue = { key: placeKey, ids: [], nextOffset: null, hasMore: null, loading: null };
  }
  const queue = bindExploreViewerSwipe.placeQueue;
  const placeIds = () => [...new Set([...placeFeed.posts.map(post => post.id), ...(queue?.ids || [])])];
  const placeNeighbor = (offset, fromId = id) => { const ids = placeIds(); const i = ids.indexOf(fromId); return i < 0 ? null : ids[i + offset] || null; };
  const fetchMorePlacePosts = async (fromId = activeId) => {
    const hasMore = queue.hasMore ?? placeFeed.hasMore;
    if (!hasMore || !selectedPlace?.id) return null;
    queue.loading ||= (async () => {
      const query = new URLSearchParams({ offset: String(queue.nextOffset ?? placeFeed.nextOffset ?? 0), limit: "18",
        sort: placeProfileTab === "recent" ? "recent" : "top", placeId: selectedPlace.id, label: selectedPlace.label || "" });
      const result = await requestCloudApi(`/api/places/feed?${query}`);
      const cached = api.cacheCloudExplorePosts(Array.isArray(result?.posts) ? result.posts : []);
      const known = new Set(placeIds());
      queue.ids.push(...cached.map(post => post.id).filter(postId => !known.has(postId)));
      queue.hasMore = result?.hasMore === true;
      queue.nextOffset = Number.isSafeInteger(result?.nextOffset) ? result.nextOffset : (queue.nextOffset ?? placeFeed.nextOffset ?? 0) + cached.length;
    })().finally(() => { queue.loading = null; });
    await queue.loading;
    return placeNeighbor(1, fromId);
  };
  let settleTimer = 0;
  let loading = false;
  let loadObserver = null;
  const pendingMarkup = () => `<div class="post-viewer-next-pending" data-viewer-next-pending role="status">Loading more posts…</div>`;
  const loadPending = async sentinel => {
    if (!sentinel?.isConnected || loading || !screen.isConnected || viewerSource !== source) return;
    loading = true;
    screen.setAttribute("aria-busy", "true");
    try {
      const cursorId = sentinel.previousElementSibling?.matches?.(".clip[data-id]")
        ? sentinel.previousElementSibling.dataset.id
        : activeId;
      const targetId = places ? await fetchMorePlacePosts(cursorId)
        : source === "home-following" || source === "home-foryou" || source === "home-community" ? await loadMoreHomeViewerPosts(cursorId)
          : source === "profile" ? await loadMoreProfileViewerPosts(cursorId)
            : await exploreEco.ensureNext(cursorId);
      if (!sentinel.isConnected || !screen.isConnected || viewerSource !== source) return;
      if (!targetId) {
        sentinel.textContent = "You’re all caught up.";
        sentinel.classList.add("is-ended");
        sentinel.removeAttribute("data-viewer-next-pending");
        return;
      }
      const existing = [...feed.querySelectorAll(":scope > .clip[data-id]")].some(card => card.dataset.id === targetId);
      if (existing) {
        sentinel.remove();
        return;
      }
      let post = api.post(targetId);
      if (!post) {
        try {
          await api.loadCloudPost(targetId);
          post = api.post(targetId);
        }
        catch { post = null; }
      }
      if (!post || !api.canSeePost(post) || !sentinel.isConnected) {
        sentinel.removeAttribute("data-viewer-next-pending");
        sentinel.innerHTML = `<button type="button" data-viewer-next-retry>Couldn't load the next post. Try again.</button>`;
        sentinel.querySelector("[data-viewer-next-retry]")?.addEventListener("click", () => void loadPending(sentinel), { once: true });
        return;
      }
      sentinel.outerHTML = postCard(post, "detail", { mediaViewer }) + pendingMarkup();
      const addedCard = viewerCards().find(card => card.dataset.id === targetId);
      bindPosts({ observe: false });
      addedCard?.querySelectorAll("video").forEach(video => feedObserver?.observe(video));
      const nextSentinel = feed.querySelector(":scope > [data-viewer-next-pending]:last-child");
      if (nextSentinel && loadObserver) loadObserver.observe(nextSentinel);
      feed.querySelectorAll(".clip[data-id] video").forEach(video => {
        if (video.closest(".clip")?.dataset.id !== activeId) video.pause();
      });
    } catch (error) {
      if (sentinel.isConnected) {
        sentinel.removeAttribute("data-viewer-next-pending");
        sentinel.innerHTML = `<button type="button" data-viewer-next-retry>${esc(error?.message || "Couldn't load more posts. Try again.")}</button>`;
        sentinel.querySelector("[data-viewer-next-retry]")?.addEventListener("click", () => void loadPending(sentinel), { once: true });
      }
    } finally {
      loading = false;
      screen.removeAttribute("aria-busy");
    }
  };
  const viewerCards = () => [...feed.querySelectorAll(":scope > .clip[data-id]")];
  const appendSearchNext = () => {
    if (source !== "search") return;
    const cards = viewerCards();
    const activeIndex = cards.findIndex(card => card.dataset.id === activeId);
    if (activeIndex < cards.length - 2 || !cards.length) return;
    const lastId = cards[cards.length - 1].dataset.id;
    const nextId = viewerAdjacentPostIds(lastId, source).nextId;
    if (!nextId || cards.some(card => card.dataset.id === nextId)) return;
    const post = api.post(nextId);
    if (!post || !api.canSeePost(post)) return;
    feed.insertAdjacentHTML("beforeend", postCard(post, "detail", { mediaViewer }));
    const addedCard = viewerCards().find(card => card.dataset.id === nextId);
    bindPosts({ observe: false });
    addedCard?.querySelectorAll("video").forEach(video => feedObserver?.observe(video));
  };
  const appendMoreSentinel = () => {
    if (source === "search" || feed.querySelector(":scope > [data-viewer-next-pending]")) return;
    const cards = viewerCards();
    const activeIndex = cards.findIndex(card => card.dataset.id === activeId);
    if (!cards.length || activeIndex < cards.length - 2) return;
    const lastId = cards[cards.length - 1].dataset.id;
    const hasMore = places
      ? (queue?.hasMore ?? placeFeed.hasMore) === true
      : viewerAdjacentPostIds(lastId, source).hasMore;
    if (!hasMore) return;
    feed.insertAdjacentHTML("beforeend", pendingMarkup());
    const sentinel = feed.querySelector(":scope > [data-viewer-next-pending]:last-child");
    if (sentinel && loadObserver) loadObserver.observe(sentinel);
  };
  const appendAhead = () => {
    appendSearchNext();
    appendMoreSentinel();
    if (screen.classList.contains("post-viewer-media")) {
      feed.querySelectorAll(":scope > .clip.post-detail").forEach(ensurePostViewerInfo);
    }
  };
  const onScroll = () => {
    clearTimeout(settleTimer);
    settleTimer = window.setTimeout(() => {
      if (!screen.isConnected || document.querySelector(".sheet.on")) return;
      const feedRect = feed.getBoundingClientRect();
      const center = feedRect.top + feed.clientHeight / 2;
      const cards = [...feed.querySelectorAll(":scope > .clip[data-id]")];
      let active = null;
      let distance = Infinity;
      for (const card of cards) {
        const rect = card.getBoundingClientRect();
        const nextDistance = Math.abs(rect.top + rect.height / 2 - center);
        if (nextDistance < distance) { active = card; distance = nextDistance; }
      }
      const activePost = active && api.post(active.dataset.id);
      if (active && activePost && distance < feed.clientHeight * .3 && active.dataset.id !== activeId &&
          api.canSeePost(activePost)) {
        activeId = active.dataset.id;
        viewer = activeId;
        feed.querySelectorAll("video").forEach(video => {
          if (video.closest(".clip")?.dataset.id !== activeId) video.pause();
        });
        const contextMarkup = `<section class="${[...screen.classList].filter(name => name !== "motion-screen-enter").join(" ")}">`;
        screen.dataset.scrollContext = screenScrollContext(contextMarkup);
        if (screen.classList.contains("post-viewer-media")) bindMediaViewerComments(activeId);
        appendAhead();
      }
      const sentinel = feed.querySelector("[data-viewer-next-pending]");
      if (sentinel) {
        const rect = sentinel.getBoundingClientRect();
        if (rect.top < feedRect.bottom + feed.clientHeight * .5) void loadPending(sentinel);
      }
    }, 120);
  };
  feed.addEventListener("scroll", onScroll, { passive: true });
  feed.addEventListener("keydown", event => {
    if (event.key === "ArrowDown" || event.key === "PageDown") feed.scrollBy({ top: feed.clientHeight, behavior: "smooth" });
    else if (event.key === "ArrowUp" || event.key === "PageUp") feed.scrollBy({ top: -feed.clientHeight, behavior: "smooth" });
  });
  if ("IntersectionObserver" in window) {
    loadObserver = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) void loadPending(entry.target);
    }, { root: feed, rootMargin: "50% 0px" });
    feed.querySelectorAll("[data-viewer-next-pending]").forEach(sentinel => loadObserver.observe(sentinel));
  }
  feed.querySelectorAll(".clip[data-id] video").forEach(video => {
    if (video.closest(".clip")?.dataset.id !== activeId) video.pause();
  });
  appendAhead();
  bindExploreViewerSwipe.offKey = () => {
    clearTimeout(settleTimer);
    loadObserver?.disconnect();
    feed.removeEventListener("scroll", onScroll);
    if (bindExploreViewerSwipe.offKey) bindExploreViewerSwipe.offKey = null;
  };
}
function ensurePostViewerInfo(clip) {
  if (!clip) return null;
  const info = clip.querySelector(":scope > .post-viewer-media-info") || document.createElement("div");
  info.classList.add("post-viewer-media-info");
  const meta = info.querySelector(":scope > .meta") || clip.querySelector(":scope > .meta");
  const soundbar = info.querySelector(":scope > .soundbar") || clip.querySelector(":scope > .soundbar");
  const hasVideo = Boolean(clip.querySelector(":scope > video, :scope > .post-carousel video"));
  if (meta && meta.parentElement !== info) info.append(meta);
  if (soundbar && hasVideo && soundbar.parentElement !== info) info.append(soundbar);
  else if (soundbar && !hasVideo) soundbar.remove();
  if (!info.isConnected) clip.append(info);
  return info;
}
function bindMediaViewerComments(id) {
  bindMediaViewerComments.cleanup?.();
  bindMediaViewerComments.cleanup = null;
  const clip = [...app.querySelectorAll(".post-viewer-media .clip.post-detail")].find(item => item.dataset.id === id);
  const form = $("#post-viewer-composer");
  if (!clip) return;
  // Same-media soft backdrop so the contained foreground never sits on empty bands.
  const still = clip.querySelector(":scope > .fullimg, :scope > .post-carousel .fullimg");
  const backdropSrc = still?.currentSrc || still?.getAttribute("src") || clip.querySelector(":scope > video")?.getAttribute("poster") || "";
  if (backdropSrc && !isLocalMedia(backdropSrc) && !clip.querySelector(":scope > .post-viewer-media-backdrop")) {
    const backdrop = document.createElement("img");
    backdrop.className = "post-viewer-media-backdrop";
    backdrop.alt = ""; backdrop.setAttribute("aria-hidden", "true");
    backdrop.src = backdropSrc;
    clip.prepend(backdrop);
  }
  const info = ensurePostViewerInfo(clip);
  const current = () => clip.isConnected && viewer === id;
  const submitComment = async event => {
    event.preventDefault();
    const input = $("#post-viewer-composer-input");
    const send = form?.querySelector("button[type=submit]");
    if (!input || !send) return;
    const body = input.value.trim();
    if (!body) return input.focus();
    if (!api.cloudPost(id)) return comments(id);
    send.disabled = true;
    try {
      await api.createCloudPostComment(id, { body, parentId: null });
      if (!current()) return;
      input.value = "";
    } catch (error) { toast(error.message || "Couldn’t add your comment online."); }
    finally { send.disabled = false; }
  };
  const cleanup = () => {
    if (form?.onsubmit === submitComment) form.onsubmit = null;
    if (bindMediaViewerComments.cleanup === cleanup) bindMediaViewerComments.cleanup = null;
  };
  if (form) form.onsubmit = submitComment;
  bindMediaViewerComments.cleanup = cleanup;
}
// Followers/Following list visibility (server authoritative, saved immediately; counts always remain visible).
let listVisibilitySetting = { owner: "", status: "idle", value: { ...DEFAULT_LIST_VISIBILITY }, error: "" };
function listVisibilitySettingsMarkup() {
  const owner = api.cloudAccountId() || "";
  if (listVisibilitySetting.owner !== owner) listVisibilitySetting = { owner, status: "idle", value: { ...DEFAULT_LIST_VISIBILITY }, error: "" };
  const { status, value, error } = listVisibilitySetting;
  const disabled = status !== "ready" ? " disabled" : "";
  const row = (kind, label) => {
    const isOn = Boolean(value[kind]);
    const stateText = status === "ready" ? (isOn ? "Visible to others" : "Hidden from others") : "Loading…";
    return `<button type="button" class="listbtn settings-sub-toggle" data-list-visibility="${kind}" data-testid="button-toggle-${kind}-list" aria-pressed="${isOn}"${disabled}>
      <span class="settings-entry-icon">${ic.users}</span>
      <span class="settings-entry-copy"><b>${label}</b><small>${stateText}</small></span>
      <span class="settings-switch-track ${isOn ? "is-on" : ""}" aria-hidden="true"><span class="settings-switch-thumb"></span></span>
    </button>`;
  };
  return `<div class="profile-visibility-settings list-visibility-settings" data-list-visibility-status="${status}">
    <b>Who can see your lists</b>
    ${row("followers", "Followers list")}
    ${row("following", "Following list")}
    <p class="sub settings-visibility-note">${status === "error" ? `${esc(error)} <button type="button" data-list-visibility-retry>Try again</button>` : "Counts always show. You can always see both lists on your own profile."}</p>
  </div>`;
}
function bindListVisibilitySettings() {
  const owner = api.cloudAccountId() || "";
  if (!owner || api.authMode() !== "cloud") return;
  const redraw = () => {
    const block = app.querySelector(".list-visibility-settings");
    if (!block || api.cloudAccountId() !== owner || settingsView !== "privacy") return;
    block.outerHTML = listVisibilitySettingsMarkup();
    bindListVisibilitySettings();
  };
  const load = () => {
    listVisibilitySetting = { ...listVisibilitySetting, owner, status: "loading", error: "" };
    fetchListVisibility().then(value => {
      if (listVisibilitySetting.owner !== owner) return;
      listVisibilitySetting = { owner, status: "ready", value, error: "" };
    }).catch(failure => {
      if (listVisibilitySetting.owner !== owner) return;
      listVisibilitySetting = { ...listVisibilitySetting, status: "error", error: failure?.message || "List visibility could not be loaded." };
    }).finally(redraw);
  };
  if (listVisibilitySetting.owner === owner && listVisibilitySetting.status === "idle") { load(); redraw(); return; }
  app.querySelector("[data-list-visibility-retry]")?.addEventListener("click", () => { load(); redraw(); });
  app.querySelectorAll("[data-list-visibility]").forEach(button => button.onclick = async () => {
    if (listVisibilitySetting.status !== "ready") return;
    const kind = button.dataset.listVisibility;
    const next = { ...listVisibilitySetting.value, [kind]: !listVisibilitySetting.value[kind] };
    listVisibilitySetting = { ...listVisibilitySetting, status: "saving" };
    redraw();
    try {
      const saved = await saveListVisibility(next);
      if (listVisibilitySetting.owner !== owner) return;
      listVisibilitySetting = { owner, status: "ready", value: saved, error: "" };
      toast(`${kind === "followers" ? "Followers" : "Following"} list ${saved[kind] ? "visible to others" : "hidden from others"}`);
    } catch (failure) {
      if (listVisibilitySetting.owner !== owner) return;
      listVisibilitySetting = { ...listVisibilitySetting, status: "ready" };
      toast(failure?.message || "List visibility could not be saved.");
    }
    redraw();
  });
}
function viewerAdjacentPostIds(id, source) {
  if (source === "explore") {
    return {
      previousId: exploreEco.previousBefore(id),
      nextId: exploreEco.preloadNext(id),
      hasMore: true,
    };
  }
  if (source === "places") {
    const sourceIds = viewerSourceCollection.ids;
    if (sourceIds.length) {
      const index = sourceIds.indexOf(String(id));
      return {
        previousId: index > 0 ? sourceIds[index - 1] : null,
        nextId: index >= 0 ? sourceIds[index + 1] || null : null,
        hasMore: false,
      };
    }
    const queue = bindExploreViewerSwipe.placeQueue?.key === placeFeed.key
      ? bindExploreViewerSwipe.placeQueue : null;
    const ids = [...new Set([...placeFeed.posts.map(post => post.id), ...(queue?.ids || [])])];
    const index = ids.indexOf(id);
    return {
      previousId: index > 0 ? ids[index - 1] : null,
      nextId: index >= 0 ? ids[index + 1] || null : null,
      hasMore: (queue?.hasMore ?? placeFeed.hasMore) === true,
    };
  }
  if (source === "home-community") {
    const ids = viewerSourceCollection.ids;
    const index = ids.indexOf(String(id));
    const communityView = viewerSourceCollection.communityView === "following" ? "following" : "for-you";
    const surface = communityView === "following" ? "community-following" : "community";
    const status = api.cloudCommunityFeedStatus();
    return {
      previousId: index > 0 ? ids[index - 1] : null,
      nextId: index >= 0 ? ids[index + 1] || null : null,
      hasMore: (index >= 0 && index < ids.length - 1) ||
        (api.authMode() === "cloud" && status.surface === surface && status.hasMore === true),
    };
  }
  if (source === "community-selection") {
    const ids = viewerSourceCollection.ids;
    const index = ids.indexOf(String(id));
    return {
      previousId: index > 0 ? ids[index - 1] : null,
      nextId: index >= 0 ? ids[index + 1] || null : null,
      hasMore: false,
    };
  }
  if (source === "home-following" || source === "home-foryou" || source === "profile") {
    const ids = viewerSourceCollection.ids;
    const index = ids.indexOf(String(id));
    if (source === "home-following" || source === "home-foryou") {
      const surface = source === "home-following" ? "following" : "main";
      const status = api.cloudFeedStatus();
      return {
        previousId: index > 0 ? ids[index - 1] : null,
        nextId: index >= 0 ? ids[index + 1] || null : null,
        hasMore: (index >= 0 && index < ids.length - 1) ||
          (api.authMode() === "cloud" && status.surface === surface && status.hasMore === true),
      };
    }
    const repostStatus = viewerSourceCollection.profileMode === "reposts"
      ? api.cloudProfileRepostsStatus(viewerSourceCollection.profileId)
      : null;
    const profilePostStatus = ["posts","videos"].includes(viewerSourceCollection.profileMode)
      ? api.cloudProfilePostsStatus(viewerSourceCollection.profileId)
      : null;
    const archiveStatus = viewerSourceCollection.profileMode === "archived" && viewerSourceCollection.profileId === api.me()?.id
      ? api.cloudArchivedPostsStatus()
      : null;
    return {
      previousId: index > 0 ? ids[index - 1] : null,
      nextId: index >= 0 ? ids[index + 1] || null : null,
      hasMore: (index >= 0 && index < ids.length - 1) ||
        profilePostStatus?.hasMore === true || repostStatus?.hasMore === true || archiveStatus?.hasMore === true,
    };
  }
  if (source === "search") {
    const suppliedIds = viewerSourceCollection.ids;
    if (suppliedIds.length) {
      const index = suppliedIds.indexOf(String(id));
      return {
        previousId: index > 0 ? suppliedIds[index - 1] : null,
        nextId: index >= 0 ? suppliedIds[index + 1] || null : null,
        hasMore: false,
      };
    }
    const query = searchQ.trim().toLowerCase().replace(/^[@#]/, "");
    const ids = api.posts().filter(post => {
      if (!["photo", "video", "carousel"].includes(post.kind) ||
          isCommunitySurfaceMediaPost(post) || !api.canSeePost(post)) return false;
      if (!query) return true;
      const author = api.user(post.author);
      const text = [post.caption, ...(post.tags || []), author?.username, author?.name]
        .filter(Boolean).join(" ").toLowerCase();
      return text.includes(query);
    }).map(post => post.id);
    if (!ids.includes(id)) ids.push(id);
    const index = ids.indexOf(id);
    return {
      previousId: index > 0 ? ids[index - 1] : null,
      nextId: index >= 0 ? ids[index + 1] || null : null,
      hasMore: false,
    };
  }
  return { previousId: null, nextId: null, hasMore: false };
}
async function loadMoreHomeViewerPosts(fromId) {
  const ids = viewerSourceCollection.ids;
  const currentIndex = ids.indexOf(String(fromId));
  if (currentIndex >= 0 && ids[currentIndex + 1]) return ids[currentIndex + 1];
  const view = viewerSourceCollection.homeView || (viewerSource === "home-following" ? "following" : "explore");
  const topic = viewerSourceCollection.homeTopic || "all";
  if (view === "community") {
    const communityView = viewerSourceCollection.communityView === "following" ? "following" : "for-you";
    const surface = communityView === "following" ? "community-following" : "community";
    if (api.authMode() === "cloud") {
      let status = api.cloudCommunityFeedStatus();
      if (status.loading) return null;
      if (!status.loaded || status.surface !== surface) await api.refreshCloudCommunityFeed(communityView === "following");
      else if (status.hasMore) await api.loadMoreCloudCommunityFeed();
      else return null;
    }
    const communityPosts = api.authMode() === "cloud"
      ? api.ranked(surface)
      : communityView === "following"
        ? followingPosts(api.ranked("foryou").filter(isCommunitySurfacePost), api.me())
        : api.ranked("foryou").filter(isCommunitySurfacePost);
    const seen = new Set(ids);
    const added = communityPosts
      .filter(post => api.canSeePost(post) && (profilePostMedia(post).length > 0 || post.creativeProject))
      .map(post => String(post.id))
      .filter(postId => !seen.has(postId));
    ids.push(...added);
    const index = ids.indexOf(String(fromId));
    return (index >= 0 ? ids[index + 1] : "") || added[0] || null;
  }
  const surface = view === "following" ? "following" : "main";
  if (api.authMode() === "cloud") {
    const status = api.cloudFeedStatus();
    if (status.loading) return null;
    if (!status.loaded || status.surface !== surface) await api.refreshCloudFeed(surface);
    else if (status.hasMore) await api.loadMoreCloudFeed();
    else return null;
  }
  const seen = new Set(ids);
  const added = homePosts(view, topic).map(post => String(post.id)).filter(postId => !seen.has(postId));
  ids.push(...added);
  const index = ids.indexOf(String(fromId));
  return (index >= 0 ? ids[index + 1] : "") || added[0] || null;
}
async function loadMoreProfileViewerPosts(fromId) {
  const currentIndex = viewerSourceCollection.ids.indexOf(String(fromId));
  if (currentIndex >= 0 && viewerSourceCollection.ids[currentIndex + 1]) return viewerSourceCollection.ids[currentIndex + 1];
  const profileUserId = viewerSourceCollection.profileId;
  const mode = viewerSourceCollection.profileMode;
  const user = profileUserId && api.user(profileUserId);
  if (!user) return null;
  if (["posts","videos"].includes(mode) && api.authMode() === "cloud" && user.username) {
    const loads = [];
    const postStatus = api.cloudProfilePostsStatus(profileUserId);
    if (postStatus.hasMore && !postStatus.loading) {
      loads.push(api.loadMoreCloudProfilePosts(profileUserId, user.username));
    }
    if (mode === "posts") {
      const repostStatus = api.cloudProfileRepostsStatus(profileUserId);
      if (repostStatus.hasMore && !repostStatus.loading) {
        loads.push(api.loadMoreCloudProfileReposts(profileUserId, user.username));
      }
    }
    if (loads.length) await Promise.all(loads);
    const ownPosts = api.profilePosts(profileUserId);
    const sourcePosts = mode === "videos"
      ? ownPosts.filter(post => post.kind === "video" && profilePostMedia(post).length)
      : [...new Map([...ownPosts, ...api.cloudProfileReposts(profileUserId)].map(post => [post.id, post])).values()]
        .sort((a, b) => Number(b.created || b.time || b.createdAt || 0) - Number(a.created || a.time || a.createdAt || 0));
    const seen = new Set(viewerSourceCollection.ids);
    const added = sourcePosts.filter(isProfileSurfacePost).map(post => String(post.id)).filter(postId => !seen.has(postId));
    viewerSourceCollection.ids.push(...added);
  } else if (mode === "reposts" && api.authMode() === "cloud" && user.username) {
    const status = api.cloudProfileRepostsStatus(profileUserId);
    if (status.loading) return null;
    if (!status.hasMore) return null;
    await api.loadMoreCloudProfileReposts(profileUserId, user.username);
    const seen = new Set(viewerSourceCollection.ids);
    const added = api.cloudProfileReposts(profileUserId).filter(isProfileSurfacePost).map(post => String(post.id))
      .filter(postId => !seen.has(postId));
    viewerSourceCollection.ids.push(...added);
  } else if (mode === "archived" && profileUserId === api.me()?.id && api.authMode() === "cloud") {
    const status = api.cloudArchivedPostsStatus();
    if (status.loading) return null;
    if (!status.hasMore) return null;
    await api.loadMoreCloudArchivedPosts();
    const seen = new Set(viewerSourceCollection.ids);
    const added = api.cloudArchivedPosts().map(post => String(post.id)).filter(postId => !seen.has(postId));
    viewerSourceCollection.ids.push(...added);
  }
  const index = viewerSourceCollection.ids.indexOf(String(fromId));
  return index >= 0 ? viewerSourceCollection.ids[index + 1] || null : null;
}
function postViewer(id) {
  const p = api.post(id);
  if (!p || !api.canSeePost(p)) { viewer = null; viewerSource = ""; render(); toast("Post unavailable"); return; }
  const author = api.user(p.author) || { id: p.author, username: "member", name: "Oldtime member", avatar: "" };
  const me = api.me();
  const following = (me?.following || []).includes(author.id);
  const requested = (api.db().requests || []).some(request => request.from === me?.id && request.to === author.id);
  const fromPlaces = viewerSource === "places";
   const exploreViewer = ["explore", "search", "home-following", "home-foryou", "home-community", "community-selection", "profile"].includes(viewerSource);
  const homeFeedViewer = ["home-following", "home-foryou"].includes(viewerSource);
  const hasViewerMedia = Boolean(profilePostMedia(p).length || p.creativeProject);
  const communityPostContext = viewerSource === "home-community" || isCommunitySurfaceMediaPost(p) || tab === "communities" || (tab === "updates" && profileMode === "community");
   const mediaViewer = hasViewerMedia && !fromPlaces;
  const adjacent = viewerAdjacentPostIds(id, viewerSource);
  const previousPost = adjacent.previousId && adjacent.previousId !== id ? api.post(adjacent.previousId) : null;
  const nextPost = adjacent.nextId && adjacent.nextId !== id ? api.post(adjacent.nextId) : null;
  const viewerCards = [previousPost, p, nextPost].filter((post, index, posts) =>
    post && api.canSeePost(post) && posts.findIndex(candidate => candidate?.id === post.id) === index);
  const initialFeedIndex = Math.max(0, viewerCards.findIndex(post => post.id === id));
  const feedTail = !nextPost && adjacent.hasMore
    ? `<div class="post-viewer-next-pending" data-viewer-next-pending role="status">Loading more posts…</div>`
    : "";
    shell(`<section class="screen on post-viewer-screen${homeFeedViewer ? " home-feed-viewer" : ""}${fromPlaces ? " post-viewer-place" : ""}${mediaViewer ? " post-viewer-media" : ""}${hasViewerMedia ? " post-viewer-has-media" : ""}${communityPostContext ? " post-viewer-community" : ""}${exploreViewer ? " post-viewer-explore" : ""}${viewerSource === "profile" ? " post-viewer-profile" : ""}">
     <header class="post-viewer-topbar">
        <button type="button" class="post-viewer-back${homeFeedViewer ? " home-viewer-back" : ""}" id="post-viewer-back" aria-label="Back">${homeFeedViewer ? ic.chevronRight : ic.back}</button>
        ${homeFeedViewer
           ? `<button type="button" class="post-viewer-search home-viewer-search" data-home-viewer-search aria-label="Search">${ic.search}</button>`
          : mediaViewer
        ? ""
         : fromPlaces
           ? `<span class="post-viewer-place-title">Post</span>`
           : `<button type="button" class="post-viewer-avatar" id="post-viewer-avatar" aria-label="Open @${esc(author.username)}'s Story or profile"><img ${avatarMediaSource(author.avatar)} alt="" /></button>
           <button type="button" class="post-viewer-identity" id="post-viewer-profile"><b>${esc(author.name || author.username)}</b><small>@${esc(author.username)}</small></button>
            ${author.id !== me?.id && !following ? `<button type="button" class="post-viewer-follow" id="post-viewer-follow" aria-pressed="false">${requested ? "Requested" : "Follow"}</button>` : ""}`}
    </header>
    <div class="post-viewer-feed" data-initial-index="${initialFeedIndex}" tabindex="0" aria-label="Scrollable posts">
      ${viewerCards.map(post => postCard(post, "detail", { mediaViewer })).join("")}${feedTail}
    </div>
      ${mediaViewer
        ? ""
        : fromPlaces
       ? communityPostContext
         ? `<footer class="post-viewer-place-footer"><button type="button" id="post-viewer-place-profile">View Profile</button></footer>`
         : ""
      : `<footer class="post-viewer-footer">
          <button type="button" class="post-viewer-comment-launch" id="post-viewer-comment" aria-label="Add a comment">
            <img src="${esc(api.me()?.avatar || "")}" alt="" /><span>Add a comment…</span>
          </button>
          <button type="button" class="post-viewer-footer-send" id="post-viewer-comment-send" aria-label="Open comments">${ic.send}</button>
        </footer>`}
  </section>`, mediaViewer || (fromPlaces && hasViewerMedia) ? "dark" : "light", { hideNav: true });
  const viewerFeed = app.querySelector(".post-viewer-feed");
  if (viewerFeed && initialFeedIndex) {
    requestAnimationFrame(() => {
      if (viewerFeed.isConnected) viewerFeed.scrollTop = initialFeedIndex * viewerFeed.clientHeight;
    });
  }
  app.querySelectorAll("[data-home-viewer-target]").forEach(button => {
    button.onclick = () => void switchHomeViewerFeed(button.dataset.homeViewerTarget || "");
  });
  app.querySelectorAll("[data-home-viewer-search]").forEach(button => {
    button.onclick = () => navigateMainSection("search");
  });
  $("#post-viewer-back").onclick = () => {
    if (fromPlaces) {
      const stackedPlaceState = [...navigationStack].reverse()
        .find(state => state?.tab === "updates" && state.homeView === "nearby" && state.selectedPlace);
      const placeState = placesViewerReturnState || stackedPlaceState || (selectedPlace
        ? { ...captureNavigationState(), tab: "updates", homeView: "nearby", profileId: null, viewer: null, viewerSource: "", selectedPlace: { ...selectedPlace } }
        : null);
      if (placeState) {
        let returnStackDepth = placesViewerReturnStackDepth;
        if (!Number.isInteger(returnStackDepth) && stackedPlaceState) {
          returnStackDepth = navigationStack.lastIndexOf(stackedPlaceState);
        }
        placesViewerReturnState = null;
        placesViewerReturnStackDepth = null;
        if (Number.isInteger(returnStackDepth)) navigationStack.length = Math.min(navigationStack.length, returnStackDepth);
        notificationsOrigin = null;
        notificationsReturnStack = [];
        const searchPlacesReturn = placeState.tab === "search" && placeState.searchSection === "places";
        restoreNavigationState({
          ...placeState,
          tab: searchPlacesReturn ? "search" : "updates",
          ...(searchPlacesReturn ? {} : { homeView: "nearby", homeTopic: "all" }),
          profileId: null,
          viewer: null,
          viewerSource: "",
          settingsView: "home",
          ...(searchPlacesReturn ? {} : { selectedPlace: placeState.selectedPlace || (selectedPlace ? { ...selectedPlace } : null) }),
        });
        render();
        return;
      }
    }
    if (backFromNotificationDetail()) return;
    if (navigateBack()) return;
    viewer = null;
    render();
  };
  $("#post-viewer-avatar")?.addEventListener("click", () => openPersonAvatar(author.id));
  $("#post-viewer-profile")?.addEventListener("click", () => navigateToProfile(author.id));
  $("#post-viewer-place-profile")?.addEventListener("click", () => navigateToProfile(author.id));
  $("#post-viewer-follow")?.addEventListener("click", () => void follow(author.id));
  const openComments = () => comments(id);
  $("#post-viewer-comment")?.addEventListener("click", openComments);
  $("#post-viewer-comment-send")?.addEventListener("click", openComments);
  bindPosts();
  if (mediaViewer) {
    app.querySelectorAll(".post-viewer-media .clip.post-detail").forEach(ensurePostViewerInfo);
    bindMediaViewerComments(id);
  }
  else bindMediaViewerComments.cleanup?.();
  unbindSearchPlayback?.();
  unbindSearchPlayback = null;
  if (viewerSource === "search" && viewerSearchQuery && api.authMode() === "cloud" && viewerFeed && searchPlayback.start(viewerSearchQuery, api.cloudAccountId() || "")) {
    unbindSearchPlayback = searchPlayback.bind(viewerFeed, video => {
      const clipId = video.closest(".clip[data-id]")?.dataset.id;
      const clipPost = clipId && clipId === viewer && viewerSource === "search" ? api.post(clipId) : null;
      return clipPost && (clipPost.kind === "video" || postHasVideo(clipPost)) ? clipId : "";
    });
  } else searchPlayback.stop();
  if (["explore", "search", "home-following", "home-foryou", "home-community", "profile"].includes(viewerSource)) bindExploreViewerSwipe(id, viewerSource);
  else if (fromPlaces) bindExploreViewerSwipe(id, "places");
  else { bindExploreViewerSwipe.offKey?.(); }
  if (fromPlaces) app.querySelectorAll(".post-viewer-place [data-place-explore]").forEach(chip => chip.onclick = event => {
    event.stopPropagation();
    if (selectedPlace?.id && chip.dataset.placeId === selectedPlace.id) {
      if (navigateBack()) return;
      viewer = null; viewerSource = ""; render(); return;
    }
    selectPlace({ id: chip.dataset.placeId, label: chip.dataset.placeExplore, source: chip.dataset.placeSource,
      category: chip.dataset.placeCategory, address: chip.dataset.placeAddress, lat: chip.dataset.placeLat, lon: chip.dataset.placeLon });
  });
  if (pendingSharedComment && params.get("post") === id) {
    const commentId = pendingSharedComment;
    pendingSharedComment = "";
    comments(id, commentId);
  }
}
function collectPaceFriends() {
  const currentUser = api.me();
  if (!currentUser) return [];
  const db = api.db() || {};
  const convos = Array.isArray(db.convos) ? db.convos : [];
  const friendSet = new Set(Array.isArray(currentUser.friends) ? currentUser.friends : []);
  const followingSet = new Set(Array.isArray(currentUser.following) ? currentUser.following : []);
  const followerSet = new Set(Array.isArray(currentUser.followers) ? currentUser.followers : []);
  const dmByUserId = new Map();
  const byId = new Map();

  const registerPerson = (person, priorityBoost = 0, fallbackTag = "") => {
    if (!person) return;
    const id = String(person.id || person.accountId || "").trim();
    if (!id || id === currentUser.id || id === currentUser.cloudAccountId) return;
    if (api.blocked(currentUser.id, id)) return;
    const prev = byId.get(id);
    const isMutual = friendSet.has(id) || (person.cloudAccountId && friendSet.has(person.cloudAccountId));
    const isFollowing = followingSet.has(id) || (person.cloudAccountId && followingSet.has(person.cloudAccountId));
    const isFollower = followerSet.has(id) || (person.cloudAccountId && followerSet.has(person.cloudAccountId));
    const relationLabel = isMutual
      ? "Friend"
      : isFollowing
        ? "Following"
        : isFollower
          ? "Follower"
          : fallbackTag || (person.city || "On Oldtime");
    const rank = (isMutual ? 40 : 0) + (isFollowing ? 25 : 0) + (isFollower ? 15 : 0) + priorityBoost;
    const convoId = dmByUserId.get(id) || (person.cloudAccountId ? dmByUserId.get(person.cloudAccountId) : "") || prev?.convoId || "";
    const merged = {
      ...(prev || {}),
      ...person,
      id,
      name: person.name || person.displayName || prev?.name || person.username || "Friend",
      username: person.username || prev?.username || "",
      avatar: person.avatar || person.avatarUrl || prev?.avatar || "",
      city: person.city || prev?.city || "",
      convoId,
      relationLabel: prev && prev._rank > rank ? prev.relationLabel : relationLabel,
      _rank: Math.max(prev?._rank || 0, rank + (convoId ? 20 : 0)),
    };
    byId.set(id, merged);
  };

  for (const c of convos) {
    if (!c || c.group || c.legacyArchive || !Array.isArray(c.members) || c.members.length !== 2) continue;
    if (!c.members.includes(currentUser.id)) continue;
    const otherId = c.members.find(mid => mid && mid !== currentUser.id);
    if (!otherId) continue;
    dmByUserId.set(otherId, c.id);
    const otherUser = api.user(otherId);
    if (otherUser) registerPerson(otherUser, 22, "Direct Chat");
  }

  for (const uid of [...friendSet, ...followingSet, ...followerSet]) {
    const u = api.user(uid);
    if (u) registerPerson(u, 12);
  }

  for (const u of (db.users || [])) {
    registerPerson(u, 0);
  }

  for (const p of (communityDiscovery?.people || [])) {
    registerPerson(p, 2, "Suggested");
  }

  return [...byId.values()]
    .sort((a, b) => (b._rank - a._rank) || String(a.name).localeCompare(String(b.name)))
    .map(({ _rank, ...rest }) => rest);
}

function launchOldTimePace({
  onShareToChat = null,
  chatTargetLabel = "",
  initialTab = "map",
  sport = "run",
  autoStartWithSession = null,
  scheduleFriendId = "",
} = {}) {
  const currentUser = api.me();
  const friends = collectPaceFriends();
  const refreshFriends = async () => {
    try {
      await Promise.allSettled([
        api.refreshCloudRelationships?.(),
        api.refreshCloudChats?.(),
      ]);
    } catch {}
    return collectPaceFriends();
  };
  return openOldTimePace({
    userId: currentUser?.id || "guest",
    displayName: currentUser?.name || currentUser?.username || "",
    username: currentUser?.username || "",
    avatarUrl: currentUser?.avatar || "",
    defaultCity: currentUser?.city || "Miami, Florida",
    friends,
    refreshFriends,
    toast,
    onShareToChat,
    chatTargetLabel,
    initialTab,
    sport,
    autoStartWithSession,
    scheduleFriendId,
    onShareToFriend: async ({ friend, caption, file, blob, dataUrl, mediaType = "photo" }) => {
      const chatMod = await loadChatModule();
      const uploadFile = file || blob;
      const isVideo = mediaType === "video" || String(uploadFile?.type || "").startsWith("video/");
      const cid = await chatMod.sendDirectMediaMessage(friend.id, {
        kind: isVideo ? "video" : "photo",
        file,
        blob,
        dataUrl,
        caption,
        fileName: file?.name || (isVideo ? "new-heights-flyover.webm" : "new-heights-card.png"),
      });
      const label = friend.name || friend.username || "friend";
      tab = "chat";
      chatId = cid;
      render();
      toast(isVideo ? `3D Flyover video sent to ${label}` : `Activity card sent to ${label}`);
    },
    onShareToStory: async ({ caption, file, blob, dataUrl, mediaType = "photo" }) => {
      const uploadTarget = file || blob;
      const isVideo = mediaType === "video" || String(uploadTarget?.type || "").startsWith("video/");
      if (api.authMode() === "cloud") {
        await api.createCloudStory({
          text: caption,
          visibility: "public",
          mediaBlob: uploadTarget || undefined,
          mediaDataUrl: isVideo ? "" : (dataUrl || ""),
        });
      } else {
        const storedMedia = uploadTarget ? await putLocalMedia(uploadTarget) : dataUrl;
        mutate(db => {
          db.stories.unshift({
            id: "s" + Date.now(),
            author: api.me().id,
            kind: isVideo ? "video" : "photo",
            media: storedMedia,
            text: caption,
            visibility: "public",
            created: Date.now(),
            color: "#090d14",
          });
        });
      }
      profileId = null;
      tab = "updates";
      render();
      toast(isVideo ? "3D Flyover video shared to your Story" : "Activity card shared to your Story");
    },
    onShareToUpdates: async ({ activity, caption, file, blob, dataUrl, mediaType = "photo" }) => {
      const uploadTarget = file || blob;
      const isVideo = mediaType === "video" || String(uploadTarget?.type || "").startsWith("video/");
      if (api.authMode() === "cloud") {
        const reference = uploadTarget ? await putLocalMedia(uploadTarget) : "";
        const uploadedId = String(reference || "").replace(/^oldtime-media:/, "");
        if (/^[0-9a-f-]{36}$/i.test(uploadedId)) {
          await api.createCloudPost(caption, { destination: "community", mediaIds: [uploadedId] });
        } else {
          await api.createCloudPost(caption);
        }
      } else {
        const storedMedia = uploadTarget ? await putLocalMedia(uploadTarget) : dataUrl;
        mutate(db => {
          db.posts.unshift({
            id: "p" + Date.now(),
            author: api.me().id,
            kind: isVideo ? "video" : "photo",
            caption,
            tags: ["#NewHeights"],
            media: storedMedia ? [storedMedia] : [],
            sound: "Original audio",
            location: activity?.location_name || "",
            visibility: "public",
            trim: 0,
            likes: [],
            comments: [],
            saves: [],
            created: Date.now(),
            views: 0,
            shares: 0,
            color: "linear-gradient(160deg,#090d14,#111a28)",
          });
        });
      }
      viewer = null;
      profileId = null;
      tab = "updates";
      render();
      toast(isVideo ? "3D Flyover video shared to Updates" : "Activity card shared to Updates");
    },
  });
}
function chats() {
  const request = chatRenderGeneration;
  const open = module => {
    if (request !== chatRenderGeneration || tab !== "chat" || chatId) return;
    const context = {
      shell, toast, esc, ago, app, $: (q) => $(q), render,
      setChat: (id) => { chatId = id; render(); },
      openProfile: id => navigateToProfile(id, { fromChat: true }),
      openStory: (authorId, storyId) => openStory(authorId, storyId),
      createStory: ({ source } = {}) => openUniversalCreation({
        destination: "story", startCamera: source !== "gallery" && source !== "text", mediaPicker: source === "gallery", startText: source === "text",
      }),
      editProfileNote,
      openPace: launchOldTimePace
    };
    module.openChatList(context);
  };
  if (loadedChatModule) return open(loadedChatModule);
  return loadChatModule().then(open).catch(error => {
    if (request === chatRenderGeneration && tab === "chat" && !chatId) {
      toast(error.message || "Messages could not be opened.");
    }
  });
}
function thread(id) {
  const request = chatRenderGeneration;
  const open = module => {
    if (request !== chatRenderGeneration || tab !== "chat" || chatId !== id) return;
    module.openThread(id, {
      shell, toast, esc, ago, app, $: (q) => $(q), render,
      setChat: (nextId) => { chatId = nextId; render(); },
      openProfile: uid => navigateToProfile(uid, { fromChat: true }),
      openSharedPost: openPostViewer,
      openPace: launchOldTimePace
    });
  };
  if (loadedChatModule) return open(loadedChatModule);
  return loadChatModule().then(open).catch(error => {
    if (request === chatRenderGeneration && tab === "chat" && chatId === id) {
      toast(error.message || "Messages could not be opened.");
    }
  });
}

function isCloseFriendsStory(story) {
  const visibility = String(story?.visibility || story?.audience || "").toLowerCase().replace(/_/g, "-");
  return story?.closeFriends === true || visibility === "close-friends";
}

async function loadCommunityDiscovery(ownerId, { force = false } = {}) {
  if (!ownerId || api.authMode() !== "cloud") return;
  if (communityDiscovery.ownerId !== ownerId) {
    communityDiscovery = {
      ownerId, loading: false, videos: [], people: [], posts: [], topics: [], emergingTopics: [], trends: [],
      videosError: "", peopleError: "", recommendationsError: "", trendsError: "", fetchedAt: 0,
    };
  }
  if (communityDiscovery.loading || (!force && Date.now() - communityDiscovery.fetchedAt < COMMUNITY_DISCOVERY_CACHE_MS)) return;
  const requestId = ++communityDiscoveryRequestId;
  communityDiscovery = {
    ...communityDiscovery, loading: true, videosError: "", peopleError: "",
    recommendationsError: "", trendsError: "",
  };
  try {
    const result = await api.loadCloudCommunityDiscovery();
    if (requestId !== communityDiscoveryRequestId || api.cloudAccountId() !== ownerId) return;
    communityDiscovery = {
      ownerId,
      loading: false,
      videos: result.videos,
      people: result.people,
      posts: result.posts,
      topics: result.topics,
      emergingTopics: result.emergingTopics,
      trends: result.trends,
      videosError: result.videosError,
      peopleError: result.peopleError,
      recommendationsError: result.recommendationsError,
      trendsError: result.trendsError,
      fetchedAt: Date.now(),
    };
  } catch (error) {
    if (requestId !== communityDiscoveryRequestId || api.cloudAccountId() !== ownerId) return;
    communityDiscovery = {
      ...communityDiscovery,
      loading: false,
      videosError: error?.message || "Trending videos could not be loaded.",
      peopleError: error?.message || "People suggestions could not be loaded.",
      recommendationsError: error?.message || "Personalized posts could not be loaded.",
      trendsError: error?.message || "Interest trends could not be loaded.",
      fetchedAt: Date.now(),
    };
  }
  if (tab === "communities" && api.cloudAccountId() === ownerId) render();
}

function communities() {
  const currentMember = api.me() || {};
  shell(`<section class="screen on community-screen" aria-label="Community">
    <div id="community-hub-root" style="min-height:100%;width:100%;"></div>
  </section>`, "light");
  const hubRoot = $("#community-hub-root");
  mountCommunityHub(hubRoot, {
    currentUser: {
      id: currentMember.cloudAccountId || currentMember.id || "me",
      username: currentMember.username || "member",
      displayName: currentMember.displayName || currentMember.name || currentMember.username || "Member",
      avatar: currentMember.avatar || "",
    },
    initialView: communityView === "sports" ? "sports" : "timeline",
    onOpenProfile: id => {
      if (id) navigateToProfile(id);
    },
    onToast: message => toast(message),
  });
  return;
  const communityAccount = api.cloudAccountId() || "";
  if (api.authMode() === "cloud") {
    if (!communityFeedsModule) {
      shell(`<section class="screen on community-screen">
        <header class="community-header"><h1>Community</h1><div class="community-header-actions">
          <button type="button" class="community-new-post compose-trigger" id="community-note-open" aria-label="New post">${icon("compose")}</button>
        </div></header>
        <div class="cf-feed-header"><nav class="cf-feed-tabs" aria-label="Community feeds">
          <button type="button" disabled>Following</button><button type="button" aria-current="page" disabled>Discover</button>
          <button type="button" disabled>Popular</button><button type="button" disabled>Mutuals / Friends</button>
        </nav><button type="button" class="cf-controls" aria-label="Feed controls loading" disabled>${icon("feedPreferences")}</button></div>
        <p class="community-feed-status" role="status">${communityFeedsLoadError ? esc(communityFeedsLoadError) : "Opening Community…"}${communityFeedsLoadError ? '<button type="button" id="community-module-retry">Try again</button>' : ""}</p></section>`, "light");
      $("#community-search-open")?.addEventListener("click", openCommunitySearch);
      $("#community-note-open")?.addEventListener("click", openCommunityNoteComposer);
      const load = () => {
        if (communityFeedsLoading) return;
        communityFeedsLoading = import("./community-feeds.js").then(module => {
          communityFeedsModule = module; communityFeedsLoadError = "";
          if (tab === "communities" && !isComposing()) render();
        }).catch(error => {
          communityFeedsLoadError = error?.message || "Community couldn’t open.";
          if (tab === "communities" && !isComposing()) render();
        }).finally(() => { communityFeedsLoading = null; });
      };
      if (!communityFeedsLoadError) load();
      $("#community-module-retry")?.addEventListener("click", load);
      return;
    }
    return communityFeedsModule.renderCommunityFeeds({
      api, requestCloudApi, app, shell, esc, icon, toast, renderPost: communityPostCard, bindPosts: () => { bindPosts(); bindCommunityMediaOpen(); },
      onProfile: navigateToProfile, onFollow: follow,
      refresh: render, isActive: () => tab === "communities", onCompose: openCommunityNoteComposer,
      onSearch: () => {
        navigationStack.push(captureNavigationState());tab = "search";searchSection = "search";discoveryTopic = "";render();
        requestAnimationFrame(() => $("#q")?.focus({preventScroll:true}));
      },
    });
  }
  const me = api.me();
  const communityOwnerId = api.cloudAccountId() || me.id;
  if (api.authMode() === "cloud") {
    if (communityDiscovery.ownerId !== communityOwnerId) {
      communityDiscoveryRequestId += 1;
      communityDiscovery = {
        ownerId: communityOwnerId, loading: false, videos: [], people: [], posts: [], topics: [], emergingTopics: [], trends: [],
        videosError: "", peopleError: "", recommendationsError: "", trendsError: "", fetchedAt: 0,
      };
    }
    if (communityView === "for-you" &&
      (!communityDiscovery.fetchedAt || Date.now() - communityDiscovery.fetchedAt >= COMMUNITY_DISCOVERY_CACHE_MS)) {
      void loadCommunityDiscovery(communityOwnerId);
    }
  } else if (communityDiscovery.ownerId !== communityOwnerId) {
    communityDiscoveryRequestId += 1;
    communityDiscovery = {
      ownerId: communityOwnerId, loading: false, videos: [], people: [], posts: [], topics: [], emergingTopics: [], trends: [],
      videosError: "", peopleError: "", recommendationsError: "", trendsError: "", fetchedAt: 0,
    };
  }
  const desiredCommunitySurface = communityView === "following" ? "community-following" : "community";
  if (communityTopicOwner !== communityOwnerId) {
    communityTopicOwner = communityOwnerId;
    communityTopic = "";
  }
  const initialCloudStatus = api.cloudCommunityFeedStatus();
  const startingCloudLoad = api.authMode() === "cloud" &&
    (!initialCloudStatus.loaded || initialCloudStatus.surface !== desiredCommunitySurface) &&
    !initialCloudStatus.loading &&
    (!initialCloudStatus.error || initialCloudStatus.surface !== desiredCommunitySurface);
  if (startingCloudLoad) {
    void api.refreshCloudCommunityFeed(communityView === "following").then(() => {
      if (tab === "communities") render();
    }).catch(() => {
      if (tab === "communities") render();
    });
  }
  const cloudStatus = api.cloudCommunityFeedStatus();
  const followed = new Set(me.following || []);
  const rankedPosts = api.authMode() === "cloud"
    ? api.ranked(desiredCommunitySurface)
    : api.ranked("foryou").filter(isCommunitySurfacePost);
  const communitySourcePosts = api.authMode() === "cloud"
    ? rankedPosts
    : communityView === "following"
      ? followingPosts(rankedPosts, me)
      : rankedPosts;
  const communityPosts = communitySourcePosts;
  const myInterests = new Set(Array.isArray(me.interests) ? me.interests : []);
  const canMatchMyInterests = me.profileVisibility?.interests !== false;
  const canMatchMyCity = me.profileVisibility?.city !== false;
  const suggestedPeople = api.authMode() === "cloud"
    ? communityDiscovery.people.map(suggestion => {
      const profile = suggestion.profile || suggestion.person || suggestion;
      const person = {
        id: profile.id,
        username: profile.username,
        name: profile.displayName || profile.name || profile.username,
        avatar: profile.avatar || profile.avatarReference || automaticAvatar(profile.id || profile.username || "oldtime"),
        city: profile.city || "",
      };
      return {
        person,
        sharedInterests: Array.isArray(suggestion.sharedInterests) ? suggestion.sharedInterests : [],
        sameCity: suggestion.sameCity === true,
        reason: suggestion.reason || "",
      };
    }).filter(match => match.person.id && match.person.id !== me.id && !followed.has(match.person.id)).slice(0, 8)
    : api.db().users
      .filter(person => person.id !== me.id && api.canSee(person.id))
      .map(person => {
        const personInterests = new Set(Array.isArray(person.interests) ? person.interests : []);
        const sharedInterests = canMatchMyInterests && person.profileVisibility?.interests !== false
          ? [...myInterests].filter(id => personInterests.has(id))
          : [];
        const sameCity = canMatchMyCity
          && person.profileVisibility?.city !== false
          && cityMatchKey(me.city)
          && cityMatchKey(me.city) === cityMatchKey(person.city);
        return { person, sharedInterests, sameCity, reason: "" };
      })
      .sort((a, b) => Number(followed.has(a.person.id)) - Number(followed.has(b.person.id)) || b.sharedInterests.length - a.sharedInterests.length || Number(b.sameCity) - Number(a.sameCity) || (a.person.name || a.person.username).localeCompare(b.person.name || b.person.username))
      .slice(0, 12);
  const visibleSuggestedPeople = suggestedPeople.filter(({ person }) => person?.id && !dismissedSuggestedAccounts.has(String(person.id)));
  const suggestedPeopleCards = visibleSuggestedPeople.map(({ person, sharedInterests, sameCity, reason }) => {
    const isFollowed = followed.has(person.id);
    const isPending = api.db().requests.some(req => req.from === me.id && req.to === person.id);
    const rawFollowers = Number(person.followerCount ?? (Array.isArray(person.followers) ? person.followers.length : NaN));
    const followerText = Number.isFinite(rawFollowers) && rawFollowers > 0
      ? `${fmt(rawFollowers)} followers`
      : reason === "mutual-followers"
        ? "Followed by friends"
        : sameCity && person.city
          ? `In ${person.city}`
          : sharedInterests.length
            ? `${sharedInterests.length} shared ${sharedInterests.length === 1 ? "interest" : "interests"}`
            : "Suggested for you";
    const handleLabel = person.username || person.name || "member";
    const ctaLabel = isFollowed ? "Following" : isPending ? "Requested" : "Follow";
    return `<article class="people-match-card sa-card" data-testid="card-person-match-${esc(person.id)}">
      <button type="button" class="sa-card-dismiss" data-vibe-dismiss="${esc(person.id)}" aria-label="Dismiss ${esc(handleLabel)}">${ic.close}</button>
      <button type="button" class="sa-card-profile" data-vibe-profile="${esc(person.id)}" data-testid="button-view-match-${esc(person.id)}">
        <span class="sa-card-avatar">
          <span class="sa-card-initial" aria-hidden="true">${esc(String(handleLabel).trim().slice(0, 1).toUpperCase() || "O")}</span>
          <img ${avatarMediaSource(person.avatar)} alt="" loading="lazy" decoding="async" />
        </span>
        <b class="sa-card-name">${esc(handleLabel)}</b>
        <small class="sa-card-followers">${esc(followerText)}</small>
      </button>
      <button type="button" class="people-match-follow sa-card-cta${isFollowed || isPending ? " is-following" : ""}" data-vibe-follow="${esc(person.id)}" data-testid="button-follow-match-${esc(person.id)}" aria-pressed="${isFollowed}">${ctaLabel}</button>
    </article>`;
  }).join("");
  const trendingVideoCards = communityDiscovery.videos.map(post => {
    const authorId = typeof post.author === "string" ? post.author : post.author?.id || post.authorId;
    const author = (typeof post.author === "object" && post.author) || api.user(authorId) || {};
    const videoIndex = Array.isArray(post.mediaTypes)
      ? post.mediaTypes.findIndex(contentType => String(contentType).startsWith("video/"))
      : post.kind === "video" ? 0 : -1;
    if (videoIndex < 0 || !post.media?.[videoIndex] || !authorId) return "";
    const posterReference = post.mediaPosters?.[videoIndex];
    const poster = posterReference ? renderMediaUrl(posterReference) : "";
    const authorAvatar = author.avatar ? profileMediaSource(author.avatar) : "";
    const isFollowing = followed.has(authorId);
    const interactions = Number(post.likeCount || 0) + Number(post.remixCount || post.repostCount || 0) + Number(post.commentCount || 0);
    return `<article class="community-trending-video" data-testid="community-trending-video-${esc(post.id)}">
      <button type="button" class="community-trending-video-preview" data-community-trending-post="${esc(post.id)}" aria-label="Watch video by @${esc(author.username || "creator")}">
        ${poster ? `<img src="${esc(poster)}" alt="" loading="lazy" decoding="async" />` : `<span class="community-trending-video-placeholder" aria-hidden="true"></span>`}
        <span class="community-trending-video-play" aria-hidden="true">▶</span>
      </button>
      <div class="community-trending-video-meta">
        <button type="button" class="community-trending-video-author" data-vibe-profile="${esc(authorId)}" aria-label="View @${esc(author.username || "creator")}'s profile">
          ${authorAvatar ? `<img ${authorAvatar} alt="" loading="lazy" decoding="async" />` : `<span class="community-trending-video-avatar">${esc((author.displayName || author.name || author.username || "O").slice(0, 1).toUpperCase())}</span>`}
          <span><b>${esc(author.displayName || author.name || author.username || "Oldtime creator")}</b><small>@${esc(author.username || "")}</small></span>
        </button>
        ${isFollowing
          ? `<span class="community-trending-following">Following</span>`
          : `<button type="button" class="community-trending-follow" data-vibe-follow="${esc(authorId)}">Follow</button>`}
      </div>
      <small class="community-trending-video-activity">${interactions.toLocaleString()} interactions this week</small>
    </article>`;
  }).filter(Boolean).join("");
  const peopleMatchEmpty = myInterests.size
    ? "No new matches yet. Try adding another interest."
    : "Choose a few interests to find people with more in common.";
  const communityPostCards = communityPosts.map(post => communityPostCard(post)).filter(Boolean);
  const showCommunityAnnouncements = api.authMode() === "cloud" && communityView === "for-you" && communityPostCards.length > 0;
  const communityAnnouncementSlot = showCommunityAnnouncements
    ? `<div class="community-announcement-slot" id="community-announcement-slot" aria-label="Official Oldtime updates"></div>`
    : "";
  const communityEmptyState = !communityPostCards.length && !cloudStatus.loading && !startingCloudLoad && !cloudStatus.error
    ? `<div class="stories-empty discover-empty relationship-feed-empty" id="community-feed-empty" role="status">
        <b>${communityView === "following" ? "Your Following feed starts here" : "No posts from your connections yet"}</b>
        <p>${communityView === "following"
          ? "Follow people to see their Community posts here. Public posts from other accounts are in Discovery."
          : "Posts from friends and people you follow appear in this timeline. Interest-based recommendations are shown separately below."}</p>
        <button type="button" data-tab="search">${communityView === "following" ? "Find people to follow" : "Explore public posts"}</button>
      </div>`
    : "";
  const showTrendingVideoShelf = false;
  const communityTrendingSection = showTrendingVideoShelf
    ? `<section class="community-trending-section" aria-label="Trending videos">
        <div class="community-trending-heading">
         <div><h2>Trending videos</h2><p>Popular public clips from the last 7 days</p></div>
          <span class="community-trending-period">7 days</span>
        </div>
        ${trendingVideoCards
          ? `<div class="community-trending-rail">${trendingVideoCards}</div>`
          : communityDiscovery.loading
            ? `<p class="community-discovery-status" role="status">Finding videos…</p>`
            : `<p class="community-discovery-status" role="status">Trending videos couldn’t load. <button type="button" data-community-discovery-retry>Try again</button></p>`}
      </section>`
    : "";
  const showPeopleDiscovery = communityView === "for-you" &&
    (suggestedPeopleCards || api.authMode() === "cloud");
  const peopleDiscoveryContent = suggestedPeopleCards
    || (communityDiscovery.loading
      ? `<div class="people-match-empty" role="status">Finding people…</div>`
      : communityDiscovery.peopleError
        ? `<div class="people-match-empty">${esc(communityDiscovery.peopleError)} <button type="button" data-community-discovery-retry>Try again</button></div>`
        : `<div class="people-match-empty">${api.authMode() === "cloud" ? "No new suggestions right now." : peopleMatchEmpty}<button type="button" id="community-discovery-find-people">Search people</button></div>`);
  const peopleDiscoverySection = showPeopleDiscovery
    ? `<section class="stories-section people-match-section sa-section" aria-label="Suggested accounts">
        <div class="people-match-heading sa-heading">
          <div class="sa-heading-left">
            <h2 class="stories-heading sa-title">Suggested accounts</h2>
            <button type="button" class="sa-info-btn" id="sa-info-btn" aria-label="About suggested accounts" title="Suggested from public profiles and shared signals">
              ${ic.info}
            </button>
          </div>
          <button type="button" class="sa-view-all" id="sa-view-all">View all <span aria-hidden="true">›</span></button>
        </div>
        <div class="people-match-carousel sa-carousel" aria-label="Suggested accounts">${peopleDiscoveryContent}</div>
      </section>`
    : "";
  const interestTrendCards = communityDiscovery.trends.slice(0, 5).map(trend => {
    const topic = String(trend.topic || "").replace(/^#/, "");
    if (!topic) return "";
    const activity = `${Number(trend.postCount || 0).toLocaleString()} posts · ${Number(trend.creatorCount || 0).toLocaleString()} creators`;
    return `<button type="button" class="community-interest-trend" data-community-trend-search="${esc(topic)}">
      <b>#${esc(topic)}</b><span>${activity}</span>
    </button>`;
  }).filter(Boolean).join("");
  const recommendedCommunityCards = communityDiscovery.posts.slice(0, 3)
    .map(post => communityPostCard(post)).filter(Boolean).join("");
  const interestRecommendationsSection = communityView === "for-you" && api.authMode() === "cloud" &&
    (communityDiscovery.loading || interestTrendCards || recommendedCommunityCards ||
      communityDiscovery.recommendationsError || communityDiscovery.trendsError)
    ? `<section class="community-interest-recommendations" aria-label="Posts and trends matched to your interests">
        <div class="community-interest-recommendations-heading">
          <div><h2 class="stories-heading">For your interests</h2><p>Public posts and trends matched to interests you selected</p></div>
        </div>
        <div class="community-interest-trend-list" aria-label="Trending topics">
          ${interestTrendCards || (communityDiscovery.loading
            ? `<p class="community-discovery-status" role="status">Finding trends in your interests…</p>`
            : communityDiscovery.trendsError
              ? `<p class="community-discovery-status" role="status">${esc(communityDiscovery.trendsError)}</p>`
              : "")}
        </div>
        ${recommendedCommunityCards
          ? `<div class="community-interest-posts">${recommendedCommunityCards}</div>`
          : communityDiscovery.loading
            ? `<p class="community-discovery-status" role="status">Finding public posts for you…</p>`
            : communityDiscovery.recommendationsError
              ? `<p class="community-discovery-status" role="status">${esc(communityDiscovery.recommendationsError)}</p>`
              : `<p class="community-discovery-status" role="status">No public posts match your selected interests yet.</p>`}
      </section>`
    : "";
  const communityCardParts = [];
  if (!communityPostCards.length && communityEmptyState) communityCardParts.push(communityEmptyState);
  for (let index = 0; index < communityPostCards.length; index += 1) {
    if (index === 3 && peopleDiscoverySection) communityCardParts.push(peopleDiscoverySection);
    if (index === 7 && interestRecommendationsSection) communityCardParts.push(interestRecommendationsSection);
    if (index === 4 && communityAnnouncementSlot) communityCardParts.push(communityAnnouncementSlot);
    if (index === 6 && communityTrendingSection) communityCardParts.push(communityTrendingSection);
    communityCardParts.push(communityPostCards[index]);
  }
  if (communityPostCards.length < 3 && peopleDiscoverySection) communityCardParts.push(peopleDiscoverySection);
  if (communityPostCards.length < 8 && interestRecommendationsSection) communityCardParts.push(interestRecommendationsSection);
  if (communityAnnouncementSlot && communityPostCards.length < 4) communityCardParts.push(communityAnnouncementSlot);
  if (communityTrendingSection && communityPostCards.length === 6) communityCardParts.push(communityTrendingSection);
  const communityCards = communityCardParts.join("");
  const communityFeedMarkup = communityCards || communityEmptyState;
  // Older-server fallback: keep the approved module tab row; only Following/Discover are backed by this server.
  const legacyFeedFallback = api.authMode() === "cloud" && Boolean(communityAccount) && communityFeedsUnavailableFor === communityAccount;
  const communityFallbackTabs = `<div class="cf-feed-header community-fallback-header" data-community-fallback-tabs>
        <nav class="cf-feed-tabs" aria-label="Pinned Community feeds">
          <button type="button" data-community-view="following" aria-current="${communityView === "following" ? "page" : "false"}">Following</button>
          <button type="button" data-community-view="for-you" aria-current="${communityView === "for-you" ? "page" : "false"}">Discover</button>
          <button type="button" data-community-view="sports" aria-current="${communityView === "sports" ? "page" : "false"}">Live Sports</button>
          ${[["popular", "Popular"], ["friends", "Mutuals / Friends"]].map(([id, name]) =>
            `<button type="button" class="community-fallback-unavailable" data-community-unavailable-feed="${id}" aria-current="false">${name}</button>`).join("")}
        </nav>
        <button type="button" class="cf-controls" data-community-fallback-controls aria-expanded="false" aria-controls="community-fallback-panel" aria-label="Community feed controls">${icon("feedPreferences")}</button>
      </div>
      <div class="cf-description"><p>${communityView === "sports" ? "Live global scoreboards, Key Moments, and real-time match discussions." : communityView === "following" ? "Posts from people you follow, newest first." : "Public posts from across Oldtime, with people you follow mixed in."}</p><button type="button" data-community-fallback-reload aria-label="Refresh Community feed">${icon("refresh")}</button></div>
      <div class="community-fallback-panel" id="community-fallback-panel" role="region" aria-label="Community feed controls" hidden>
      </div>`;
  shell(`<section class="screen on community-screen" aria-label="Community" data-scroll-context="community:${communityView}">
    <div class="stories-feed-scroll" data-scroll-preserve="community-feed">
      <header class="community-header">
        <h1>Community</h1>
        <div class="community-header-actions">
          <button type="button" class="community-new-post" id="community-note-open">New Post</button>
        </div>
      </header>
      ${legacyFeedFallback ? communityFallbackTabs : `<nav class="community-feed-tabs" role="tablist" aria-label="Community posts">
        <button type="button" role="tab" data-community-view="following" aria-selected="${communityView === "following"}" class="${communityView === "following" ? "on" : ""}">Following</button>
        <button type="button" role="tab" data-community-view="for-you" aria-selected="${communityView === "for-you"}" class="${communityView === "for-you" ? "on" : ""}">For You</button>
        <button type="button" role="tab" data-community-view="sports" aria-selected="${communityView === "sports"}" class="${communityView === "sports" ? "on" : ""}">Live Sports</button>
      </nav>`}
      ${communityView === "sports"
        ? `<div id="community-live-sports-slot" style="padding:10px 12px 24px;"></div>`
        : `<section class="stories-section community-feed-section">
        ${cloudStatus.error ? `<div class="community-feed-status" role="status">Online posts couldn’t load. <button type="button" id="community-feed-retry">Try again</button></div>` : cloudStatus.loading || startingCloudLoad ? `<p class="community-feed-loading" role="status">Loading posts…</p>` : ""}
        <div class="community-content-grid" aria-label="${communityView === "following" ? "Posts from people you follow" : "Posts from friends and people you follow, with separate personalized recommendations"}">
          ${communityFeedMarkup}
        </div>
        ${cloudStatus.hasMore ? `<button type="button" class="community-feed-more" id="community-feed-more" ${cloudStatus.loading ? "disabled" : ""}>${cloudStatus.loading ? "Loading…" : "Load more"}</button>` : ""}
      </section>`}
    </div>
  </section>`, "light");
  if (communityView === "sports") {
    const sportsSlot = $("#community-live-sports-slot");
    mountInlineLiveSportsFeed(sportsSlot, {
      currentUser: { id: me.id, username: me.username || "sportsfan", name: me.name || me.displayName || "", avatar: me.avatar || "" },
      onOpenProfile: () => navigateToProfile(me.id),
    });
  } else {
    unmountInlineLiveSportsFeed();
  }
  app.querySelectorAll("[data-community-unavailable-feed]").forEach(button => button.addEventListener("click", () => {
    toast(`${button.textContent.trim()} isn’t supported by this server yet. Following and Discover are available.`);
  }));
  const fallbackControls = app.querySelector("[data-community-fallback-controls]");
  const fallbackPanel = app.querySelector("#community-fallback-panel");
  fallbackControls?.addEventListener("click", () => {
    fallbackPanel.hidden = !fallbackPanel.hidden;
    fallbackControls.setAttribute("aria-expanded", String(!fallbackPanel.hidden));
  });
  app.querySelector("[data-community-probe]")?.addEventListener("click", () => {
    communityFeedsUnavailableFor = ""; communityFeedsModule?.retryCommunityFeeds(); render();
  });
  app.querySelector("[data-community-fallback-reload]")?.addEventListener("click", () => render());
  function openCommunitySearch() {
    navigationStack.push(captureNavigationState());
    tab = "search";
    searchSection = "search";
    discoveryTopic = "";
    render();
    requestAnimationFrame(() => $("#q")?.focus({ preventScroll: true }));
  }
  $("#community-note-open")?.addEventListener("click", openCommunityNoteComposer);
  $("#community-search-open")?.addEventListener("click", openCommunitySearch);
  $("#community-discovery-find-people")?.addEventListener("click", openCommunitySearch);
  app.querySelectorAll("[data-community-trend-search]").forEach(button => {
    button.addEventListener("click", () => {
      const query = button.dataset.communityTrendSearch || "";
      openCommunitySearch();
      requestAnimationFrame(() => {
        const input = $("#q");
        if (!input) return;
        input.value = query;
        input.dispatchEvent(new Event("input", { bubbles: true }));
      });
    });
  });
  bindPosts();
  app.querySelectorAll("[data-community-trending-post]").forEach(button => {
    button.onclick = async () => {
      const postId = button.dataset.communityTrendingPost;
      try {
        if (!api.cloudPost(postId)) await api.loadCloudPost(postId);
        openPostViewer(postId);
      } catch (error) {
        toast(error?.message || "That video could not be opened.");
      }
    };
  });
  app.querySelectorAll("[data-community-discovery-retry]").forEach(button => {
    button.onclick = () => {
      void loadCommunityDiscovery(communityOwnerId, { force: true });
      render();
    };
  });
  if (showCommunityAnnouncements) {
    mountCommunityAnnouncementCards($("#community-announcement-slot"), {
      accountId: api.cloudAccountId() || me.id,
      esc,
      icons: ic,
      baseUrl: import.meta.env.BASE_URL,
      navigate: navigateHelpfulPrompt,
      toast,
      hasCommunityPosts: communityPostCards.length > 0,
    });
  }
  $("#community-feed-retry")?.addEventListener("click", async event => {
    const button = event.currentTarget;
    button.disabled = true;
    try { await api.refreshCloudCommunityFeed(communityView === "following"); } catch {}
    if (tab === "communities") render();
  });
  $("#community-feed-more")?.addEventListener("click", async event => {
    const button = event.currentTarget;
    button.disabled = true;
    try { await api.loadMoreCloudCommunityFeed(); } catch {}
    if (tab === "communities") render();
  });
  app.querySelectorAll("[data-community-view]").forEach(button => button.onclick = () => {
    const nextView = button.dataset.communityView;
    communityView = nextView === "following" ? "following" : nextView === "sports" ? "sports" : "for-you";
    communityTopic = "";
    render();
  });
  app.querySelectorAll("[data-story]").forEach(button => button.onclick = event => {
    if (button.classList.contains("own-story") && event.target.closest(".friend-note")) return editProfileNote();
    navigateToProfile(button.dataset.story);
  });
  app.querySelectorAll("[data-profile-note]").forEach(button => button.onclick = () => {
    navigateToProfile(button.dataset.profileNote);
  });
  bindCommunityMediaOpen();
  app.querySelectorAll("[data-vibe-profile]").forEach(button => button.onclick = () => {
    navigateToProfile(button.dataset.vibeProfile);
  });
  app.querySelectorAll("[data-vibe-follow]").forEach(button => button.onclick = () => follow(button.dataset.vibeFollow));
  app.querySelectorAll("[data-vibe-dismiss]").forEach(button => button.onclick = event => {
    event.stopPropagation();
    dismissedSuggestedAccounts.add(String(button.dataset.vibeDismiss));
    render();
  });
  $("#sa-info-btn")?.addEventListener("click", () => {
    toast("Accounts suggested based on your connections and shared interests.");
  });
  $("#sa-view-all")?.addEventListener("click", () => {
    openFindFriendsScreen({
      api,
      me,
      esc,
      mediaSource: profileMediaSource,
      dismissedSet: dismissedSuggestedAccounts,
      onFollow: id => follow(id, { rerender: false }),
      onProfile: id => navigateToProfile(id),
      onOpenPost: (postId, userId) => {
        const post = api.post(postId);
        if (post) {
          viewer = { id: postId, from: "communities", userId };
          render();
        } else if (userId) {
          navigateToProfile(userId);
        }
      },
      onScanProfile: username => openProfileUsername(username),
      shareExternally,
      toast,
      onClose: () => render(),
    });
  });
}

function openCommunityNoteComposer() {
  const sheet = $("#sheet");
  if (!sheet) return;
  const trigger = $("#community-note-open");
  const ownerId = api.me()?.id;
  const DRAFT_KEY = `oldtime-community-draft:${ownerId || "local"}`;
  const MAX_CHARS = 1000;
  const RING_RADIUS = 9.5;
  const RING_CIRC = 2 * Math.PI * RING_RADIUS;
  const INTERACT_MODES = ["Anyone can interact", "Followers can interact", "Mentioned only"];
  let interactIndex = 0;
  let closed = false;
  let imageEditorOpen = false;
  // { id, file, kind, url, uploadedId } — uploadedId is kept so a retry never re-uploads confirmed media.
  let attachments = [];
  let partKeys = [];
  let publishedIds = [];
  let threadParts = [];
  let threadMentionCleanups = [];
  let mentionCleanup = () => {};
  const readDraft = () => {
    try { return localStorage.getItem(DRAFT_KEY) || ""; } catch { return ""; }
  };
  const writeDraft = value => {
    try {
      if (value) localStorage.setItem(DRAFT_KEY, value);
      else localStorage.removeItem(DRAFT_KEY);
    } catch {}
  };
  const releaseAll = () => attachments.forEach(item => item.url && URL.revokeObjectURL(item.url));
  const close = () => {
    if (closed) return;
    closed = true;
    releaseAll();
    attachments = [];
    document.removeEventListener("keydown", onKey);
    mentionCleanup();
    threadMentionCleanups.forEach(cleanup => cleanup());
    sheet.classList.remove("on");
    sheet.innerHTML = "";
    sheet.onclick = null;
    if (trigger?.isConnected) trigger.focus({ preventScroll: true });
  };
  const onKey = event => { if (event.key === "Escape" && !imageEditorOpen && sheet.querySelector("#community-note-submit")?.dataset.busy !== "true") close(); };
  const hasSavedDraft = Boolean(readDraft().trim());
  sheet.innerHTML = `<div class="panel community-note-panel cnp-redesign" role="dialog" aria-modal="true" aria-labelledby="community-note-title" tabindex="-1">
    <h2 id="community-note-title" class="community-note-sr">New post</h2>
    <header class="community-note-panel-head cnp-head">
      <button type="button" class="community-note-close cnp-cancel" aria-label="Cancel post">Cancel</button>
      <div class="cnp-head-right">
        <button type="button" class="cnp-drafts-btn" id="community-note-drafts">${hasSavedDraft ? "Drafts · 1" : "Drafts"}</button>
        <button type="button" class="community-note-submit cnp-post-pill" id="community-note-submit" disabled data-testid="button-post-note">Post</button>
      </div>
    </header>
    <div class="cnp-body">
      <div class="cnp-compose-row">
        <img class="cnp-avatar" src="${esc(api.me()?.avatar || DEFAULT_PROFILE_AVATAR)}" alt="" width="40" height="40">
        <div class="cnp-compose-col">
          <textarea id="community-note-input" maxlength="${MAX_CHARS}" placeholder="What's up?" aria-label="Write a Community post" data-testid="input-community-note"></textarea>
          <ol id="community-note-attachments" class="community-note-attachments" aria-label="Attached photos and videos" data-testid="list-community-attachments" hidden></ol>
          <div id="community-thread-parts" class="community-thread-parts" aria-label="Additional thread posts"></div>
        </div>
      </div>
      <p class="community-note-status" id="community-note-status" aria-live="polite"></p>
      <p class="community-note-error" id="community-note-error" role="alert"></p>
    </div>
    <div class="cnp-interact-row">
      <button type="button" class="cnp-interact-pill" id="community-interact-toggle" aria-label="Who can interact">
        <span class="cnp-interact-icon" aria-hidden="true">${ic.globe}</span>
        <span id="community-interact-label">${INTERACT_MODES[0]}</span>
        <span class="cnp-interact-chev" aria-hidden="true">${ic.down}</span>
      </button>
    </div>
    <div class="community-note-media-tools cnp-toolbar" role="toolbar" aria-label="Post tools">
      <div class="cnp-toolbar-left">
        <label class="community-note-tool community-note-image-picker" for="community-note-image" aria-label="Add photos or videos" title="Add photos or videos">
          ${ic.image}<span class="community-note-sr">Photos or videos</span>
          <input id="community-note-image" type="file" accept="image/*,video/*" multiple hidden data-testid="input-community-media">
        </label>
        <label class="community-note-tool community-note-camera-picker" for="community-note-camera" aria-label="Take a photo" title="Take a photo">
          ${ic.camera}<span class="community-note-sr">Camera</span>
          <input id="community-note-camera" type="file" accept="image/*" capture="environment" hidden>
        </label>
        <button type="button" class="community-note-tool" id="community-thread-add" aria-label="Add to thread" title="Add connected post to thread">${ic.plus}</button>
        <span class="community-note-attach-count" id="community-note-attach-count" aria-live="polite" hidden>0 / ${COMMUNITY_MAX_ATTACHMENTS}</span>
      </div>
      <div class="cnp-toolbar-right">
        <span class="cnp-lang">English</span>
        <small id="community-note-count" class="cnp-remaining">${MAX_CHARS}</small>
        <svg class="cnp-ring" viewBox="0 0 24 24" aria-hidden="true">
          <circle class="cnp-ring-track" cx="12" cy="12" r="${RING_RADIUS}" />
          <circle class="cnp-ring-fill" id="cnp-ring-fill" cx="12" cy="12" r="${RING_RADIUS}" stroke-dasharray="${RING_CIRC.toFixed(2)}" stroke-dashoffset="${RING_CIRC.toFixed(2)}" />
        </svg>
      </div>
    </div>
  </div>`;
  sheet.classList.add("on");
  sheet.onclick = event => { if (event.target === sheet && submit.dataset.busy !== "true") close(); };
  document.addEventListener("keydown", onKey);
  const input = $("#community-note-input", sheet);
  mentionCleanup = bindMentionAutocomplete(input, { api });
  const imageInput = $("#community-note-image", sheet);
  const cameraInput = $("#community-note-camera", sheet);
  const list = $("#community-note-attachments", sheet);
  const threadAdd = $("#community-thread-add", sheet);
  const threadList = $("#community-thread-parts", sheet);
  const counter = $("#community-note-count", sheet);
  const ringFill = $("#cnp-ring-fill", sheet);
  const attachCount = $("#community-note-attach-count", sheet);
  const submit = $("#community-note-submit", sheet);
  const draftsBtn = $("#community-note-drafts", sheet);
  const interactBtn = $("#community-interact-toggle", sheet);
  const interactLabel = $("#community-interact-label", sheet);
  const error = $("#community-note-error", sheet);
  const status = $("#community-note-status", sheet);
  const busy = () => submit.dataset.busy === "true";
  const partInputs = () => [input, ...threadParts];
  const syncMeter = () => {
    const used = [...input.value].length;
    const remaining = Math.max(0, MAX_CHARS - used);
    counter.textContent = String(remaining);
    counter.classList.toggle("is-warn", remaining <= 60);
    if (ringFill) {
      const ratio = Math.min(1, used / MAX_CHARS);
      ringFill.setAttribute("stroke-dashoffset", (RING_CIRC * (1 - ratio)).toFixed(2));
      ringFill.classList.toggle("is-warn", remaining <= 60);
    }
  };
  const syncSubmit = () => {
    submit.disabled = (!partInputs().some(field => field.value.trim()) && !attachments.length && !publishedIds.length) || busy();
    threadAdd.disabled = busy() || threadParts.length >= 9;
    const full = attachments.length >= COMMUNITY_MAX_ATTACHMENTS;
    const rootLocked = Boolean(publishedIds[0] || partKeys[0]);
    imageInput.disabled = full || busy() || rootLocked;
    cameraInput.disabled = full || busy() || rootLocked;
    sheet.querySelectorAll(".community-note-image-picker,.community-note-camera-picker").forEach(label => label.classList.toggle("is-disabled", full || busy() || rootLocked));
    attachCount.textContent = `${attachments.length} / ${COMMUNITY_MAX_ATTACHMENTS}`;
    attachCount.hidden = attachments.length === 0;
  };
  const contentChanged = index => { if (index >= publishedIds.length && !partKeys[index]) partKeys[index] = null; };
  if (interactBtn && interactLabel) {
    interactBtn.onclick = () => {
      interactIndex = (interactIndex + 1) % INTERACT_MODES.length;
      interactLabel.textContent = INTERACT_MODES[interactIndex];
    };
  }
  if (draftsBtn) {
    draftsBtn.onclick = () => {
      const currentText = input.value.trim();
      const saved = readDraft();
      if (currentText && currentText !== saved) {
        writeDraft(input.value);
        draftsBtn.textContent = "Drafts · 1";
        toast("Draft saved.");
      } else if (saved) {
        input.value = saved;
        syncMeter();
        syncSubmit();
        input.focus();
        toast("Draft restored.");
      } else {
        toast("No saved drafts yet.");
      }
    };
  }
  const addThreadPart = () => {
    if (threadParts.length >= 9 || busy()) return;
    const index = threadParts.length + 1;
    const wrap = document.createElement("section");
    wrap.className = "community-thread-part";
    wrap.innerHTML = `<header><span>Post ${index + 1} of 10</span><button type="button" data-thread-remove>Remove</button></header><textarea maxlength="1000" placeholder="Continue your post…" aria-label="Post part ${index + 1}"></textarea><small>0 / 1,000</small>`;
    const field = wrap.querySelector("textarea");
    threadParts.push(field); partKeys.push(null); threadList.appendChild(wrap);
    threadMentionCleanups.push(bindMentionAutocomplete(field, { api }));
    field.oninput = () => { const currentIndex=threadParts.indexOf(field)+1; wrap.querySelector("small").textContent = `${[...field.value].length.toLocaleString()} / 1,000`; contentChanged(currentIndex); syncSubmit(); };
    wrap.querySelector("[data-thread-remove]").onclick = () => {
      const at = threadParts.indexOf(field); if (at < 0 || at+1 < publishedIds.length || busy()) return;
      threadParts.splice(at,1); partKeys.splice(at+1,1); threadMentionCleanups.splice(at,1)[0]?.(); wrap.remove();
      [...threadList.children].forEach((item,i)=>{ item.querySelector("header span").textContent = `Post ${i+2} of 10`; item.querySelector("textarea").setAttribute("aria-label",`Thread post ${i+2}`); });
      syncSubmit();
    };
    field.focus(); syncSubmit();
  };
  const renderAttachments = () => {
    list.hidden = !attachments.length;
    const rootLocked = Boolean(publishedIds[0] || partKeys[0]);
    list.innerHTML = attachments.map((item, index) => `<li class="community-note-attachment" data-kind="${item.kind}">
      ${item.kind === "video"
        ? `<video src="${esc(item.url)}" muted playsinline preload="metadata" aria-label="Video ${index + 1}"></video><span class="community-grid-play" aria-hidden="true">${ic.play}</span>`
        : `<img src="${esc(item.url)}" alt="Photo ${index + 1}">`}
      <span class="community-note-attachment-index" aria-hidden="true">${index + 1}</span>
      <div class="community-note-attachment-tools">
        <button type="button" data-attach-move="${index}" data-dir="-1" aria-label="Move ${item.kind} ${index + 1} earlier" ${index === 0 || busy() || rootLocked ? "disabled" : ""}>‹</button>
        ${item.kind === "photo" ? `<button type="button" data-attach-edit="${index}" aria-label="Edit photo ${index + 1}" ${busy() || rootLocked ? "disabled" : ""}>${ic.edit}</button>` : ""}
        <button type="button" data-attach-move="${index}" data-dir="1" aria-label="Move ${item.kind} ${index + 1} later" ${index === attachments.length - 1 || busy() || rootLocked ? "disabled" : ""}>›</button>
      </div>
      <button type="button" class="community-note-attachment-remove" data-attach-remove="${index}" aria-label="Remove ${item.kind} ${index + 1}" ${busy() || rootLocked ? "disabled" : ""}>×</button>
    </li>`).join("");
    list.querySelectorAll("[data-attach-remove]").forEach(button => button.onclick = () => {
      const [removed] = attachments.splice(Number(button.dataset.attachRemove), 1);
      if (removed?.url) URL.revokeObjectURL(removed.url);
      contentChanged(0); renderAttachments(); syncSubmit();
    });
    list.querySelectorAll("[data-attach-move]").forEach(button => button.onclick = () => {
      const from = Number(button.dataset.attachMove);
      attachments = moveAttachment(attachments, from, from + Number(button.dataset.dir));
      contentChanged(0); renderAttachments(); syncSubmit();
    });
    list.querySelectorAll("[data-attach-edit]").forEach(button => button.onclick = () => editPhoto(Number(button.dataset.attachEdit)));
  };
  const addFiles = files => {
    if (publishedIds[0] || partKeys[0]) return;
    const { next, rejected } = addComposerFiles(attachments, files, COMMUNITY_MAX_ATTACHMENTS);
    attachments = next.map(item => item.id ? item : { ...item, id: crypto.randomUUID(), url: URL.createObjectURL(item.file), uploadedId: "" });
    error.textContent = rejectionMessage(rejected, COMMUNITY_MAX_ATTACHMENTS);
    contentChanged(0); renderAttachments(); syncSubmit();
  };
  const editPhoto = index => {
    const item = attachments[index];
    if (!item || item.kind !== "photo" || busy()) return;
    imageEditorOpen = true;
    openCreativeEditor({
      destination: "community",
      background: { media: item.url, kind: "photo" },
      editorVersion: "v2",
      esc,
      icons: ic,
      toast,
      onClose: () => { imageEditorOpen = false; },
      onSave: async ({ preview, active }) => {
        const rendered = await preview();
        if (closed || !active()) { imageEditorOpen = false; return; }
        if (!(rendered instanceof Blob) || !rendered.size) throw new Error("The edited photo could not be prepared.");
        const edited = new File([rendered], "oldtime-edited-photo.png", { type: rendered.type || "image/png" });
        const position = attachments.indexOf(item);
        if (position >= 0) {
          URL.revokeObjectURL(item.url);
          attachments[position] = { id: crypto.randomUUID(), file: edited, kind: "photo", url: URL.createObjectURL(edited), uploadedId: "" };
        }
        error.textContent = "";
        contentChanged(0); renderAttachments(); syncSubmit();
        imageEditorOpen = false;
      },
    });
  };
  sheet.querySelector(".community-note-close").onclick = () => { if (!busy()) close(); };
  input.oninput = () => {
    syncMeter();
    contentChanged(0); syncSubmit();
  };
  threadAdd.onclick = addThreadPart;
  imageInput.onchange = () => { addFiles(imageInput.files); imageInput.value = ""; };
  cameraInput.onchange = () => { addFiles(cameraInput.files); cameraInput.value = ""; };
  submit.onclick = async () => {
    const texts = partInputs().map(field => field.value.trim());
    if ((!texts.some(Boolean) && !attachments.length && !publishedIds.length) || busy()) return;
    if (texts.some((text,index) => !text && !(index===0 && attachments.length))) { error.textContent = "Each part of a thread needs text. Add media to the first post if you want."; return; }
    if (api.authMode() !== "cloud") { error.textContent = "Reconnect your online account before publishing a post."; return; }
    submit.dataset.busy = "true"; error.textContent = ""; renderAttachments(); syncSubmit();
    const total = attachments.length;
    try {
      const mediaIds = [];
      for (const [index,item] of attachments.entries()) {
        if (!item.uploadedId) {
          status.textContent = `Uploading ${item.kind} ${index+1} of ${total}…`;
          const reference = await putLocalMedia(item.file, item.id);
          const uploadedId = String(reference||"").replace(/^oldtime-media:/,"");
          if (!/^[0-9a-f-]{36}$/i.test(uploadedId)) throw new Error(`${item.kind==="video"?"Video":"Photo"} ${index+1} could not be confirmed. Your post and attachments are still here.`);
          item.uploadedId = uploadedId;
        }
        mediaIds.push(item.uploadedId);
      }
      if (mediaIds.length !== total) throw new Error("Some attachments were not confirmed. Nothing was posted.");
      for (let index=0; index<texts.length; index++) {
        if (publishedIds[index]) continue;
        status.textContent = texts.length>1 ? `Publishing post ${index+1} of ${texts.length}…` : "Publishing…";
        partKeys[index] ||= crypto.randomUUID();
        partInputs()[index].readOnly = true;
        const published = await api.createCloudPost(texts[index],{destination:"community",mediaIds:index===0?mediaIds:[]},{idempotencyKey:partKeys[index]});
        publishedIds[index] = published.id; partInputs()[index].readOnly = true;
        if (api.me()?.id !== ownerId) { close(); return; }
      }
      let publishedPost = api.cloudPost(publishedIds[0]);
      if (publishedIds.length>1) {
        status.textContent = "Connecting your conversation…";
        const linked = await api.linkCloudPostThread(publishedIds[0],publishedIds.slice(1));
        publishedPost = linked.posts[0] || publishedPost;
      }
      writeDraft("");
      if (api.me()?.id !== ownerId) { close(); return; }
      close(); communityView="for-you"; communityFeedsModule?.showPublishedPost?.(publishedPost); render();
      toast(publishedIds.length>1 ? `Your ${publishedIds.length}-part thread is live in Community` : total ? `Post shared to Community with ${total} attachment${total===1?"":"s"}` : "Post shared to Community");
    } catch (failure) {
      if (closed) return;
      status.textContent=""; error.textContent=failure.message || "Your post could not be posted. Your draft is still here — try again.";
      submit.dataset.busy="false"; partInputs().forEach((field,index)=>{if(publishedIds[index] || partKeys[index])field.readOnly=true;});
      renderAttachments(); syncSubmit();
    }
  };
  syncMeter();
  syncSubmit();
  sheet.querySelector(".community-note-close")?.focus();
  requestAnimationFrame(() => { if (!closed) input.focus(); });
}

function bindCommunityTextPostOpen() {
  if (app.dataset.communityTextPostOpenBound) return;
  const ignoredTargets = "button,a,input,textarea,select,summary,[data-profile],[data-thread-open],.ot-translate-wrap";
  app.addEventListener("click", event => {
    if (!(event.target instanceof Element)) return;
    const replyBtn = event.target.closest("[data-community-reply]");
    if (replyBtn && app.contains(replyBtn)) {
      event.preventDefault();
      event.stopPropagation();
      const targetPost = api.post(replyBtn.dataset.communityReply);
      if (targetPost) openCommunityOriginalPostSheet(targetPost, { focusReply: true });
      return;
    }
    const activityBtn = event.target.closest("[data-community-activity]");
    if (activityBtn && app.contains(activityBtn)) {
      event.preventDefault();
      event.stopPropagation();
      const targetPost = api.post(activityBtn.dataset.communityActivity);
      if (targetPost) openPostActivitySheet(targetPost);
      return;
    }
    const card = event.target.closest("[data-community-open-post]");
    if (!card || !app.contains(card) || event.target.closest(ignoredTargets)) return;
    event.preventDefault();
    event.stopPropagation();
    openPostViewer(card.dataset.communityOpenPost);
  });
  app.addEventListener("keydown", event => {
    if (event.key !== "Enter" && event.key !== " ") return;
    const card = event.target instanceof Element ? event.target.closest("[data-community-open-post]") : null;
    if (!card || event.target !== card) return;
    event.preventDefault();
    openPostViewer(card.dataset.communityOpenPost);
  });
  app.dataset.communityTextPostOpenBound = "true";
}

function communityMediaViewerSource(button) {
  const feedGrid = button.closest(".community-content-grid");
  const profileGrid = button.closest("#profile-content-grid");
  const collection = feedGrid || profileGrid;
  if (!collection) return {};
  const sourcePostIds = [...collection.querySelectorAll('.community-post-card[data-community-media="true"][data-post-id]')]
    .map(card => String(card.dataset.postId || ""));
  return {
    source: feedGrid ? "home-community" : "community-selection",
    sourcePostIds,
  };
}

// Community media opens the shared full-screen viewer at the tapped attachment.
function bindCommunityMediaOpen() {
  bindCommunityTextPostOpen();
  app.querySelectorAll("[data-stories-post]").forEach(button => button.onclick = () => {
    if (button.dataset.mediaIndex !== undefined) carouselIndex[button.dataset.storiesPost] = Number(button.dataset.mediaIndex) || 0;
    openPostViewer(button.dataset.storiesPost, "", communityMediaViewerSource(button));
  });
  bindCommunityVideoCards();
}
let communityVideoObserver = null;
function bindCommunityVideoCards() {
  communityVideoObserver?.disconnect();
  const videos = [...app.querySelectorAll(".community-video-card video[data-community-autoplay]")];
  if (!videos.length) return;
  const reduce = matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  communityVideoObserver = "IntersectionObserver" in window ? new IntersectionObserver(entries => entries.forEach(entry => {
    const video = entry.target;
    if (entry.isIntersecting && entry.intersectionRatio >= .6 && !reduce) {
      void video.play()?.catch?.(() => {});
    } else video.pause();
  }), { threshold: [0, .6] }) : null;
  videos.forEach(video => communityVideoObserver?.observe(video));
  app.querySelectorAll(".community-video-card [data-community-sound]").forEach(button => button.onclick = event => {
    event.preventDefault(); event.stopPropagation();
    const video = button.closest(".cvc-stage")?.querySelector("video");
    if (!video) return;
    const nextMuted = !video.muted;
    app.querySelectorAll(".community-video-card video").forEach(item => { if (item !== video) item.muted = true; });
    video.muted = nextMuted;
    if (!nextMuted) void video.play()?.catch?.(() => { video.muted = true; });
    app.querySelectorAll(".community-video-card [data-community-sound]").forEach(item => {
      const isMuted = item.closest(".cvc-stage")?.querySelector("video")?.muted !== false;
      item.setAttribute("aria-pressed", String(!isMuted));
      item.setAttribute("aria-label", isMuted ? "Turn sound on" : "Mute sound");
      item.innerHTML = feedSoundGlyph(isMuted);
    });
  });
}
async function openCommunityThread(postId, trigger) {
  const sheet = $("#sheet");
  if (!sheet) return;
  const owner = api.cloudAccountId();
  sheet.classList.add("on");
  sheet.innerHTML = `<section class="panel community-thread-viewer" role="dialog" aria-modal="true" aria-labelledby="post-thread-title" tabindex="-1">
    <header><button type="button" data-thread-close aria-label="Close thread">${ic.back || ic.close}</button><div><h2 id="post-thread-title">Thread</h2><small data-thread-subtitle>Connected posts</small></div></header>
    <div class="community-thread-viewer-content" role="status"><div class="community-thread-loading"><i></i><span></span><span></span></div></div>
  </section>`;
  const close = () => {
    sheet.classList.remove("on"); sheet.innerHTML=""; sheet.onclick=null;
    if (trigger?.isConnected) trigger.focus({preventScroll:true});
  };
  sheet.onclick = event => { if(event.target===sheet) close(); };
  sheet.querySelector("[data-thread-close]").onclick=close;
  try {
    const result=await api.loadCloudPostThread(postId);
    if(api.cloudAccountId()!==owner || !sheet.querySelector(".community-thread-viewer")) return;
    if(result.posts.length<2){close();toast("This post isn’t part of a multi-post thread yet.");return;}
    const communityThread = ["community", "both"].includes(result.posts[0]?.destination);
    sheet.querySelector("[data-thread-subtitle]").textContent = communityThread ? "Connected Community posts" : "Connected Home posts";
    const cards=result.posts.map((post,index)=>`<div class="community-thread-viewer-part"><span class="community-thread-part-number">${index+1} / ${result.posts.length}</span>${communityThread ? communityPostCard(post) : mainThreadPostCard(post,index,result.posts.length)}</div>`).join("");
    sheet.querySelector(".community-thread-viewer-content").outerHTML=`<div class="community-thread-viewer-content">${cards}</div>`;
    bindPosts(); bindCommunityMediaOpen();
  } catch(error) {
    if(sheet.querySelector(".community-thread-viewer")) sheet.querySelector(".community-thread-viewer-content").innerHTML=`<p class="community-thread-viewer-error">${esc(error.message||"This conversation couldn’t be loaded.")}</p>`;
  }
}
app?.addEventListener("click",event=>{
  const button=event.target.closest?.("[data-thread-open]");
  if(!button)return;
  event.preventDefault();event.stopPropagation();
  void openCommunityThread(button.dataset.threadOpen,button);
});

function mainThreadPostCard(post,index,total) {
  const sourceAuthor = post.author && typeof post.author === "object" ? post.author : {};
  const authorId = sourceAuthor.id || post.authorId || (typeof post.author === "string" ? post.author : "");
  const resolvedAuthor = (authorId && api.user(authorId)) || sourceAuthor;
  const name = resolvedAuthor.name || resolvedAuthor.displayName || post.authorName || "Member";
  const username = resolvedAuthor.username || post.authorUsername || "member";
  const avatar = resolvedAuthor.avatar || resolvedAuthor.avatarReference || post.authorAvatar || "";
  const avatarMarkup = avatar
    ? `<img ${profileMediaSource(avatar)} alt="" loading="lazy" decoding="async">`
    : `<span class="main-thread-avatar-fallback" aria-hidden="true">${esc(String(name).trim().slice(0,1).toUpperCase() || "O")}</span>`;
  return `<article class="main-thread-post-card">
    <header class="main-thread-post-author">
      <span class="main-thread-post-identity">${avatarMarkup}<span><b>${esc(name)}</b><small>@${esc(username)}</small></span></span>
      <small class="main-thread-post-position">${index + 1} / ${total}</small>
    </header>
    <p>${renderMentionText(String(post.text || post.caption || "").trim())}</p>
  </article>`;
}

function communityPostCard(post) {
  const sourceAuthor = post.author && typeof post.author === "object" ? post.author : {};
  const authorId = sourceAuthor.id || post.authorId || (typeof post.author === "string" ? post.author : "");
  const resolvedAuthor = (authorId && api.user(authorId)) || sourceAuthor;
  const author = {
    ...resolvedAuthor,
    id: resolvedAuthor.id || authorId,
    username: resolvedAuthor.username || post.authorUsername || "member",
    name: resolvedAuthor.name || resolvedAuthor.displayName || post.authorName || "Member",
    avatar: resolvedAuthor.avatar || resolvedAuthor.avatarReference || post.authorAvatar || "",
  };
  const avatarMarkup = author.avatar
    ? `<img ${profileMediaSource(author.avatar)} alt="" loading="lazy" decoding="async" />`
    : `<span class="community-post-avatar-fallback" aria-hidden="true">${esc(String(author.name).trim().slice(0, 1).toUpperCase() || "O")}</span>`;
  const currentUser = api.me();
  const text = String(post.text || post.caption || "").trim();
  const media = profilePostMedia(post);
  const likes = Array.isArray(post.likes) ? post.likes : [];
  const comments = Array.isArray(post.comments) ? post.comments : [];
  const saves = Array.isArray(post.saves) ? post.saves : [];
  const liked = likes.includes(currentUser?.id);
  const saved = saves.includes(currentUser?.id);
  const likeCount = Number(post.likeCount ?? likes.length);
  const commentCount = Number(post.commentCount ?? comments.reduce((count, item) => count + 1 + (item.replies?.length || 0), 0));
  const repostCount = Number(post.repostCount ?? (post.reposts || []).length);
  const saveCount = Math.max(Number(post.saveCount ?? 0), saves.length);
  const reposted = Boolean(post.repostedByMe) || (post.reposts || []).includes(currentUser?.id);
  const friendReposts = Array.isArray(post.repostedByFriends) ? post.repostedByFriends : [];
  const friendRepostCount = Number.isSafeInteger(post.friendRepostCount) ? post.friendRepostCount : friendReposts.length;
  const repostSummary = compactRepostSummary(friendReposts, friendRepostCount);
  const repostAttribution = renderTwitterRepostAttribution(post, {
    esc,
    account: api,
    repostIcon: ic.repost,
    surface: "light",
  }) || (repostSummary
    ? `<div class="community-repost-attribution" aria-label="${esc(repostSummary.label)}"><span aria-hidden="true">${ic.repost}</span><span>Reposted by <b>${esc(repostSummary.firstName)}${repostSummary.extraLabel ? ` ${esc(repostSummary.extraLabel)}` : ""}</b></span></div>`
    : "");
  const items = communityMediaItems(post, media);
  const layout = communityMediaLayout(items);
  const posterAttr = posterReference => isLocalMedia(posterReference)
    ? `data-local-poster="${esc(posterReference)}"`
    : posterReference ? `poster="${esc(renderMediaUrl(posterReference))}"` : "";
  const likeButton = `<button type="button" class="cpa-btn cpa-like${liked ? " is-active" : ""}" data-like="${esc(post.id)}" aria-label="${liked ? "Unlike post" : "Like post"}" aria-pressed="${liked}">${liked ? ic.heartOn : ic.heart}<span>${likeCount > 0 ? fmt(likeCount) : ""}</span></button>`;
  const repostButton = `<button type="button" class="cpa-btn cpa-repost${reposted ? " is-active" : ""}" data-repost="${esc(post.id)}" aria-label="${reposted ? "Remove repost" : "Repost"}" aria-pressed="${reposted}">${ic.repost}<span>${repostCount > 0 ? fmt(repostCount) : ""}</span></button>`;
  const commentButton = `<button type="button" class="cpa-btn cpa-comment" data-community-reply="${esc(post.id)}" aria-label="Reply to post">${ic.comment}<span>${commentCount > 0 ? fmt(commentCount) : ""}</span></button>`;
  const saveButton = `<button type="button" class="cpa-btn cpa-save${saved ? " is-active" : ""}" data-save="${esc(post.id)}" aria-label="${saved ? "Remove saved post" : "Save post"}" aria-pressed="${saved}">${saved ? ic.bookmarkOn : ic.bookmark}<span>${saveCount > 0 ? fmt(saveCount) : ""}</span></button>`;
  const shareButton = `<button type="button" class="cpa-btn cpa-share" data-share="${esc(post.id)}" aria-label="Share post">${ic.share}</button>`;
  const isOwner = post.author === currentUser?.id;
  const followMarkup = feedFollowButton({
    author,
    me: currentUser,
    requests: Array.isArray(api.db().requests) ? api.db().requests : [],
    className: "community-post-follow",
    esc,
  });
  const postActionsMenu = renderPostActionsMenu({
    postId: post.id,
    archived: post.archivedAt != null,
    className: "community-post-actions-menu",
    allowDelete: false,
    owner: isOwner,
    includeReport: !isOwner,
    includeDownloadVideo: (post.kind === "video" || postHasVideo(post)) && post.allowDownloads !== false,
    previewMarkup: postOptionsPreviewMarkup(post, author.id),
    subtitle: isOwner ? "Your post" : `Post by @${author.username}`,
    esc,
    icons: { ...ic, more: ic.moreHorizontal },
  });
  const formattedTime = formatCommunityTimestamp(post.created || post.createdAt);
  const measuredViews = Number.isSafeInteger(post.measuredViews) && post.measuredViews > 0 ? post.measuredViews : 0;
  const metaLine = `<div class="community-post-meta-line"><time>${esc(formattedTime)}</time>${measuredViews ? `<span> · </span><strong>${fmt(measuredViews)}</strong><span> Views</span>` : ""}</div>`;
  const headerBar = `<header class="community-post-header">
    <div class="community-post-header-left">
      <button type="button" class="community-post-avatar" data-profile="${esc(author.id)}" aria-label="Open @${esc(author.username)}'s profile">${avatarMarkup}</button>
      <button type="button" class="community-post-identity" data-profile="${esc(author.id)}">
        <b>${esc(author.name || author.username)}${blueBadgeMarkup(author.cloudAccountId || author.id, esc)}</b>
        <small>@${esc(author.username)}</small>
      </button>
    </div>
    <div class="community-post-header-right">
      ${followMarkup}
      ${postActionsMenu}
    </div>
  </header>`;
  const actionsBar = `<div class="community-post-actions" aria-label="Post actions">
        ${commentButton}
        ${repostButton}
        ${likeButton}
        ${saveButton}
        ${shareButton}
      </div>`;
  const communityTranslateMarkup = text
    ? renderInlineTranslateControl({
        id: `comm-${post.id}`,
        text,
        surface: "community",
        label: "Translate post",
      })
    : "";
  const textOnlyPost = Boolean(text && !items.length && !post.creativeProject);
  if (!textOnlyPost && (items.length > 0 || post.creativeProject)) {
    const activeSlide = items.length > 1
      ? Math.max(0, Math.min(items.length - 1, Number(carouselIndex[post.id]) || 0))
      : 0;
    const activeItem = items[activeSlide] || items[0];
    const isVideoItem = Boolean(activeItem?.video) || layout === "video-card";
    const isFollowingAuthor = Boolean(isOwner || (Array.isArray(currentUser?.following) && currentUser.following.includes(author.id)));
    const soundSource = audioSource(post);
    const soundOwner = soundSource ? (api.user(soundSource.author) || soundSource.authorProfile || author) : author;
    const soundOwnerAvatar = soundOwner?.avatar || soundOwner?.avatarReference || author.avatar;
    const soundOwnerHandle = soundOwner?.username || author.username || "member";
    const rawSoundLabel = audioTitle(post) || `original sound - ${soundOwnerHandle}`;
    const soundLabel = /^original audio(?:\s*[·-]\s*)?@?/i.test(rawSoundLabel)
      ? rawSoundLabel.replace(/^original audio(?:\s*[·-]\s*)?@?/i, "original sound - ")
      : rawSoundLabel;
    const soundArtMarkup = soundOwnerAvatar
      ? `<img ${profileMediaSource(soundOwnerAvatar)} alt="" loading="lazy" decoding="async" />`
      : `<span aria-hidden="true">${esc(String(author.name).trim().slice(0, 1).toUpperCase() || "O")}</span>`;
    const commSoundTile = renderSoundTile({
      postId: post.id,
      avatarHtml: soundArtMarkup,
      label: `Sound & Remix options: ${soundLabel}`,
      esc,
    });
    const commFacepopAvatars = [
      ...(Array.isArray(post.likedBy) ? post.likedBy.map(person => person?.avatarUrl || person?.avatar || "") : []),
      author.avatar,
      currentUser?.avatar || "",
    ].filter(url => url && !isLocalMedia(url));
    const commFacepops = renderFacepopsStack({
      postId: post.id,
      baseCount: Math.max(2, Math.min(99, (likeCount > 0 ? 1 : 0) + (commentCount > 0 ? 1 : 0) + 2)),
      avatars: commFacepopAvatars,
      esc,
    });
    const commRailAvatar = renderRailCreatorAvatar({
      authorId: author.id,
      authorName: author.name || author.username,
      avatarMarkup,
      canFollow: Boolean(author.id && !isOwner && !isFollowingAuthor),
      liveAvatarId: author.cloudAccountId || author.id,
      esc,
    });
    const commCollabPill = renderCollaboratorsByline({
      post,
      author,
      api,
      esc,
      mediaSource: profileMediaSource,
    });
    const placeStr = String(postPlaceValue(post) || "");
    const searchTerms = (placeStr || text.replace(/#/g, "").split(/\s+/).filter(Boolean).slice(0, 4).join(" ") || author.name).slice(0, 42);
    const searchLabel = searchTerms ? `Search · ${searchTerms}` : "Search";
    const stageMedia = post.creativeProject
      ? creativeMediaMarkup(post, esc, false, true)
      : isVideoItem && activeItem
        ? `<button type="button" class="ot-immersive-media-btn cvc-media" data-stories-post="${esc(post.id)}" data-media-index="${activeSlide}" aria-label="Open video by @${esc(author.username)}">
             <video ${profileMediaSource(activeItem.source)} ${posterAttr(activeItem.poster)} muted loop playsinline preload="metadata" data-community-autoplay aria-hidden="true"></video>
           </button>`
        : activeItem
          ? `<button type="button" class="ot-immersive-media-btn" data-stories-post="${esc(post.id)}" data-media-index="${activeSlide}" aria-label="Open photo by @${esc(author.username)}">
               <img ${profileMediaSource(activeItem.source)} alt="${esc(text || `Photo by ${author.name}`)}" loading="lazy" decoding="async" />
             </button>`
          : "";
    const carouselAttrs = items.length > 1 ? ` data-post-carousel="${esc(post.id)}" data-carousel-count="${items.length}"` : "";
    return `<article class="clip community-post-card ot-immersive-media-card${isVideoItem ? " community-video-card" : ""}" data-testid="card-community-post-${esc(post.id)}" data-post-id="${esc(post.id)}" data-id="${esc(post.id)}" data-community-media="true">
      <div class="ot-immersive-stage"${carouselAttrs}>${stageMedia}</div>
      ${items.length > 1 ? `<span class="ot-immersive-carousel-count" aria-hidden="true">${activeSlide + 1}/${items.length}</span>` : ""}
      ${isVideoItem ? `<button type="button" class="cvc-sound" data-community-sound aria-pressed="false" aria-label="Turn sound on">${feedSoundGlyph(true)}</button><button type="button" class="clip-float-control cvc-float" data-video-float="${esc(post.id)}" aria-label="Continue video in a floating player">${videoFloatIcon}</button>` : ""}
      <div class="ot-immersive-shade" aria-hidden="true"></div>
      <div class="ot-immersive-meta">
        <div class="ot-immersive-meta-stack">
          ${renderTwitterRepostAttribution(post, { esc, account: api, repostIcon: ic.repost, surface: "overlay" })}
          ${renderTwitterFromAttribution({ sourceOwner: soundSource ? soundOwner : null, authorId: author.id, esc, surface: "overlay" })}
          ${postPlaceCard(post, { videoOverlay: true })}
          <button type="button" class="ot-repost-pill${reposted ? " is-active" : ""}" data-repost="${esc(post.id)}" aria-pressed="${reposted}" aria-label="${reposted ? "Remove repost" : "Repost to followers"}">${ic.repost}<span>${reposted ? "Reposted" : "Repost to followers"}</span></button>
          <div class="ot-immersive-author-row">
            <button type="button" class="ot-immersive-author-btn" data-profile="${esc(author.id)}" aria-label="Open @${esc(author.username)}'s profile">
              <span class="ot-immersive-author-name">${esc(author.name || author.username)}</span>${blueBadgeMarkup(author.cloudAccountId || author.id, esc)}
            </button>
            ${commCollabPill}
          </div>
          ${post.threadId ? `<button type="button" class="community-thread-affordance" data-thread-open="${esc(post.id)}">${ic.comment}<span>View thread · Part ${Number(post.threadPosition)+1}</span></button>` : ""}
          ${text ? `<p class="ot-immersive-caption">${renderMentionText(text, { tag: "span" })}</p>` : ""}
          ${text ? renderInlineTranslateControl({ id: `comm-${post.id}`, text, surface: "overlay", label: "Translate post" }) : ""}
          <button type="button" class="ot-immersive-sound-line" data-audio-open="${esc(post.id)}" aria-label="Sound and remix options: ${esc(soundLabel)}">
            <span class="ot-sound-note" aria-hidden="true">♫</span><span class="ot-sound-copy">${esc(soundLabel)}</span>
          </button>
        </div>
      </div>
      <aside class="ot-video-official-rail" aria-label="Post actions">
        ${commFacepops}
        ${commRailAvatar}
        <button type="button" class="ot-rail-btn${liked ? " on" : ""}" data-like="${esc(post.id)}" aria-label="${liked ? "Unlike post" : "Like post"}" aria-pressed="${liked}">${OFFICIAL_VIDEO_ICONS.heart}<span class="act-count" data-like-count="${esc(post.id)}">${fmt(likeCount)}</span></button>
        <button type="button" class="ot-rail-btn" data-community-reply="${esc(post.id)}" aria-label="Reply to post">${OFFICIAL_VIDEO_ICONS.comment}<span class="act-count">${fmt(commentCount)}</span></button>
        <button type="button" class="ot-rail-btn${saved ? " on" : ""}" data-save="${esc(post.id)}" aria-label="${saved ? "Remove saved post" : "Save post"}" aria-pressed="${saved}">${OFFICIAL_VIDEO_ICONS.bookmark}<span class="act-count">${fmt(saveCount)}</span></button>
        <button type="button" class="ot-rail-btn" data-share="${esc(post.id)}" aria-label="Share post">${OFFICIAL_VIDEO_ICONS.share}${repostCount > 0 ? `<span class="act-count">${fmt(repostCount)}</span>` : ""}</button>
        ${commSoundTile}
      </aside>
      ${items.length > 1 ? `<div class="ot-immersive-carousel-dots">${items.map((_, idx) => `<button type="button" data-dot="${esc(post.id)}:${idx}" class="${idx === activeSlide ? "on" : ""}" aria-label="Photo ${idx + 1} of ${items.length}" aria-pressed="${idx === activeSlide}"></button>`).join("")}</div>` : ""}
      <div class="ot-bottom-dock ot-immersive-search-dock">
        <button type="button" class="home-reference-search-chip" data-home-feed-search aria-label="${esc(searchLabel)}">
          ${ic.search}<span>${esc(searchLabel)}</span>
        </button>
        <div class="ot-immersive-search-dock-right">
          ${postActionsMenu}
          <span class="ot-immersive-search-dock-chevron" aria-hidden="true">${ic.chevronRight}</span>
        </div>
      </div>
    </article>`;
  }
  const grid = layout === "grid" ? communityGridMarkup(post.id, items, {
    esc, sourceAttr: profileMediaSource, posterAttr, playIcon: ic.play, handle: author.username, alt: text || "Community post photo",
  }) : "";
  return `<article class="community-post-card${textOnlyPost ? " is-text-post" : ""}" data-testid="card-community-post-${esc(post.id)}" data-post-id="${esc(post.id)}"${items.length ? ` data-community-media="true"` : ""}${textOnlyPost ? ` data-community-open-post="${esc(post.id)}" tabindex="0" aria-label="Open original Community post"` : ""}>
    ${repostAttribution}
    ${headerBar}
    ${post.threadId ? `<button type="button" class="community-thread-affordance" data-thread-open="${esc(post.id)}">${ic.comment}<span>View thread · Part ${Number(post.threadPosition)+1}</span></button>` : ""}
    ${text ? `<p class="community-post-copy">${renderMentionText(text, { tag: "span" })}</p>` : ""}
    ${communityTranslateMarkup}
    ${grid}
    ${postPlaceCard(post) ? `<div class="community-post-place">${postPlaceCard(post)}</div>` : ""}
    ${metaLine}
    ${actionsBar}
  </article>`;
}

function formatCommunityTimestamp(ts) {
  const d = new Date(Number(ts) || Date.now());
  if (Number.isNaN(d.getTime())) return "";
  const time = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  const date = `${d.getMonth() + 1}/${d.getDate()}/${String(d.getFullYear()).slice(-2)}`;
  return `${time} · ${date}`;
}

function peopleSearchQuery(value) {
  const trimmed = String(value || "").trim();
  if (!trimmed || trimmed.startsWith("#")) return "";
  return trimmed.replace(/^@/, "").trim().toLowerCase();
}

function renderSearchPreservingInput() {
  const input = $("#q");
  const keepFocus = document.activeElement === input;
  const start = input?.selectionStart ?? 0;
  const end = input?.selectionEnd ?? start;
  const scrollTop = app.querySelector(".search-screen .page")?.scrollTop || 0;
  render();
  const nextPage = app.querySelector(".search-screen .page");
  if (nextPage && scrollTop) nextPage.scrollTop = scrollTop;
  if (keepFocus) {
    const nextInput = $("#q");
    nextInput?.focus({ preventScroll: true });
    nextInput?.setSelectionRange(start, end);
  }
}

function schedulePeopleSearch(query) {
  if (peopleSearchTimer) clearTimeout(peopleSearchTimer);
  peopleSearchTimer = null;
  if (api.authMode() !== "cloud" || query.length < 2) {
    peopleSearchRequestId++;
    peopleSearch = { query, status: "idle", profiles: [], error: "" };
    return;
  }
  if (peopleSearch.query === query && ["loading", "success", "error"].includes(peopleSearch.status)) return;

  const requestId = ++peopleSearchRequestId;
  peopleSearch = { query, status: "loading", profiles: [], error: "" };
  peopleSearchTimer = setTimeout(async () => {
    peopleSearchTimer = null;
    try {
      const result = await requestCloudApi(`/api/users/search?q=${encodeURIComponent(query)}`);
      if (!Array.isArray(result?.users)) throw new Error("Account search returned an invalid response.");
      if (requestId !== peopleSearchRequestId || peopleSearch.query !== query) return;
      peopleSearch = { query, status: "success", profiles: result.users, error: "" };
    } catch (error) {
      if (requestId !== peopleSearchRequestId || peopleSearch.query !== query) return;
      peopleSearch = { query, status: "error", profiles: [], error: error?.message || "Couldn’t search online accounts." };
    }
    if (tab === "search" && peopleSearchQuery(searchQ) === query) renderSearchPreservingInput();
  }, 250);
}

const DISCOVERY_CATEGORIES = [
  ["", "For You"], ["art", "Art"], ["gaming", "Gaming"], ["sports", "Sports"],
  ["music", "Music"], ["photography", "Photography"], ["fashion", "Fashion"],
  ["food", "Food"], ["travel", "Travel"], ["fitness", "Fitness"], ["tech", "Tech"], ["comedy", "Comedy"],
];
const DISCOVERY_CATEGORY_TERMS = {
  art: ["art", "design", "illustration"], gaming: ["gaming", "video games", "games"],
  sports: ["sports", "fitness", "running", "basketball", "football"], music: ["music", "singing", "production"],
  photography: ["photography", "photo", "camera"], fashion: ["fashion", "style", "beauty"],
  food: ["food", "cooking", "recipes"], travel: ["travel", "adventure"],
  fitness: ["fitness", "workout", "health", "running"], tech: ["tech", "technology", "coding"],
  comedy: ["comedy", "humor", "funny"],
};
const exploreEco = createExploreEcosystem({
  api, requestCloudApi, esc, ic, renderMediaUrl, isLocalMedia, automaticAvatar,
  renderSuggestedPerson: discoveryPersonMarkup,
  onTopicSelect: () => { searchQ = ""; discoveryFeedQuery = ""; },
  matchesHomeTopic: (post, topic) => matchesHomeTopicPost(post, topic, api.me()),
  openPostViewer: (...args) => openPostViewer(...args),
  navigateToProfile: id => navigateToProfile(id),
  selectPlace: place => selectPlace(place),
  openPlaces: query => openSearchPlaces(query),
  toast: message => toast(message),
  isActive: () => tab === "search" && (searchSection === "trending" || searchSection === "search") && !discoveryTopic,
  isViewing:()=>Boolean(viewer)&&(viewerSource==="explore"||viewerSource==="search"),
  rerender: () => {
    const page = document.querySelector(".search-screen .page");
    const top = page?.scrollTop || 0;
    renderSearchPreservingInput();
    const next = document.querySelector(".search-screen .page");
    if (next && top) next.scrollTop = top;
  },
});
const searchPlayback = createSearchPlaybackTracker({
  send: ({ videoId, queryText, watchTimeSeconds }) => requestCloudApi(`/api/videos/${encodeURIComponent(videoId)}/search-click`,
    { method: "POST", body: { queryText, watchTimeSeconds }, timeoutMs: 10000 }),
});
const videoSearchInsights = createInsightLoader({
  request: id => requestCloudApi(`/api/videos/${encodeURIComponent(id)}/search-insight`, { timeoutMs: 8000 }),
  onChange: id => {
    const insight = videoSearchInsights.get(id);
    if (!insight) return;
    app.querySelectorAll("[data-video-search-insight]").forEach(node => {
      if (node.dataset.videoSearchInsight !== id) return;
      const text = node.querySelector("[data-video-search-insight-text]");
      if (!text) return;
      const label = `Search "${insight.keyword}"`;
      text.textContent = label;
      node.setAttribute("aria-label", label);
      node.hidden = false;
    });
  },
});
let videoSearchInsightObserver = null;
function bindVideoSearchInsights(root = app) {
  videoSearchInsightObserver?.disconnect();
  videoSearchInsightObserver = null;
  if (api.authMode() !== "cloud" || !api.cloudAccountId()) return;
  const slots = [...root.querySelectorAll("[data-video-search-insight]")];
  if (!slots.length) return;
  if (typeof IntersectionObserver !== "function") {
    slots.forEach(slot => {
      const bounds = slot.getBoundingClientRect();
      if (bounds.bottom >= 0 && bounds.top <= window.innerHeight) {
        videoSearchInsights.request(slot.dataset.videoSearchInsight);
      }
    });
    return;
  }
  const scrollRoot = root.querySelector(".post-viewer-feed") || root.querySelector("#feed") || null;
  videoSearchInsightObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      videoSearchInsightObserver?.unobserve(entry.target);
      const slot = entry.target.matches?.("[data-video-search-insight]")
        ? entry.target
        : entry.target.querySelector?.("[data-video-search-insight]");
      if (slot) videoSearchInsights.request(slot.dataset.videoSearchInsight);
    }
  }, { root: scrollRoot, rootMargin: "140px" });
  slots.forEach(slot => videoSearchInsightObserver.observe(slot.closest(".clip") || slot));
}
function exploreIsCloud() {
  return api.authMode() === "cloud" && (searchSection === "trending" || searchSection === "search") && !discoveryTopic;
}
function discoveryOwnerKey() {
  return api.cloudAccountId() || api.me()?.id || "local";
}
function ensureDiscoveryOwner() {
  const owner = discoveryOwnerKey();
  if (owner === discoveryOwner) return;
  discoveryOwner = owner;
  discoveryTrendRequestId++;
  discoveryPeopleRequestId++;
  discoveryPlacesRequestId++;
  discoveryPlaceFeedRequestId++;
  discoveryTopicRequestId++;
  discoveryFeedRequestId++;
  if (discoveryPeopleTimer) clearTimeout(discoveryPeopleTimer);
  if (discoveryPlacesTimer) clearTimeout(discoveryPlacesTimer);
  if (discoveryPlaceFeedTimer) clearTimeout(discoveryPlaceFeedTimer);
  discoveryPeopleTimer = null;
  discoveryPlacesTimer = null;
  discoveryPlaceFeedTimer = null;
  discoveryTrends = { status: "idle", topics: [], error: "", fetchedAt: 0 };
  discoveryPeople = { key: "", status: "idle", suggestions: [], hasMore: false, nextOffset: 0, error: "", fetchedAt: 0 };
  discoveryPlaces = { key: "", status: "idle", places: [], error: "", fetchedAt: 0 };
  discoveryPlaceFeed = { key: "", status: "idle", posts: [], hasMore: false, nextOffset: 0, error: "", moreError: false, fetchedAt: 0 };
  discoveryTopic = "";
  discoveryTopicPosts = { topic: "", status: "idle", posts: [], hasMore: false, nextOffset: 0, error: "" };
  discoveryFeedQuery = "";
  discoveryHomeTopic = "all";
  searchExploreAllExpanded = false;
  searchExploreFeedsRequestId++;
  searchExploreFeeds = { owner, status: "idle", lists: [], pinned: [], error: "", fetchedAt: 0 };
}
function discoveryCompactNumber(value) {
  return new Intl.NumberFormat(undefined, { notation: "compact", maximumFractionDigits: 1 }).format(Number(value) || 0);
}
function searchExploreHomeIsVisible() {
  if (tab !== "search" || discoveryTopic) return false;
  return searchSection === "trending" && !discoveryFeedQuery.trim();
}
function loadSearchExploreFeeds(force = false) {
  ensureDiscoveryOwner();
  const owner = discoveryOwner;
  if (api.authMode() !== "cloud") {
    searchExploreFeeds = { owner, status: "unavailable", lists: [], pinned: [], error: "", fetchedAt: Date.now() };
    return;
  }
  if (!force && searchExploreFeeds.owner === owner && searchExploreFeeds.status === "loading") return;
  if (!force && searchExploreFeeds.owner === owner && searchExploreFeeds.status === "success" &&
      Date.now() - searchExploreFeeds.fetchedAt < 60_000) return;
  if (!force && searchExploreFeeds.owner === owner && searchExploreFeeds.status === "error" &&
      Date.now() - searchExploreFeeds.fetchedAt < 60_000) return;
  const requestId = ++searchExploreFeedsRequestId;
  searchExploreFeeds = { owner, status: "loading", lists: [], pinned: searchExploreFeeds.pinned, error: "", fetchedAt: 0 };
  void Promise.all([
    requestCloudApi("/api/community/lists"),
    requestCloudApi("/api/community/preferences"),
  ]).then(([catalog, settings]) => {
    if (requestId !== searchExploreFeedsRequestId || owner !== discoveryOwnerKey()) return;
    if (!Array.isArray(catalog?.lists) || !Array.isArray(settings?.preferences?.pinned)) {
      throw new Error("Public feeds returned an incomplete response.");
    }
    searchExploreFeeds = {
      owner,
      status: "success",
      lists: catalog.lists.filter(list => list?.isPublic === true && list.owned !== true),
      pinned: settings.preferences.pinned,
      error: "",
      fetchedAt: Date.now(),
    };
    if (searchExploreHomeIsVisible()) renderSearchPreservingInput();
  }).catch(() => {
    if (requestId !== searchExploreFeedsRequestId || owner !== discoveryOwnerKey()) return;
    searchExploreFeeds = { owner, status: "error", lists: [], pinned: [], error: "Public feeds couldn’t be loaded.", fetchedAt: Date.now() };
    if (searchExploreHomeIsVisible()) renderSearchPreservingInput();
  });
}
async function pinSearchExploreFeed(listId, button) {
  if (!listId || button?.disabled) return;
  const owner = discoveryOwnerKey();
  const list = searchExploreFeeds.lists.find(item => item.id === listId && item.isPublic === true);
  if (!list) return toast("This public feed is no longer available.");
  if (api.authMode() !== "cloud") return toast("Connect your online account to pin feeds.");
  if (button) button.disabled = true;
  try {
    const current = await requestCloudApi("/api/community/preferences");
    if (owner !== discoveryOwnerKey()) return;
    const preferences = current?.preferences;
    if (!Array.isArray(preferences?.pinned)) throw new Error("Feed settings could not be loaded.");
    const feedId = `list:${list.id}`;
    if (preferences.pinned.includes(feedId)) {
      searchExploreFeeds = { ...searchExploreFeeds, pinned: preferences.pinned };
      toast("This feed is already pinned.");
      renderSearchPreservingInput();
      return;
    }
    if (preferences.pinned.length >= 30) {
      toast("You’ve reached the 30 pinned feed limit.");
      return;
    }
    const pinned = [...preferences.pinned, feedId];
    await requestCloudApi("/api/community/preferences", {
      method: "PUT",
      body: {
        pinned,
        filters: preferences.filters || {},
        mutedWords: Array.isArray(preferences.mutedWords) ? preferences.mutedWords : [],
        mutedAccounts: Array.isArray(preferences.mutedAccounts) ? preferences.mutedAccounts : [],
      },
    });
    if (owner !== discoveryOwnerKey()) return;
    searchExploreFeeds = { ...searchExploreFeeds, pinned };
    toast("Feed pinned to Community.");
    renderSearchPreservingInput();
  } catch (error) {
    toast(error?.message || "This feed couldn’t be pinned.");
  } finally {
    if (button?.isConnected) button.disabled = false;
  }
}
function searchExploreLandingMarkup({ videoBrowseMarkup = "", compact = false } = {}) {
  const topicState = discoveryTrends;
  const feedState = searchExploreFeeds;
  const topicRows = (topicState.topics || []).slice(0, compact ? 6 : 12).map((topic, index) => {
    const value = String(topic.topic || "").replace(/^#/, "").trim();
    const momentum = topic.direction === "new" ? "New" : topic.direction === "rising"
      ? `+${Math.max(0, Number(topic.changePercent) || 0)}%`
      : topic.direction === "cooling" ? "Cooling" : "Active";
    return `<button class="search-explore-trend" type="button" data-trending-topic="${esc(value)}">
      <span class="search-explore-rank">${index + 1}</span>
      <span class="search-explore-trend-copy"><b>${esc(value || "Trending topic")}</b>
        <small>${discoveryCompactNumber(topic.postCount)} posts · ${discoveryCompactNumber(topic.creatorCount)} creators</small></span>
      <span class="search-explore-momentum ${esc(topic.direction || "steady")}">${esc(momentum)}</span>
    </button>`;
  }).join("");
  const feedCards = (feedState.lists || []).slice(0, compact ? 3 : 20).map(list => {
    const feedId = `list:${list.id}`;
    const pinned = feedState.pinned.includes(feedId);
    const username = String(list.owner?.username || "").replace(/^@/, "");
    const description = String(list.description || "").trim() || "Public posts from this feed’s listed members.";
    const members = Array.isArray(list.members) ? list.members.length : 0;
    return `<article class="search-explore-feed">
      <div class="search-explore-feed-copy">
        <h3>${esc(list.name || "Public feed")}</h3>
        <small>${username ? `Feed by @${esc(username)}` : "Public Community feed"}${members ? ` · ${discoveryCompactNumber(members)} members` : ""}</small>
        <p>${esc(description)}</p>
      </div>
      <button type="button" class="search-explore-pin" data-search-pin-feed="${esc(list.id)}" aria-pressed="${pinned}" ${pinned ? "disabled" : ""}>${pinned ? "Pinned" : "Pin feed"}</button>
    </article>`;
  }).join("");
  const trendContent = topicState.status === "loading" && !topicRows
    ? `<div class="search-explore-state" role="status">Loading trends…</div>`
    : topicState.status === "error"
      ? `<div class="search-explore-state" role="status">${esc(topicState.error || "Trending topics couldn’t be loaded.")} <button type="button" data-trends-retry>Try again</button></div>`
      : topicRows || `<div class="search-explore-state">Public trends will appear when enough posts are available.</div>`;
  const feedContent = feedState.status === "loading"
    ? `<div class="search-explore-state" role="status">Loading public feeds…</div>`
    : feedState.status === "error"
      ? `<div class="search-explore-state" role="status">${esc(feedState.error)} <button type="button" data-search-feeds-retry>Try again</button></div>`
      : feedState.status === "unavailable"
        ? `<div class="search-explore-state">Connect an online account to discover public feeds.</div>`
        : feedCards || `<div class="search-explore-state">No public feeds are available yet.</div>`;
  const trendHeading = compact
    ? `<button type="button" class="search-explore-heading-button" data-search-discovery-expand aria-expanded="false">Trending</button>`
    : "Trending";
  const feedHeading = compact
    ? `<button type="button" class="search-explore-heading-button" data-search-discovery-expand aria-expanded="false">Discover feeds</button>`
    : "Discover feeds";
  const expandLabel = compact ? "See all" : "Show less";
  const expanded = !compact;
  const trendSeeAll = `<button type="button" class="search-explore-see-all" data-search-discovery-expand aria-expanded="${expanded}" aria-label="${compact ? "Show all trends and public feeds" : "Show fewer trends and feeds"}">${expandLabel}</button>`;
  const feedSeeAll = `<button type="button" class="search-explore-see-all" data-search-discovery-expand aria-expanded="${expanded}" aria-label="${compact ? "Show all trends and public feeds" : "Show fewer trends and feeds"}">${expandLabel}</button>`;
  return `<div class="search-explore-home ${compact ? "search-explore-home--combined" : ""}">
    <section class="search-explore-section" aria-label="Trending">
      <header><h2>${trendHeading}</h2>${trendSeeAll}</header>
      <div class="search-explore-list ${compact ? "search-explore-trend-rail" : ""}" aria-label="Trending topics">${trendContent}</div>
    </section>
    <section class="search-explore-section" aria-label="Discover feeds">
      <header><h2>${feedHeading}</h2>${feedSeeAll}</header>
      <div class="search-explore-list">${feedContent}</div>
    </section>
    ${videoBrowseMarkup ? `<section class="search-explore-section search-explore-videos" aria-label="Videos to explore">
      <header><h2>Videos to explore</h2></header>${videoBrowseMarkup}
    </section>` : ""}
  </div>`;
}
function searchPlacesMapGlyph() {
  return `<svg class="search-place-map-mark" viewBox="0 0 28 28" aria-hidden="true" focusable="false"><path d="m3.5 7 5.3-2.3 10.2 2.8 5.5-2.3v15.7L19 23.2 8.8 20.4l-5.3 2.3V7Z" fill="none" stroke="#808a98" stroke-width="1.5" stroke-linejoin="round"/><path d="M8.8 4.7v15.7M19 7.5v15.7" fill="none" stroke="#a0a8b3" stroke-width="1.35"/><path d="M15.7 10.1c0 2.4-2.9 5.3-2.9 5.3s-2.9-2.9-2.9-5.3a2.9 2.9 0 1 1 5.8 0Z" fill="#1456d9" stroke="#fff" stroke-width="1"/><circle cx="12.8" cy="10.1" r="1" fill="#fff"/></svg>`;
}
function localTrendingTopics() {
  const now = Date.now();
  const cutoff = now - 48 * 60 * 60 * 1000;
  const currentCutoff = now - 24 * 60 * 60 * 1000;
  const topics = new Map();
  for (const post of api.posts()) {
    const createdAt = Number(post.createdAt ?? post.created ?? post.createdAtMs ?? 0);
    if (!createdAt || createdAt < cutoff) continue;
    const tags = new Set((post.tags || []).map(tag => String(tag).replace(/^#/, "").toLowerCase()).filter(Boolean));
    for (const topic of tags) {
      const stats = topics.get(topic) || { posts: new Set(), creators: new Set(), engagement: 0, previousPosts: 0 };
      if (createdAt >= currentCutoff) {
        stats.posts.add(post.id);
        stats.creators.add(post.author);
        stats.engagement += (post.likes?.length || 0) + (post.reposts?.length || 0) + (post.comments?.length || 0);
      } else stats.previousPosts++;
      topics.set(topic, stats);
    }
  }
  return [...topics.entries()].filter(([, stats]) => stats.posts.size >= 2 &&
    (stats.creators.size >= 2 || stats.posts.size >= 4))
    .map(([topic, stats]) => ({
      topic,
      postCount: stats.posts.size,
      creatorCount: stats.creators.size,
      engagementCount: stats.engagement,
      changePercent: stats.previousPosts ? Math.max(0, Math.round((stats.posts.size - stats.previousPosts) / stats.previousPosts * 100)) : 0,
      direction: !stats.previousPosts ? "new" : stats.posts.size > stats.previousPosts * 1.2 ? "rising"
        : stats.posts.size < stats.previousPosts * 0.8 ? "cooling" : "steady",
    })).sort((left, right) => right.postCount - left.postCount || right.engagementCount - left.engagementCount);
}
function ensureRecentSearches() {
  const owner = discoveryOwnerKey();
  if (owner === recentSearchOwner) return;
  recentSearchOwner = owner;
  try {
    const stored = JSON.parse(sessionStorage.getItem(`oldtime:recent-searches:${owner}`) || "[]");
    recentSearches = Array.isArray(stored)
      ? stored.filter(value => typeof value === "string").map(value => value.trim()).filter(Boolean).slice(0, 8)
      : [];
  } catch {
    recentSearches = [];
  }
}
function saveRecentSearch(query) {
  const value = String(query || "").trim().slice(0, 120);
  if (!value) return;
  ensureRecentSearches();
  recentSearches = [value, ...recentSearches.filter(item => item.toLowerCase() !== value.toLowerCase())].slice(0, 8);
  try {
    sessionStorage.setItem(`oldtime:recent-searches:${recentSearchOwner}`, JSON.stringify(recentSearches));
  } catch {}
}
function clearRecentSearches() {
  ensureRecentSearches();
  recentSearches = [];
  try {
    sessionStorage.removeItem(`oldtime:recent-searches:${recentSearchOwner}`);
  } catch {}
}
function searchLandingMarkup() {
  ensureRecentSearches();
  const recent = recentSearches.length
    ? `<section class="search-landing-section" aria-labelledby="search-recent-title">
        <div class="search-landing-heading"><h2 id="search-recent-title">Recent searches</h2><button type="button" data-search-recent-clear aria-label="Clear recent searches">${ic.trash}</button></div>
        <div class="search-recent-list">${recentSearches.map(value => `<button type="button" class="search-recent-chip" data-search-recent="${esc(value)}">${esc(value)}</button>`).join("")}</div>
      </section>`
    : "";
  const topics = (discoveryTrends.topics || []).map(item => ({
    label: String(item.topic || item.label || "").replace(/^#/, "").trim(),
  })).filter((item, index, all) => item.label && all.findIndex(other => other.label.toLowerCase() === item.label.toLowerCase()) === index).slice(0, 12);
  const suggestions = topics.map(item => `<button type="button" class="search-suggestion" data-search-suggestion="${esc(item.label)}">
      <span aria-hidden="true">·</span><span>${esc(item.label)}</span>
    </button>`).join("");
  const suggestedContent = suggestions
    ? `<div class="search-suggestion-list" aria-label="Suggested searches">${suggestions}</div>`
    : discoveryTrends.status === "loading"
      ? `<p class="search-landing-state" role="status">Finding current public topics…</p>`
      : discoveryTrends.status === "error"
        ? `<p class="search-landing-state" role="status">${esc(discoveryTrends.error || "Suggestions are temporarily unavailable.")}</p>`
        : `<p class="search-landing-state">Suggestions will update as public topics become active.</p>`;
  return `<div class="search-landing">${recent}<section class="search-landing-section" aria-labelledby="search-suggested-title">
      <div class="search-landing-heading"><h2 id="search-suggested-title">You may like</h2></div>${suggestedContent}
    </section><div class="search-voice-search">
      <p data-voice-search-status>Hold to speak</p>
      <button type="button" data-voice-search aria-label="Hold to speak to search" aria-pressed="false">${ic.mic}</button>
    </div></div>`;
}
function loadDiscoveryTrends(force = false) {
  ensureDiscoveryOwner();
  if (api.authMode() !== "cloud") {
    if (discoveryTrends.status !== "success" || force) {
      discoveryTrends = { status: "success", topics: localTrendingTopics(), error: "", fetchedAt: Date.now() };
    }
    return;
  }
  if (!force && discoveryTrends.status === "loading") return;
  if (!force && discoveryTrends.status === "success" && Date.now() - discoveryTrends.fetchedAt < 60_000) return;
  if (!force && discoveryTrends.status === "error" && Date.now() - discoveryTrends.fetchedAt < 60_000) return;
  const requestId = ++discoveryTrendRequestId;
  discoveryTrends = { ...discoveryTrends, status: "loading", error: "" };
  void requestCloudApi("/api/discovery/trending").then(result => {
    if (requestId !== discoveryTrendRequestId || !Array.isArray(result?.topics)) return;
    discoveryTrends = { status: "success", topics: result.topics, error: "", fetchedAt: Date.now() };
    if (tab === "search" && !discoveryTopic &&
        (searchSection === "trending" || searchSection === "search" && !searchQ.trim())) renderSearchPreservingInput();
  }).catch(() => {
    if (requestId !== discoveryTrendRequestId) return;
    discoveryTrends = { ...discoveryTrends, status: "error", error: "Trending topics could not be loaded.", fetchedAt: Date.now() };
    if (tab === "search" && !discoveryTopic &&
        (searchSection === "trending" || searchSection === "search" && !searchQ.trim())) renderSearchPreservingInput();
  });
}
function localPeopleSuggestions(query, category) {
  const me = api.me();
  if (!me) return [];
  const following = new Set(me.following || []);
  const ownInterests = new Set((me.interests || []).map(value => String(value).toLowerCase()));
  const city = me.profileVisibility?.city === false ? "" : String(me.city || "").trim().toLowerCase();
  const needles = DISCOVERY_CATEGORY_TERMS[category] || [];
  return api.db().users.filter(user => user.id !== me.id && !following.has(user.id) &&
    user.isPrivate !== true && user.private !== true && !api.blocked(me.id, user.id))
    .map(user => {
      const interests = (user.profileVisibility?.interests === false ? [] : user.interests || [])
        .map(value => String(value).toLowerCase());
      const sharedInterests = [...ownInterests].filter(interest => interests.includes(interest)).slice(0, 3);
      const matchesQuery = !query || [user.username, user.name, ...interests].some(value => String(value || "").toLowerCase().includes(query));
      const matchesCategory = !needles.length || interests.some(interest => needles.some(needle => interest.includes(needle)));
      const sameCity = Boolean(city && user.profileVisibility?.city !== false &&
        String(user.city || "").trim().toLowerCase() === city);
      const mutualFollowCount = (user.following || []).filter(id => following.has(id)).length;
      return { profile: {
        id: user.id, username: user.username, displayName: user.name || user.username,
        avatar: user.avatar, bio: user.bio, city: user.profileVisibility?.city === false ? undefined : user.city,
        interests: user.profileVisibility?.interests === false ? undefined : user.interests,
      }, mutualFollowCount, sharedInterests, sameCity,
      reason: mutualFollowCount ? "mutual-followers" : sharedInterests.length ? "shared-interests"
        : sameCity ? "same-city" : "new-to-oldtime",
      score: mutualFollowCount * 3 + sharedInterests.length * 2 + Number(sameCity) };
    }).filter(person => matchesQueryAndCategory(person, query, needles))
    .sort((left, right) => right.score - left.score || left.profile.username.localeCompare(right.profile.username))
    .slice(0, 30).map(({ score: _score, ...person }) => person);
}
function matchesQueryAndCategory(person, query, needles) {
  const profile = person.profile;
  const interests = profile.interests || [];
  return (!query || [profile.username, profile.displayName, profile.bio, ...interests]
    .some(value => String(value || "").toLowerCase().includes(query))) &&
    (!needles.length || interests.some(interest => needles.some(needle => String(interest).toLowerCase().includes(needle))));
}
function scheduleDiscoveryPeople(query = discoveryPeopleQuery, category = discoveryPeopleCategory, force = false) {
  ensureDiscoveryOwner();
  if (discoveryPeopleTimer) clearTimeout(discoveryPeopleTimer);
  discoveryPeopleTimer = null;
  const normalizedQuery = String(query || "").trim().toLowerCase();
  const serverQuery = normalizedQuery.length >= 2 ? normalizedQuery : "";
  const key = `${discoveryOwner}|${category}|${serverQuery}`;
  if (!force && discoveryPeople.key === key && ["loading", "success"].includes(discoveryPeople.status)) return;
  const requestId = ++discoveryPeopleRequestId;
  if (api.authMode() !== "cloud") {
    const suggestions = localPeopleSuggestions(normalizedQuery, category);
    discoveryPeople = { key, status: "success", suggestions, hasMore: false, nextOffset: suggestions.length, error: "", fetchedAt: Date.now() };
    return;
  }
  discoveryPeople = { key, status: "loading", suggestions: [], hasMore: false, nextOffset: 0, error: "", fetchedAt: 0 };
  discoveryPeopleTimer = setTimeout(async () => {
    discoveryPeopleTimer = null;
    try {
      const params = new URLSearchParams({ limit: "30", offset: "0" });
      if (category) params.set("category", category);
      if (serverQuery) params.set("query", serverQuery);
      const result = await requestCloudApi(`/api/discovery/people?${params}`);
      if (!Array.isArray(result?.suggestions)) throw new Error("Invalid people response.");
      if (requestId !== discoveryPeopleRequestId || discoveryPeople.key !== key) return;
      discoveryPeople = { key, status: "success", suggestions: result.suggestions, hasMore: result.hasMore === true,
        nextOffset: Number(result.nextOffset) || 0, error: "", fetchedAt: Date.now() };
    } catch {
      if (requestId !== discoveryPeopleRequestId || discoveryPeople.key !== key) return;
      discoveryPeople = { key, status: "error", suggestions: [], hasMore: false, nextOffset: 0,
        error: "People suggestions could not be loaded.", fetchedAt: 0 };
    }
    if (tab === "search" && searchSection === "people") renderSearchPreservingInput();
  }, 220);
}
function loadMoreDiscoveryPeople() {
  if (api.authMode() !== "cloud" || !discoveryPeople.hasMore || discoveryPeople.status === "loading") return;
  const key = discoveryPeople.key;
  const requestId = ++discoveryPeopleRequestId;
  const params = new URLSearchParams({ limit: "30", offset: String(discoveryPeople.nextOffset) });
  if (discoveryPeopleCategory) params.set("category", discoveryPeopleCategory);
  const normalizedQuery = discoveryPeopleQuery.trim().toLowerCase();
  if (normalizedQuery.length >= 2) params.set("query", normalizedQuery);
  discoveryPeople = { ...discoveryPeople, status: "loading", error: "" };
  void requestCloudApi(`/api/discovery/people?${params}`).then(result => {
    if (requestId !== discoveryPeopleRequestId || discoveryPeople.key !== key || !Array.isArray(result?.suggestions)) return;
    discoveryPeople = { ...discoveryPeople, status: "success",
      suggestions: [...discoveryPeople.suggestions, ...result.suggestions],
      hasMore: result.hasMore === true, nextOffset: Number(result.nextOffset) || discoveryPeople.nextOffset,
      fetchedAt: Date.now() };
    if (tab === "search" && searchSection === "people") renderSearchPreservingInput();
  }).catch(() => {
    if (requestId !== discoveryPeopleRequestId || discoveryPeople.key !== key) return;
    discoveryPeople = { ...discoveryPeople, status: "error", error: "More people could not be loaded." };
    if (tab === "search" && searchSection === "people") renderSearchPreservingInput();
  });
}
function loadDiscoveryTopicPosts(topic, append = false) {
  if (!topic) return;
  ensureDiscoveryOwner();
  const sameTopic = discoveryTopicPosts.topic === topic;
  if (!append && sameTopic && ["loading", "success", "error"].includes(discoveryTopicPosts.status)) return;
  if (append && (!sameTopic || !discoveryTopicPosts.hasMore || discoveryTopicPosts.status === "loading")) return;
  const requestId = ++discoveryTopicRequestId;
  const offset = append ? discoveryTopicPosts.nextOffset : 0;
  discoveryTopicPosts = {
    topic, status: "loading",
    posts: sameTopic ? discoveryTopicPosts.posts : [],
    hasMore: sameTopic && discoveryTopicPosts.hasMore,
    nextOffset: offset, error: "",
  };
  const load = api.authMode() === "cloud"
    ? requestCloudApi(`/api/discovery/trending/${encodeURIComponent(topic)}/posts?limit=20&offset=${offset}`)
    : Promise.resolve(null);
  void load.then(result => {
    let posts = result?.posts;
    let hasMore = result?.hasMore === true;
    let nextOffset = Number(result?.nextOffset) || 0;
    if (api.authMode() !== "cloud") {
      const matches = api.posts().filter(post => (post.tags || []).some(tag =>
        String(tag).replace(/^#/, "").toLowerCase() === topic.toLowerCase()));
      posts = matches.slice(offset, offset + 20).map(post => {
        const author = api.user(post.author);
        return {
          id: post.id, text: post.caption || "", createdAt: post.createdAt || post.created,
          author: { id: author?.id, username: author?.username || "member", displayName: author?.name || author?.username || "Oldtime member", avatar: author?.avatar },
          likeCount: post.likes?.length || 0, commentCount: post.comments?.length || 0,
        };
      });
      hasMore = offset + posts.length < matches.length;
      nextOffset = offset + posts.length;
    }
    if (requestId !== discoveryTopicRequestId || discoveryTopicPosts.topic !== topic) return;
    if (!Array.isArray(posts)) throw new Error("Invalid topic posts response.");
    discoveryTopicPosts = { topic, status: "success",
      posts: append ? [...discoveryTopicPosts.posts, ...posts] : posts,
      hasMore, nextOffset, error: "" };
    if (tab === "search" && discoveryTopic === topic) render();
  }).catch(() => {
    if (requestId !== discoveryTopicRequestId || discoveryTopicPosts.topic !== topic) return;
    discoveryTopicPosts = { ...discoveryTopicPosts, status: "error", error: "Posts for this topic could not be loaded." };
    if (tab === "search" && discoveryTopic === topic) render();
  });
}
function discoveryReasonLabel(person) {
  if (person.mutualFollowCount > 0) return `${person.mutualFollowCount} mutual ${person.mutualFollowCount === 1 ? "connection" : "connections"}`;
  if (person.sharedInterests?.length) return `You both like ${person.sharedInterests.slice(0, 2).join(" · ")}`;
  if (person.sameCity) return "In your area";
  return "New to Oldtime";
}
function trendingTopicMarkup(topic, index) {
  const momentum = topic.direction === "new" ? "New" : topic.direction === "rising"
    ? `+${topic.changePercent}%` : topic.direction === "cooling" ? "Cooling" : "Active";
  const summary = String(topic.summary || "").trim();
  return `<button class="discovery-trend-row" type="button" data-trending-topic="${esc(topic.topic)}">
    <span class="discovery-trend-rank">${index + 1}</span>
    <span class="discovery-trend-copy"><b>#${esc(topic.topic)}</b><small>${discoveryCompactNumber(topic.postCount)} posts · ${discoveryCompactNumber(topic.creatorCount)} creators</small>${summary ? `<small class="discovery-trend-summary">${esc(summary)}</small>` : ""}</span>
    <span class="discovery-trend-momentum ${esc(topic.direction)}">${esc(momentum)}</span><span class="discovery-trend-chevron" aria-hidden="true">›</span>
  </button>`;
}
function discoveryPersonMarkup(person) {
  const profile = person.profile || {};
  const id = api.authMode() === "cloud" ? api.cloudAuthorId(profile) : profile.id;
  const avatar = profile.avatar || automaticAvatar(profile.id || profile.username || "oldtime");
  const interests = (profile.interests || []).slice(0, 3);
  return `<article class="discovery-person">
    <button type="button" class="discovery-person-profile" data-discovery-profile="${esc(id)}">
       <img ${profileMediaSource(avatar)} alt="" loading="lazy" decoding="async" />
      <span class="discovery-person-copy"><b>${esc(profile.displayName || profile.username || "Oldtime member")}</b><small>@${esc(profile.username || "member")}</small>
      <span class="discovery-person-reason">${esc(discoveryReasonLabel(person))}</span>
      ${interests.length ? `<span class="discovery-person-interests">${interests.map(interest => `<i>${esc(interest)}</i>`).join("")}</span>` : ""}
      </span>
    </button>
    <div class="discovery-person-actions"><button type="button" class="discovery-view-profile" data-discovery-profile="${esc(id)}">View profile</button><button type="button" class="discovery-follow-button" data-discovery-follow="${esc(id)}" aria-label="Follow @${esc(profile.username || "member")}">Follow</button></div>
  </article>`;
}
function scheduleDiscoveryPlaces(query = discoveryPlaceQuery, force = false) {
  ensureDiscoveryOwner();
  const normalized = String(query || "").trim();
  const serverQuery = normalized.length >= 2 ? normalized : "";
  const key = `${discoveryOwner}|${serverQuery.toLowerCase()}`;
  const fresh = ["loading", "error"].includes(discoveryPlaces.status) ||
    (discoveryPlaces.status === "success" && Date.now() - discoveryPlaces.fetchedAt < 60_000);
  if (!force && discoveryPlaces.key === key &&
      ["loading", "success", "error"].includes(discoveryPlaces.status) && fresh) return;
  if (discoveryPlacesTimer) clearTimeout(discoveryPlacesTimer);
  discoveryPlacesTimer = null;
  if (api.authMode() !== "cloud") {
    discoveryPlaces = { key, status: "error", places: [], error: "Connect your online account to explore tagged places.", fetchedAt: 0 };
    return;
  }
  const requestId = ++discoveryPlacesRequestId;
  discoveryPlaces = { key, status: "loading", places: [], error: "", fetchedAt: 0 };
  discoveryPlacesTimer = setTimeout(async () => {
    discoveryPlacesTimer = null;
    try {
      const params = new URLSearchParams();
      if (serverQuery) params.set("q", serverQuery);
      if(!serverQuery&&placesLocationCoordinates)for(const [key,value] of Object.entries(placesLocationCoordinates))params.set(key,String(value));
      const suffix = params.size ? `?${params}` : "";
      const [tagged,mapped] = await Promise.allSettled([
        requestCloudApi(`/api/places/${serverQuery?"discovery":"landing"}${suffix}`),
        mappedPlaceSuggestions(normalized,requestCloudApi),
      ]);
      if(tagged.status==="rejected"&&mapped.status==="rejected")throw tagged.reason;
      const result=tagged.status==="fulfilled"?tagged.value:{places:[]};
      if (!Array.isArray(result?.places)) throw new Error("Place discovery returned an invalid response.");
      if (requestId !== discoveryPlacesRequestId || discoveryPlaces.key !== key) return;
      discoveryPlaces = { key, status: "success", landing:result.landing||null, places: mergePlaceResults(result.places,mapped.status==="fulfilled"?mapped.value:[]),
        error: mapped.status==="rejected" ? "Place search is busy. Please try again in a moment." : "", fetchedAt: Date.now() };
    } catch {
      if (requestId !== discoveryPlacesRequestId || discoveryPlaces.key !== key) return;
      discoveryPlaces = { key, status: "error", places: [], error: "Places couldn’t be loaded.", fetchedAt: 0 };
    }
    if (tab === "search" && searchSection === "places") renderSearchPreservingInput();
  }, 500);
}
function scheduleDiscoveryPlaceFeed(query = discoveryPlaceQuery, force = false) {
  ensureDiscoveryOwner();
  const normalized = String(query || "").trim();
  const serverQuery = normalized.length >= 2 ? normalized : "";
  const key = `${discoveryOwner}|${serverQuery.toLowerCase()}`;
  const fresh = discoveryPlaceFeed.key === key &&
    (discoveryPlaceFeed.status === "loading" ||
      discoveryPlaceFeed.status === "loadingMore" ||
      discoveryPlaceFeed.status === "error" ||
      (discoveryPlaceFeed.status === "ready" && Date.now() - discoveryPlaceFeed.fetchedAt < 60_000));
  if (!force && fresh) return;
  if (discoveryPlaceFeedTimer) clearTimeout(discoveryPlaceFeedTimer);
  discoveryPlaceFeedTimer = null;
  if (api.authMode() !== "cloud") {
    discoveryPlaceFeed = { key, status: "error", posts: [], hasMore: false, nextOffset: 0,
    error: "Connect your online account to browse public place posts.", moreError: false, fetchedAt: Date.now() };
    return;
  }
  discoveryPlaceFeedRequestId++;
  discoveryPlaceFeed = { key, status: "loading", posts: [], hasMore: false, nextOffset: 0,
    error: "", moreError: false, fetchedAt: 0 };
  discoveryPlaceFeedTimer = setTimeout(() => {
    discoveryPlaceFeedTimer = null;
    void loadDiscoveryPlaceFeed({ query: serverQuery, force: true });
  }, 350);
}
async function loadDiscoveryPlaceFeed({ query = discoveryPlaceQuery, append = false, force = false } = {}) {
  ensureDiscoveryOwner();
  const normalized = String(query || "").trim();
  const serverQuery = normalized.length >= 2 ? normalized : "";
  const key = `${discoveryOwner}|${serverQuery.toLowerCase()}`;
  if (append && (discoveryPlaceFeed.key !== key || discoveryPlaceFeed.status === "loadingMore" || !discoveryPlaceFeed.hasMore)) return;
  const fresh = discoveryPlaceFeed.key === key &&
    (discoveryPlaceFeed.status === "loading" ||
      (discoveryPlaceFeed.status === "ready" && Date.now() - discoveryPlaceFeed.fetchedAt < 60_000));
  if (!append && !force && fresh) return;
  if (discoveryPlaceFeedTimer) clearTimeout(discoveryPlaceFeedTimer);
  discoveryPlaceFeedTimer = null;
  if (api.authMode() !== "cloud") {
    discoveryPlaceFeed = { key, status: "error", posts: [], hasMore: false, nextOffset: 0,
      error: "Connect your online account to browse public place posts.", moreError: false, fetchedAt: Date.now() };
    if (tab === "search" && searchSection === "places") renderSearchPreservingInput();
    return;
  }
  const requestId = ++discoveryPlaceFeedRequestId;
  const offset = append ? discoveryPlaceFeed.nextOffset : 0;
  discoveryPlaceFeed = { ...discoveryPlaceFeed, key, status: append ? "loadingMore" : "loading",
    error: "", moreError: false, ...(append ? {} : { posts: [], hasMore: false, nextOffset: 0 }) };
  const params = new URLSearchParams({ offset: String(offset), limit: "18" });
  if (serverQuery) params.set("q", serverQuery);
  try {
    const result = await requestCloudApi(`/api/places/feed?${params}`);
    if (requestId !== discoveryPlaceFeedRequestId || discoveryPlaceFeed.key !== key) return;
    const posts = (Array.isArray(result?.posts) ? result.posts : []).map(post => {
      const media = Array.isArray(post.media) ? post.media : [];
      const video = media.some(item => String(item?.contentType || "").startsWith("video/"));
      return {
        ...post,
        caption: post.text || "",
        created: post.createdAt,
        kind: media.length > 1 ? "carousel" : video ? "video" : media.length ? "photo" : "text",
        media: postMediaReferences({ media }),
        mediaPosters: media.map(item => {
          const poster = item?.thumbnailReference || item?.thumbnailUrl || null;
          return poster && !isDefaultAvatarMediaReference(poster) ? poster : null;
        }),
        author: post.author ? { ...post.author, avatar: post.author.avatar || "" } : null,
      };
    });
    const combined = append
      ? [...discoveryPlaceFeed.posts, ...posts.filter(post => !discoveryPlaceFeed.posts.some(old => old.id === post.id))]
      : posts;
    discoveryPlaceFeed = {
      key, status: "ready", posts: combined, hasMore: result?.hasMore === true,
      nextOffset: Number.isSafeInteger(result?.nextOffset) ? result.nextOffset : offset + posts.length,
      error: "", moreError: false, fetchedAt: Date.now(),
    };
  } catch {
    if (requestId !== discoveryPlaceFeedRequestId || discoveryPlaceFeed.key !== key) return;
    discoveryPlaceFeed = { ...discoveryPlaceFeed, status: discoveryPlaceFeed.posts.length ? "ready" : "error",
      error: "Public place posts couldn’t be loaded.", moreError: append, fetchedAt: Date.now() };
  }
  if (requestId === discoveryPlaceFeedRequestId && tab === "search" && searchSection === "places") renderSearchPreservingInput();
}
function isCommunitySurfaceMediaPost(post) {
  return ["community", "both"].includes(post?.destination) && profilePostMedia(post).length > 0;
}
function discoveryFeedSource() {
  const posts = api.authMode() === "cloud"
    ? api.cloudDiscoveryFeedPosts()
    : api.posts();
  return posts.filter(post => !isCommunitySurfaceMediaPost(post) && isFeedHomePost(post) && profilePostMedia(post).length);
}
function loadDiscoveryFeed(force = false) {
  ensureDiscoveryOwner();
  if (api.authMode() !== "cloud") return;
  const status = api.cloudDiscoveryFeedStatus();
  if (status.loading || (!force && status.loaded)) return;
  const requestId = ++discoveryFeedRequestId;
  void api.refreshCloudDiscoveryFeed({ force }).then(() => {
    if (requestId !== discoveryFeedRequestId || tab !== "search" || searchSection !== "trending") return;
    renderSearchPreservingInput();
  }).catch(() => {
    if (requestId !== discoveryFeedRequestId || tab !== "search" || searchSection !== "trending") return;
    renderSearchPreservingInput();
  });
}
function loadMoreDiscoveryFeed() {
  if (api.authMode() !== "cloud") return;
  const status = api.cloudDiscoveryFeedStatus();
  if (status.loading || !status.hasMore) return;
  const requestId = ++discoveryFeedRequestId;
  void api.loadMoreCloudDiscoveryFeed().then(() => {
    if (requestId !== discoveryFeedRequestId || tab !== "search" || searchSection !== "trending") return;
    renderSearchPreservingInput();
  }).catch(() => {
    if (requestId !== discoveryFeedRequestId || tab !== "search" || searchSection !== "trending") return;
    renderSearchPreservingInput();
  });
}
function isDiscoveryVideoPost(post) {
  return post?.kind === "video" || post?.mediaTypes?.some(type => String(type).startsWith("video/"));
}
function discoveryFeedTile(post) {
  const media = profilePostMedia(post)[0] || "";
  const isVideo = Boolean(media) && isDiscoveryVideoPost(post);
  const localAttrs = isLocalMedia(media)
    ? `data-local-media="${esc(media)}" data-local-media-owner="${esc(post.author)}"`
    : `src="${esc(renderMediaUrl(media))}"`;
  const rawPoster = post.mediaPosters?.[0];
  const poster = isDefaultAvatarMediaReference(rawPoster) ? "" : rawPoster;
  const caption = String(post.caption || post.text || "").trim();
  const label = caption ? caption.slice(0, 100) : isVideo ? "Open video post" : "Open photo post";
  const mediaMarkup = post.creativeProject
    ? creativeMediaMarkup(post, esc, false, true)
    : isVideo
      ? `<video class="explore-feed-video" ${localAttrs}${poster ? ` poster="${esc(renderMediaUrl(poster))}"` : ""} muted playsinline preload="metadata"></video>`
      : `<img class="explore-feed-image" ${localAttrs} alt="" loading="lazy" />`;
  const videoTile = isVideo && !post.creativeProject;
  if (videoTile) {
    const author = post.author && typeof post.author === "object" ? post.author : {};
    const authorId = String(author.id || post.authorId || "");
    const authorName = String(author.displayName || author.name || author.username || "Oldtime member");
    const avatar = author.avatar ? profileMediaSource(author.avatar) : "";
    const likes = Number(post.likeCount ?? post.likes?.length ?? 0);
    return `<article class="explore-video-card places-post">
      <button type="button" class="places-post-main explore-video-main" data-discovery-feed-post="${esc(post.id)}" aria-label="${esc(`${label}, video`)}">
        <span class="places-post-media">
          ${mediaMarkup}
          <span class="places-post-type" aria-hidden="true">${ic.playFilled}</span>
        </span>
      </button>
      <div class="places-post-detail">
        ${caption ? `<p class="places-post-caption">${esc(caption)}</p>` : ""}
        <div class="places-post-byline">
          ${authorId
            ? `<button type="button" class="places-post-author" data-profile="${esc(authorId)}">${avatar ? `<img ${avatar} alt="" loading="lazy" decoding="async">` : ""}<span>${esc(authorName)}</span></button>`
            : `<span class="places-post-author">${avatar ? `<img ${avatar} alt="" loading="lazy" decoding="async">` : ""}<span>${esc(authorName)}</span></span>`}
          <span class="places-post-stats" aria-label="${discoveryCompactNumber(likes)} likes"><span aria-hidden="true">♡</span> ${discoveryCompactNumber(likes)}</span>
        </div>
      </div>
    </article>`;
  }
  return `<button type="button" class="explore-feed-tile" data-discovery-feed-post="${esc(post.id)}" aria-label="${esc(`${label}${isVideo ? ", video" : ""}`)}">
    ${mediaMarkup}
    ${isVideo ? `<span class="explore-feed-play" aria-hidden="true">${ic.playFilled}</span>` : ""}
  </button>`;
}
function localSearchResultsMarkup(query) {
  const q = String(query || "").trim().toLowerCase().replace(/^[@#]/, "");
  const me = api.me();
  const blocked = user => Boolean(me && api.blocked(me.id, user.id));
  const people = api.db().users.filter(user => user.id !== me?.id && user.isPrivate !== true && user.private !== true && !blocked(user))
    .filter(user => !q || [user.username, user.name, user.bio, ...(user.interests || [])]
      .some(value => String(value || "").toLowerCase().includes(q)))
    .slice(0, 6)
    .map(user => ({ profile: {
      id: user.id, username: user.username, displayName: user.name || user.username, avatar: user.avatar,
      bio: user.bio, interests: user.profileVisibility?.interests === false ? undefined : user.interests,
    }, reason: "new-to-oldtime", mutualFollowCount: 0, sharedInterests: [] }));
  const topics = localTrendingTopics().filter(topic => !q || topic.topic.includes(q)).slice(0, 4);
  const posts = discoveryFeedSource().filter(post => !isCommunitySurfaceMediaPost(post) &&
    Array.isArray(post.media) && post.media.length > 0 &&
    (!q || `${post.caption || post.text || ""} ${(post.tags || []).join(" ")} ${post.place?.label || ""}`.toLowerCase().includes(q)))
    .slice(0, 6);
  const sections = [];
  if (people.length) {
    sections.push(`<section class="xe-section"><h2>People</h2><div class="xe-people-list xe-people-card-grid">${people.map(discoveryPersonMarkup).join("")}</div></section>`);
  }
  if (topics.length) {
    sections.push(`<section class="xe-section"><h2>${q ? "Topics" : "Trending topics"}</h2>${topics.map(trendingTopicMarkup).join("")}</section>`);
  }
  if (posts.length) {
    sections.push(`<section class="xe-section"><h2>Posts</h2><div class="xe-grid" aria-label="Search posts">${posts.map(discoveryFeedTile).join("")}</div></section>`);
  }
  if (!sections.length) sections.push(`<div class="xe-empty"><b>${q ? `Nothing found for “${esc(q)}”` : "Nothing to show yet"}</b><p>${q ? "Try another name, topic, post, or place." : "Search for a name, topic, post, or place."}</p></div>`);
  return sections.join("");
}
function search() {
  ensureDiscoveryOwner();
  ensureRecentSearches();
  const showSearchLanding = searchSection === "search" && !searchQ.trim() && !exploreEco.currentTopic();
  if (showSearchLanding) loadDiscoveryTrends();
  if (searchSection === "trending" && !discoveryTopic && api.authMode() !== "cloud") loadDiscoveryFeed();
  if (searchSection === "places") {
    scheduleDiscoveryPlaces();
    scheduleDiscoveryPlaceFeed();
    requestAnimationFrame(() => {
      if (tab !== "search" || searchSection !== "places") return;
      mountPlaceDetailMap(discoveryPlaceMapVisible ? app.querySelector("[data-search-place-map]") : null);
    });
  } else if (placeDetailMapHost?.hasAttribute("data-search-place-map")) {
    disposePlaceDetailMap();
  }

  const me = api.me();
  const q = searchQ.trim().toLowerCase().replace(/^[@#]/, "");
  let body = "";
  let input = "";
  let exploreTopics = [];
  let exploreTopicOptions = [];
  let exploreHiddenTopics = [];
  let exploreActiveTopic = "";
  if (searchSection === "trending" && discoveryTopic) {
    loadDiscoveryTopicPosts(discoveryTopic);
    const state = discoveryTopicPosts;
    const topicVideos = state.posts.filter(isDiscoveryVideoPost);
    body = `<button type="button" class="discovery-topic-back" data-topic-back>‹ <span>Trending</span></button>
      <div class="discovery-topic-title"><span>#${esc(discoveryTopic)}</span><small>Public videos · recent activity</small></div>
      ${state.status === "loading" && !state.posts.length ? `<div class="discovery-state" role="status">Loading videos…</div>` : ""}
      ${state.status === "error" ? `<div class="discovery-state" role="status">Videos for this topic could not be loaded. <button class="discovery-retry" type="button" data-topic-retry>Try again</button></div>` : ""}
      ${state.status === "success" && !topicVideos.length ? `<div class="discovery-state" role="status">No public videos are available for this topic right now.</div>` : ""}
      <div class="explore-feed-grid discovery-topic-posts" aria-label="Videos in this topic">${topicVideos.map(discoveryFeedTile).join("")}</div>
      ${state.hasMore ? `<button type="button" class="discovery-load-more" data-topic-more ${state.status === "loading" ? "disabled" : ""}>${state.status === "loading" ? "Loading…" : "Load more videos"}</button>` : ""}`;
  } else if (showSearchLanding) {
    input = `<label class="search-explore-search">${ic.search}<input class="search" id="q" type="search" maxlength="120" placeholder="Search people, posts, topics, or places" aria-label="Search people, posts, topics, or places" value="" autocomplete="off" /></label>`;
    body = searchLandingMarkup();
  } else if (exploreIsCloud() && searchSection !== "places") {
    ({ input, body, topics: exploreTopics, topicOptions: exploreTopicOptions,
      hiddenTopics: exploreHiddenTopics, activeTopic: exploreActiveTopic } = exploreEco.markup({
      homeTopic: discoveryHomeTopic,
      searching: searchSection === "search",
    }));
  } else if (searchSection === "search") {
    input = `<label class="search-explore-search">${ic.search}<input class="search" id="q" type="search" maxlength="120" placeholder="Search people, posts, topics, or places" aria-label="Search people, posts, topics, or places" value="${esc(searchQ)}" autocomplete="off" /></label>`;
    body = searchQ.trim() ? localSearchResultsMarkup(searchQ) : searchLandingMarkup();
  } else if (searchSection === "trending") {
    const posts = discoveryFeedSource();
    const visiblePosts = posts.filter(post => isDiscoveryVideoPost(post) && matchesDiscoveryPost(post, {
      query: discoveryFeedQuery,
    }) && matchesHomeTopicPost(post, discoveryHomeTopic, me));
    const status = api.authMode() === "cloud"
      ? api.cloudDiscoveryFeedStatus()
      : { loaded: true, loading: false, error: "", hasMore: false };
    input = `<label class="discovery-search-wrap explore-feed-search">${ic.search}<input class="search discovery-search" id="q" type="search" placeholder="Search videos" value="${esc(discoveryFeedQuery)}" aria-label="Search videos" /></label>`;
    body = `${status.loading && !posts.length ? `<div class="ot-duo-loader is-page" role="status" aria-label="Loading Explore posts"><span class="ot-duo-loader-stage" aria-hidden="true"><i class="ot-duo-dot is-a"></i><i class="ot-duo-dot is-b"></i></span></div>` : ""}
      ${status.error && !posts.length ? `<div class="discovery-state" role="status">Explore posts couldn’t be loaded. <button type="button" class="discovery-retry" data-discovery-feed-retry>Try again</button></div>` : ""}
      ${!status.loading && !status.error && !visiblePosts.length ? `<div class="discovery-empty explore-feed-empty"><b>${posts.some(isDiscoveryVideoPost) ? "No matching videos" : "No videos to explore yet"}</b><p>${posts.some(isDiscoveryVideoPost) ? "Try another word or interest." : "Public videos will appear here."}</p></div>` : ""}
      ${visiblePosts.length ? `<div class="discovery-section-heading explore-discover-heading"><h2>Videos for you</h2><span>Public videos</span></div>` : ""}
      <div class="explore-feed-grid" aria-label="Explore videos">${visiblePosts.map(discoveryFeedTile).join("")}</div>
      ${status.error && posts.length ? `<div class="discovery-state explore-feed-load-state" role="status">More posts couldn’t be loaded. <button type="button" class="discovery-retry" data-discovery-feed-retry>Try again</button></div>` : ""}
      ${status.hasMore ? `<button type="button" class="discovery-load-more explore-feed-more" data-discovery-feed-more ${status.loading ? "disabled" : ""}>${status.loading ? "Loading…" : "Load more"}</button>` : ""}`;
  } else if (searchSection === "places") {
    input = `<label class="discovery-search-wrap">${ic.search}<input class="search discovery-search" id="q" type="search" placeholder="Search places" aria-label="Search places" value="${esc(discoveryPlaceQuery)}" /></label>`;
    body = renderDiscoveryPlaces({
      landing: discoveryPlaces.landing || (!discoveryPlaceQuery.trim()?{loved:[],nearby:[],suggested:[],trending:[]}:null),
      location: {status:nearbyLocationStatus==="located"?"granted":nearbyLocationStatus,label:placesBrowse.locationLabel},
      places: discoveryPlaces.places.map(item => ({
        ...item,
        previewReference: item.previewReference || null,
      })),
      loading: discoveryPlaces.status === "loading" || discoveryPlaces.status === "idle",
      error: discoveryPlaces.error || "",
      query: discoveryPlaceQuery,
      feed: discoveryPlaceFeed,
      mapVisible: discoveryPlaceMapVisible,
      showMap: true,
      showMapToggle: false,
      showLanding: false,
      showPlaceResults: Boolean(discoveryPlaceQuery.trim()),
      renderPostCard: placeSearchTimelineCard,
    });
  } else {
    const videos = api.posts().filter(post => !isCommunitySurfaceMediaPost(post) && isDiscoveryVideoPost(post) &&
      (!q || String(post.caption || post.text || "").toLowerCase().includes(q) ||
        (post.tags || []).some(tag => String(tag).toLowerCase().includes(q))))
      .filter(post => matchesHomeTopicPost(post, discoveryHomeTopic, me));
    input = `<input class="search" id="q" type="search" placeholder="Search Oldtime" aria-label="Search Oldtime" value="${esc(searchQ)}" />`;
    body = `<div class="explore-feed-grid" aria-label="Search videos">${videos.slice(0, 24).map(discoveryFeedTile).join("")}</div>
      ${!videos.length ? `<div class="empty"><b>${q ? "No matching videos" : "No videos to explore yet"}</b><p>${q ? "Try another word or interest." : "Public videos will appear here."}</p></div>` : ""}`;
  }
  const topicEntries = [{ id: "all", label: "For You", source: "home" }];
  const seenTopicIds = new Set(["all"]);
  const hiddenTopicIds = new Set(exploreHiddenTopics);
  let dynamicTopicCount = 0;
  for (const topic of [...exploreTopics, ...exploreTopicOptions]) {
    const id = String(topic?.id || "").trim();
    const label = String(topic?.label || "").trim();
    if (!id || !label || seenTopicIds.has(id) || hiddenTopicIds.has(id) || dynamicTopicCount >= 12) continue;
    seenTopicIds.add(id);
    dynamicTopicCount++;
    topicEntries.push({ id, label, source: "explore" });
  }
  topicEntries.push(...HOME_TOPICS.filter(topic => topic.id !== "all" && !seenTopicIds.has(topic.id) && !hiddenTopicIds.has(topic.id))
    .map(topic => ({ ...topic, source: "home" })));
  const homeTopicTabs = !discoveryTopic && !["search", "places"].includes(searchSection) && !(exploreIsCloud() && exploreEco.isSearching())
    ? `<div class="discovery-home-topic-tabs" aria-label="Discover controls">
      <nav class="discovery-topic-scroll" role="tablist" aria-label="Discover topics">${topicEntries.map(topic => {
      const selected = topic.source === "explore"
        ? exploreActiveTopic === topic.id
        : !exploreActiveTopic && discoveryHomeTopic === topic.id;
      const action = topic.source === "explore"
        ? `data-discovery-explore-topic="${esc(topic.id)}"`
        : `data-discovery-home-topic="${esc(topic.id)}"`;
      return `<button type="button" class="discovery-category ${selected ? "on" : ""}" role="tab" aria-selected="${selected}" ${action}>${esc(topic.label)}</button>`;
    }).join("")}</nav>
      <button type="button" class="discovery-filter-button" id="discover-menu-toggle" aria-label="Discover filters and settings" aria-haspopup="menu" aria-controls="discover-browse-menu" aria-expanded="false">
        ${icon("sliders")}
      </button>
      <div class="discovery-browse-menu" id="discover-browse-menu" role="menu" aria-label="Discover options" hidden>
        ${exploreIsCloud() && searchSection === "trending" ? `<div class="discovery-browse-label" role="presentation">Video order</div>
          ${exploreEco.sortModes().map(([value, label]) => `<button type="button" role="menuitemradio" aria-checked="${exploreEco.currentSort() === value}" data-xe-sort="${value}">${exploreEco.currentSort() === value ? ic.check : ic.sort}<span>${esc(label)}</span></button>`).join("")}
          <div class="discovery-browse-separator" role="separator"></div>` : ""}
        ${exploreIsCloud() ? `<button type="button" role="menuitem" data-xe-tune aria-label="Customize Discover feed">${ic.feedPreferences}<span>Customize feed</span></button>` : ""}
      </div>
    </div>`
    : "";
  const videoPreviewRail = exploreIsCloud() && searchSection === "trending" && !discoveryTopic
    ? exploreEco.videoPreviewRailMarkup()
    : "";
  const searchHeaderPlaceholder = searchSection === "places"
    ? "Search places, people, posts, or topics"
    : "Search people, posts, topics, or places";
  const searchHeaderValue = searchSection === "places" ? discoveryPlaceQuery : searchSection === "trending" ? discoveryFeedQuery : searchQ;
  const searchHeaderInput = `<label class="search-explore-search">${ic.search}<input class="search" id="q" type="search" maxlength="120" enterkeyhint="search" placeholder="${searchHeaderPlaceholder}" aria-label="${searchHeaderPlaceholder}" value="${esc(searchHeaderValue)}" autocomplete="off" /></label>`;
  shell(`<section class="screen on search-screen"><div class="scroll page">
    <header class="community-header search-app-header">
      <button type="button" class="search-back-button" data-search-back aria-label="Back">${ic.back}</button>
      <form class="search-header-field" data-search-form role="search">
        <div class="search-header-control">${searchHeaderInput}<button type="submit" class="search-header-submit">Search</button></div>
      </form>
    </header>
    ${homeTopicTabs}
    ${videoPreviewRail}
    <div class="discovery-body">${body}</div>
  </div></section>`);
  app.querySelectorAll("[data-search-discovery-expand]").forEach(button => button.onclick = () => {
    searchExploreAllExpanded = !searchExploreAllExpanded;
    renderSearchPreservingInput();
  });
  const searchForm = app.querySelector("[data-search-form]");
  if (searchForm) searchForm.onsubmit = event => {
    event.preventDefault();
    const value = String($("#q")?.value || "").trim().slice(0, 120);
    if (!value) return;
    if (searchSection === "places") {
      discoveryPlaceQuery = value;
      searchQ = "";
      saveRecentSearch(value);
      scheduleDiscoveryPlaces(value, true);
      scheduleDiscoveryPlaceFeed(value, true);
    } else {
      searchQ = value;
      discoveryFeedQuery = "";
      saveRecentSearch(value);
      if (exploreIsCloud()) exploreEco.openSearch(value);
    }
    renderSearchPreservingInput();
  };
  app.querySelector("[data-search-back]")?.addEventListener("click", () => {
    if (!navigateBack()) {
      tab = "updates";
      profileId = null;
      viewer = null;
      viewerSource = "";
      render();
    }
  });
  const discoverMenuToggle = $("#discover-menu-toggle");
  const discoverMenu = $("#discover-browse-menu");
  if (discoverMenuToggle && discoverMenu) {
    const closeDiscoverMenu = ({ restoreFocus = false } = {}) => {
      discoverMenu.hidden = true;
      discoverMenuToggle.setAttribute("aria-expanded", "false");
      if (restoreFocus) discoverMenuToggle.focus();
    };
    discoverMenuToggle.onclick = () => {
      const opening = discoverMenu.hidden;
      discoverMenu.hidden = !opening;
      discoverMenuToggle.setAttribute("aria-expanded", String(opening));
      if (opening) discoverMenu.querySelector("button:not(:disabled)")?.focus();
    };
    const searchScreen = app.querySelector(".search-screen");
    searchScreen.addEventListener("click", event => {
      if (!event.target.closest(".discovery-home-topic-tabs")) closeDiscoverMenu();
    });
    searchScreen.addEventListener("keydown", event => {
      if (event.key === "Escape" && !discoverMenu.hidden) {
        event.preventDefault();
        closeDiscoverMenu({ restoreFocus: true });
        return;
      }
      if (!discoverMenu.hidden && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
        const items = [...discoverMenu.querySelectorAll("button:not(:disabled)")];
        if (!items.length) return;
        const current = items.indexOf(document.activeElement);
        const step = event.key === "ArrowDown" ? 1 : -1;
        const next = current < 0 ? (step > 0 ? 0 : items.length - 1) : (current + step + items.length) % items.length;
        event.preventDefault();
        items[next].focus();
      }
    });
    app.querySelectorAll("[data-xe-tune]").forEach(button => button.addEventListener("click", () => {
      closeDiscoverMenu();
    }));
  }
  const discoveryBack = $("#back");
  if (discoveryBack) discoveryBack.onclick = () => {
    if (discoveryTopic) { discoveryTopic = ""; discoveryTopicPosts = { topic: "", status: "idle", posts: [], hasMore: false, nextOffset: 0, error: "" }; render(); return; }
    if (!navigateBack()) { tab = "updates"; profileId = null; viewer = null; render(); }
  };
  const searchInput = $("#q");
  if (searchInput) searchInput.oninput = event => {
    const position = event.target.selectionStart;
    if (searchSection === "trending") discoveryFeedQuery = event.target.value;
    else if (searchSection === "places") discoveryPlaceQuery = event.target.value;
    else searchQ = event.target.value;
    renderSearchPreservingInput();
    $("#q")?.setSelectionRange(position, position);
  };
  const voiceButton = app.querySelector("[data-voice-search]");
  if (voiceButton) {
    const SpeechRecognitionApi = window.SpeechRecognition || window.webkitSpeechRecognition;
    const voiceStatus = app.querySelector("[data-voice-search-status]");
    if (typeof SpeechRecognitionApi !== "function") {
      voiceButton.disabled = true;
      voiceStatus.textContent = "Voice search isn’t supported here. Try your keyboard’s dictation.";
    } else {
      let recognition = null;
      let transcript = "";
      let speechError = "";
      const stopRecognition = () => {
        if (!recognition) return;
        try { recognition.stop(); } catch {}
      };
      const resetVoiceButton = () => {
        voiceButton.classList.remove("is-listening");
        voiceButton.setAttribute("aria-pressed", "false");
      };
      voiceButton.addEventListener("pointerdown", event => {
        event.preventDefault();
        if (recognition) return;
        const engine = new SpeechRecognitionApi();
        recognition = engine;
        transcript = "";
        speechError = "";
        engine.lang = navigator.language || "en-US";
        engine.continuous = false;
        engine.interimResults = true;
        engine.maxAlternatives = 1;
        engine.onstart = () => {
          voiceButton.classList.add("is-listening");
          voiceButton.setAttribute("aria-pressed", "true");
          voiceStatus.textContent = "Listening… Release to search.";
        };
        engine.onresult = resultEvent => {
          transcript = Array.from(resultEvent.results || [])
            .map(result => result?.[0]?.transcript || "").join(" ").trim();
        };
        engine.onerror = errorEvent => {
          speechError = errorEvent.error === "not-allowed" || errorEvent.error === "service-not-allowed"
            ? "Microphone access is off. Enable it in settings."
            : errorEvent.error === "network"
              ? "Voice search is unavailable. Try typing instead."
              : "Speech wasn’t detected. Hold to try again.";
        };
        engine.onend = () => {
          if (recognition !== engine) return;
          recognition = null;
          resetVoiceButton();
          const query = transcript.slice(0, 120);
          if (query) {
            searchSection = "search";
            searchQ = query;
            saveRecentSearch(query);
            if (exploreIsCloud()) exploreEco.openSearch(query);
            render();
          } else {
            voiceStatus.textContent = speechError || "No speech detected. Hold to try again.";
          }
        };
        try {
          voiceButton.setPointerCapture?.(event.pointerId);
          engine.start();
        } catch {
          recognition = null;
          resetVoiceButton();
          voiceStatus.textContent = "Voice search couldn’t start. Check your microphone permission.";
        }
      });
      voiceButton.addEventListener("pointerup", stopRecognition);
      voiceButton.addEventListener("pointercancel", stopRecognition);
      voiceButton.addEventListener("lostpointercapture", stopRecognition);
    }
  }
  app.querySelectorAll("[data-search-suggestion], [data-search-recent]").forEach(button => button.onclick = () => {
    const value = String(button.dataset.searchSuggestion || button.dataset.searchRecent || "").trim();
    if (!value) return;
    searchSection = "search";
    searchQ = value;
    saveRecentSearch(value);
    if (exploreIsCloud()) exploreEco.openSearch(value);
    render();
  });
  app.querySelector("[data-search-recent-clear]")?.addEventListener("click", () => {
    clearRecentSearches();
    renderSearchPreservingInput();
  });
  if (exploreIsCloud()) exploreEco.bind(app, { bindQuery: searchSection !== "places" });
  if (exploreIsCloud() && searchSection === "search") {
    const activeSearchInput = $("#q");
    if (activeSearchInput) activeSearchInput.oninput = event => {
      const position = event.target.selectionStart;
      searchQ = String(event.target.value || "").slice(0, 120);
      exploreEco.setQuery(searchQ);
      renderSearchPreservingInput();
      $("#q")?.setSelectionRange(position, position);
    };
  }
  $("#people-search-retry")?.addEventListener("click", () => { peopleSearch = { query: "", status: "idle", profiles: [], error: "" }; render(); });
  app.querySelectorAll("[data-tag]").forEach(button => button.onclick = () => { searchQ = button.dataset.tag; render(); });
  app.querySelectorAll("[data-profile]").forEach(button => button.onclick = event => {
    if (event.target.closest("[data-avatar-hit]")) openPersonAvatar(button.dataset.profile);
    else navigateToProfile(button.dataset.profile);
  });
  app.querySelectorAll("[data-open]").forEach(button => button.onclick = () => openPostViewer(button.dataset.open));
  app.querySelectorAll("[data-discovery-category]").forEach(button => button.onclick = () => {
    discoveryPeopleCategory = button.dataset.discoveryCategory;
    render();
  });
  app.querySelectorAll("[data-discovery-home-topic]").forEach(button => button.onclick = () => {
    const nextTopic = button.dataset.discoveryHomeTopic || "all";
    if (!HOME_TOPICS.some(topic => topic.id === nextTopic)) return;
    discoveryHomeTopic = nextTopic;
    if (["people", "places"].includes(searchSection)) searchSection = "trending";
    discoveryTopic = "";
    if (exploreIsCloud()) exploreEco.setTopic("");
    render();
  });
  app.querySelectorAll("[data-discovery-explore-topic]").forEach(button => button.onclick = () => {
    const nextTopic = button.dataset.discoveryExploreTopic || "";
    if (!nextTopic) return;
    discoveryHomeTopic = "all";
    if (["people", "places"].includes(searchSection)) searchSection = "trending";
    discoveryTopic = "";
    exploreEco.setTopic(nextTopic);
    render();
  });
  app.querySelectorAll("[data-discovery-feed-post]").forEach(button => button.onclick = async () => {
    const id = button.dataset.discoveryFeedPost;
    button.disabled = true;
    try {
      if (api.authMode() === "cloud") await api.loadCloudPost(id);
      const post = discoveryFeedSource().find(item => item.id === id);
      void post;
      openPostViewer(id, "", { source: "explore" });
    } catch (error) {
      button.disabled = false;
      toast(error?.message || "This post could not be opened.");
    }
  });
  app.querySelectorAll("[data-discovery-feed-retry]").forEach(button => button.onclick = () => loadDiscoveryFeed(true));
  app.querySelectorAll("[data-discovery-feed-more]").forEach(button => button.onclick = loadMoreDiscoveryFeed);
  app.querySelectorAll("[data-discovery-profile]").forEach(button => button.onclick = () => navigateToProfile(button.dataset.discoveryProfile));
  app.querySelectorAll("[data-discovery-follow]").forEach(button => button.onclick = async () => {
    button.disabled = true;
    discoveryPeople.key = "";
    await follow(button.dataset.discoveryFollow);
  });
  app.querySelectorAll("[data-trending-topic]").forEach(button => button.onclick = () => {
    discoveryTopic = button.dataset.trendingTopic;
    discoveryTopicPosts = { topic: discoveryTopic, status: "idle", posts: [], hasMore: false, nextOffset: 0, error: "" };
    render();
  });
  app.querySelectorAll("[data-topic-back]").forEach(button => button.onclick = () => {
    discoveryTopic = "";
    render();
  });
  app.querySelectorAll("[data-trends-retry]").forEach(button => button.onclick = () => loadDiscoveryTrends(true));
  app.querySelectorAll("[data-search-feeds-retry]").forEach(button => button.onclick = () => loadSearchExploreFeeds(true));
  app.querySelectorAll("[data-search-pin-feed]").forEach(button => button.onclick = () => {
    void pinSearchExploreFeed(button.dataset.searchPinFeed, button);
  });
  app.querySelectorAll("[data-people-retry]").forEach(button => button.onclick = () => scheduleDiscoveryPeople(discoveryPeopleQuery, discoveryPeopleCategory, true));
  app.querySelectorAll("[data-topic-retry]").forEach(button => button.onclick = () => {
    discoveryTopicPosts = { topic: discoveryTopic, status: "idle", posts: [], hasMore: false, nextOffset: 0, error: "" };
    render();
  });
  app.querySelectorAll("[data-topic-more]").forEach(button => button.onclick = () => loadDiscoveryTopicPosts(discoveryTopic, true));
  app.querySelectorAll("[data-discovery-post]").forEach(button => button.onclick = async () => {
    const id = button.dataset.discoveryPost;
    button.disabled = true;
    try {
      if (api.authMode() === "cloud") await api.loadCloudPost(id);
      openPostViewer(id, "", { source: "search" });
    } catch (error) { button.disabled = false; toast(error?.message || "This post could not be opened."); }
  });
  app.querySelectorAll("[data-people-more]").forEach(button => button.onclick = loadMoreDiscoveryPeople);
  app.querySelectorAll("[data-discovery-places-retry]").forEach(button => button.onclick = () => scheduleDiscoveryPlaces(discoveryPlaceQuery, true));
  app.querySelectorAll("[data-discovery-place-map-toggle]").forEach(button => button.onclick = () => {
    discoveryPlaceMapVisible = !discoveryPlaceMapVisible;
    render();
  });
  app.querySelectorAll("[data-discovery-place-feed-retry]").forEach(button => button.onclick = () => loadDiscoveryPlaceFeed({ query: discoveryPlaceQuery, force: true }));
  app.querySelectorAll("[data-discovery-place-feed-more]").forEach(button => button.onclick = () => loadDiscoveryPlaceFeed({ query: discoveryPlaceQuery, append: true }));
  app.querySelectorAll(".discovery-places [data-action=\"open-post\"]").forEach(button => button.onclick = async () => {
    const postId = button.dataset.postId;
    if (!postId) return;
    try {
      if (!api.post(postId)) await api.loadCloudPost(postId);
      openPostViewer(postId, "", {
        source: "places",
        sourcePostIds: discoveryPlaceFeed.posts.map(post => post.id),
      });
    } catch (error) {
      toast(error.message || "That post could not be opened.");
    }
  });
  app.querySelectorAll(".discovery-places [data-place-profile]").forEach(button => button.onclick = () => {
    navigateToProfile(button.dataset.placeProfile);
  });
  app.querySelectorAll(".discovery-places [data-action=\"select-place\"]").forEach(button => button.onclick = () => {
    tab = "updates";
    selectPlace({
      id: button.dataset.placeId,
      label: button.dataset.placeLabel,
      source: button.dataset.placeSource,
      lat: button.dataset.placeLat,
      lon: button.dataset.placeLon,
    });
  });
}

function notes() {
  const me = api.me();
  const db = api.db() || {};
  const requests = Array.isArray(db.requests) ? db.requests : [];
  const friendRequests = Array.isArray(db.friendRequests) ? db.friendRequests : [];
  const reqs = requests.filter(r => r?.to === me.id);
  const friendReqs = friendRequests.filter(r => r?.to === me.id && api.user(r.from));
  if (api.authMode() !== "cloud") mutate(db => {
    if (Array.isArray(db.notes)) db.notes.forEach(n => { if (n?.user === me.id) n.read = true; });
  });
  const status = notificationState();
  if (status.loaded && !status.loading && !status.error) {
    void readAccountNotifications().then(changed => { if (changed && tab === "notes") render(); })
      .catch(() => toast("Notification read status could not be saved. Try again."));
  }
  const allNotes = accountNotifications();
  const ownerNotes = (Array.isArray(allNotes) ? allNotes : [])
    .filter(note => note && typeof note === "object" && note.user === me.id);
  const pendingRequests = reqs.length + friendReqs.length;
  const activeFilter = notificationFilter || "all";
  const following = Array.isArray(me.following) ? me.following : [];
  const meFollowingSet = new Set(following);
  const mePendingSet = new Set(requests.filter(r => r?.from === me.id).map(r => r.to));

  const filterMatches = note => {
    if (activeFilter === "all" || activeFilter === "everything") return Boolean(notificationGroup(note));
    if (activeFilter === "mentions") {
      return ["mention", "post-mention", "post-tag", "comment-mention", "story-mention", "chat-mention"].includes(note?.kind);
    }
    if (activeFilter === "requests") return false;
    return filterNotificationGroup([note], activeFilter, following).length > 0;
  };

  const filteredNotes = ownerNotes
    .filter(filterMatches)
    .sort((a, b) => (b.created || 0) - (a.created || 0));

  const showRequestsInFeed = activeFilter === "requests" || activeFilter === "all";
  const filteredRequests = showRequestsInFeed ? reqs : [];
  const filteredFriendRequests = showRequestsInFeed ? friendReqs : [];

  const suggestedActors = (activeFilter === "all" || activeFilter === "followers")
    ? (Array.isArray(db.users) ? db.users : [])
      .filter(u => u && u.id !== me.id && !meFollowingSet.has(u.id) && !api.blocked(me.id, u.id) && !ownerNotes.some(n => n.actor === u.id && ["follow", "new-follower"].includes(n.kind)))
      .slice(0, 3)
    : [];

  const cutoffMs = Date.now() - 24 * 60 * 60 * 1000;
  const newNotes = filteredNotes.filter(n => !n.read || Number(n.created || 0) >= cutoffMs);
  const previousNotes = filteredNotes.filter(n => n.read && Number(n.created || 0) < cutoffMs);

  const badgeMarkup = kind => {
    if (["follow", "new-follower", "friend-accepted", "suggestion"].includes(kind)) {
      return `<span class="act-avatar-badge is-follow" aria-hidden="true">${ic.user}</span>`;
    }
    if (["like", "reaction", "comment-reaction", "story-reaction"].includes(kind)) {
      return `<span class="act-avatar-badge is-like" aria-hidden="true">${ic.heartOn}</span>`;
    }
    if (["repost", "share"].includes(kind)) {
      return `<span class="act-avatar-badge is-repost" aria-hidden="true">${ic.repost}</span>`;
    }
    return `<span class="act-avatar-badge is-reply" aria-hidden="true">${ic.comment}</span>`;
  };

  const renderActivityAvatar = (user, kind) => {
    const label = user?.username || user?.name || "member";
    const initial = String(label).trim().slice(0, 1).toUpperCase() || "O";
    const hasAvatar = Boolean(user?.avatar);
    return `<span class="act-avatar-wrap">
      <span class="act-avatar">
        <span class="act-avatar-initial" aria-hidden="true">${esc(initial)}</span>
        ${hasAvatar ? `<img ${profileMediaSource(user.avatar)} alt="" loading="lazy" decoding="async" />` : ""}
      </span>
      ${badgeMarkup(kind)}
    </span>`;
  };

  const renderNoteRow = n => {
    const actor = api.user(n.actor) || {};
    const handle = actor.username || actor.name || "someone";
    const ageText = ago(n.created);
    const isFollowKind = ["follow", "new-follower", "friend-accepted"].includes(n.kind);
    const isCollab = n.kind === "post-collaboration-invite";
    const targetPost = n.post ? api.post(n.post) : null;
    const postThumbRef = targetPost
      ? (targetPost.poster || targetPost.mediaPosters?.[0] || (Array.isArray(targetPost.media) ? (typeof targetPost.media[0] === "object" ? targetPost.media[0]?.poster || targetPost.media[0]?.reference || targetPost.media[0]?.url : targetPost.media[0]) : ""))
      : "";
    const snippet = targetPost?.caption ? String(targetPost.caption).trim().slice(0, 120) : "";
    const likesCount = Number(targetPost?.likeCount ?? targetPost?.likes?.length ?? 0);
    const commentsCount = Number(targetPost?.commentCount ?? targetPost?.comments?.length ?? 0);
    const repostsCount = Number(targetPost?.repostCount ?? targetPost?.remixCount ?? targetPost?.reposts?.length ?? 0);

    if (isCollab) {
      const noteId = String(n.id || "");
      return `<div class="act-row notification-row notification-collaboration-row ${n.read ? "" : "is-unread"}">
        <button type="button" class="act-row-avatar-btn" data-act-profile="${esc(n.actor || "")}" aria-label="View @${esc(handle)}'s profile">${renderActivityAvatar(actor, n.kind)}</button>
        <div class="act-row-main">
          <button type="button" class="act-row-copy notification-collaboration-message" data-note="${esc(n.id)}">
            <span class="act-row-topline"><b>${esc(handle)}</b><span class="act-row-age">${esc(ageText)}</span></span>
            <span class="act-row-sub">${esc(n.body || "Invited you to collaborate")}</span>
          </button>
          <div class="act-row-inline-actions">
             <button type="button" class="act-pill-btn is-primary" data-collab-invite="${esc(noteId.replace(/^collab:/, ""))}" data-collab-decision="accept">Accept</button>
             <button type="button" class="act-pill-btn is-muted" data-collab-invite="${esc(noteId.replace(/^collab:/, ""))}" data-collab-decision="decline">Decline</button>
          </div>
        </div>
      </div>`;
    }

    const subtitle = isFollowKind ? "Followed you" : String(n.body || "Interacted with you");
    const actorFollowed = n.actor && meFollowingSet.has(n.actor);
    const actorPending = n.actor && mePendingSet.has(n.actor);
    const rightControl = isFollowKind && n.actor && n.actor !== me.id
      ? `<button type="button" class="act-pill-btn${actorFollowed || actorPending ? " is-muted" : " is-primary"}" data-act-follow="${esc(n.actor)}" aria-pressed="${actorFollowed}">${actorFollowed ? "Following" : actorPending ? "Requested" : "Follow back"}</button>`
      : postThumbRef
        ? `<span class="act-row-right-media"><span class="act-row-dots" aria-hidden="true">···</span><img class="act-post-thumb" ${profileMediaSource(postThumbRef)} alt="" loading="lazy" decoding="async" /></span>`
        : "";

    return `<div class="act-row notification-row ${n.read ? "" : "is-unread"}">
      <button type="button" class="act-row-avatar-btn" data-act-profile="${esc(n.actor || "")}" aria-label="View @${esc(handle)}'s profile">${renderActivityAvatar(actor, n.kind)}</button>
      <button type="button" class="act-row-main act-row-tap" data-note="${esc(n.id)}">
        <span class="act-row-topline"><b>${esc(handle)}</b>${blueBadgeMarkup(actor.cloudAccountId || actor.id, esc)}<span class="act-row-age">${esc(ageText)}</span></span>
        <span class="act-row-sub">${esc(subtitle)}</span>
        ${snippet && !isFollowKind ? `<span class="act-row-snippet">${esc(snippet)}</span>` : ""}
        ${targetPost && !isFollowKind ? `<span class="act-row-metrics" aria-hidden="true"><span>${ic.heart}${likesCount ? ` ${fmt(likesCount)}` : ""}</span><span>${ic.comment}${commentsCount ? ` ${fmt(commentsCount)}` : ""}</span><span>${ic.repost}${repostsCount ? ` ${fmt(repostsCount)}` : ""}</span><span>${ic.share}</span></span>` : ""}
      </button>
      ${rightControl}
    </div>`;
  };

  const renderSuggestedActivityRow = user => {
    const handle = user.username || user.name || "member";
    const isFollowed = meFollowingSet.has(user.id);
    const isPending = mePendingSet.has(user.id);
    return `<div class="act-row act-suggestion-row">
      <button type="button" class="act-row-avatar-btn" data-act-profile="${esc(user.id)}" aria-label="View @${esc(handle)}'s profile">${renderActivityAvatar(user, "suggestion")}</button>
      <button type="button" class="act-row-main act-row-tap" data-act-profile="${esc(user.id)}">
        <span class="act-row-topline"><b>${esc(handle)}</b>${blueBadgeMarkup(user.cloudAccountId || user.id, esc)}<span class="act-row-age">Suggested</span></span>
        <span class="act-row-sub">Follow suggestion</span>
      </button>
      <button type="button" class="act-pill-btn${isFollowed || isPending ? " is-muted" : " is-primary"}" data-act-follow="${esc(user.id)}" aria-pressed="${isFollowed}">${isFollowed ? "Following" : isPending ? "Requested" : "Follow"}</button>
    </div>`;
  };

  const renderRequestRows = () => [
    ...filteredFriendRequests.map(r => {
      const actor = api.user(r.from) || {};
      const handle = actor.username || actor.name || "member";
      return `<div class="act-row act-request-row">
        <button type="button" class="act-row-avatar-btn" data-act-profile="${esc(r.from)}">${renderActivityAvatar(actor, "follow")}</button>
        <div class="act-row-main">
          <span class="act-row-topline"><b>${esc(handle)}</b></span>
          <span class="act-row-sub">Wants to be Friends</span>
          <div class="act-row-inline-actions">
            <button type="button" class="act-pill-btn is-primary" data-friend-accept="${esc(r.from)}">Accept</button>
            <button type="button" class="act-pill-btn is-muted" data-friend-decline="${esc(r.from)}">Decline</button>
          </div>
        </div>
      </div>`;
    }),
    ...filteredRequests.map(r => {
      const actor = api.user(r.from) || {};
      const handle = actor.username || actor.name || "member";
      return `<div class="act-row act-request-row">
        <button type="button" class="act-row-avatar-btn" data-act-profile="${esc(r.from)}">${renderActivityAvatar(actor, "follow")}</button>
        <div class="act-row-main">
          <span class="act-row-topline"><b>${esc(handle)}</b></span>
          <span class="act-row-sub">Requested to follow you</span>
          <div class="act-row-inline-actions">
            <button type="button" class="act-pill-btn is-primary" data-acc="${esc(r.from)}">Accept</button>
            <button type="button" class="act-pill-btn is-muted" data-dec="${esc(r.from)}">Decline</button>
          </div>
        </div>
      </div>`;
    }),
  ].join("");

  const emptyMessage = activeFilter === "requests"
    ? "No follow or Friend requests right now."
    : activeFilter === "followers"
      ? "New followers will appear here."
      : activeFilter === "comments"
        ? "Replies and conversations will appear here."
        : activeFilter === "mentions"
          ? "Mentions and tags will appear here."
          : "You’re all caught up.";

  const requestRowsMarkup = renderRequestRows();
  const newSectionMarkup = (requestRowsMarkup || newNotes.length || (suggestedActors.length && !previousNotes.length))
    ? `<section class="act-group" aria-label="New activity">
        <h2 class="act-group-title">New</h2>
        <div class="act-list">
          ${requestRowsMarkup}
          ${newNotes.map(renderNoteRow).join("")}
          ${suggestedActors.slice(0, 2).map(renderSuggestedActivityRow).join("")}
        </div>
      </section>`
    : "";

  const prevSectionMarkup = (previousNotes.length || (suggestedActors.length > 2 && newSectionMarkup))
    ? `<section class="act-group" aria-label="Previous activity">
        <h2 class="act-group-title">Previous</h2>
        <div class="act-list">
          ${previousNotes.map(renderNoteRow).join("")}
          ${!newNotes.length ? suggestedActors.slice(2).map(renderSuggestedActivityRow).join("") : ""}
        </div>
      </section>`
    : "";

  const hasAnyRows = Boolean(newSectionMarkup || prevSectionMarkup);
  const activityRoute = getAccountTools().accountType === "creator" ? "creator-studio" : getAccountTools().accountType === "business" ? "business-dashboard" : "personal-activity";

  const filterChips = [
    ["all", "All"],
    ["followers", "Follows"],
    ["comments", "Conversations"],
    ["mentions", "Mentions"],
    ["requests", pendingRequests ? `Requests (${pendingRequests})` : "Requests"],
  ];

  shell(`<section class="screen on light notifications-screen act-screen"><div class="scroll page act-page">
    <header class="notifications-header act-header">
      <div class="act-header-left">
        <button id="back" class="icon act-back-btn" aria-label="Back" title="Back">${ic.back}</button>
        <h1 class="h1 act-title">Activity</h1>
      </div>
      <div class="act-header-right">
        <button type="button" class="act-updates-btn" data-creator-open="announcements" aria-label="Updates from Oldtime" title="From Oldtime">${ic.bell}</button>
        <button type="button" class="notification-insights-button act-analytics-btn" data-creator-open="${activityRoute}">Analytics</button>
      </div>
    </header>
    <div class="act-filter-rail" role="tablist" aria-label="Activity filters">
      ${filterChips.map(([id, label]) => `<button type="button" role="tab" class="act-filter-pill${activeFilter === id ? " is-on" : ""}" data-notification-filter="${id}" aria-selected="${activeFilter === id}">${esc(label)}</button>`).join("")}
    </div>
    ${activeFilter === "requests" ? "" : status.error ? `<div class="notification-load-status" role="alert">${esc(status.error)} <button type="button" id="notifications-retry">Retry</button></div>` : !status.loaded && api.authMode() === "cloud" ? `<div class="notification-load-status" role="status">Loading activity…</div>` : ""}
    ${newSectionMarkup}
    ${prevSectionMarkup}
    ${!hasAnyRows && !(activeFilter !== "requests" && (status.error || (!status.loaded && api.authMode() === "cloud"))) ? `<div class="notification-empty act-empty" role="status">${ic.bell}<p>${esc(emptyMessage)}</p></div>` : ""}
    ${status.hasMore && activeFilter !== "requests" ? `<button type="button" class="btn ghost small act-more-btn" id="notifications-more">${status.loading ? "Loading…" : "Load older activity"}</button>` : ""}
  </div></section>`, "light");

  void hydrateLocalMedia(app);
  $("#back").onclick = () => leaveNotifications();
  app.querySelectorAll("[data-notification-filter]").forEach(button => button.onclick = () => { notificationFilter = button.dataset.notificationFilter; notes(); });
  app.querySelectorAll("[data-act-profile]").forEach(button => button.onclick = () => {
    const uid = button.dataset.actProfile;
    if (uid) navigateToProfile(uid);
  });
  app.querySelectorAll("[data-act-follow]").forEach(button => button.onclick = event => {
    event.stopPropagation();
    const uid = button.dataset.actFollow;
    if (uid) void follow(uid);
  });
  const reloadNotifications = options => {
    void loadAccountNotifications(options).then(() => { if (tab === "notes") render(); }).catch(() => { if (tab === "notes") render(); });
  };
  if ($("#notifications-retry")) $("#notifications-retry").onclick = () => reloadNotifications({ force: true });
  if ($("#notifications-more")) $("#notifications-more").onclick = () => reloadNotifications({ more: true });
   app.querySelectorAll("[data-acc]").forEach(b => b.onclick = async () => {
     const from = b.dataset.acc;
     if (api.authMode() === "cloud") {
       try { await api.respondCloudFollowRequest(from, true); render(); }
       catch (error) { toast(error.message || "Follow request could not be accepted."); }
       return;
     }
     mutate(db => { const meU = db.users.find(u => u.id === me.id); const them = db.users.find(u => u.id === from); if (!meU.followers.includes(from)) meU.followers.push(from); if (!them.following.includes(me.id)) them.following.push(me.id); db.requests = db.requests.filter(r => !(r.from === from && r.to === me.id)); });
     render();
   });
   app.querySelectorAll("[data-dec]").forEach(b => b.onclick = async () => {
     const from = b.dataset.dec;
     if (api.authMode() === "cloud") {
       try { await api.respondCloudFollowRequest(from, false); render(); }
       catch (error) { toast(error.message || "Follow request could not be declined."); }
       return;
     }
     mutate(db => { db.requests = db.requests.filter(r => !(r.from === from && r.to === me.id)); });
     render();
   });
  app.querySelectorAll("[data-friend-accept]").forEach(b => b.onclick = () => respondToFriendRequest(b.dataset.friendAccept, true));
  app.querySelectorAll("[data-friend-decline]").forEach(b => b.onclick = () => respondToFriendRequest(b.dataset.friendDecline, false));
  app.querySelectorAll("[data-collab-decision]").forEach(button => button.onclick = async event => {
    event.preventDefault();
    event.stopPropagation();
    const row = button.closest(".notification-collaboration-row");
    row?.querySelectorAll("button").forEach(item => { item.disabled = true; });
    try {
      await api.respondCloudPostCollaboration(button.dataset.collabInvite, button.dataset.collabDecision);
      await loadAccountNotifications({ force: true });
      if (tab === "notes") render();
    } catch (error) {
      toast(error.message || "The collaboration invitation could not be updated.");
      row?.querySelectorAll("button").forEach(item => { item.disabled = false; });
    }
  });
   app.querySelectorAll("[data-note]").forEach(b => b.onclick = async () => {
     const currentNotes = accountNotifications();
     const n = (Array.isArray(currentNotes) ? currentNotes : []).find(x => x?.id === b.dataset.note);
    if (!n) return;
     if (n.kind === "chat-mention" && n.conversationId && n.messageId) {
       notificationsReturnStack.push(captureNavigationState());
       chatId = n.conversationId;
       profileId = null;
       viewer = null;
       tab = "chat";
       render();
       requestAnimationFrame(() => requestAnimationFrame(() => {
         const message = [...document.querySelectorAll("[data-msg]")].find(item => item.dataset.msg === n.messageId);
         message?.scrollIntoView?.({ block: "center", behavior: "smooth" });
       }));
       return;
     }
     if (n.kind === "story-question" && n.story) {
       const owner = api.cloudAccountId();
       const { openPrivateQuestionInbox } = await import("./private-question-inbox.js");
       if (owner !== api.cloudAccountId()) return;
       openPrivateQuestionInbox(n.story, { questionId: n.questionId, toast, onAnswer: async seed => {
         const { openStatusCapture } = await import("./status-capture.js");
         if (owner !== api.cloudAccountId()) return;
         openStatusCapture({ ...seed, source: "landing", toast, onPosted: () => render() });
       } });
       return;
     }
     if (n.kind === "story-answer") {
       if (!n.story) return toast("The answer was shared with a limited audience or is no longer available.");
       b.disabled = true;
       try {
         const target = await api.fetchCloudStoryById(n.story);
         if (tab !== "notes" || api.me()?.id !== me.id) return;
         notificationsReturnStack.push(captureNavigationState());
         openStory(target.author, target.id);
       } catch (error) { toast(error.message || "This answer is no longer available."); }
       finally { b.disabled = false; }
       return;
     }
     if (n.post && api.authMode() === "cloud") {
       b.disabled = true;
       try { await api.loadCloudPost(n.post); }
       catch (error) { toast(error.message || "This post is no longer available."); b.disabled = false; return; }
       if (tab !== "notes" || api.me()?.id !== me.id) return;
     }
    notificationsReturnStack.push(captureNavigationState());
     if (n.story) { openStory(me.id, n.story); }
    else if (n.post) { viewer = n.post; profileId = null; tab = "updates"; render(); }
    else if (n.actor) { profileId = n.actor; viewer = null; tab = "updates"; render(); }
  });
}

async function migrateLegacyAccountDataInBackground(onProgress = () => {}) {
  const owner = api.cloudAccountId();
  if (!owner || !api.me()) throw new Error("The signed-in account is unavailable.");
  const conciseMigrationStatus = result => {
    const confirmed = Number(result?.confirmed ?? result?.migrated ?? 0);
    const pending = Number(result?.pending ?? 0);
    const unsupported = Number(result?.unsupported ?? 0);
    const existing = Number(result?.existing ?? 0);
    const parts = [];
    if (confirmed) parts.push(`${confirmed} confirmed`);
    if (pending) parts.push(`${pending} still need cloud confirmation`);
    if (unsupported) parts.push(`${unsupported} need review`);
    if (existing) parts.push(`${existing} already have a cloud copy; original kept`);
    return parts.length ? parts.join(" · ") : "Cloud records checked.";
  };
  const steps = [
    ["Profile and account settings", async () => {
      await api.loadCloudAccountState();
      return "Account data loaded from your online account.";
    }],
    ["Posts", async () => conciseMigrationStatus(await api.migrateCloudTextPosts({ retry: true }))],
    ["Stories", async () => {
      await api.refreshCloudStories();
      const result = await api.migrateCloudStories({ retry: true });
      if (result.confirmed) await api.refreshCloudStories();
      return conciseMigrationStatus(result);
    }],
    ["Private chat archives", async () => {
      const result = await api.migrateLegacyChatArchives({ retry: true });
      await api.refreshCloudChats();
      return conciseMigrationStatus(result);
    }],
    ["Community content and media", async () => {
      const [{ loadBlastSocialCloudState }, { loadBlastVideoNoteCloudState }] = await Promise.all([
        import("./blast-store.js"), import("./blast-video-note-store.js"),
      ]);
      await loadBlastSocialCloudState();
      await loadBlastVideoNoteCloudState();
      return "Community account data checked online.";
    }],
  ];
  const results = [];
  for (const [label, action] of steps) {
    if (api.cloudAccountId() !== owner) {
      results.push({ label, status: "Stopped because the signed-in account changed.", warning: true });
      onProgress(results);
      break;
    }
    const row = { label, status: "Checking…" };
    results.push(row);
    onProgress(results);
    try {
      row.status = await action();
      row.warning = /need cloud confirmation|need review|pending/i.test(row.status);
    } catch (error) {
      row.status = error?.message || "Could not verify the cloud copy.";
      row.warning = true;
    }
    onProgress(results);
  }
  return results;
}

let libraryPage = null;
function settings() {
  if (settingsView.startsWith("campaign")) settingsView = "home";
  if(settingsView==="review-queue"){
    const owner=api.cloudAccountId(),key=`${owner}:review-queue`;
    if(libraryPage?.key===key&&libraryPage.host.isConnected)return;
    libraryPage?.close();
    shell('<section class="screen on light"><div id="moderation-queue-host"><div class="ot-duo-loader is-page" role="status" aria-label="Loading moderation queue"><span class="ot-duo-loader-stage" aria-hidden="true"><i class="ot-duo-dot is-a"></i><i class="ot-duo-dot is-b"></i></span></div></div></section>');
    const host=$("#moderation-queue-host");let live=true,dispose=null;
    libraryPage={key,host,close(){live=false;dispose?.();}};
    import("./moderation-queue.js").then(({mountModerationQueue})=>{
      if(!live||!host.isConnected||api.cloudAccountId()!==owner)return;
      dispose=mountModerationQueue({host,request:requestCloudApi,esc,toast,
        alive:()=>live&&api.cloudAccountId()===owner,
        back:()=>{settingsView="home";render();},
        openPost:id=>{libraryPage?.close();libraryPage=null;settingsView="home";openPostViewer(id);},
        openPlace:id=>{libraryPage?.close();libraryPage=null;settingsView="home";selectPlace({id,label:"Place",source:id.startsWith("osm:")?"osm":"custom"});},
      });
    }).catch(error=>{
      console.warn("Review queue could not open",error);
        if(live&&host.isConnected){
          host.innerHTML=`<div role="alert" class="route-load-error"><p>We couldn’t open the review queue.</p><button type="button" id="review-queue-retry">Try again</button><button type="button" id="review-queue-back">Back to Settings</button></div>`;
          host.querySelector("#review-queue-retry")?.addEventListener("click",()=>{
            if(!live)return;
            libraryPage?.close();libraryPage=null;render();
          });
          host.querySelector("#review-queue-back")?.addEventListener("click",()=>{
            if(!live)return;
            libraryPage?.close();libraryPage=null;settingsView="home";render();
          });
        }
    });
    return;
  }
  if (["saved","archive"].includes(settingsView)) {
    const key = `${api.cloudAccountId()}:${settingsView}`;
    if (libraryPage?.key === key && libraryPage.host.isConnected) return;
    libraryPage?.close();
    shell(`<section class="screen on light"><div class="acl" id="account-library" role="region" aria-label="${settingsView==="saved"?"Saved":"Archive"}"><div class="ot-duo-loader is-page" role="status" aria-label="Loading"><span class="ot-duo-loader-stage" aria-hidden="true"><i class="ot-duo-dot is-a"></i><i class="ot-duo-dot is-b"></i></span></div></div></section>`);
    const host=$("#account-library"),owner=api.cloudAccountId(),mode=settingsView;
    let live=true,controller=null;
    libraryPage={key,host,close(){live=false;if(controller?.destroy)controller.destroy();else controller?.cleanup?.();}};
    import("./settings-library-route.js").then(module=>{
      if(!live||!host.isConnected||api.cloudAccountId()!==owner)return;
      controller=module.mountLibrary({host,mode,api,requestCloudApi,app,esc,icons:ic,toast,
        back(){settingsView="home";render();},
        openPost:id=>openPostViewer(id),
        openAudio:sound=>openAudioPanel({postId:sound.sourcePostId||sound.id,sheet:$("#sheet"),esc,icons:ic,toast}),
        create:options=>openUniversalCreation(options)});
    }).catch(()=>{
      if(!live||!host.isConnected)return;
      host.innerHTML=`<p>Couldn't open this page.</p><button id="library-retry">Try again</button><button id="library-back">Back to Settings</button>`;
      host.querySelector("#library-retry").onclick=()=>{libraryPage?.close();libraryPage=null;render();};
      host.querySelector("#library-back").onclick=()=>{settingsView="home";render();};
    });
    return;
  }
  if(libraryPage){libraryPage.close();libraryPage=null;}
  const me = api.me();
  if (!api.db().settings) mutate(db => { db.settings = { readReceipts: true, lastSeen: "everyone" }; });
  const prefs = api.db().settings;
  const blocked = api.authMode() === "cloud"
    ? api.cloudBlocks().map(who => ({ by: me.id, who }))
    : api.db().blocks.filter(b => b.by === me.id);
  if (api.authMode() === "cloud" && settingsView === "blocked" && !api.cloudBlocksLoaded()) {
    const owner = api.cloudAccountId();
    void api.refreshCloudBlocks().then(() => {
      if (api.cloudAccountId() === owner && settingsView === "blocked") render();
    }).catch(error => toast(error.message || "Blocked accounts could not be loaded."));
  }
  const titles = { home: "Settings", interests: "Interests & topics", password: "Password", privacy: "Account privacy", "close-friends": "Close Friends", chat: "Chat privacy", notifications: "Notifications", blocked: "Blocked accounts", help: "Help & Support", about: "About Oldtime", campaigns: "Campaigns", "privacy-center": "Privacy Center" };
  const editableSettingsViews = new Set(["privacy", "close-friends", "chat", "notifications", "interests"]);
  const settingsDraft = {
    isPrivate: Boolean(me.private),
    taggingAudience: api.cloudAccountState()?.taggingPreferences?.whoCanTag || "everyone",
    showCity: me.profileVisibility?.city !== false,
    showInterests: me.profileVisibility?.interests !== false,
    readReceipts: prefs.readReceipts !== false,
    lastSeen: prefs.lastSeen || "everyone",
    notifications: me.notifs !== false,
    closeFriends: new Set(api.authMode() === "cloud" ? api.cloudCloseFriends() : (Array.isArray(me.closeFriends) ? me.closeFriends : [])),
    interests: new Set(Array.isArray(me.interests) ? me.interests : []),
  };
  const initialSettingsDraft = {
    ...settingsDraft,
    closeFriends: new Set(settingsDraft.closeFriends),
    interests: new Set(settingsDraft.interests),
  };
  const sameSet = (left, right) => left.size === right.size && [...left].every(id => right.has(id));
  const hasUnsavedSettings = () => {
    if (settingsView === "privacy") {
      return settingsDraft.isPrivate !== initialSettingsDraft.isPrivate ||
        settingsDraft.taggingAudience !== initialSettingsDraft.taggingAudience ||
        settingsDraft.showCity !== initialSettingsDraft.showCity ||
        settingsDraft.showInterests !== initialSettingsDraft.showInterests;
    }
    if (settingsView === "close-friends") return !sameSet(settingsDraft.closeFriends, initialSettingsDraft.closeFriends);
    if (settingsView === "interests") return !sameSet(settingsDraft.interests, initialSettingsDraft.interests);
    if (settingsView === "chat") {
      return settingsDraft.readReceipts !== initialSettingsDraft.readReceipts ||
        settingsDraft.lastSeen !== initialSettingsDraft.lastSeen;
    }
    if (settingsView === "notifications") return settingsDraft.notifications !== initialSettingsDraft.notifications;
    return false;
  };
  if (api.authMode() === "cloud" && settingsView === "privacy" && !api.cloudPrivacyLoaded()) {
    const owner = api.cloudAccountId();
    void api.refreshCloudPrivacy().then(isPrivate => {
      if (api.cloudAccountId() !== owner || settingsView !== "privacy" || hasUnsavedSettings()) return;
      if (settingsDraft.isPrivate !== isPrivate) {
        settingsDraft.isPrivate = isPrivate;
        initialSettingsDraft.isPrivate = isPrivate;
        render();
      }
    }).catch(error => toast(error.message || "Account privacy could not be loaded."));
  }
  if (api.authMode() === "cloud" && settingsView === "privacy" && !api.cloudAccountStateLoaded()) {
    const owner = api.cloudAccountId();
    void api.loadCloudAccountState().then(state => {
      if (api.cloudAccountId() !== owner || settingsView !== "privacy" || hasUnsavedSettings()) return;
      const audience = state.taggingPreferences?.whoCanTag || "everyone";
      settingsDraft.taggingAudience = audience;
      initialSettingsDraft.taggingAudience = audience;
      render();
    }).catch(error => toast(error.message || "Tagging preferences could not be loaded."));
  }
  if (api.authMode() === "cloud" && settingsView === "sound-reuse" && !api.cloudAccountStateLoaded()) {
    const owner = api.cloudAccountId();
    void api.loadCloudAccountState().then(() => {
      if (api.cloudAccountId() === owner && settingsView === "sound-reuse") render();
    }).catch(error => toast(error.message || "Sound reuse settings could not be loaded."));
  }
  const updateSettingsSaveState = () => {
    const saveButton = $("#settings-save");
    if (!saveButton) return;
    const dirty = hasUnsavedSettings();
    hasPendingSettingsChanges = dirty;
    saveButton.disabled = !dirty;
    const status = $("#settings-save-status");
    if (status) status.textContent = dirty ? "Unsaved changes" : "";
  };
  let content = "";
  let extra = null;
  const soundReuseOn = api.authMode() === "cloud"
    ? api.cloudAccountState()?.soundReuseEnabled !== false
    : prefs.soundReuseEnabled !== false;
  const lastSeenLabel = String(prefs.lastSeen || "everyone").replace(/^./, c => c.toUpperCase());
  const entry = (iconName, label, summary, view, id = "") => {
    const value = view === "privacy" ? (me.private ? "Private" : "Public")
      : view === "interests" ? `${(me.interests || []).length || 0} picked`
      : view === "sound-reuse" ? (soundReuseOn ? "On" : "Off")
      : view === "close-friends" ? String((me.closeFriends || []).length)
      : view === "blocked" ? String(blocked.length)
      : view === "notifications" ? (me.notifs === false ? "Off" : "On")
      : view === "chat" ? `${prefs.readReceipts === false ? "Receipts off" : "Receipts on"} · ${lastSeenLabel}`
      : "";
    return `<button type="button" class="settings-entry" data-testid="button-settings-${id || view}" ${view ? `data-settings="${view}"` : ""} ${id ? `id="${id}"` : ""}>
      <span class="settings-entry-icon">${ic[iconName] || ic.info}</span>
      <span class="settings-entry-copy"><b>${label}</b>${summary ? `<small>${summary}</small>` : ""}</span>
      ${value ? `<small class="settings-entry-value">${value}</small>` : ""}
      <span class="settings-entry-chevron" aria-hidden="true">${ic.chevronRight}</span>
    </button>`;
  };
  if (settingsView === "home") {
    const accountTypeLabel = getAccountTools().accountType.replace(/^./, value => value.toUpperCase());
    content = `<div class="settings-home" id="settings-home">
      <button type="button" class="settings-profile-card" id="settings-profile-summary" aria-label="Edit your profile">
        <span class="settings-profile-avatar"><img ${avatarMediaSource(me.avatar)} alt="" /></span>
        <span class="settings-profile-copy">
          <b>${esc(me.name || me.username)}</b>
          <small>@${esc(me.username)} · ${esc(accountTypeLabel)}</small>
        </span>
        <span class="settings-profile-edit-pill">Edit</span>
      </button>
      <label class="settings-search"><span aria-hidden="true">${ic.search}</span><input id="settings-search" type="search" placeholder="Search settings" aria-label="Search settings" /></label>
      <div class="settings-groups">
      <section class="settings-group" data-settings-group><h2>Your account</h2>
        <button type="button" class="settings-entry" data-creator-open="account-type"><span class="settings-entry-icon">${ic.user}</span><span class="settings-entry-copy"><b>Account type</b><small>${esc(accountTypeLabel)} · Your tools, your choice.</small></span><span class="settings-entry-chevron" aria-hidden="true">${ic.chevronRight}</span></button>
        <button type="button" class="settings-entry" data-creator-open="${getAccountTools().accountType==="creator"?"creator-studio":getAccountTools().accountType==="business"?"business-dashboard":"personal-activity"}"><span class="settings-entry-icon">${ic.engagementChart}</span><span class="settings-entry-copy"><b>${getAccountTools().accountType==="creator"?"Creator Studio":getAccountTools().accountType==="business"?"Business Dashboard":"Analytics"}</b><small>Your recorded profile visits, views and engagement.</small></span><span class="settings-entry-chevron" aria-hidden="true">${ic.chevronRight}</span></button>
        ${getAccountTools().accountType==="creator"?'<button type="button" class="settings-entry" data-creator-open="creator-center"><span class="settings-entry-icon">'+ic.sparkles+'</span><span class="settings-entry-copy"><b>Creator Center</b><small>Your progress and creator status.</small></span><span class="settings-entry-chevron" aria-hidden="true">'+ic.chevronRight+'</span></button>':""}
        <button type="button" class="settings-entry" data-creator-open="blue-badge"><span class="settings-entry-icon">${ic.official}</span><span class="settings-entry-copy"><b>Blue Badge</b><small>Membership and benefits.</small></span><span class="settings-entry-chevron" aria-hidden="true">${ic.chevronRight}</span></button>
        ${entry("edit", "Edit profile", "Update your photo, bio and interests.", "", "edit")}
        ${entry("lock", "Password", "Change your account password.", "password")}
      </section>
      <section class="settings-group" data-settings-group><h2>Your content</h2>
        ${entry("bookmark","Saved","Posts, videos, collections and your saved sounds.","saved")}
        ${entry("archive","Archive","Private stories, posts and memories.","archive")}
      </section>
      ${settingGroups.map(group => `<section class="settings-group" data-settings-group><h2>${group.title}</h2>${group.items.map(([label, summary, id]) => {
        const direct = ({ interests:"interests", privacy:"privacy", "sound-reuse":"sound-reuse", "close-friends":"close-friends", chat:"chat", notifications:"notifications", blocked:"blocked", "profile-visibility":"privacy" })[id];
        const iconName = ({ interests:"sparkles", privacy:"accountPrivacy", "sound-reuse":"music", "close-friends":"closeFriends", chat:"chatPrivacy", notifications:"bell", blocked:"blocked", "profile-visibility":"eye" })[id] || "gear";
        return entry(iconName, label, summary, direct || `setting-${id}`);
      }).join("")}</section>`).join("")}
      <section class="settings-group" data-settings-group><h2>Help and support</h2>
        ${entry("help", "Help and support", "Quick answers and practical guides.", "help")}
        ${entry("official", "Oldtime Official", "Guides, official updates and tip preferences.", "help-guides")}
        ${entry("privacyCenter", "Privacy center", "Manage your privacy and data.", "privacy-center")}
        ${entry("document", "Terms of Service", "Review the current terms.", "legal-terms")}
        ${entry("shield", "Privacy Policy", "How your information is handled.", "legal-privacy")}
        ${entry("about", "About Oldtime", "Learn how this app works.", "about")}
      </section>
      <section class="settings-group" data-settings-group><h2>Advanced</h2>
        ${entry("clearData", "Clear all app data", "Clear this device only. Your online account stays intact.", "", "reset")}
      </section>
      <section class="settings-group settings-account-actions" data-settings-group>
        <h2>Account actions</h2>
        ${api.authMode() === "cloud" ? entry("trash", "Delete account", "Permanently delete your account and content.", "", "delete-account") : ""}
        ${entry("logout", "Log out", "Sign out on this device.", "", "out")}
      </section>
      </div>
      <div class="settings-empty-search" id="settings-no-results" role="status" hidden>No settings match that search.</div>
      <footer class="settings-footer-note">Oldtime · Signed in as @${esc(me.username)}</footer>
    </div>`;
  } else if (settingsView === "interests") {
    content = `<section class="settings-group settings-interests-card">
      <div class="settings-interests-body">
        ${renderInterestPicker(PROFILE_INTERESTS, {
          attribute: "data-settings-interest",
          optionClass: "profile-interest-option",
          pickerClass: "settings-interest-picker",
          testIdPrefix: "button-settings-interest-",
          selected: settingsDraft.interests,
          max: INTEREST_MAX_DEFAULT,
          showHero: true,
          showFooter: true,
          variantClass: "settings-interest-dropdown",
        })}
      </div>
    </section>`;
  } else if(settingsView==="help-guides"){
    const accountId=api.cloudAccountId()||me.id;
    content=renderGuideLibrary(accountId,esc);
    titles[settingsView]="Oldtime Official";
    extra={bind:()=>bindGuideLibrary(app,{accountId,toast,open:id=>showHelpfulWalkthrough({
      id,app,esc,navigate:navigateHelpfulPrompt,accountId,isSafe:isHelpfulSurfaceSafe,toast
    }),preview:id=>showHelpfulWalkthrough({
      id,app,esc,navigate:navigateHelpfulPrompt,accountId,isSafe:isHelpfulSurfaceSafe,toast,preview:true
    }),esc,openRoute:navigateHelpfulPrompt})};
  } else if (settingsView.startsWith("campaign") || settingsView === "help" || settingsView.startsWith("help-") || settingsView === "privacy-center" || settingsView === "sound-reuse" || settingsView.startsWith("privacy-topic-")) {
    extra = extraScreen(settingsView, { api, me, db: api.db(), mutate, toast, campaignId: selectedCampaignId, navigate: route => {
      if(navigationStack.at(-1)?.helpfulArticle)delete navigationStack.at(-1).helpfulArticle;
      if(["help-blast","help-blast-invite","help-note","help-friends","help-messages","help-communities","help-create"].includes(route))return navigateHelpfulPrompt(route);
      if (route === "edit-profile") return openEditProfile();
      if (["account-type","personal-activity","creator-studio","business-dashboard","monthly-recap","best-practices","inspiration","blue-badge"].includes(route)) return navigateFromDrawer(route);
      if (route.startsWith("campaign:")) selectedCampaignId = route.slice(9);
      else if (route === "campaign-edit") selectedCampaignId = settingsView.startsWith("campaign:") ? settingsView.slice(9) : selectedCampaignId;
      openSettingsSubview(route);
    } });
    content = extra.content;
    if (settingsView === "help") {
      content = `<p class="oldtime-support-entry"><a href="${import.meta.env.BASE_URL}support">Support: questions and answers</a> · <a href="mailto:support@heyoldtime.com">Email support</a></p>${content}`;
    }
    titles[settingsView] = extra.title;
  } else if (settingsView === "password") {
    content = api.authProvider() === "cognito"
      ? `<section class="settings-group settings-password-card"><h2>Account security</h2><p class="settings-sub-note">Choose “Forgot your password?” on the secure sign-in page to reset your password.</p><button class="btn primary settings-primary-btn" id="cognito-password" type="button">Open secure sign-in</button><div id="cognito-account-link" style="display:contents"></div></section>`
      : `<div id="cognito-account-link" style="display:contents"></div><section class="settings-group settings-password-card"><h2>Update password</h2><p class="settings-sub-note">Use a strong password of 8–128 characters that you don’t reuse elsewhere.</p><form class="settings-password-form" id="password-form">
      <label class="settings-field-label"><span>Current password</span><input class="field" id="cp" type="password" autocomplete="current-password" placeholder="Enter current password" aria-label="Current password" required /></label>
      <label class="settings-field-label"><span>New password</span><input class="field" id="np" type="password" autocomplete="new-password" placeholder="8–128 characters" aria-label="New password" minlength="8" maxlength="128" required /></label>
      <label class="settings-field-label"><span>Confirm new password</span><input class="field" id="confirm-pass" type="password" autocomplete="new-password" placeholder="Re-enter new password" aria-label="Confirm password" minlength="8" maxlength="128" required /></label>
      <button class="btn settings-primary-btn" id="sp" type="submit">Update password</button></form></section>`;
  } else if (settingsView === "privacy") {
    content = `
      <section class="settings-group"><h2>Audience</h2>
        <button type="button" class="listbtn settings-sub-toggle" id="private-toggle" data-testid="button-toggle-private" aria-pressed="${settingsDraft.isPrivate}"><span class="settings-entry-icon">${ic.accountPrivacy}</span><span class="settings-entry-copy"><b>Private account</b><small>${settingsDraft.isPrivate ? "On · Only approved followers see your posts" : "Off · Anyone can follow and view your profile"}</small></span><span class="settings-switch-track ${settingsDraft.isPrivate ? "is-on" : ""}" aria-hidden="true"><span class="settings-switch-thumb"></span></span></button>
      </section>
      <div class="profile-visibility-settings">
        <b>Profile details</b>
        <button type="button" class="listbtn settings-sub-toggle" data-profile-visibility="city" data-testid="button-toggle-city-visibility" aria-pressed="${settingsDraft.showCity}"><span class="settings-entry-icon">${ic.location}</span><span class="settings-entry-copy"><b>Show city on profile</b><small>${settingsDraft.showCity ? "On · Visible on your profile" : "Off · Hidden from your profile"}</small></span><span class="settings-switch-track ${settingsDraft.showCity ? "is-on" : ""}" aria-hidden="true"><span class="settings-switch-thumb"></span></span></button>
        <button type="button" class="listbtn settings-sub-toggle" data-profile-visibility="interests" data-testid="button-toggle-interest-visibility" aria-pressed="${settingsDraft.showInterests}"><span class="settings-entry-icon">${ic.sparkles}</span><span class="settings-entry-copy"><b>Show interests on profile</b><small>${settingsDraft.showInterests ? "On · Visible on your profile" : "Off · Hidden from your profile"}</small></span><span class="settings-switch-track ${settingsDraft.showInterests ? "is-on" : ""}" aria-hidden="true"><span class="settings-switch-thumb"></span></span></button>
      </div>
      ${api.authMode() === "cloud" ? listVisibilitySettingsMarkup() : ""}
      ${emailManualActionAvailable() ? `<section class="settings-group"><h2>Verification</h2><button type="button" class="listbtn settings-sub-toggle" data-ev-settings data-testid="button-verify-email"><span class="settings-entry-icon">${ic.check}</span><span class="settings-entry-copy"><b>Confirm email</b><small>Verify your account email address</small></span><span class="settings-entry-chevron" aria-hidden="true">${ic.chevronRight}</span></button></section>` : ""}`;
    content += `<div class="settings-choice-block tagging-preferences"><b>Who can tag you?</b><div class="seg">
      ${[["everyone","Everyone"],["following","Following"],["nobody","No one"]].map(([value,label]) =>
        `<button type="button" data-tag-audience="${value}" class="${settingsDraft.taggingAudience === value ? "on" : ""}" aria-pressed="${settingsDraft.taggingAudience === value}">${label}</button>`).join("")}
      </div><p class="sub" id="tag-audience-description">${settingsDraft.taggingAudience === "nobody" ? "No one can mention you in posts, comments, or Story replies." : settingsDraft.taggingAudience === "following" ? "Only accounts you follow can mention you in posts, comments, or Story replies." : "Anyone can mention you in posts, comments, or Story replies."}</p></div>`;
  } else if (settingsView === "close-friends") {
    content = `
      <div class="settings-cf-header">
        <span class="settings-cf-count-pill" id="close-friends-count">${settingsDraft.closeFriends.size} added</span>
        <p class="settings-sub-note">Only confirmed Friends can be added to Close Friends.</p>
      </div>
      <label class="settings-search"><span aria-hidden="true">${ic.search}</span><input id="close-friends-search" type="search" placeholder="Search Friends" aria-label="Search Friends for Close Friends" /></label>
      <section class="settings-group settings-cf-card"><div id="close-friends-list" aria-live="polite"></div></section>`;
  } else if (settingsView === "chat") {
    content = `
      <section class="settings-group"><h2>Activity &amp; receipts</h2>
        <button type="button" class="listbtn settings-sub-toggle" id="receipts-toggle" data-testid="button-toggle-read-receipts" aria-pressed="${settingsDraft.readReceipts}"><span class="settings-entry-icon">${ic.chatPrivacy}</span><span class="settings-entry-copy"><b>Read receipts</b><small>${settingsDraft.readReceipts ? "On · People see when you read messages" : "Off · Read status is hidden"}</small></span><span class="settings-switch-track ${settingsDraft.readReceipts ? "is-on" : ""}" aria-hidden="true"><span class="settings-switch-thumb"></span></span></button>
      </section>
      <div class="settings-choice-block"><b>Last seen</b><div class="seg">${["everyone", "contacts", "nobody"].map(value => `<button type="button" data-last-seen="${value}" class="${settingsDraft.lastSeen === value ? "on" : ""}" aria-pressed="${settingsDraft.lastSeen === value}">${value[0].toUpperCase() + value.slice(1)}</button>`).join("")}</div><p class="sub">Choose who can see when you were last active in Messages.</p></div>`;
  } else if (settingsView === "notifications") {
    content = `
      <section class="settings-group"><h2>Push and in-app</h2>
      <button type="button" class="listbtn settings-sub-toggle" id="notifs-toggle" data-testid="button-toggle-notifications" aria-pressed="${settingsDraft.notifications}"><span class="settings-entry-icon">${ic.bell}</span><span class="settings-entry-copy"><b>Notifications</b><small>${settingsDraft.notifications ? "On · Alerts enabled" : "Off · Alerts paused"}</small></span><span class="settings-switch-track ${settingsDraft.notifications ? "is-on" : ""}" aria-hidden="true"><span class="settings-switch-thumb"></span></span></button></section>
      <section class="settings-group"><h2>Incoming calls</h2>
      <p class="settings-sub-note">Enable alerts for calls when Oldtime is in the background. On iPhone, add Oldtime to your Home Screen and allow notifications.</p>
      <button type="button" class="listbtn settings-entry" id="call-push-toggle"><span class="settings-entry-icon">${ic.bell}</span><span class="settings-entry-copy"><b>Background call alerts</b><small id="call-push-status" aria-live="polite">Checking this device…</small></span><span class="settings-entry-chevron" aria-hidden="true">${ic.chevronRight}</span></button></section>
      <section class="settings-group"><h2>Announcements and creator updates</h2>
      <button type="button" class="settings-entry" data-creator-open="announcements"><span class="settings-entry-icon">${ic.bell}</span><span class="settings-entry-copy"><b>Update preferences</b><small>Choose announcements, creator updates and offers.</small></span><span class="settings-entry-chevron" aria-hidden="true">${ic.chevronRight}</span></button></section>`;
  } else if (settingsView === "blocked") {
    content = blocked.length
      ? `<section class="settings-group"><h2>Blocked accounts (${blocked.length})</h2>${blocked.map(b => {
          const person = api.user(b.who);
          const uname = person?.username || "unknown";
          const display = person?.name || person?.displayName || uname;
          return `<div class="settings-blocked-row">
            <span class="settings-blocked-avatar">${person?.avatar ? `<img ${profileMediaSource(person.avatar)} alt="" />` : `<span>${esc(display.charAt(0).toUpperCase())}</span>`}</span>
            <span class="settings-blocked-copy"><b>${esc(display)}</b><small>@${esc(uname)}</small></span>
            <button type="button" class="settings-unblock-btn" data-un="${esc(b.who)}">Unblock</button>
          </div>`;
        }).join("")}</section>`
      : `<div class="settings-empty-card"><span class="settings-empty-icon">${ic.shield}</span><b>No blocked accounts</b><p>Accounts you block won’t be able to view your profile, posts, or message you.</p></div>`;
  } else if (["legal-privacy", "legal-terms", "legal-guidelines"].includes(settingsView)) {
    const documentId = settingsView.slice("legal-".length);
    titles[settingsView] = LEGAL_DOCUMENTS[documentId].title;
    content = legalDocumentMarkup(documentId) + legalNavigation(import.meta.env.BASE_URL, documentId);
  } else if (settingsView === "about") {
    content = `<div class="about-legal">
      <section class="about-legal-intro"><span class="about-app-mark" aria-hidden="true">${ic.camera}</span><div><b>Oldtime</b><p>A social app for sharing photos, videos, Stories and communities with the people you choose.</p></div></section>
      <section class="settings-group about-legal-links" aria-label="Legal and support">
        <h2>Legal and support</h2>
         <button type="button" class="settings-entry" data-settings="legal-privacy"><span class="settings-entry-icon">${ic.document}</span><span class="settings-entry-copy"><b>Privacy Policy</b><small>How your information is used.</small></span><span class="settings-entry-chevron" aria-hidden="true">${ic.chevronRight}</span></button>
        <button type="button" class="settings-entry" data-settings="privacy-center"><span class="settings-entry-icon">${ic.lock}</span><span class="settings-entry-copy"><b>Privacy Center</b><small>Privacy controls and data topics.</small></span><span class="settings-entry-chevron" aria-hidden="true">${ic.chevronRight}</span></button>
        <button type="button" class="settings-entry" data-settings="help"><span class="settings-entry-icon">${ic.help}</span><span class="settings-entry-copy"><b>Help &amp; Support</b><small>Answers and practical guides.</small></span><span class="settings-entry-chevron" aria-hidden="true">${ic.chevronRight}</span></button>
         <button type="button" class="settings-entry" data-settings="legal-terms"><span class="settings-entry-icon">${ic.document}</span><span class="settings-entry-copy"><b>Terms of Service</b><small>Using Oldtime.</small></span><span class="settings-entry-chevron" aria-hidden="true">${ic.chevronRight}</span></button>
         <button type="button" class="settings-entry" data-settings="legal-guidelines"><span class="settings-entry-icon">${ic.shield}</span><span class="settings-entry-copy"><b>Community Guidelines</b><small>Keeping our community safe.</small></span><span class="settings-entry-chevron" aria-hidden="true">${ic.chevronRight}</span></button>
      </section>
      <p class="about-legal-note">Oldtime does not claim certification under any specific compliance program.</p>
    </div>`;
  }
  const hasEditableSettings = editableSettingsViews.has(settingsView);
  const saveBar = hasEditableSettings ? `<footer class="settings-save-bar" aria-live="polite">
    <span id="settings-save-status"></span>
    <button type="button" id="settings-save" data-testid="button-save-settings" disabled>Save changes</button>
  </footer>` : "";
  shell(`<section class="screen on account-settings-screen ${settingsView === "home" ? "settings-home-view" : ""} ${hasEditableSettings ? "settings-has-save" : ""}"><div class="scroll settings-scroll">
    <header class="settings-header ${settingsView === "home" ? "settings-home-header" : ""}">
      ${settingsView === "home"
        ? `<span class="settings-home-header-spacer" aria-hidden="true"></span>
          <div><h1>${titles.home}</h1><p>@${esc(me.username)}</p></div>
          <button id="settings-back" class="settings-home-done" data-testid="button-settings-back" aria-label="Done">Done</button>`
        : `<button id="settings-back" class="settings-back" data-testid="button-settings-back" aria-label="Back to Settings">${ic.back}</button>
          <div><h1>${titles[settingsView] || "Settings"}</h1></div>
          <span aria-hidden="true"></span>`}
    </header>
    <main class="settings-content">${content}</main>
  </div>${saveBar}</section>`, "light");
  void mountCognitoAction($("#cognito-account-link"), { intent: "link",
    connected: api.authProvider() === "cognito", onError: toast });
  $("#cognito-password") && ($("#cognito-password").onclick = async () => {
    const button = $("#cognito-password");
    button.disabled = true;
    try { await beginCognitoSignIn("login"); }
    catch (error) { if (button.isConnected) button.disabled = false; toast(error.message); }
  });
  if (extra) {
    extra.bind();
    app.querySelectorAll("[data-exp-nav]").forEach(button => {
      if (button.closest("#help-results")) return;
      button.onclick = () => {
      const route = button.dataset.expNav;
      if(navigationStack.at(-1)?.helpfulArticle)delete navigationStack.at(-1).helpfulArticle;
      if(["help-blast","help-blast-invite","help-note","help-friends","help-messages","help-communities","help-create"].includes(route))return navigateHelpfulPrompt(route);
      if (route === "edit-profile") return openEditProfile();
      if (["account-type","personal-activity","creator-studio","business-dashboard","monthly-recap","best-practices","inspiration","blue-badge"].includes(route)) return navigateFromDrawer(route);
      if (route.startsWith("campaign:")) selectedCampaignId = route.slice(9);
      else if (route === "campaign-edit") selectedCampaignId = settingsView.startsWith("campaign:") ? settingsView.slice(9) : selectedCampaignId;
      openSettingsSubview(route);
      };
    });
  }
  if (settingsView === "close-friends") {
    let remoteCandidates = [];
    let searchVersion = 0;
    let cloudListReady = api.authMode() !== "cloud" || api.cloudCloseFriendsLoaded();
    let cloudListError = "";
    const renderCloseFriends = (query = "") => {
      const current = api.me();
      const selected = settingsDraft.closeFriends;
      const normalizedQuery = query.trim().toLowerCase();
      const cloudMode = api.authMode() === "cloud";
      if (cloudMode && !cloudListReady) {
        $("#close-friends-count").textContent = `${selected.size} added`;
        $("#close-friends-list").innerHTML = `<div class="empty">${esc(cloudListError || "Loading your Close Friends…")}</div>`;
        return;
      }
      const cloudSelected = [...selected].map(id => api.user(id)).filter(Boolean);
      const candidates = (cloudMode
        ? [...new Map([...cloudSelected, ...remoteCandidates].map(person => [person.id, person])).values()]
        : api.db().users.filter(person => api.areFriends(current.id, person.id) && !api.blocked(current.id, person.id)))
        .filter(person => !normalizedQuery || `${person.name || person.displayName || ""} ${person.username || ""}`.toLowerCase().includes(normalizedQuery))
        .sort((a, b) => Number(selected.has(b.id)) - Number(selected.has(a.id)) ||
          (a.name || a.displayName || a.username).localeCompare(b.name || b.displayName || b.username));
      $("#close-friends-count").textContent = `${selected.size} added`;
      $("#close-friends-list").innerHTML = candidates.map(person => {
        const added = selected.has(person.id);
        return `<button type="button" class="listbtn close-friend-row ${added ? "is-selected" : ""}" data-close-friend="${esc(person.id)}" aria-pressed="${added}">
          <img ${profileMediaSource(person.avatar || "")} alt="" />
          <span class="close-friend-person"><b>${esc(person.name || person.displayName || person.username)}</b><small>@${esc(person.username)}</small></span>
          <span class="close-friend-state">${added ? "Added" : "Add"}</span>
        </button>`;
      }).join("") || `<div class="empty">${normalizedQuery ? "No accounts match that search." : cloudMode ? "Search by username to add people." : "Become Friends with someone first to add them here."}</div>`;
      app.querySelectorAll("[data-close-friend]").forEach(button => {
        button.onclick = () => {
          const id = button.dataset.closeFriend;
          if (!cloudMode && (!api.areFriends(current.id, id) || api.blocked(current.id, id))) {
            selected.delete(id);
            renderCloseFriends($("#close-friends-search").value);
            updateSettingsSaveState();
            return toast("Only confirmed Friends can be added to Close Friends");
          }
          if (selected.has(id)) selected.delete(id);
          else selected.add(id);
          updateSettingsSaveState();
          renderCloseFriends($("#close-friends-search").value);
        };
      });
    };
    $("#close-friends-search").oninput = event => {
      const query = event.currentTarget.value;
      renderCloseFriends(query);
      if (api.authMode() !== "cloud" || query.trim().length < 2) {
        remoteCandidates = [];
        renderCloseFriends(query);
        return;
      }
      const request = ++searchVersion;
      void api.searchCloudUsers(query).then(profiles => {
        if (request !== searchVersion || !$("#close-friends-list")?.isConnected) return;
        remoteCandidates = profiles;
        renderCloseFriends(query);
      }).catch(error => toast(error.message || "Account search could not be completed."));
    };
    renderCloseFriends();
    if (api.authMode() === "cloud") {
      const search = $("#close-friends-search");
      cloudListReady = api.cloudCloseFriendsLoaded();
      if (!cloudListReady) {
        void Promise.all([api.refreshCloudCloseFriends(), api.refreshCloudBlocks()]).then(([ids]) => {
          if (!$("#close-friends-list")?.isConnected) return;
          cloudListReady = true;
          settingsDraft.closeFriends = new Set(ids);
          initialSettingsDraft.closeFriends = new Set(ids);
          renderCloseFriends(search.value);
          updateSettingsSaveState();
        }).catch(error => {
          cloudListError = error.message || "Close Friends could not be loaded. Try again.";
          toast(cloudListError);
          renderCloseFriends(search.value);
        });
      }
    }
  }
  if (settingsView === "interests") {
    const settingsInterestRoot = $(".settings-interest-dropdown");
    if (settingsInterestRoot) {
      let initialized = false;
      bindInterestPicker({
        root: settingsInterestRoot,
        selected: settingsDraft.interests,
        catalog: PROFILE_INTERESTS,
        max: INTEREST_MAX_DEFAULT,
        attribute: "data-settings-interest",
        optionClass: "profile-interest-option",
        onChange: () => {
          if (!initialized) {
            initialSettingsDraft.interests = new Set(settingsDraft.interests);
            initialized = true;
          }
          updateSettingsSaveState();
        },
      });
    }
  }
  const save = (change, message) => {
    try { mutate(change); } catch (e) { toast(e.message); return false; }
    render();
    if (message) toast(message);
    return true;
  };
  const saveSettingsButton = $("#settings-save");
  if (saveSettingsButton) saveSettingsButton.onclick = async () => {
    if (!hasUnsavedSettings()) return;
    try {
      if (api.authMode() === "cloud" && settingsView === "privacy") {
        await api.updateCloudPrivacy(settingsDraft.isPrivate);
        if (settingsDraft.taggingAudience !== initialSettingsDraft.taggingAudience) {
          await api.updateCloudAccountState({ taggingPreferences: { whoCanTag: settingsDraft.taggingAudience } });
        }
      } else if (api.authMode() === "cloud" && settingsView === "close-friends") {
        const savedIds = await api.replaceCloudCloseFriends([...settingsDraft.closeFriends]);
        settingsDraft.closeFriends = new Set(savedIds);
        initialSettingsDraft.closeFriends = new Set(savedIds);
        hasPendingSettingsChanges = false;
        render();
        toast("Close Friends saved");
        return;
      } else if (api.authMode() === "cloud" && settingsView === "interests") {
        await api.updateCloudAccountProfile({
          username: me.username,
          displayName: me.name || me.username,
          email: me.email || "",
          profile: {
            bio: me.bio || "",
            city: me.city || "",
            birthday: me.birthday || "",
            interests: [...settingsDraft.interests],
            avatar: me.avatar || null,
            cover: me.cover || null,
            profileVisibility: {
              city: me.profileVisibility?.city !== false,
              interests: me.profileVisibility?.interests !== false,
            },
          },
        });
      } else if (api.authMode() === "cloud" && settingsView === "chat") {
        await api.updateCloudAccountState({ chatPreferences: {
          readReceipts: settingsDraft.readReceipts,
          lastSeen: settingsDraft.lastSeen,
        } });
      } else if (api.authMode() === "cloud" && settingsView === "notifications") {
        await api.updateCloudAccountState({ notificationEnabled: settingsDraft.notifications });
      }
      mutate(db => {
        const account = db.users.find(user => user.id === me.id);
        if (!account) throw new Error("Account unavailable");
        if (settingsView === "privacy") {
          account.private = settingsDraft.isPrivate;
          account.taggingPreferences = { whoCanTag: settingsDraft.taggingAudience };
          account.profileVisibility = {
            ...account.profileVisibility,
            city: settingsDraft.showCity,
            interests: settingsDraft.showInterests
          };
        } else if (settingsView === "close-friends") {
          account.closeFriends = [...settingsDraft.closeFriends].filter(id =>
            id !== account.id && api.areFriends(account.id, id) && !api.blocked(account.id, id)
          );
        } else if (settingsView === "interests") {
          account.interests = [...settingsDraft.interests];
        } else if (settingsView === "chat") {
          db.settings = {
            ...db.settings,
            readReceipts: settingsDraft.readReceipts,
            lastSeen: settingsDraft.lastSeen
          };
        } else if (settingsView === "notifications") {
          account.notifs = settingsDraft.notifications;
        }
      });
    } catch (error) {
      toast(error.message || "Couldn't save settings");
      return;
    }
    hasPendingSettingsChanges = false;
    render();
    toast("Settings saved");
  };
  $("#settings-back").onclick = () => {
    if ((hasPendingSettingsChanges || hasUnsavedSettings()) && !confirm("Discard your unsaved settings changes?")) return;
    hasPendingSettingsChanges = false;
    if (settingsView.startsWith("help-article-") &&
      navigationStack.at(-1)?.helpfulArticle === settingsView && navigateBack()) return;
    if (settingsViewStack.length) {
      const previous = settingsViewStack.pop();
      if (settingsView.startsWith("campaign") && !previous.startsWith("campaign")) selectedCampaignId = null;
      settingsView = previous;
      render();
    }
    else if (settingsView.startsWith("campaign:")) { settingsView = "campaigns"; selectedCampaignId = null; render(); }
    else if (settingsView === "campaign-edit") { settingsView = selectedCampaignId ? `campaign:${selectedCampaignId}` : "campaigns"; render(); }
    else if (settingsView === "campaign-create") { settingsView = "campaigns"; render(); }
    else if (settingsView.startsWith("help-article-")) {
      settingsView = "help"; render();
    }
    else if (settingsView.startsWith("privacy-topic-")) { settingsView = "privacy-center"; render(); }
    else if (settingsView !== "home") { settingsView = "home"; render(); }
    else if (!navigateBack()) { tab = "updates"; profileId = me.id; render(); }
  };
  app.querySelectorAll("[data-settings]").forEach(b => b.onclick = () => {
    settingsViewStack.length = 0;
    settingsView = b.dataset.settings;
    render();
  });
  app.querySelectorAll("[data-quick-pref]").forEach(button => button.onclick = async () => {
    const key = button.dataset.quickPref;
    const next = button.getAttribute("aria-checked") !== "true";
    button.setAttribute("aria-checked", String(next));
    button.querySelector(".settings-switch-track")?.classList.toggle("is-on", next);
    mutate(db => {
      const account = db.users.find(user => user.id === me.id);
      if (!account) return;
      if (key === "private") account.private = next;
      else if (key === "notifs") account.notifs = next;
      else if (key === "readReceipts") db.settings = { ...db.settings, readReceipts: next };
      else if (key === "showCity") account.profileVisibility = { ...account.profileVisibility, city: next };
    });
    if (api.authMode() === "cloud") {
      try {
        if (key === "private") await api.setCloudPrivacy(next);
        else if (key === "notifs") await api.updateCloudAccountState({ notificationEnabled: next });
        else if (key === "readReceipts") await api.updateCloudAccountState({ chatPreferences: { readReceipts: next, lastSeen: prefs.lastSeen || "everyone" } });
      } catch {
        // Keep responsive preview preference locally if cloud sync is restricted
      }
    }
    const labels = { private: "Private account", notifs: "Push notifications", readReceipts: "Read receipts", showCity: "Show city on profile" };
    toast(`${labels[key] || "Preference"} ${next ? "on" : "off"}`);
  });
  $("#edit") && ($("#edit").onclick = openEditProfile);
  $("#settings-profile-summary") && ($("#settings-profile-summary").onclick = openEditProfile);
  $("#settings-search") && ($("#settings-search").oninput = event => {
    const query = event.currentTarget.value.trim().toLowerCase();
    let visibleEntries = 0;
    app.querySelectorAll(".settings-group").forEach(group => {
      const entries = [...group.querySelectorAll(".settings-entry")];
      let visibleInGroup = 0;
      entries.forEach(button => {
        const matches = !query || button.textContent.toLowerCase().includes(query);
        button.hidden = !matches;
        if (matches) visibleInGroup += 1;
      });
      group.hidden = visibleInGroup === 0;
      visibleEntries += visibleInGroup;
    });
    const empty = $("#settings-no-results");
    if (empty) empty.hidden = !query || visibleEntries > 0;
  });
  if(settingsView==="home"&&api.authMode()==="cloud"){
    const owner=api.cloudAccountId(),search=$("#settings-search");
    settings.moderationAccess??=new Map();
    if(!settings.moderationAccess.has(owner))settings.moderationAccess.set(owner,
      requestCloudApi("/api/moderation/access").then(result=>result.allowed===true).catch(()=>false));
    void settings.moderationAccess.get(owner).then(allowed=>{
      if(!allowed||!search?.isConnected||api.cloudAccountId()!==owner||$("#review-queue-open"))return;
      const button=document.createElement("button");button.id="review-queue-open";button.className="mq-launch";
      button.type="button";button.textContent="Review queue";
      button.onclick=()=>{settingsView="review-queue";render();};
      search.closest("label").insertAdjacentElement("afterend",button);
    });
  }
  $("#password-form") && ($("#password-form").onsubmit = async event => {
    event.preventDefault();
    const currentPassword = $("#cp").value;
    const password = $("#np").value;
    if (password.length < 8 || password.length > 128) return toast("Password must be 8–128 characters");
    if (password !== $("#confirm-pass").value) return toast("Passwords do not match");
    try {
      if (api.authMode() === "cloud") {
        await api.changePassword(currentPassword, password);
      } else {
        if (currentPassword !== api.me().password) return toast("Current password is wrong");
        if (!save(db => { db.users.find(u => u.id === me.id).password = password; })) return;
      }
      settingsView = "home";
      render();
      toast("Password updated");
    } catch (error) {
      toast(error.message || "Couldn’t update your password");
    }
  });
  const updateSettingsToggleRow = (button, isOn, subtitleText) => {
    if (!button) return;
    button.setAttribute("aria-pressed", String(isOn));
    button.querySelector(".settings-switch-track")?.classList.toggle("is-on", isOn);
    const small = button.querySelector(".settings-entry-copy small");
    if (small) small.textContent = subtitleText;
  };
  $("#private-toggle") && ($("#private-toggle").onclick = () => {
    settingsDraft.isPrivate = !settingsDraft.isPrivate;
    updateSettingsToggleRow(
      $("#private-toggle"),
      settingsDraft.isPrivate,
      settingsDraft.isPrivate ? "On · Only approved followers see your posts" : "Off · Anyone can follow and view your profile",
    );
    updateSettingsSaveState();
  });
  app.querySelectorAll("[data-tag-audience]").forEach(button => button.onclick = () => {
    settingsDraft.taggingAudience = button.dataset.tagAudience;
    app.querySelectorAll("[data-tag-audience]").forEach(option => {
      const selected = option.dataset.tagAudience === settingsDraft.taggingAudience;
      option.classList.toggle("on", selected);
      option.setAttribute("aria-pressed", String(selected));
    });
    const copy = {
      everyone: "Anyone can mention you in posts, comments, or Story replies.",
      following: "Only accounts you follow can mention you in posts, comments, or Story replies.",
      nobody: "No one can mention you in posts, comments, or Story replies.",
    };
    $("#tag-audience-description").textContent = copy[settingsDraft.taggingAudience];
    updateSettingsSaveState();
  });
  if (settingsView === "privacy") bindListVisibilitySettings();
  app.querySelector("[data-ev-settings]")?.addEventListener("click", () => void openEmailVerificationSheet({ sheet: $("#sheet"), toast, esc }));
  app.querySelectorAll("[data-profile-visibility]").forEach(button => button.onclick = () => {
    const key = button.dataset.profileVisibility === "city" ? "showCity" : "showInterests";
    settingsDraft[key] = !settingsDraft[key];
    updateSettingsToggleRow(
      button,
      settingsDraft[key],
      settingsDraft[key] ? "On · Visible on your profile" : "Off · Hidden from your profile",
    );
    updateSettingsSaveState();
  });
  $("#receipts-toggle") && ($("#receipts-toggle").onclick = () => {
    settingsDraft.readReceipts = !settingsDraft.readReceipts;
    updateSettingsToggleRow(
      $("#receipts-toggle"),
      settingsDraft.readReceipts,
      settingsDraft.readReceipts ? "On · People see when you read messages" : "Off · Read status is hidden",
    );
    updateSettingsSaveState();
  });
  app.querySelectorAll("[data-last-seen]").forEach(button => button.onclick = () => {
    settingsDraft.lastSeen = button.dataset.lastSeen;
    app.querySelectorAll("[data-last-seen]").forEach(option => {
      const selected = option.dataset.lastSeen === settingsDraft.lastSeen;
      option.classList.toggle("on", selected);
      option.setAttribute("aria-pressed", String(selected));
    });
    updateSettingsSaveState();
  });
  $("#notifs-toggle") && ($("#notifs-toggle").onclick = () => {
    settingsDraft.notifications = !settingsDraft.notifications;
    updateSettingsToggleRow(
      $("#notifs-toggle"),
      settingsDraft.notifications,
      settingsDraft.notifications ? "On · Alerts enabled" : "Off · Alerts paused",
    );
    updateSettingsSaveState();
  });
  if (settingsView === "notifications") {
    bindCallPushSettings({
      button: $("#call-push-toggle"),
      status: $("#call-push-status"),
      toast,
    });
  }
  app.querySelectorAll("[data-un]").forEach(b => b.onclick = async () => {
    if (api.authMode() === "cloud") {
      try {
        await api.replaceCloudBlocks(api.cloudBlocks().filter(id => id !== b.dataset.un));
        render();
        toast("Unblocked");
      } catch (error) { toast(error.message || "The account could not be unblocked."); }
      return;
    }
    save(db => { db.blocks = db.blocks.filter(x => !(x.by === me.id && x.who === b.dataset.un)); }, "Unblocked");
  });
   $("#save-report") && ($("#save-report").onclick = () => {
    const reason = $("#problem").value.trim();
    if (!reason) return toast("Describe the problem first");
     save(db => db.reports.push({ id: "h" + Date.now(), by: me.id, target: "app", reason, at: Date.now() }), "Report saved");
  });
  $("#out") && ($("#out").onclick = () => { logoutAccount(); settingsView = "home"; tab = "updates"; chatId = null; profileId = null; viewer = null; render(); });
  $("#delete-account")?.addEventListener("click", () => openAccountDeletion({
    request: requestCloudApi, accountId: api.cloudAccountId(), currentAccountId: api.cloudAccountId,
    toast, onDeleted: () => {
      logoutAccount(); settingsView = "home"; tab = "updates"; chatId = null; profileId = null; viewer = null; render();
    },
  }));
  $("#reset") && ($("#reset").onclick = () => {
    if (!confirm("Clear all cached Oldtime data on this device? Your account stays intact.")) return;
    api.reset();
    settingsView = "home";
    tab = "updates";
    profileId = null;
    viewer = null;
    render();
  });
}

const params = new URLSearchParams(location.search);
let pendingPlaceId=params.get("place")||"";
function resolvePendingPlaceLink(){
  if(!pendingPlaceId||!api.me())return;
  const id=pendingPlaceId;pendingPlaceId="";
  selectPlace({id,label:params.get("label")||"Place",source:id.startsWith("osm:")?"osm":"custom"});
}
let pendingSharedComment = params.get("comment") || "";
let pendingStoryId = params.get("story") || "";
let pendingProfileUsername = params.get("user") || "";
let pendingProfileOpening = false;
let pendingStoryOpening = false;
if (params.get("post")) viewer = params.get("post");
if (params.get("user")) profileId = api.user(params.get("user"))?.id || null;
async function resolvePendingProfileLink() {
  if (!pendingProfileUsername || pendingProfileOpening || !api.me()) return;
  const username = pendingProfileUsername;
  const owner = api.cloudAccountId();
  pendingProfileOpening = true;
  try {
    await openProfileUsername(username, owner);
    if (owner === api.cloudAccountId() && username === pendingProfileUsername) pendingProfileUsername = "";
  } catch (error) {
    if (owner === api.cloudAccountId() && username === pendingProfileUsername) {
      pendingProfileUsername = "";
      toast(error.message || "Profile unavailable.");
    }
  } finally {
    pendingProfileOpening = false;
  }
}
async function resolvePendingStoryLink() {
  if (!pendingStoryId || pendingStoryOpening || !api.me()) return;
  const requestedId = pendingStoryId;
  const requestingAccount = api.cloudAccountId();
  pendingStoryOpening = true;
  try {
    await api.refreshCloudStories();
    if (requestingAccount !== api.cloudAccountId() || requestedId !== pendingStoryId) return;
    const story = api.stories().find(item => item.id === requestedId);
    pendingStoryId = "";
    if (!story || !api.canSeeStory(story)) { toast("Story unavailable"); return; }
    openStory(story.author, story.id);
  } catch (error) {
    if (requestingAccount === api.cloudAccountId() && requestedId === pendingStoryId) {
      pendingStoryId = "";
      toast(error.message || "Story could not be opened.");
    }
  } finally {
    pendingStoryOpening = false;
  }
}
installStableDataRefresh({
  render,
  shouldDefer: () => Boolean($("#sheet.on") || $("#storyview.on") ||
    document.querySelector(".emoji-overlay,.creative-editor,.creative-response")),
});
window.addEventListener("oldtime-emoji-closed", () => {
  if (!deferredEmojiRender || document.querySelector(".emoji-overlay")) return;
  deferredEmojiRender = false;
  render();
});
function handleUnhandledClientError(error) {
  const message = String(error?.message || "");
  if (!message) return;
  const crossOriginLoad = /cross[- ]origin|cross origin|\bcors\b|resource sharing policy|script error/i.test(message);
  console.warn("[Oldtime runtime]", {
    name: String(error?.name || "Error"),
    category: crossOriginLoad ? "cross-origin-resource" : "unhandled-client-error",
  });
  if (!crossOriginLoad) toast("Something went wrong. Please try again.");
}
window.addEventListener("error", event => handleUnhandledClientError(event.error));
window.addEventListener("unhandledrejection", event => handleUnhandledClientError(event.reason));
void (async () => {
  let result = null, failure = "";
  try {
    result = await completeCognitoSignIn();
    if (!result) await api.restoreCloudAccount();
    // Pre-warm initial Home feed, stories, and relationships while the startup
    // splash covers the viewport (bounded to 1400ms) so the first painted frame
    // shows settled tabs and populated posts instead of flashing empty/wrong views.
    if (api.me() && api.cloudAccountId() && api.authMode() === "cloud" &&
        !viewer && !pendingProfileUsername && !pendingStoryId && !pendingPlaceId) {
      const initialSurface = defaultHomeView(api.me()) === "following" ? "following" : "main";
      await Promise.race([
        Promise.allSettled([
          api.refreshCloudRelationships().catch(() => {}),
          api.refreshCloudFeed(initialSurface).catch(() => {}),
          api.refreshCloudStories().catch(() => {}),
        ]),
        new Promise(resolve => setTimeout(resolve, 1400)),
      ]);
      const warmedPosts = api.cloudPosts();
      if (warmedPosts.length) preloadNextFeedPosts(warmedPosts, 0, { ahead: 4 });
    }
  }
  catch (error) { failure = error.message || "Secure sign-in could not be completed."; }
  isAppInitializing = false;
  render();
  if (failure) {
    const field = $("#err");
    if (field) field.textContent = failure;
    else toast(failure);
  } else if (result === "link") toast("Secure sign-in connected");
  void finishStartup();
})();
