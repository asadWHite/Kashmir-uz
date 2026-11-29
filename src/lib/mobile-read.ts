import "server-only";
import { AsyncLocalStorage } from "node:async_hooks";

// An offline client must distinguish temporary failures from catalog deletions.
const strict = new AsyncLocalStorage<boolean>();
export function mobileRead<T>(read: () => Promise<T>) { return strict.run(true, read); }
export function propagateMobileFailure(error: unknown) { if (strict.getStore()) throw error; }
