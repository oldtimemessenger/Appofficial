import React from "react";
import { motion } from "framer-motion";
import { Users } from "lucide-react";
import type { LiveStation } from "./types";

interface LiveBarProps {
  stations: LiveStation[];
  activeStationId: string | null;
  onJoinStation: (station: LiveStation) => void;
  onOpenComposer: () => void;
}

const DEFAULT_AVATAR = "/app/avatar.svg";

/**
 * Only renders when active live broadcasts exist — keeps the Story page clean
 * when nobody is live (users tap the Go Live icon in the Story header).
 */
export const LiveBar: React.FC<LiveBarProps> = ({
  stations,
  activeStationId,
  onJoinStation,
}) => {
  if (!stations.length) return null;

  return (
    <section className="ot-live-hub-strip" aria-label="Live broadcasts">
      <div className="ot-live-hub-rail">
        {stations.map((station) => {
          const isCurrent = station.id === activeStationId;
          return (
            <motion.button
              key={station.id}
              type="button"
              className={`ot-live-station-card${isCurrent ? " is-joined" : ""}`}
              whileTap={{ scale: 0.975 }}
              onClick={() => onJoinStation(station)}
            >
              <div className="ot-live-station-cover">
                <img
                  src={station.coverUrl || "/radio-covers/midnight-fm.jpg"}
                  alt=""
                  className="ot-live-station-cover-img"
                  referrerPolicy="no-referrer"
                />
                <div className="ot-live-station-scrim" aria-hidden="true" />
                <div className="ot-live-station-top">
                  <span className="ot-live-station-badge">
                    <span className="ot-live-station-wave" aria-hidden="true">
                      <i />
                      <i />
                      <i />
                    </span>
                    {isCurrent ? "TUNED IN" : "LIVE"}
                  </span>
                  <span className="ot-live-station-viewers">
                    <Users size={11} />
                    {Math.max(1, station.tunedInCount || 1)}
                  </span>
                </div>

                <div className="ot-live-station-bottom">
                  <img
                    src={station.host.avatar || DEFAULT_AVATAR}
                    alt={station.host.displayName}
                    className="ot-live-station-host-av"
                    referrerPolicy="no-referrer"
                  />
                  <div className="ot-live-station-copy">
                    <strong className="ot-live-station-title">{station.title}</strong>
                    <span className="ot-live-station-host">
                      {station.host.displayName} · {station.speakerCount} on stage
                    </span>
                  </div>
                </div>
              </div>
            </motion.button>
          );
        })}
      </div>
    </section>
  );
};
