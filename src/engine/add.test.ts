import { describe, expect, test } from "vitest";
import { add } from "@/engine/add";

describe("add", () => {
  test("returns the sum of two numbers", () => {
    expect(add(2, 3)).toBe(5);
  });
});
