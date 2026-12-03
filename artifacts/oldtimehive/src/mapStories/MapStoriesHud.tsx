import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Battery,
  Camera,
  ChevronRight,
  Compass,
  Flame,
  Ghost,
  Hand,
  Layers,
  Locate,
  MapPin,
  MessageCircle,
  Plus,
  Radio,
  Search,
  Send,
  Settings,
  Shield,
  Sparkles,
  Star,
  StatusGlyph,
  Users,
  VenueCategoryIcon,
  X,
  Zap,
} from "./icons";
import type {
  ActionmojiStatus,
  MapFriend,
  MapPrivacyConfig,
  MapStoriesHostProps,
  MapStoryItem,
  MapThemeId,
  MapVenue,
  PlaceReviewItem,
} from "./types";
import {
  ACTIONMOJI_OPTIONS,
  MAP_STYLE_OPTIONS,
  buildHeatmapPoints,
  buildLiveFriends,
  buildSeedVenues,
  readPersistedUserReviews,
  readPersistedUserStories,
  readPrivacyConfig,
  readSavedVenueIds,
  writePersistedUserReviews,
  writePersistedUserStories,
  writePrivacyConfig,
  writeSavedVenueIds,
} from "./seedMapData";
import { StoryViewerModal } from "./StoryViewerModal";
import { StoryComposerModal } from "./StoryComposerModal";
import { PrivacySuiteModal } from "./PrivacySuiteModal";
import { PlaceReviewsDrawer } from "./PlaceReviewsDrawer";

const MAP_THEME_KEY = "oldtime_story_map_theme_v1";

function cleanUrl(v?: string): string {
  const s = String(v || "").trim();
  if (!s || /avatar\.svg$/i.test(s) || /^oldtime-media:/i.test(s)) return "";
  return s;
}

