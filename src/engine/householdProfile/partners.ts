import { z } from "@/engine/zod";

/** The household's two people. Everything held per person is keyed by these. */
export const partnerKeys = ["first", "second"] as const;
export type PartnerKey = (typeof partnerKeys)[number];
export type PerPartner<T> = Record<PartnerKey, T>;

/** One value for each partner, worked out from the partner's key. */
export const eachPartner = <T>(
  value: (partnerKey: PartnerKey) => T,
): PerPartner<T> => ({
  first: value("first"),
  second: value("second"),
});

export const otherPartnerKey = (partnerKey: PartnerKey): PartnerKey =>
  partnerKey === "first" ? "second" : "first";

/** A schema holding one value for each partner, no more and no fewer. */
export const perPartner = <T extends z.ZodType>(schema: T) =>
  z.record(z.enum(partnerKeys), schema);
