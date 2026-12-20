import { expect, it } from "vitest";
import { secretRules } from "../src/quality/secrets.js";

it("returns all matching rule names without returning values", () => {
  const value = "A".repeat(36);
  expect(
    secretRules(
      [
        "AKIA" + value.slice(0, 16),
        "ghp_" + value,
        "sk-" + value,
        'password="' + value + '"',
        "-----BEGIN " + "PRIVATE KEY-----",
      ].join(" "),
    ),
  ).toEqual([
    "private-key",
    "aws-access-key",
    "github-token",
    "openai-key",
    "credential-assignment",
  ]);
  expect(secretRules("No credentials here")).toEqual([]);
});
