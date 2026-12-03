import React, { useMemo, useState } from "react";
import { Check, Clock, EyeOff, Ghost, Radio, Search, Shield, Users, X } from "./icons";
import type {
  GhostDurationId,
  LocationAudienceId,
  LocationPrecisionId,
  MapFriend,
  MapPrivacyConfig,
} from "./types";

interface PrivacySuiteModalProps {
  config: MapPrivacyConfig;
  friends: MapFriend[];
  onChange: (next: MapPrivacyConfig) => void;
  onClose: () => void;
}

const GHOST_DURATIONS: { id: GhostDurationId; label: string; ms: number }[] = [
  { id: "3h", label: "3 Hours", ms: 3 * 60 * 60 * 1000 },
  { id: "24h", label: "24 Hours", ms: 24 * 60 * 60 * 1000 },
  { id: "always", label: "Until Turned Off", ms: 0 },
];

function formatGhostCountdown(cfg: MapPrivacyConfig): string {
  if (!cfg.ghostMode) return "Off · Friends can see your live status";
  if (cfg.ghostDuration === "always" || !cfg.ghostUntil) {
    return "Active until you turn it off";
  }
  const mins = Math.max(1, Math.round((cfg.ghostUntil - Date.now()) / 60_000));
  if (mins < 60) return `Active · ${mins}m remaining`;
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem ? `Active · ${hrs}h ${rem}m remaining` : `Active · ${hrs}h remaining`;
}

