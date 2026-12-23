import { FRAMEWORK_IDENTITY } from "@cojacklabs/priozar-protocol";
import { z } from "zod";

import { accountError } from "./oauth.js";

/**
 * The one stored sign-in. Only the refresh token is secret. Access tokens are
 * never stored: they are short lived, and some credential stores are too small
 * for them.
 */
const sessionSchema = z.strictObject({
  server: z.string(),
  clientId: z.string(),
  refreshToken: z.string(),
});
export type Session = z.infer<typeof sessionSchema>;

export interface SessionVault {
  /** Throws unless a sign-in could be saved right now. */
  probe(): void;
  get(): Session | null;
  set(session: Session): void;
  delete(): void;
}

export interface KeyringEntry {
  getPassword(): string | null;
  setPassword(secret: string): void;
  deletePassword(): boolean;
}

const UNAVAILABLE =
  "The operating-system credential store is unavailable, and Priozar never writes tokens to a file. Unlock or set up the store and try again.";

export function sessionVault(entry: KeyringEntry): SessionVault {
  const guard = <T>(work: () => T): T => {
    try {
      return work();
    } catch {
      throw accountError(UNAVAILABLE);
    }
  };
  return {
    // Reading alone succeeds on some systems that cannot store anything.
    probe() {
      guard(() => {
        const value = entry.getPassword();
        entry.setPassword(value || "probe");
        if (!value) entry.deletePassword();
      });
    },
    get() {
      const value = guard(() => entry.getPassword());
      if (!value) return null;
      try {
        return sessionSchema.parse(JSON.parse(value));
      } catch {
        return null;
      }
    },
    set(session) {
      guard(() => entry.setPassword(JSON.stringify(session)));
    },
    delete() {
      guard(() => entry.deletePassword());
    },
  };
}

/** Loaded only for account commands, so nothing else needs the native module. */
export async function openSessionVault(): Promise<SessionVault> {
  try {
    const { Entry } = await import("@napi-rs/keyring");
    return sessionVault(
      new Entry(FRAMEWORK_IDENTITY.credentialService, "cloud.session"),
    );
  } catch {
    throw accountError(UNAVAILABLE);
  }
}
