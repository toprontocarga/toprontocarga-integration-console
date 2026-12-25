"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { pointsAlong, type GeoPoint } from "@/lib/geo";
import { GPS_INTERVAL_MS } from "../constants";
import { locationSnapshotSchema, routeFailureSchema } from "../schemas/driver-simulator-api.schema";
import { legPointCount } from "../utils";

export type ReplayPhase = "idle" | "running" | "paused" | "done" | "error";

export interface GpsReplayOptions {
  personaId: string;
  from: GeoPoint;
  to: GeoPoint;
  /** Duration of the leg: the speed control. */
  seconds: number;
  /** Called once when the last point was accepted. */
  onArrive: () => void;
}

async function sendPoint(personaId: string, point: GeoPoint): Promise<GeoPoint> {
  const response = await fetch("/api/simulators/driver/location", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ personaId, ...point }),
  });
  const body: unknown = await response.json().catch(() => undefined);
  if (!response.ok) {
    const failure = routeFailureSchema.safeParse(body);
    throw new Error(failure.success ? failure.data.message : "O GPS não foi aceite.");
  }
  return locationSnapshotSchema.parse(body).position;
}

/**
 * Replays a leg as GPS points in a straight line, one every 3 s, while the tab is open (decision
 * D4). One point at a time: a slow answer delays the next one instead of piling requests up.
 */
export function useGpsReplay({ personaId, from, to, seconds, onArrive }: GpsReplayOptions) {
  const points = useMemo(
    () =>
      pointsAlong(
        { lat: from.lat, lng: from.lng },
        { lat: to.lat, lng: to.lng },
        legPointCount(seconds),
      ),
    [from.lat, from.lng, to.lat, to.lng, seconds],
  );
  const [phase, setPhase] = useState<ReplayPhase>("idle");
  const [sent, setSent] = useState(0);
  const [position, setPosition] = useState<GeoPoint>(from);
  const [error, setError] = useState<string | null>(null);
  const sentRef = useRef(0);
  const inFlight = useRef(false);
  const onArriveRef = useRef(onArrive);

  useEffect(() => {
    onArriveRef.current = onArrive;
  }, [onArrive]);

  useEffect(() => {
    if (phase !== "running") return;
    const timer = setInterval(() => {
      if (inFlight.current) return;
      const point = points[sentRef.current];
      if (!point) return;
      inFlight.current = true;
      sendPoint(personaId, point)
        .then((accepted) => {
          sentRef.current += 1;
          setSent(sentRef.current);
          setPosition(accepted);
          if (sentRef.current >= points.length) {
            setPhase("done");
            onArriveRef.current();
          }
        })
        .catch((reason: unknown) => {
          setError(reason instanceof Error ? reason.message : "O GPS não foi aceite.");
          setPhase("error");
        })
        .finally(() => {
          inFlight.current = false;
        });
    }, GPS_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [phase, points, personaId]);

  return {
    phase,
    sent,
    total: points.length,
    position,
    error,
    start: () => {
      sentRef.current = 0;
      setSent(0);
      setError(null);
      setPhase("running");
    },
    pause: () => setPhase("paused"),
    resume: () => {
      setError(null);
      setPhase("running");
    },
  };
}
