/**
 * Sends a worker one request at a time, and returns the function that makes a request. A request made while one is in
 * flight waits, and a later one replaces it, so the worker never starts a request that's already out of date. Every
 * reply and every failure is passed on, even one a waiting request will replace.
 */
export function keepOneRequestInFlight<Request, Reply>(
  worker: {
    postMessage: (request: Request) => void;
    onmessage: ((event: MessageEvent<Reply>) => void) | null;
    onerror: ((event: ErrorEvent) => void) | null;
  },
  {
    onReply,
    onFailure,
  }: { onReply: (reply: Reply) => void; onFailure: () => void },
): (request: Request) => void {
  let isInFlight = false;
  let waiting: { request: Request } | null = null;
  const endRequestInFlight = () => {
    if (waiting) {
      worker.postMessage(waiting.request);
      waiting = null;
    } else {
      isInFlight = false;
    }
  };
  worker.onmessage = ({ data }) => {
    onReply(data);
    endRequestInFlight();
  };
  // A request the worker fails on never gets a reply, so its failure ends it instead.
  worker.onerror = () => {
    onFailure();
    endRequestInFlight();
  };
  return (request) => {
    if (isInFlight) {
      waiting = { request };
      return;
    }
    isInFlight = true;
    worker.postMessage(request);
  };
}