export function MapStoriesHud({
  rawFriends,
  me,
  initialPlace,
  initialQuery,
  initialTheme,
  initialAnchor,
  getMapController,
  onSyncMapThemeClass,
  onCloseOverlay,
  onNotify,
  registerExternalEvents,
  requestGps,
}: MapStoriesHostProps) {
  const [anchor, setAnchor] = useState(initialAnchor);
  const [weatherTempC, setWeatherTempC] = useState<number | null>(null);
  const [mapTheme, setMapTheme] = useState<MapThemeId>(initialTheme);
  const [show3D, setShow3D] = useState(false);
  const [mapZoom, setMapZoom] = useState(13.1);
  const [mapReadyTick, setMapReadyTick] = useState(0);

  // Controls & popovers
  const [styleMenuOpen, setStyleMenuOpen] = useState(false);
  const [vibeMenuOpen, setVibeMenuOpen] = useState(false);
  const [myVibe, setMyVibe] = useState<ActionmojiStatus>(ACTIONMOJI_OPTIONS[0]);
  const [myNoteText, setMyNoteText] = useState<string>(() => {
    try {
      return localStorage.getItem("oldtime_map_status_note_v1") || "";
    } catch {
      return "";
    }
  });
  const [noteComposerOpen, setNoteComposerOpen] = useState(false);
  const [noteDraft, setNoteDraft] = useState("");
  const [friendsTrayOpen, setFriendsTrayOpen] = useState(false);
  const [placesDiscoveryOpen, setPlacesDiscoveryOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(Boolean(initialQuery));
  const [searchQuery, setSearchQuery] = useState(initialQuery || "");

  // Modals & Drawers
  const [privacy, setPrivacy] = useState<MapPrivacyConfig>(() => readPrivacyConfig());
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [savedVenueIds, setSavedVenueIds] = useState<string[]>(() => readSavedVenueIds());
  const [userStories, setUserStories] = useState<MapStoryItem[]>(() => readPersistedUserStories());
  const [userReviews, setUserReviews] = useState<PlaceReviewItem[]>(() => readPersistedUserReviews());

  const [friends, setFriends] = useState<MapFriend[]>(() =>
    buildLiveFriends(initialAnchor, rawFriends, me)
  );
  const [selectedFriendId, setSelectedFriendId] = useState<string | null>(null);
  const [quickChatDraft, setQuickChatDraft] = useState("");
  const [lastChatSent, setLastChatSent] = useState<string>("");

  const [activeVenueId, setActiveVenueId] = useState<string | null>(null);
  const [placeDrawerTab, setPlaceDrawerTab] = useState<"stories" | "reviews">("reviews");
  const [viewerState, setViewerState] = useState<{
    venueId: string;
    initialIndex: number;
  } | null>(null);
  const [composerState, setComposerState] = useState<{
    open: boolean;
    venueId?: string;
    reviewMode?: boolean;
    targetFriend?: MapFriend | null;
  }>({ open: false });
  const [helpfulReviewIds, setHelpfulReviewIds] = useState<Record<string, boolean>>({});

  // Build venues (re-anchored when GPS updates; merges persisted 24h stories & reviews)
  const venues = useMemo(() => {
    const built = buildSeedVenues(anchor, userStories, userReviews);
    return built.map((v) => ({
      ...v,
      reviews: v.reviews.map((r) => {
        const voted = Boolean(helpfulReviewIds[r.id]);
        return {
          ...r,
          isHelpful: voted,
          helpfulCount: r.helpfulCount + (voted ? 1 : 0),
        };
      }),
    }));
  }, [anchor, userStories, userReviews, helpfulReviewIds]);

  const heatmapPoints = useMemo(() => buildHeatmapPoints(anchor, venues), [anchor, venues]);

  const selectedFriend = useMemo(
    () => friends.find((f) => f.id === selectedFriendId) || null,
    [friends, selectedFriendId]
  );

  const activeVenue = useMemo(
    () => venues.find((v) => v.id === activeVenueId) || null,
    [venues, activeVenueId]
  );

  const viewerVenue = useMemo(
    () => (viewerState ? venues.find((v) => v.id === viewerState.venueId) || null : null),
    [venues, viewerState]
  );

  // Sync friends coordinates when anchor changes significantly
  const anchorKeyRef = useRef(`${initialAnchor.lat.toFixed(3)},${initialAnchor.lon.toFixed(3)}`);
  useEffect(() => {
    const nextKey = `${anchor.lat.toFixed(3)},${anchor.lon.toFixed(3)}`;
    if (nextKey !== anchorKeyRef.current) {
      anchorKeyRef.current = nextKey;
      setFriends(buildLiveFriends(anchor, rawFriends, me));
    }
  }, [anchor, rawFriends, me]);

  // If opened directly for an initialPlace, match closest venue and open Place Drawer on demand
  useEffect(() => {
    if (initialPlace && venues.length) {
      const label = String(initialPlace.label || initialPlace.name || "").toLowerCase();
      const matched =
        venues.find((v) => v.name.toLowerCase().includes(label) || label.includes(v.name.toLowerCase())) ||
        venues[0];
      if (matched) {
        setActiveVenueId(matched.id);
      }
    }
  }, [initialPlace]); // eslint-disable-line react-hooks/exhaustive-deps

  // Fetch live temperature for active city
  useEffect(() => {
    let cancelled = false;
    const rLat = Math.round(anchor.lat * 20) / 20;
    const rLon = Math.round(anchor.lon * 20) / 20;
    fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(rLat)}&longitude=${encodeURIComponent(rLon)}&current=temperature_2m&temperature_unit=celsius`,
      { cache: "no-store" }
    )
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (cancelled) return;
        const t = Number(d?.current?.temperature_2m);
        if (Number.isFinite(t)) setWeatherTempC(Math.round(t));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [anchor.lat, anchor.lon]);

  // Sync user beacon + heatmap + footsteps + live friend avatars + stacked story rings to MapLibre
  useEffect(() => {
    const ctrl = getMapController();
    if (!ctrl) return;

    // 1. Dynamic thermal heatmap (glows brightly when zoomed out, fades smoothly into Stacked Story Rings when zoomed in)
    ctrl.setHeatmapPoints(heatmapPoints);

    // 2. Keep footsteps layer permanently disabled
    ctrl.setFootsteps([], false);

    // 3. User's own beacon with Ghost Mode / Approximate 500m Blur / Notes Status Bubble
    ctrl.setUserLocation(anchor.lon, anchor.lat, cleanUrl(me?.avatar), {
      vibeEmoji: "",
      vibeLabel: privacy.ghostMode ? "Ghost Mode" : myNoteText.trim() || myVibe.label,
      sharing: !privacy.ghostMode,
      stealth: privacy.ghostMode,
      approximateBlur: !privacy.ghostMode && privacy.precision === "approx_500m",
    });

    // 4. Markers: Always live Friend Actionmoji avatars + Stacked Story Rings (show story rings clearly when zoomed in, or compact heat-cluster rings when zoomed out)
    const showDetailedStacks = mapZoom >= 12.6;
    const friendMarkers = friends.map((f) => ({
      id: `friend:${f.id}`,
      kind: "friend",
      friendId: f.id,
      label: f.firstName,
      avatarUrl: f.avatarUrl,
      avatarBg: f.avatarBg,
      bubbleEmoji: f.actionmoji.emoji,
      bubbleText: f.actionmoji.label,
      statusPill: f.isLive ? "Live" : f.lastSeenLabel,
      glowColor: f.actionmoji.glow,
      isCloseFriend: f.isCloseFriend,
      isLive: f.isLive,
      isSelected: selectedFriendId === f.id,
      lat: f.lat,
      lon: f.lon,
      cardStyle: "story-glow",
    }));

    const stackMarkers = showDetailedStacks
      ? venues
          .filter((v) => v.stories.length > 0)
          .map((v) => ({
            id: `stack:${v.id}`,
            kind: "story-stack",
            venueId: v.id,
            label: v.name.split(" ").slice(0, 2).join(" "),
            previewUrl: v.stories[0]?.mediaUrl || v.coverUrl,
            stackCount: v.stories.length,
            isSelected: activeVenueId === v.id,
            lat: v.lat,
            lon: v.lon,
            cardStyle: "story-stack",
          }))
      : [];

    ctrl.setStoryMarkers([...friendMarkers, ...stackMarkers]);
  }, [
    getMapController,
    mapReadyTick,
    heatmapPoints,
    anchor,
    me,
    privacy,
    myVibe,
    myNoteText,
    friends,
    venues,
    mapZoom,
    selectedFriendId,
    activeVenueId,
  ]);

  // Register MapLibre click & zoom callbacks
  useEffect(() => {
    registerExternalEvents({
      onMapReady: () => {
        setMapReadyTick((t) => t + 1);
      },
      onZoomChange: (z: number) => {
        setMapZoom(z);
      },
      onGpsUpdate: (lat: number, lon: number, cityLabel?: string) => {
        setAnchor((prev) => ({
          lat,
          lon,
          city: cityLabel || prev.city,
        }));
      },
      onMapMarkerSelect: (marker: any) => {
        if (!marker) return;
        setStyleMenuOpen(false);
        setVibeMenuOpen(false);
        if (marker.kind === "friend" && marker.friendId) {
          setActiveVenueId(null);
          setFriendsTrayOpen(false);
          setPlacesDiscoveryOpen(false);
          setSelectedFriendId(marker.friendId);
          setLastChatSent("");
          setQuickChatDraft("");
          getMapController()?.flyTo(marker.lon, marker.lat, 14.3);
        } else if (marker.kind === "story-stack" && marker.venueId) {
          setSelectedFriendId(null);
          setFriendsTrayOpen(false);
          setPlacesDiscoveryOpen(false);
          setViewerState({ venueId: marker.venueId, initialIndex: 0 });
        }
      },
      onMapTap: () => {
        setStyleMenuOpen(false);
        setVibeMenuOpen(false);
        if (selectedFriendId) setSelectedFriendId(null);
      },
    });
  }, [registerExternalEvents, getMapController, selectedFriendId]);

  // Keyboard Escape handler
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (viewerState) setViewerState(null);
      else if (composerState.open) setComposerState({ open: false });
      else if (privacyOpen) setPrivacyOpen(false);
      else if (selectedFriendId) setSelectedFriendId(null);
      else if (activeVenueId) setActiveVenueId(null);
      else if (friendsTrayOpen) setFriendsTrayOpen(false);
      else if (placesDiscoveryOpen) setPlacesDiscoveryOpen(false);
      else if (searchOpen) {
        setSearchOpen(false);
        setSearchQuery("");
      } else {
        onCloseOverlay();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    viewerState,
    composerState.open,
    privacyOpen,
    selectedFriendId,
    activeVenueId,
    friendsTrayOpen,
    placesDiscoveryOpen,
    searchOpen,
    onCloseOverlay,
  ]);

  const handleThemeChange = useCallback(
    (nextTheme: MapThemeId) => {
      setMapTheme(nextTheme);
      setStyleMenuOpen(false);
      try {
        localStorage.setItem(MAP_THEME_KEY, JSON.stringify(nextTheme));
      } catch {
        // Ignore
      }
      onSyncMapThemeClass(nextTheme);
      void getMapController()?.setTheme(nextTheme, { showBuildings: show3D });
    },
    [getMapController, onSyncMapThemeClass, show3D]
  );

  const handleToggle3D = useCallback(() => {
    setShow3D((prev) => {
      const next = !prev;
      void getMapController()?.set3D(next);
      return next;
    });
  }, [getMapController]);

  const handleUpdatePrivacy = useCallback(
    (next: MapPrivacyConfig) => {
      setPrivacy(next);
      writePrivacyConfig(next);
    },
    []
  );

  const handleToggleSaveVenue = useCallback(
    (venue: MapVenue) => {
      setSavedVenueIds((prev) => {
        const exists = prev.includes(venue.id);
        const next = exists ? prev.filter((id) => id !== venue.id) : [venue.id, ...prev];
        writeSavedVenueIds(next);
        onNotify(exists ? `Removed ${venue.name} from saved` : `Saved ${venue.name}`);
        return next;
      });
    },
    [onNotify]
  );

  const handlePublishSnap = useCallback(
    (payload: {
      story: MapStoryItem;
      review?: PlaceReviewItem;
      targetFriend?: MapFriend | null;
    }) => {
      const { story, review, targetFriend } = payload;

      if (targetFriend) {
        onNotify(`Story sent directly to ${targetFriend.firstName}`);
        setComposerState({ open: false });
        return;
      }

      const nextStories = [story, ...userStories];
      setUserStories(nextStories);
      writePersistedUserStories(nextStories);

      if (review) {
        const nextReviews = [review, ...userReviews];
        setUserReviews(nextReviews);
        writePersistedUserReviews(nextReviews);
      }

      setComposerState({ open: false });

      if (story.visibility === "friends_only") {
        onNotify("Posted to My Story (Friends Only · hidden from public map)");
      } else if (review) {
        onNotify(`Live on Story Map (24h) + added ${review.rating}★ Place Review!`);
        setActiveVenueId(story.venueId);
        setPlaceDrawerTab("reviews");
        const v = venues.find((x) => x.id === story.venueId);
        if (v) getMapController()?.flyTo(v.lon, v.lat, 14.4);
      } else {
        onNotify(`Added to ${story.venueName}'s 24h Story Ring!`);
        const v = venues.find((x) => x.id === story.venueId);
        if (v) getMapController()?.flyTo(v.lon, v.lat, 14.4);
      }
    },
    [userStories, userReviews, venues, getMapController, onNotify]
  );

  const handleSendQuickChat = (e: React.FormEvent) => {
    e.preventDefault();
    const text = quickChatDraft.trim();
    if (!text || !selectedFriend) return;
    setLastChatSent(text);
    setQuickChatDraft("");
    onNotify(`Sent to ${selectedFriend.firstName}: "${text}"`);
  };

  const handleToggleShareLiveWithFriend = (friend: MapFriend) => {
    setFriends((prev) =>
      prev.map((f) =>
        f.id === friend.id ? { ...f, iShareLiveWithThem: !f.iShareLiveWithThem } : f
      )
    );
    onNotify(
      friend.iShareLiveWithThem
        ? `Paused live location with ${friend.firstName}`
        : `Sharing live location with ${friend.firstName}`
    );
  };

  const handleRequestFriendLocation = (friend: MapFriend) => {
    setFriends((prev) =>
      prev.map((f) => (f.id === friend.id ? { ...f, locationRequested: true } : f))
    );
    onNotify(`Requested live location from ${friend.firstName}`);
  };

  const handleWaveAtFriend = (friend: MapFriend) => {
    getMapController()?.pulseWaveAt(friend.lon, friend.lat, "👋");
    onNotify(`Waved at ${friend.firstName}!`);
  };

  const handleToggleHelpful = (venueId: string, reviewId: string) => {
    void venueId;
    setHelpfulReviewIds((prev) => ({ ...prev, [reviewId]: !prev[reviewId] }));
  };

  const searchMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const matchedVenues = q
      ? venues.filter(
          (v) =>
            v.name.toLowerCase().includes(q) ||
            v.category.toLowerCase().includes(q) ||
            v.neighborhood.toLowerCase().includes(q) ||
            v.vibePills.some((p) => p.toLowerCase().includes(q))
        )
      : venues;
    const matchedFriends = q
      ? friends.filter(
          (f) =>
            f.name.toLowerCase().includes(q) ||
            f.username.toLowerCase().includes(q) ||
            f.neighborhood.toLowerCase().includes(q)
        )
      : [];
    return { matchedVenues, matchedFriends };
  }, [searchQuery, venues, friends]);

  const isLightTheme = mapTheme === "daylight" || mapTheme === "terrain";
  const showHeatHint = mapZoom < 12.6 && heatmapPoints.length > 0;

  return (
    <div className={`ms-hud-root ${isLightTheme ? "is-light-map" : "is-dark-map"}`}>
      {/* TOP FLOATING HEADER + TOP-RIGHT PRIVACY GEAR */}
      <div className="ms-top-bar">
        {searchOpen ? (
          <div className="ms-top-pill is-search">
            <button
              type="button"
              className="ms-top-icon-btn"
              onClick={() => {
                setSearchOpen(false);
                setSearchQuery("");
              }}
              aria-label="Close search"
            >
              <ArrowLeft size={18} />
            </button>
            <input
              type="search"
              autoFocus
              className="ms-top-search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search venues, reviews, or friends…"
            />
            {searchQuery && (
              <button
                type="button"
                className="ms-top-icon-btn"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
              >
                <X size={16} />
              </button>
            )}
          </div>
        ) : (
          <div className="ms-top-pill">
            <button
              type="button"
              className="ms-top-icon-btn"
              onClick={onCloseOverlay}
              aria-label="Back to Stories"
            >
              <ArrowLeft size={18} />
            </button>
            <button
              type="button"
              className="ms-top-loc-btn"
              onClick={() => {
                getMapController()?.flyTo(anchor.lon, anchor.lat, 13.4);
                onNotify(`${anchor.city}${weatherTempC !== null ? ` · ${weatherTempC}°C` : ""}`);
              }}
            >
              <MapPin size={14} />
              <span className="ms-top-loc-text">
                {anchor.city}
                {weatherTempC !== null ? ` · ${weatherTempC}°C` : ""}
              </span>
            </button>
            <span className="ms-top-sep" aria-hidden="true" />
            <button
              type="button"
              className="ms-top-icon-btn"
              onClick={() => {
                setSearchOpen(true);
                setFriendsTrayOpen(false);
                setPlacesDiscoveryOpen(false);
                setSelectedFriendId(null);
              }}
              aria-label="Search places and friends"
            >
              <Search size={17} />
            </button>
          </div>
        )}

        {/* Top-Right Privacy Gear (Snapchat-style with Ghost/Blur status indicator) */}
        <button
          type="button"
          className={`ms-top-gear-btn ${privacy.ghostMode ? "is-ghost" : ""}`}
          onClick={() => {
            setPrivacyOpen(true);
            setStyleMenuOpen(false);
            setVibeMenuOpen(false);
          }}
          aria-label="Map Privacy Settings"
          title="Map Privacy Settings"
        >
          {privacy.ghostMode ? <Ghost size={19} /> : <Settings size={19} />}
          {privacy.ghostMode && <span className="ms-gear-dot is-ghost" />}
          {!privacy.ghostMode && privacy.precision === "approx_500m" && (
            <span className="ms-gear-dot is-blur" />
          )}
        </button>
      </div>

      {/* Subtle status indicator when zoomed out to Thermal Heatmap or Ghost Mode / Status Note is active */}
      {(showHeatHint || privacy.ghostMode || myNoteText.trim()) && !searchOpen && (
        <div className="ms-status-ribbon">
          {privacy.ghostMode && (
            <button type="button" className="ms-ribbon-chip is-ghost" onClick={() => setPrivacyOpen(true)}>
              <Ghost size={13} />
              <span>Ghost Mode On</span>
            </button>
          )}
          {myNoteText.trim() && !privacy.ghostMode && (
            <button
              type="button"
              className="ms-ribbon-chip is-note"
              onClick={() => {
                setNoteDraft(myNoteText);
                setNoteComposerOpen(true);
              }}
            >
              <StatusGlyph id={myVibe.id} size={13} />
              <span>Note: “{myNoteText.trim()}”</span>
            </button>
          )}
          {showHeatHint && (
            <button
              type="button"
              className="ms-ribbon-chip is-heat"
              onClick={() => getMapController()?.flyTo(anchor.lon, anchor.lat, 13.6)}
            >
              <Flame size={13} />
              <span>Activity Heat · Zoom in for Story Rings</span>
            </button>
          )}
        </div>
      )}

      {/* ON-DEMAND SEARCH RESULTS OVERLAY (Zero clutter on default map!) */}
      {searchOpen && (
        <div className="ms-search-panel">
          {searchMatches.matchedFriends.length > 0 && (
            <div className="ms-search-group">
              <h4>Live Friends</h4>
              {searchMatches.matchedFriends.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className="ms-search-item"
                  onClick={() => {
                    setSearchOpen(false);
                    setSearchQuery("");
                    setSelectedFriendId(f.id);
                    getMapController()?.flyTo(f.lon, f.lat, 14.3);
                  }}
                >
                  <span className="ms-search-av" style={{ backgroundColor: f.avatarBg }}>
                    {f.avatarUrl ? <img src={f.avatarUrl} alt={f.name} /> : f.firstName.slice(0, 1)}
                  </span>
                  <div className="ms-search-copy">
                    <strong>
                      {f.name} · {f.actionmoji.label}
                    </strong>
                    <span>
                      {f.neighborhood} · {f.distanceLabel} · {f.lastSeenLabel}
                    </span>
                  </div>
                  <ChevronRight size={16} />
                </button>
              ))}
            </div>
          )}

          <div className="ms-search-group">
            <h4>Places & Reviews (On-Demand)</h4>
            {searchMatches.matchedVenues.map((v) => (
              <button
                key={v.id}
                type="button"
                className="ms-search-item"
                onClick={() => {
                  setSearchOpen(false);
                  setSearchQuery("");
                  setSelectedFriendId(null);
                  setActiveVenueId(v.id);
                  setPlaceDrawerTab("reviews");
                  getMapController()?.flyTo(v.lon, v.lat, 14.4);
                }}
              >
                <img src={v.coverUrl} alt={v.name} className="ms-search-thumb" />
                <div className="ms-search-copy">
                  <strong style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                    <VenueCategoryIcon category={v.category} size={14} />
                    <span>{v.name}</span>
                  </strong>
                  <span>
                    {v.category} · ★ {v.rating.toFixed(1)} · {v.stories.length} live stories ·{" "}
                    {v.distanceLabel}
                  </span>
                </div>
                <ChevronRight size={16} />
              </button>
            ))}
            {searchMatches.matchedVenues.length === 0 && (
              <p className="ms-empty-note">No live places or stories yet. Tap + Story to share a spot.</p>
            )}
          </div>
        </div>
      )}

      {/* RIGHT VERTICAL MAP CONTROL RAIL (Preserves Day/Sunset/Midnight/Terrain + 3D + Vibe + GPS) */}
      <aside className="ms-right-rail" aria-label="Map controls">
        <button
          type="button"
          className={`ms-rail-btn ${show3D ? "is-active" : ""}`}
          onClick={handleToggle3D}
          aria-label="Toggle 3D buildings"
          title="Toggle 3D buildings"
        >
          <span className="ms-rail-3d">3D</span>
        </button>

        <button
          type="button"
          className={`ms-rail-btn ${styleMenuOpen ? "is-active" : ""}`}
          onClick={() => {
            setStyleMenuOpen((o) => !o);
            setVibeMenuOpen(false);
          }}
          aria-label="Map style"
          title="Map style (Daylight, Sunset, Midnight, Terrain)"
        >
          <Layers size={18} />
        </button>

        <button
          type="button"
          className={`ms-rail-btn ${vibeMenuOpen ? "is-active" : ""}`}
          onClick={() => {
            setVibeMenuOpen((o) => !o);
            setStyleMenuOpen(false);
          }}
          aria-label="Set Actionmoji status"
          title="Set my Actionmoji"
        >
          <StatusGlyph id={myVibe.id} size={17} />
        </button>

        <button
          type="button"
          className="ms-rail-btn"
          onClick={() => {
            requestGps({ fly: true, silent: false });
            getMapController()?.flyTo(anchor.lon, anchor.lat, 13.8);
          }}
          aria-label="Center on my location"
          title="Center on me"
        >
          <Locate size={18} />
        </button>
      </aside>

      {/* MAP STYLE POPOVER */}
      {styleMenuOpen && (
        <div className="ms-popover" role="menu" aria-label="Choose map theme">
          <div className="ms-popover-head">
            <strong>Map Appearance</strong>
            <button type="button" onClick={() => setStyleMenuOpen(false)} aria-label="Close">
              <X size={14} />
            </button>
          </div>
          {MAP_STYLE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={`ms-popover-row ${mapTheme === opt.id ? "is-active" : ""}`}
              onClick={() => handleThemeChange(opt.id)}
            >
              <span className="ms-style-swatch" style={{ background: opt.swatch }} />
              <span className="ms-popover-copy">
                <strong>{opt.name}</strong>
                <small>{opt.desc}</small>
              </span>
            </button>
          ))}
        </div>
      )}

      {/* ACTIONMOJI PICKER POPOVER */}
      {vibeMenuOpen && (
        <div className="ms-popover" role="menu" aria-label="Choose your Actionmoji">
          <div className="ms-popover-head">
            <strong>My Actionmoji</strong>
            <button type="button" onClick={() => setVibeMenuOpen(false)} aria-label="Close">
              <X size={14} />
            </button>
          </div>
          <div className="ms-vibe-grid">
            {ACTIONMOJI_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`ms-vibe-opt ${myVibe.id === opt.id ? "is-active" : ""}`}
                onClick={() => {
                  setMyVibe(opt);
                  setVibeMenuOpen(false);
                  onNotify(`Status set to ${opt.label}`);
                }}
              >
                <StatusGlyph id={opt.id} size={16} />
                <small>{opt.label}</small>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* FRIEND QUICK-CARD BOTTOM SHEET */}
      {selectedFriend && (
        <section className="ms-friend-card" aria-label={`${selectedFriend.name} details`}>
          <div className="ms-grab" />
          <div className="ms-friend-card-head">
            <div className="ms-friend-card-user">
              <span
                className="ms-friend-card-av"
                style={{ backgroundColor: selectedFriend.avatarBg }}
              >
                {selectedFriend.avatarUrl ? (
                  <img src={selectedFriend.avatarUrl} alt={selectedFriend.name} />
                ) : (
                  selectedFriend.firstName.slice(0, 1)
                )}
                <span className="ms-friend-card-emoji">
                  <StatusGlyph id={selectedFriend.actionmoji.id} size={13} />
                </span>
              </span>
              <div>
                <div className="ms-friend-name-row">
                  <h3>{selectedFriend.name}</h3>
                  <span className={`ms-live-pill ${selectedFriend.isLive ? "is-live" : ""}`}>
                    {selectedFriend.lastSeenLabel}
                  </span>
                </div>
                <p className="ms-friend-sub">
                  {selectedFriend.neighborhood}, {selectedFriend.city} ·{" "}
                  <strong className="ms-tabular">{selectedFriend.distanceLabel}</strong>
                </p>
                <div className="ms-friend-telemetry">
                  <span className="ms-friend-action-tag">
                    <StatusGlyph id={selectedFriend.actionmoji.id} size={12} />
                    <span>{selectedFriend.actionmoji.label}</span>
                  </span>
                  <span className="ms-friend-battery ms-tabular">
                    <Battery size={13} />
                    {selectedFriend.batteryPct}%{selectedFriend.charging && <Zap size={11} />}
                  </span>
                </div>
              </div>
            </div>
            <button
              type="button"
              className="ms-circle-btn"
              onClick={() => setSelectedFriendId(null)}
              aria-label="Close friend card"
            >
              <X size={18} />
            </button>
          </div>

          <div className="ms-friend-actions">
            <button
              type="button"
              className="ms-friend-btn is-snap"
              onClick={() =>
                setComposerState({
                  open: true,
                  targetFriend: selectedFriend,
                })
              }
            >
              <Camera size={16} />
              <span>Send Story</span>
            </button>

            <button
              type="button"
              className="ms-friend-btn"
              onClick={() => handleWaveAtFriend(selectedFriend)}
            >
              <Hand size={15} />
              <span>Wave</span>
            </button>

            <button
              type="button"
              className={`ms-friend-btn ${selectedFriend.iShareLiveWithThem ? "is-live-on" : ""}`}
              onClick={() => handleToggleShareLiveWithFriend(selectedFriend)}
            >
              <Radio size={15} />
              <span>{selectedFriend.iShareLiveWithThem ? "Sharing Live" : "Share Live"}</span>
            </button>
          </div>

          <div className="ms-friend-loc-row">
            <button
              type="button"
              className="ms-request-loc-btn"
              onClick={() => handleRequestFriendLocation(selectedFriend)}
              disabled={selectedFriend.locationRequested}
            >
              <MapPin size={14} />
              <span>
                {selectedFriend.locationRequested
                  ? `Location update requested from ${selectedFriend.firstName}`
                  : `Request Live Location Update`}
              </span>
            </button>
          </div>

          <form className="ms-friend-chat-bar" onSubmit={handleSendQuickChat}>
            <input
              type="text"
              value={quickChatDraft}
              onChange={(e) => setQuickChatDraft(e.target.value)}
              placeholder={`Quick chat to ${selectedFriend.firstName}…`}
            />
            <button type="submit" aria-label="Send quick chat">
              <Send size={15} />
            </button>
          </form>
          {lastChatSent && (
            <div className="ms-chat-sent-note">Sent: “{lastChatSent}” · Delivered</div>
          )}
        </section>
      )}

      {/* FRIENDS HORIZONTAL SCROLLABLE LIST DRAWER (Opened from Dock -> Friends) */}
      {friendsTrayOpen && !selectedFriend && !activeVenue && (
        <section className="ms-dock-tray" aria-label="Live friends list">
          <div className="ms-tray-head">
            <div>
              <strong>Live Friends</strong>
              <span>{friends.filter((f) => f.isLive).length} active right now</span>
            </div>
            <button
              type="button"
              className="ms-circle-btn is-sm"
              onClick={() => setFriendsTrayOpen(false)}
              aria-label="Close friends list"
            >
              <X size={15} />
            </button>
          </div>
          <div className="ms-friends-scroll">
            {friends.length === 0 ? (
              <p className="ms-empty-note" style={{ padding: "8px 4px", margin: 0 }}>
                No friends are sharing live location right now.
              </p>
            ) : (
              friends.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className="ms-friend-pill-card"
                  onClick={() => {
                    setFriendsTrayOpen(false);
                    setSelectedFriendId(f.id);
                    getMapController()?.flyTo(f.lon, f.lat, 14.3);
                  }}
                >
                  <span className="ms-fp-av" style={{ backgroundColor: f.avatarBg }}>
                    {f.avatarUrl ? <img src={f.avatarUrl} alt={f.name} /> : f.firstName.slice(0, 1)}
                    <span className="ms-fp-emoji">
                      <StatusGlyph id={f.actionmoji.id} size={11} />
                    </span>
                  </span>
                  <strong>{f.firstName}</strong>
                  <span className={`ms-fp-status ${f.isLive ? "is-live" : ""}`}>
                    {f.lastSeenLabel} · {f.distanceLabel}
                  </span>
                  <small>{f.neighborhood}</small>
                </button>
              ))
            )}
          </div>
        </section>
      )}

      {/* ON-DEMAND PLACES DISCOVERY DRAWER (Opened from Dock -> Places; NEVER on default map!) */}
      {placesDiscoveryOpen && !activeVenue && !selectedFriend && (
        <section className="ms-dock-tray" aria-label="Discover places and reviews">
          <div className="ms-tray-head">
            <div>
              <strong>Places</strong>
              <span>Nearby spots</span>
            </div>
            <button
              type="button"
              className="ms-circle-btn is-sm"
              onClick={() => setPlacesDiscoveryOpen(false)}
              aria-label="Close places drawer"
            >
              <X size={15} />
            </button>
          </div>
          <div className="ms-places-scroll">
            {venues.length === 0 ? (
              <p className="ms-empty-note" style={{ padding: "8px 4px", margin: 0 }}>
                No live stories or reviews nearby yet. Tap + Story to share the first spot.
              </p>
            ) : (
              venues.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  className="ms-place-mini-card"
                  onClick={() => {
                    setPlacesDiscoveryOpen(false);
                    setActiveVenueId(v.id);
                    setPlaceDrawerTab("reviews");
                    getMapController()?.flyTo(v.lon, v.lat, 14.4);
                  }}
                >
                  <div className="ms-pmc-media">
                    {v.coverUrl && <img src={v.coverUrl} alt={v.name} />}
                    {v.rating > 0 && (
                      <span className="ms-pmc-rating ms-tabular">
                        <Star size={11} fill="#fbbf24" stroke="#fbbf24" />
                        {v.rating.toFixed(1)}
                      </span>
                    )}
                    <span className="ms-pmc-ring-count ms-tabular">{v.stories.length} live</span>
                  </div>
                  <div className="ms-pmc-info">
                    <strong style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                      <VenueCategoryIcon category={v.category} size={13} />
                      <span>{v.name}</span>
                    </strong>
                    <span>
                      {v.category} · {v.distanceLabel}
                    </span>
                  </div>
                </button>
              ))
            )}
          </div>
        </section>
      )}

      {/* FLOATING NOTES STATUS BUBBLE COMPOSER */}
      {noteComposerOpen && !activeVenue && !selectedFriend && (
        <section className="ms-dock-tray ms-note-tray" aria-label="Leave a status note">
          <div className="ms-tray-head">
            <div>
              <strong>Status Note Bubble</strong>
              <span>Floats above your avatar on the map like Notes</span>
            </div>
            <button
              type="button"
              className="ms-circle-btn is-sm"
              onClick={() => setNoteComposerOpen(false)}
              aria-label="Close note editor"
            >
              <X size={15} />
            </button>
          </div>
          <div className="ms-note-presets">
            {ACTIONMOJI_OPTIONS.slice(0, 6).map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`ms-note-preset-btn${myVibe.id === opt.id ? " is-active" : ""}`}
                onClick={() => {
                  setMyVibe(opt);
                  if (!noteDraft.trim()) setNoteDraft(opt.label);
                }}
              >
                <StatusGlyph id={opt.id} size={13} />
                <span>{opt.label}</span>
              </button>
            ))}
          </div>
          <form
            className="ms-friend-chat-bar"
            onSubmit={(e) => {
              e.preventDefault();
              const clean = noteDraft.trim().slice(0, 42);
              setMyNoteText(clean);
              try {
                if (clean) localStorage.setItem("oldtime_map_status_note_v1", clean);
                else localStorage.removeItem("oldtime_map_status_note_v1");
              } catch {
                // ignore
              }
              setNoteComposerOpen(false);
              onNotify(clean ? `Status bubble updated: "${clean}"` : "Status note cleared");
            }}
          >
            <input
              type="text"
              maxLength={42}
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              placeholder="Drop a quick note (e.g. Iced matcha run)…"
              autoFocus
            />
            {myNoteText && (
              <button
                type="button"
                className="ms-note-clear-btn"
                onClick={() => {
                  setMyNoteText("");
                  setNoteDraft("");
                  try {
                    localStorage.removeItem("oldtime_map_status_note_v1");
                  } catch {
                    // ignore
                  }
                  setNoteComposerOpen(false);
                  onNotify("Status note cleared");
                }}
              >
                Clear
              </button>
            )}
            <button type="submit" aria-label="Save status note">
              <Send size={15} />
            </button>
          </form>
        </section>
      )}

      {/* FLOATING + STORY FAB & BOTTOM MAP DOCK */}
      {!activeVenue && !selectedFriend && (
        <div className="ms-bottom-chrome">
          <button
            type="button"
            className="ms-post-snap-fab"
            onClick={() => setComposerState({ open: true })}
          >
            <Plus size={18} strokeWidth={2.5} />
            <span>Story</span>
          </button>

          <nav className="ms-bottom-dock" aria-label="Map navigation dock">
            <button
              type="button"
              className={`ms-dock-btn ${friendsTrayOpen ? "is-active" : ""}`}
              onClick={() => {
                setFriendsTrayOpen((o) => !o);
                setPlacesDiscoveryOpen(false);
                setNoteComposerOpen(false);
              }}
            >
              <Users size={19} />
              <span>Friends</span>
            </button>

            <button
              type="button"
              className={`ms-dock-btn ${noteComposerOpen || myNoteText ? "is-active" : ""}`}
              onClick={() => {
                setNoteDraft(myNoteText);
                setNoteComposerOpen((o) => !o);
                setFriendsTrayOpen(false);
                setPlacesDiscoveryOpen(false);
              }}
            >
              <MessageCircle size={19} />
              <span>Note</span>
            </button>

            <button
              type="button"
              className="ms-dock-me-btn"
              onClick={() => {
                setFriendsTrayOpen(false);
                setPlacesDiscoveryOpen(false);
                requestGps({ fly: true, silent: true });
                getMapController()?.flyTo(anchor.lon, anchor.lat, 13.8);
              }}
              aria-label="Center on me"
            >
              <span className="ms-dock-me-ring">
                {cleanUrl(me?.avatar) ? (
                  <img src={cleanUrl(me?.avatar)} alt="Me" />
                ) : (
                  <StatusGlyph id={myVibe.id} size={16} />
                )}
              </span>
              <span className="ms-dock-me-label">Me</span>
            </button>

            <button
              type="button"
              className={`ms-dock-btn ${placesDiscoveryOpen ? "is-active" : ""}`}
              onClick={() => {
                setPlacesDiscoveryOpen((o) => !o);
                setFriendsTrayOpen(false);
              }}
            >
              <Compass size={19} />
              <span>Places</span>
            </button>

            <button
              type="button"
              className={`ms-dock-btn ${privacy.ghostMode ? "is-ghost" : ""}`}
              onClick={() => setPrivacyOpen(true)}
            >
              {privacy.ghostMode ? <Ghost size={19} /> : <Shield size={19} />}
              <span>{privacy.ghostMode ? "Ghost" : "Privacy"}</span>
            </button>
          </nav>
        </div>
      )}

      {/* OPTIONAL ON-DEMAND TIKTOK-STYLE PLACE DRAWER */}
      {activeVenue && (
        <PlaceReviewsDrawer
          venue={activeVenue}
          isSaved={savedVenueIds.includes(activeVenue.id)}
          initialTab={placeDrawerTab}
          initialSnap="half"
          onToggleSave={handleToggleSaveVenue}
          onOpenStoryAt={(venue, idx) => {
            setViewerState({ venueId: venue.id, initialIndex: idx });
          }}
          onPostHere={(venue, asReview) => {
            setComposerState({
              open: true,
              venueId: venue.id,
              reviewMode: asReview,
            });
          }}
          onToggleHelpful={handleToggleHelpful}
          onClose={() => setActiveVenueId(null)}
        />
      )}

      {/* FULL-SCREEN TAP-THROUGH STORY VIEWER */}
      {viewerState && viewerVenue && (
        <StoryViewerModal
          venue={viewerVenue}
          stories={viewerVenue.stories}
          initialIndex={viewerState.initialIndex}
          onSeePlaceAndReviews={(venue) => {
            setViewerState(null);
            setActiveVenueId(venue.id);
            setPlaceDrawerTab("reviews");
            getMapController()?.flyTo(venue.lon, venue.lat, 14.5);
          }}
          onReact={(_storyId, emoji) => {
            onNotify(`Sent ${emoji} reaction`);
          }}
          onClose={() => setViewerState(null)}
        />
      )}

      {/* CAMERA-FIRST STORY COMPOSER WITH 3-TIER PRIVACY MATRIX */}
      {composerState.open && (
        <StoryComposerModal
          venues={venues}
          me={me}
          anchor={anchor}
          initialVenueId={composerState.venueId}
          initialReviewMode={composerState.reviewMode}
          targetFriend={composerState.targetFriend}
          onPublish={handlePublishSnap}
          onClose={() => setComposerState({ open: false })}
        />
      )}

      {/* GRANULAR SNAPCHAT PRIVACY SUITE MODAL */}
      {privacyOpen && (
        <PrivacySuiteModal
          config={privacy}
          friends={friends}
          onChange={handleUpdatePrivacy}
          onClose={() => setPrivacyOpen(false)}
        />
      )}
    </div>
  );
}
