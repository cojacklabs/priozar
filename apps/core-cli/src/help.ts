// Human-oriented output belongs to the deterministic Core CLI application.
// Both texts are generated from the help registry, so they cannot drift from
// the per-command help.
import { renderFullHelp, renderOverview } from "./help/index.js";

/** The complete reference, printed by `priozar help --all`. */
export const PRIOZAR_HELP = renderFullHelp();

/** The short command list, printed by `priozar help`. */
export const PRIOZAR_OVERVIEW = renderOverview();
