/**
 * The stored plan's current version. A changed shape needs a new version: a folder in versions/ with the snapshot, a
 * fixture and the upgrade from the version before. The upgrade writes out the shapes it reads, keys included, so a later
 * change to the engine can't change its result.
 */
export const SCHEMA_VERSION = 13;

export interface Upgrade {
  /** The version it takes a stored plan from, to the next. */
  from: number;
  apply: (storedPlan: unknown) => unknown;
}

/** Upgrades a stored plan from `fromVersion` to the current version, one version at a time. */
export function upgrade(storedPlan: unknown, fromVersion: number): unknown {
  let upgraded = storedPlan;
  for (let version = fromVersion; version < SCHEMA_VERSION; version++) {
    const next = upgrades.find(({ from }) => from === version);
    if (!next) throw new Error(`No upgrade from version ${String(version)}`);
    upgraded = next.apply(upgraded);
  }
  return upgraded;
}

/** Every version's upgrade from the one before, found by its place in versions/. */
const upgrades = Object.values(
  import.meta.glob<Upgrade>("/src/storedPlan/versions/*/upgrade.ts", {
    eager: true,
    import: "upgrade",
  }),
);
