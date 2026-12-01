/** Voice-quality mono Opus. This is a bitrate target, not a billing ceiling. */
export const RADIO_AUDIO_BITRATE_BPS = 24_000;
export const RADIO_RECORDING_BITRATE_BPS = 24_000;

export function hasNonAudioMedia(sdp: string): boolean {
  return sdp.split(/\r?\n/).some(line => {
    const media = /^m=(\S+)\s+(\d+)/i.exec(line);
    return media && media[1].toLowerCase() !== "audio" && Number(media[2]) !== 0;
  });
}

/** Preserve payload IDs while limiting both encoding directions and silent traffic. */
export function constrainRadioAudioSdp(sdp: string): string {
  const lines = sdp.split(/\r?\n/);
  const opus = new Set<string>();
  const fmtpIds = new Set<string>();
  for (const line of lines) {
    const codec = /^a=rtpmap:(\d+)\s+opus\/48000/i.exec(line);
    if (codec) opus.add(codec[1]);
    const fmtp = /^a=fmtp:(\d+)\s+/i.exec(line);
    if (fmtp) fmtpIds.add(fmtp[1]);
  }
  const settings: Record<string, string> = {
    usedtx: "1", maxaveragebitrate: String(RADIO_AUDIO_BITRATE_BPS),
    stereo: "0", "sprop-stereo": "0", useinbandfec: "1",
  };
  function parameters(raw: string) {
    const values = new Map(raw.split(";").map(part => {
      const [key, ...value] = part.trim().split("=");
      return [key.toLowerCase(), value.join("=")] as const;
    }).filter(([key]) => key));
    for (const [key, value] of Object.entries(settings)) values.set(key, value);
    return [...values].map(([key, value]) => `${key}=${value}`).join(";");
  }
  return lines.flatMap(line => {
    const fmtp = /^a=fmtp:(\d+)\s+(.*)$/i.exec(line);
    if (fmtp && opus.has(fmtp[1])) return [`a=fmtp:${fmtp[1]} ${parameters(fmtp[2])}`];
    const codec = /^a=rtpmap:(\d+)\s+opus\/48000/i.exec(line);
    if (codec && !fmtpIds.has(codec[1])) return [line, `a=fmtp:${codec[1]} ${parameters("")}`];
    return [line];
  }).join("\r\n");
}
