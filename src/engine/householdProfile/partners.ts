import { z } from "@/engine/zod";

/** The household's two people. Everything held per person is keyed by these. */
export const partners = ["first", "second"] as const;
export type Partner = (typeof partners)[number];
export type PerPartner<T> = Record<Partner, T>;

/** One value for each partner, worked out from the partner. */
export const eachPartner = <T>(
  value: (partner: Partner) => T,
): PerPartner<T> => ({
  first: value("first"),
  second: value("second"),
});

export const otherPartner = (partner: Partner): Partner =>
  partner === "first" ? "second" : "first";

/** A schema holding one value for each partner, no more and no fewer. */
export const perPartner = <T extends z.ZodType>(schema: T) =>
  z.record(z.enum(partners), schema);