export function PrivacySuiteModal({
  config,
  friends,
  onChange,
  onClose,
}: PrivacySuiteModalProps) {
  const [friendFilter, setFriendFilter] = useState("");

  const filteredFriends = useMemo(() => {
    const q = friendFilter.trim().toLowerCase();
    if (!q) return friends;
    return friends.filter(
      (f) =>
        f.name.toLowerCase().includes(q) ||
        f.username.toLowerCase().includes(q) ||
        f.neighborhood.toLowerCase().includes(q)
    );
  }, [friends, friendFilter]);

  const toggleGhostMode = () => {
    if (config.ghostMode) {
      onChange({ ...config, ghostMode: false, ghostUntil: 0 });
      return;
    }
    const dur = GHOST_DURATIONS.find((d) => d.id === config.ghostDuration) || GHOST_DURATIONS[0];
    onChange({
      ...config,
      ghostMode: true,
      ghostUntil: dur.ms > 0 ? Date.now() + dur.ms : 0,
    });
  };

  const selectGhostDuration = (id: GhostDurationId) => {
    const dur = GHOST_DURATIONS.find((d) => d.id === id) || GHOST_DURATIONS[0];
    onChange({
      ...config,
      ghostMode: true,
      ghostDuration: id,
      ghostUntil: dur.ms > 0 ? Date.now() + dur.ms : 0,
    });
  };

  const selectAudience = (audience: LocationAudienceId) => {
    onChange({
      ...config,
      ghostMode: false,
      ghostUntil: 0,
      audience,
    });
  };

  const toggleFriendInList = (friendId: string, listKey: "excludedFriendIds" | "whitelistFriendIds") => {
    const current = new Set(config[listKey]);
    if (current.has(friendId)) {
      current.delete(friendId);
    } else {
      current.add(friendId);
    }
    onChange({
      ...config,
      [listKey]: [...current],
    });
  };

  const setPrecision = (precision: LocationPrecisionId) => {
    onChange({ ...config, precision });
  };

  const showFriendPicker = !config.ghostMode && (config.audience === "except" || config.audience === "only");
  const activeListKey = config.audience === "except" ? "excludedFriendIds" : "whitelistFriendIds";
  const selectedIds = new Set(config[activeListKey]);

  return (
    <div className="ms-modal-backdrop" role="dialog" aria-modal="true" aria-label="Map Privacy Settings">
      <div className="ms-privacy-sheet">
        <div className="ms-grab" />
        <header className="ms-sheet-head">
          <div className="ms-privacy-title-wrap">
            <span className={`ms-privacy-badge ${config.ghostMode ? "is-ghost" : "is-live"}`}>
              {config.ghostMode ? <Ghost size={17} /> : <Shield size={17} />}
            </span>
            <div>
              <h2>Map Privacy Suite</h2>
              <p className="ms-sheet-sub">{formatGhostCountdown(config)}</p>
            </div>
          </div>
          <button type="button" className="ms-circle-btn" onClick={onClose} aria-label="Close privacy settings">
            <X size={18} />
          </button>
        </header>

        <div className="ms-privacy-scroll">
          {/* 1. Ghost Mode Master Switch */}
          <section className={`ms-privacy-card ${config.ghostMode ? "is-ghost-on" : ""}`}>
            <div className="ms-privacy-row">
              <div className="ms-privacy-row-ic is-ghost">
                <Ghost size={20} />
              </div>
              <div className="ms-privacy-row-copy">
                <strong>Ghost Mode</strong>
                <span>When enabled, your location is hidden from everyone on the map.</span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={config.ghostMode}
                className={`ms-switch ${config.ghostMode ? "is-on is-ghost" : ""}`}
                onClick={toggleGhostMode}
              >
                <span className="ms-switch-knob" />
              </button>
            </div>

            <div className="ms-duration-block">
              <div className="ms-duration-label">
                <Clock size={13} />
                <span>Ghost Mode Duration</span>
              </div>
              <div className="ms-duration-grid" role="radiogroup" aria-label="Ghost mode duration">
                {GHOST_DURATIONS.map((opt) => {
                  const active = config.ghostMode && config.ghostDuration === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      className={`ms-dur-btn ${active ? "is-active" : ""}`}
                      onClick={() => selectGhostDuration(opt.id)}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* 2. Who Can See My Location */}
          <section className={`ms-privacy-section ${config.ghostMode ? "is-dimmed" : ""}`}>
            <div className="ms-comp-sec-head">
              <h3>Who Can See My Location</h3>
              {config.ghostMode && <span className="ms-muted-tag">Paused in Ghost Mode</span>}
            </div>

            <div className="ms-audience-list">
              <button
                type="button"
                className={`ms-audience-opt ${!config.ghostMode && config.audience === "all" ? "is-active" : ""}`}
                onClick={() => selectAudience("all")}
              >
                <span className="ms-tier-ic">
                  <Users size={16} />
                </span>
                <span className="ms-audience-copy">
                  <strong>All Friends</strong>
                  <small>Every mutual friend ({friends.length}) can see your live Actionmoji</small>
                </span>
                <span className="ms-radio">
                  {!config.ghostMode && config.audience === "all" && <Check size={12} />}
                </span>
              </button>

              <button
                type="button"
                className={`ms-audience-opt ${!config.ghostMode && config.audience === "except" ? "is-active" : ""}`}
                onClick={() => selectAudience("except")}
              >
                <span className="ms-tier-ic">
                  <EyeOff size={16} />
                </span>
                <span className="ms-audience-copy">
                  <strong>My Friends, Except…</strong>
                  <small>
                    {config.excludedFriendIds.length
                      ? `Hiding from ${config.excludedFriendIds.length} friend${config.excludedFriendIds.length === 1 ? "" : "s"}`
                      : "Select specific friends to exclude from seeing you"}
                  </small>
                </span>
                <span className="ms-radio">
                  {!config.ghostMode && config.audience === "except" && <Check size={12} />}
                </span>
              </button>

              <button
                type="button"
                className={`ms-audience-opt ${!config.ghostMode && config.audience === "only" ? "is-active" : ""}`}
                onClick={() => selectAudience("only")}
              >
                <span className="ms-tier-ic">
                  <Shield size={16} />
                </span>
                <span className="ms-audience-copy">
                  <strong>Only These Friends…</strong>
                  <small>
                    {config.whitelistFriendIds.length
                      ? `Visible only to ${config.whitelistFriendIds.length} trusted friend${config.whitelistFriendIds.length === 1 ? "" : "s"}`
                      : "Choose a private whitelist of friends"}
                  </small>
                </span>
                <span className="ms-radio">
                  {!config.ghostMode && config.audience === "only" && <Check size={12} />}
                </span>
              </button>
            </div>

            {showFriendPicker && (
              <div className="ms-friend-picker">
                <div className="ms-friend-picker-head">
                  <span>
                    {config.audience === "except"
                      ? "Exclude from live map"
                      : "Whitelist friends"}
                  </span>
                  <strong className="ms-tabular">{selectedIds.size} selected</strong>
                </div>
                <div className="ms-friend-search">
                  <Search size={14} />
                  <input
                    type="search"
                    value={friendFilter}
                    onChange={(e) => setFriendFilter(e.target.value)}
                    placeholder="Filter friends…"
                  />
                </div>
                <div className="ms-friend-checklist">
                  {filteredFriends.map((f) => {
                    const checked = selectedIds.has(f.id);
                    return (
                      <button
                        key={f.id}
                        type="button"
                        className={`ms-friend-check-row ${checked ? "is-checked" : ""}`}
                        onClick={() => toggleFriendInList(f.id, activeListKey)}
                      >
                        <span
                          className="ms-friend-check-av"
                          style={{ backgroundColor: f.avatarBg }}
                        >
                          {f.avatarUrl ? (
                            <img src={f.avatarUrl} alt={f.name} />
                          ) : (
                            f.firstName.slice(0, 1)
                          )}
                        </span>
                        <span className="ms-friend-check-info">
                          <strong>{f.name}</strong>
                          <small>
                            @{f.username} · {f.neighborhood}
                          </small>
                        </span>
                        <span className={`ms-checkbox ${checked ? "is-on" : ""}`}>
                          {checked && <Check size={12} />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </section>

          {/* 3. Location Precision Toggle */}
          <section className="ms-privacy-section">
            <div className="ms-comp-sec-head">
              <h3>Location Precision</h3>
            </div>
            <div className="ms-precision-grid">
              <button
                type="button"
                className={`ms-precision-card ${config.precision === "exact" ? "is-active" : ""}`}
                onClick={() => setPrecision("exact")}
              >
                <div className="ms-precision-top">
                  <Radio size={17} />
                  <span className="ms-radio">
                    {config.precision === "exact" && <Check size={12} />}
                  </span>
                </div>
                <strong>Exact Live Location</strong>
                <small>Pinpoint GPS updates when you open the map</small>
              </button>

              <button
                type="button"
                className={`ms-precision-card ${config.precision === "approx_500m" ? "is-active" : ""}`}
                onClick={() => setPrecision("approx_500m")}
              >
                <div className="ms-precision-top">
                  <Shield size={17} />
                  <span className="ms-radio">
                    {config.precision === "approx_500m" && <Check size={12} />}
                  </span>
                </div>
                <strong>Approximate Area</strong>
                <small>500m blurred neighborhood ring around your spot</small>
              </button>
            </div>
          </section>
        </div>

        <footer className="ms-composer-foot">
          <button type="button" className="ms-primary-cta" onClick={onClose}>
            Done · Apply Privacy
          </button>
        </footer>
      </div>
    </div>
  );
}
