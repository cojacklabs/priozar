import path from "node:path";

import { FRAMEWORK_IDENTITY } from "./vocabularies.js";

/** Absolute path of the framework state directory under `baseDirectory`. */
export function resolveStateDirectoryPath(baseDirectory: string): string {
  return path.join(baseDirectory, FRAMEWORK_IDENTITY.stateDirectory);
}
