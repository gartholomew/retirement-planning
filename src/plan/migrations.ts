/** The stored plan's current version. A changed shape needs a new version, an upgrade from the last one and a fixture. */
export const SCHEMA_VERSION = 1;

interface Upgrade {
  /** Takes a stored plan at this version and returns it at the next. */
  from: number;
  upgrade: (storedPlan: unknown) => unknown;
}

/** One upgrade from each earlier version. */
export const upgrades: readonly Upgrade[] = [];

/** Upgrades a stored plan from `fromVersion` to the current version, one version at a time. */
export function upgrade(storedPlan: unknown, fromVersion: number): unknown {
  let upgraded = storedPlan;
  for (let version = fromVersion; version < SCHEMA_VERSION; version++) {
    const next = upgrades.find(({ from }) => from === version);
    if (!next) throw new Error(`No upgrade from version ${String(version)}`);
    upgraded = next.upgrade(upgraded);
  }
  return upgraded;
}
