import { runScenario } from "@/engine";

/** What the worker is sent: runScenario's arguments. It sends back what runScenario returns. */
export type ProjectionRequest = Parameters<typeof runScenario>;

// Projects off the main thread, so the page keeps responding while the engine works.
self.onmessage = ({ data }: MessageEvent<ProjectionRequest>) => {
  self.postMessage(runScenario(...data));
};
