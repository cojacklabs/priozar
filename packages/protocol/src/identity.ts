import { z } from "zod";

/** Canonical framework identity constants for Priozar. */
export const FRAMEWORK_IDENTITY = {
  product: "Priozar",
  displayName: "Priozar",
  executable: "priozar",
  npmScope: "@cojacklabs",
  cliPackage: "@cojacklabs/priozar",
  corePackage: "@cojacklabs/priozar-core",
  protocolPackage: "@cojacklabs/priozar-protocol",
  sdkPackage: "@cojacklabs/priozar-sdk",
  stateDirectory: ".priozar",
  envPrefix: "PRIOZAR_",
  credentialService: "com.cojacklabs.priozar",
  githubRepo: "cojacklabs/priozar",
  domain: "priozar.sh",
} as const;

export const frameworkExecutableSchema = z.literal(
  FRAMEWORK_IDENTITY.executable,
);
export type FrameworkExecutable = z.infer<typeof frameworkExecutableSchema>;

export const stateDirectorySchema = z.literal(
  FRAMEWORK_IDENTITY.stateDirectory,
);
export type StateDirectory = z.infer<typeof stateDirectorySchema>;

/**
 * Reads the framework environment variable `PRIOZAR_<name>`. A variable that
 * is set to an empty string counts as set.
 */
export function readFrameworkEnv(
  name: string,
  env: Readonly<Record<string, string | undefined>>,
): string | undefined {
  return env[`${FRAMEWORK_IDENTITY.envPrefix}${name}`];
}
