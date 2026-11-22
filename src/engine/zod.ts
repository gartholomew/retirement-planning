import { z } from "zod";

// The page's Content-Security-Policy has no unsafe-eval, so Zod mustn't compile its parsers with `new Function`.
// Zod decides that as it creates each object schema, so every file imports z from here (outside the engine,
// through @/engine), never from "zod", and the setting is in place before the first schema exists.
z.config({ jitless: true });

export { z };
