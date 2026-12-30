import { z } from "@/engine/zod";

/** The keys of the household's two people. Everything held per person is keyed by these. */
export const partnerKeys = ["partnerA", "partnerB"] as const;
export type PartnerKey = (typeof partnerKeys)[number];
export type PerPartner<T> = Record<PartnerKey, T>;

/** One value for each partner, worked out from the partner's key. */
export const eachPartner = <T>(
  value: (partnerKey: PartnerKey) => T,
): PerPartner<T> => ({
  partnerA: value("partnerA"),
  partnerB: value("partnerB"),
});

export const otherPartnerKey = (partnerKey: PartnerKey): PartnerKey =>
  partnerKey === "partnerA" ? "partnerB" : "partnerA";

/** A schema holding one value for each partner, no more and no fewer. */
export const perPartnerSchema = <T extends z.ZodType>(schema: T) =>
  z.record(z.enum(partnerKeys), schema);
