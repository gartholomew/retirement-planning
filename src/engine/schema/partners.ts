import { z } from "@/engine/zod";

/** The household's two people. Everything held per person is keyed by these. */
export const partners = ["first", "second"] as const;
export type Partner = (typeof partners)[number];
export type PerPartner<T> = Record<Partner, T>;

/** A schema holding one value for each partner, no more and no fewer. */
export const perPartner = <T extends z.ZodType>(schema: T) =>
  z.record(z.enum(partners), schema);
