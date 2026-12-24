#!/usr/bin/env node

/**
 * Priozar CLI - The open-source engineering control plane.
 */

import { main } from "../dist/cli.js";

process.exitCode = await main();
