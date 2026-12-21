import { describe, expect, it } from "vitest";
import { clean, validate, type Field } from "@/components/studio/form-dialog";
import { nextCode } from "@/lib/format";
import { providerStatus, summarize } from "@/lib/pipeline";

const stage = (position: number, status: string, progress: number) => ({ stage_key: `s${position}`, status, progress, position });

describe("project pipeline summary", () => {
  it("averages stage progress and points at the first unapproved stage", () => {
    const stages = [stage(1, "approved", 100), ...Array.from({ length: 9 }, (_, i) => stage(i + 2, "not_started", 0))];
    expect(summarize(stages)).toEqual({ progress: 10, current_stage: "s2", status: "pre_production" });
  });
  it("marks a project completed only when all stages are approved", () => {
    const all = Array.from({ length: 10 }, (_, i) => stage(i + 1, "approved", 100));
    expect(summarize(all).status).toBe("completed");
    expect(summarize([...all.slice(0, 9), stage(10, "in_review", 100)]).status).toBe("post_production");
  });
  it("leaves an untouched project as a draft", () => {
    expect(summarize(Array.from({ length: 10 }, (_, i) => stage(i + 1, "not_started", 0)))).toMatchObject({ progress: 0, status: "draft" });
  });
});

describe("provider status", () => {
  it("never claims a provider is connected just because a key is stored", () => {
    expect(providerStatus(false).label).toBe("Not Configured");
    expect(providerStatus(true).label).toBe("Requires API Integration");
  });
});

describe("form rules", () => {
  const fields: Field[] = [
    { name: "name", label: "Project name", required: true, maxLength: 10 },
    { name: "progress", label: "Progress", type: "number", min: 0, max: 100 },
    { name: "hashtags", label: "Hashtags", type: "tags" },
  ];
  it("rejects missing required text, over-long text and out-of-range numbers", () => {
    expect(validate(fields, { name: "  ", progress: "" })["name"]).toBe("Project name is required");
    expect(validate(fields, { name: "a very long name", progress: "" })["name"]).toContain("10 characters");
    expect(validate(fields, { name: "ok", progress: "120" })["progress"]).toContain("at most 100");
    expect(validate(fields, { name: "ok", progress: "50" })).toEqual({});
  });
  it("stores trimmed text, real numbers and hashtags without the # sign", () => {
    expect(clean(fields, { name: " Film ", progress: "40", hashtags: "#noir, aifilm ,," })).toEqual({ name: "Film", progress: 40, hashtags: ["noir", "aifilm"] });
  });
});

describe("sequential codes", () => {
  it("continues from the highest existing number", () => {
    expect(nextCode("SC-", ["SC-001", "SC-007", "LOC-020"])).toBe("SC-008");
    expect(nextCode("CH-", [])).toBe("CH-001");
  });
});
