import { spawn } from "node:child_process";

/**
 * Opens a page in the default browser. The address is one argument to a fixed
 * program, never part of a shell command.
 */
export function openInBrowser(url: string): void {
  const [program, args] =
    process.platform === "darwin"
      ? ["open", [url]]
      : process.platform === "win32"
        ? ["rundll32", ["url.dll,FileProtocolHandler", url]]
        : ["xdg-open", [url]];
  const child = spawn(program as string, args as string[], {
    stdio: "ignore",
    detached: true,
  });
  // The link is already printed, so a missing browser is not an error.
  child.on("error", () => {});
  child.unref();
}

/**
 * Opens the page when Enter is pressed, only at a real terminal. Returns how to
 * stop waiting, or null when there is no terminal to press Enter in.
 */
export function openOnEnter(url: string): (() => void) | null {
  if (!process.stdin.isTTY || !process.stdout.isTTY) return null;
  const open = () => openInBrowser(url);
  process.stdin.once("data", open);
  return () => {
    process.stdin.off("data", open);
    process.stdin.pause();
  };
}
