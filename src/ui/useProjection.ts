import { useEffect, useState } from "react";
import type { HouseholdProfile, Projection, Scenario } from "@/engine";
import type { ProjectionRequest } from "@/ui/projectionWorker";
import ProjectionWorker from "@/ui/projectionWorker?worker";

/** A scenario's projection, worked out by the engine in a Web Worker. null until the worker sends it. */
export function useProjection(
  householdProfile: HouseholdProfile,
  scenario: Scenario,
) {
  const [projection, setProjection] = useState<Projection | null>(null);
  useEffect(() => {
    // TODO(https://github.com/gartholomew/retirement-planning/issues/148): shortcut: each new household profile or
    // scenario ends the worker, with any projection it hasn't sent, and starts another; keep one worker, with one
    // request in flight and only the latest household profile and scenario waiting.
    const worker = new ProjectionWorker();
    worker.onmessage = ({ data }: MessageEvent<Projection>) => {
      setProjection(data);
    };
    worker.postMessage([
      householdProfile,
      scenario,
    ] satisfies ProjectionRequest);
    return () => {
      worker.terminate();
    };
  }, [householdProfile, scenario]);
  return projection;
}
