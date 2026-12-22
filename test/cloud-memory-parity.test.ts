import { describe, expect, it } from "vitest";

import { cloudMemoryContentSchema } from "../packages/protocol/src/cloud-memory.js";
import { MEMORY_KINDS, MEMORY_SENSITIVITIES } from "../src/memory/schema.js";

describe("cloud memory content", () => {
  it("accepts the same kinds and sensitivities as local memory", () => {
    const { kind, sensitivity } = cloudMemoryContentSchema.shape;
    expect(kind.options).toEqual([...MEMORY_KINDS]);
    expect(sensitivity.options).toEqual([...MEMORY_SENSITIVITIES]);
  });
});
