import { useEffect, useRef, useState } from "react";
import type { HouseholdProfile, Projection, Scenario } from "@/engine";
import {
  keepOneRequestInFlight,
  ProjectionWorker,
  type ProjectionRequest,
} from "@/projectionWorker";

/** A scenario's projection, worked out by the engine in a Web Worker. One worker serves the hook's whole life. */
export function useProjection(
  householdProfile: HouseholdProfile,
  scenario: Scenario,
): LatestProjection {
  const [latestProjection, setLatestProjection] = useState<LatestProjection>({
    status: "none",
  });
  const requestProjectionRef = useRef<
    ((request: ProjectionRequest) => void) | null
  >(null);
  useEffect(() => {
    const worker = new ProjectionWorker();
    requestProjectionRef.current = keepOneRequestInFlight(worker, {
      onReply: (projection: Projection) => {
        setLatestProjection({ status: "arrived", projection });
      },
      onFailure: () => {
        setLatestProjection({ status: "failed" });
      },
    });
    return () => {
      worker.terminate();
    };
  }, []);
  // React runs effects in order, so the worker above is ready for each request.
  useEffect(() => {
    requestProjectionRef.current?.([householdProfile, scenario]);
  }, [householdProfile, scenario]);
  return latestProjection;
}

/**
 * The last projection that arrived or failed: "none" until the first one does. A projection still being worked out
 * doesn't change it.
 */
type LatestProjection =
  | { status: "none" }
  | { status: "failed" }
  | { status: "arrived"; projection: Projection };
