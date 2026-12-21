// btoa and atob, since Uint8Array's own base64 methods aren't Baseline Widely available yet.

/** These bytes in base64url without padding. */
export const encodeBase64url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");

/** The bytes this base64url spells. It can throw on text that isn't base64url. */
export const decodeBase64url = (base64url: string) =>
  Uint8Array.from(
    atob(base64url.replaceAll("-", "+").replaceAll("_", "/")),
    (character) => character.charCodeAt(0),
  );
