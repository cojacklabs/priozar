import { describe, expect, it } from "vitest";

import { readFrameworkEnv } from "../src/index.js";

describe("framework environment variables", () => {
  it("reads the PRIOZAR_ variable", () => {
    expect(readFrameworkEnv("HOME", { PRIOZAR_HOME: "/home" })).toBe("/home");
  });

  it("returns undefined when it is not set", () => {
    expect(readFrameworkEnv("HOME", { HOME: "/other" })).toBeUndefined();
  });

  it("treats an explicitly empty variable as set", () => {
    expect(readFrameworkEnv("HOME", { PRIOZAR_HOME: "" })).toBe("");
  });
});
