import { describe, expect, test } from "vitest";
import { schemaRefusals, type SchemaRefusalReason } from "@/engine/refusal";
import { z } from "@/engine/zod";

describe("a value a schema refuses", () => {
  // This schema wants a whole month of at least 1, a cost that's a finite number more than 0, and a name that isn't
  // blank.
  const schema = z.strictObject({
    month: z.int().min(1),
    cost: z.number().positive(),
    name: z.string().regex(/\S/),
  });
  test.each<{
    name: string;
    facts: Partial<z.infer<typeof schema>>;
    path: string[];
    reason: SchemaRefusalReason;
  }>([
    {
      name: "NaN",
      facts: { cost: Number.NaN },
      path: ["cost"],
      reason: { kind: "notANumber" },
    },
    {
      name: "Infinity",
      facts: { cost: Infinity },
      path: ["cost"],
      reason: { kind: "notANumber" },
    },
    {
      name: "a month that isn't whole",
      facts: { month: 1.5 },
      path: ["month"],
      reason: { kind: "notWhole" },
    },
    {
      name: "a month below 1",
      facts: { month: 0 },
      path: ["month"],
      reason: { kind: "belowMinimum", minimum: 1 },
    },
    {
      name: "a cost of 0",
      facts: { cost: 0 },
      path: ["cost"],
      reason: { kind: "notAboveZero" },
    },
    {
      name: "a blank name",
      facts: { name: "" },
      path: ["name"],
      reason: { kind: "malformed" },
    },
  ])(
    "such as $name is refused for the rule it breaks",
    ({ facts, path, reason }) => {
      const result = schema.safeParse({
        month: 1,
        cost: 25_000,
        name: "Roof",
        ...facts,
      });
      expect(schemaRefusals(result.error?.issues ?? [])).toEqual([
        { path, reason },
      ]);
    },
  );
});
