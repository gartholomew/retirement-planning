import { useEffect, useRef, useState } from "react";
import type { HouseholdProfile, Projection, Scenario } from "@/engine";
import type { ProjectionRequest } from "@/ui/projectionWorker";
import ProjectionWorker from "@/ui/projectionWorker?worker";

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

/**
 * Sends a worker one request at a time, and returns the function that makes a request. A request made while one is in
 * flight waits, and a later one replaces it, so the worker never starts a request that's already out of date. Every
 * reply is passed on, even one a waiting request will replace.
 */
export function keepOneRequestInFlight<Request, Reply>(
  worker: {
    postMessage: (request: Request) => void;
    onmessage: ((event: MessageEvent<Reply>) => void) | null;
    onerror: ((event: ErrorEvent) => void) | null;
  },
  onReply: (reply: Reply) => void,
): (request: Request) => void {
  let inFlight = false;
  let waiting: { request: Request } | null = null;
  const endRequestInFlight = () => {
    if (waiting) {
      worker.postMessage(waiting.request);
      waiting = null;
    } else {
      inFlight = false;
    }
  };
  worker.onmessage = ({ data }) => {
    onReply(data);
    endRequestInFlight();
  };
  // A request the worker fails on never gets a reply, so its failure ends it instead.
  worker.onerror = endRequestInFlight;
  return (request) => {
    if (inFlight) {
      waiting = { request };
      return;
    }
    inFlight = true;
    worker.postMessage(request);
  };
}
