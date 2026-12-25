import { describe, expect, test, vi } from "vitest";
import { keepOneRequestInFlight } from "@/projectionWorker/keepOneRequestInFlight";

describe("a request to the worker", () => {
  test("is sent straight away while none is in flight", () => {
    const { makeRequest, sendReply, requestsReceived } =
      requestsToStandInWorker();
    makeRequest("first");
    sendReply("first's reply");
    makeRequest("second");
    expect(requestsReceived).toEqual(["first", "second"]);
  });

  test("made while one is in flight waits for its reply", () => {
    const { makeRequest, sendReply, requestsReceived } =
      requestsToStandInWorker();
    makeRequest("first");
    makeRequest("second");
    expect(requestsReceived).toEqual(["first"]);
    sendReply("first's reply");
    expect(requestsReceived).toEqual(["first", "second"]);
  });

  test("that's waiting is replaced by a later one", () => {
    const { makeRequest, sendReply, requestsReceived } =
      requestsToStandInWorker();
    makeRequest("first");
    makeRequest("second");
    makeRequest("third");
    sendReply("first's reply");
    expect(requestsReceived).toEqual(["first", "third"]);
  });

  test("that's waiting goes out once the one in flight fails", () => {
    const { makeRequest, failRequest, requestsReceived } =
      requestsToStandInWorker();
    makeRequest("first");
    makeRequest("second");
    failRequest();
    expect(requestsReceived).toEqual(["first", "second"]);
  });

  test("has its reply passed on, even with a later one waiting", () => {
    const { makeRequest, sendReply, repliesPassedOn } =
      requestsToStandInWorker();
    makeRequest("first");
    makeRequest("second");
    sendReply("first's reply");
    expect(repliesPassedOn).toEqual(["first's reply"]);
  });

  test("has its failure passed on, even with a later one waiting", () => {
    const { makeRequest, failRequest, onFailure } = requestsToStandInWorker();
    makeRequest("first");
    makeRequest("second");
    failRequest();
    expect(onFailure).toHaveBeenCalledOnce();
  });
});

// Requests to a stand-in worker, which keeps each request it's sent, and replies or fails only when a test says so.
function requestsToStandInWorker() {
  const requestsReceived: string[] = [];
  const repliesPassedOn: string[] = [];
  const onFailure = vi.fn();
  const worker: Parameters<typeof keepOneRequestInFlight<string, string>>[0] = {
    onmessage: null,
    onerror: null,
    postMessage: (request) => {
      requestsReceived.push(request);
    },
  };
  const makeRequest = keepOneRequestInFlight(worker, {
    onReply: (reply: string) => {
      repliesPassedOn.push(reply);
    },
    onFailure,
  });
  return {
    makeRequest,
    sendReply: (data: string) => {
      worker.onmessage?.(new MessageEvent("message", { data }));
    },
    failRequest: () => {
      worker.onerror?.(new ErrorEvent("error"));
    },
    requestsReceived,
    repliesPassedOn,
    onFailure,
  };
}
