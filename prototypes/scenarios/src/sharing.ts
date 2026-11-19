// PROTOTYPE, throw away. Household links for the sharing round: real compression and encryption, so link lengths are
// real, around a toy payload. The backup state and the rule for when it becomes a prompt. Not the real link format.
import { parseRecord, type Profile, type YM } from './profileModel';
import type { Scenario } from './toyEngine';

export const QR_LIMIT = 2_900; // the longest link that scanned reliably (Real-device check of household links)
export const PROMPT_AFTER_DAYS = 7;
export const DAY = 86_400_000;
const ITERATIONS = 600_000, WRAPPER = 1, SCHEMA = 1;

export type Key = { key: CryptoKey; salt: string };
export type Payload = { schemaVersion: number; madeAt: number; profile: Profile; scenarios: Scenario[]; pad?: string };
export type Opened =
  | { kind: 'damaged' | 'newer' }
  | { kind: 'needs-passphrase' | 'wrong-passphrase' }
  | { kind: 'ok'; payload: Payload; key: Key };

const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const pipe = async (bytes: Uint8Array, t: CompressionStream | DecompressionStream) =>
  new Uint8Array(await new Response(new Blob([bytes as BlobPart]).stream().pipeThrough(t)).arrayBuffer());

export async function deriveKey(passphrase: string, salt = b64(crypto.getRandomValues(new Uint8Array(16))), iterations = ITERATIONS): Promise<Key> {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(passphrase), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt: unb64(salt), iterations }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'],
  );
  return { key, salt };
}

// The pasted statement travels as year and amount pairs, as the real profile would keep it.
const pack = (p: Profile, now: YM) => ({ ...p, people: p.people.map((x) => ({ ...x, record: [...parseRecord(x.record, now).years].flat() })) });
const unpack = (p: Profile): Profile => ({
  ...p,
  people: p.people.map((x) => {
    const r = x.record as unknown as number[];
    return { ...x, record: r.map((n, i) => (i % 2 ? '' : `${n} ${r[i + 1]}`)).filter(Boolean).join('\n') };
  }) as Profile['people'],
});

export async function makeLink(profile: Profile, scenarios: Scenario[], k: Key, now: YM, madeAt: number, opts: { padChars?: number; schema?: number } = {}) {
  const payload = { schemaVersion: opts.schema ?? SCHEMA, madeAt, profile: pack(profile, now), scenarios, pad: opts.padChars ? b64(crypto.getRandomValues(new Uint8Array(opts.padChars))) : undefined };
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const packed = await pipe(new TextEncoder().encode(JSON.stringify(payload)), new CompressionStream('deflate-raw'));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k.key, packed as BufferSource));
  return `${location.origin}${location.pathname}#h=${WRAPPER}.${ITERATIONS}.${k.salt}.${b64(iv)}.${b64(ct)}`;
}

/** Opens a link with this browser's key when its salt matches, otherwise with the passphrase typed for it. */
export async function readLink(link: string, deviceKey: Key | null, passphrase?: string): Promise<Opened> {
  const m = link.match(/#h=(\d+)\.(\d+)\.([\w-]+)\.([\w-]+)\.([\w-]+)$/);
  if (!m) return { kind: 'damaged' };
  if (+m[1] > WRAPPER) return { kind: 'newer' };
  const same = deviceKey?.salt === m[3];
  if (!same && passphrase == null) return { kind: 'needs-passphrase' };
  let packed: Uint8Array, k: Key;
  try {
    k = same ? deviceKey! : await deriveKey(passphrase!, m[3], +m[2]);
    packed = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(m[4]) }, k.key, unb64(m[5])));
  } catch {
    // AES-GCM can't tell a wrong passphrase from a cut-off link.
    return { kind: same ? 'damaged' : 'wrong-passphrase' };
  }
  const payload = JSON.parse(new TextDecoder().decode(await pipe(packed, new DecompressionStream('deflate-raw')))) as Payload;
  if (payload.schemaVersion > SCHEMA) return { kind: 'newer' };
  return { kind: 'ok', key: k, payload: { ...payload, profile: unpack(payload.profile) } };
}

/** When this browser last shared, and since when it has held changes no link carries. */
export type Backup = { sharedAt: number | null; changedAt: number | null; unsharedSince: number | null };
export const noBackup: Backup = { sharedAt: null, changedAt: null, unsharedSince: null };
export const isPrompt = (b: Backup, now: number) => b.sharedAt == null || (b.unsharedSince != null && now - b.unsharedSince > PROMPT_AFTER_DAYS * DAY);

export function ago(ms: number) {
  const d = Math.floor(ms / DAY);
  if (d < 1) return 'today';
  if (d < 2) return 'yesterday';
  if (d < 14) return `${d} days ago`;
  if (d < 60) return `${Math.floor(d / 7)} weeks ago`;
  return `${Math.floor(d / 30)} months ago`;
}
export const day = (ms: number) => new Date(ms).toLocaleDateString('en-CA', { day: 'numeric', month: 'short', year: 'numeric' });
export const when = (ms: number) =>
  new Date(ms).toLocaleString('en-CA', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
export const backupText = (b: Backup, changes: number, now: number) =>
  b.sharedAt == null ? 'Not shared yet' : `Shared ${ago(now - b.sharedAt)}${changes ? ` · ${changes} change${changes > 1 ? 's' : ''} since` : ''}`;

/** What differs from the last shared plan: the household once, then each scenario added, changed or deleted. */
export function changedSince(shared: { profile: Profile; scenarios: Scenario[] } | null, profile: Profile, scenarios: Scenario[]) {
  if (!shared) return [];
  const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
  const was = new Map(shared.scenarios.map((x) => [x.id, x]));
  const out = same(shared.profile, profile) ? [] : ['the household'];
  for (const x of scenarios) if (!was.has(x.id)) out.push(`${x.name} (new)`); else if (!same(was.get(x.id), x)) out.push(x.name);
  for (const x of shared.scenarios) if (!scenarios.some((y) => y.id === x.id)) out.push(`${x.name} (deleted)`);
  return out;
}
