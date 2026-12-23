/** Where a standalone executable's newer versions come from. */
export const RELEASES_URL =
  "https://github.com/cojacklabs/priozar/releases/latest";

/** True in the compiled executable, which npm did not install. */
export function isStandalone(): boolean {
  return typeof __PRIOZAR_VERSION__ === "string";
}
