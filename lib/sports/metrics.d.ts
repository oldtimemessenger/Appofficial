export declare const MAX_SPEED_METRES_PER_SECOND: Readonly<{
  run: number;
  walk: number;
  cycle: number;
  hike: number;
}>;

export interface GpsPoint {
  lat?: number;
  lon?: number;
  latitude?: number;
  longitude?: number;
  lng?: number;
  timestamp: number;
  accuracy?: number;
  altitude?: number | null;
  altitudeAccuracy?: number | null;
  breakBefore?: boolean;
}

export interface WorkoutInput {
  activityType: "run" | "walk" | "cycle" | "hike";
  startedAt: number;
  endedAt?: number | null;
  points: GpsPoint[];
  events?: Array<{ type: "start" | "pause" | "resume" | "finish"; timestamp: number }>;
}

export interface WorkoutSummary {
  distanceM: number;
  activeSeconds: number;
  movingSeconds: number;
  paceSecondsPerKm: number | null;
  elevationGainM: number | null;
}

export declare function metres(a: GpsPoint, b: GpsPoint): number;
export declare function routeSegments(workout: WorkoutInput): GpsPoint[][];
export declare function calculateWorkout(workout: WorkoutInput): WorkoutSummary;
export declare function privateRoute(workout: WorkoutInput, trimMetres?: number): GpsPoint[][];
