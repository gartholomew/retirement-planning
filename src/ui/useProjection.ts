import { useEffect, useRef, useState } from "react";
import type { HouseholdProfile, Projection, Scenario } from "@/engine";
import {
  keepOneRequestInFlight,
  ProjectionWorker,
  type ProjectionRequest,
} from "@/projectionWorker";

/**
 * A scenario's projection, worked out by the engine in a Web Worker. null until the worker sends it. One worker serves
 * the hook's whole life.
 */
export function useProjection(
  householdProfile: HouseholdProfile,
  scenario: Scenario,
) {
  const [projection, setProjection] = useState<Projection | null>(null);
  const requestProjectionRef = useRef<
    ((request: ProjectionRequest) => void) | null
  >(null);
  useEffect(() => {
    const worker = new ProjectionWorker();
    requestProjectionRef.current = keepOneRequestInFlight(
      worker,
      setProjection,
    );
    return () => {
      worker.terminate();
    };
  }, []);
  // React runs effects in order, so the worker above is ready for each request.
  useEffect(() => {
    requestProjectionRef.current?.([householdProfile, scenario]);
  }, [householdProfile, scenario]);
  return projection;
}
