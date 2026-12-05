const BACHELOR_TRACKS = new Set(["bachelor", "bachelor_m", "bachelor_f"]);
const OTHER_TRACKS = new Set(["equiv", "external", "grad"]);

export type TrackAudience = "bachelor" | "other";

export function isBachelorTrack(track?: string | null): boolean {
  return Boolean(track && BACHELOR_TRACKS.has(track));
}

export function isOtherTrack(track?: string | null): boolean {
  return Boolean(track && OTHER_TRACKS.has(track));
}

export function trackAudience(track?: string | null): TrackAudience | null {
  if (isBachelorTrack(track)) return "bachelor";
  if (isOtherTrack(track)) return "other";
  return null;
}
