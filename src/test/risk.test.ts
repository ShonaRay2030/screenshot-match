import { describe, expect, it } from "vitest";
import { computeRisk, normalizeP, riskCategory } from "@/lib/risk";
import { binFor, CHOROPLETHS } from "@/lib/choropleth";

describe("provisional risk equation", () => {
  it("applies weights 0.30 D + 0.30 W + 0.20 I + 0.20 P", () => {
    expect(computeRisk({ D: 100, W: 0, I: 0, P: 0 })).toBe(30);
    expect(computeRisk({ D: 0, W: 0, I: 100, P: 0 })).toBe(20);
    expect(computeRisk({ D: 50, W: 50, I: 50, P: 50 })).toBe(50);
  });
  it("returns no score when any factor is missing", () => {
    expect(computeRisk({ D: null, W: 80, I: 80, P: 80 })).toBeNull();
  });
  it("clamps inputs to 0–100", () => {
    expect(computeRisk({ D: 200, W: 100, I: 100, P: 100 })).toBe(100);
  });
  it("normalizes P from nearby records", () => {
    expect(normalizeP(0)).toBe(0);
    expect(normalizeP(5)).toBe(50);
    expect(normalizeP(25)).toBe(100);
  });
  it("categorizes scores", () => {
    expect(riskCategory(20)).toBe("Lower");
    expect(riskCategory(50)).toBe("Moderate");
    expect(riskCategory(80)).toBe("Higher");
  });
  it("bins county counts consistently", () => {
    expect(binFor(CHOROPLETHS.county.bins, 0).label).toBe("0");
    expect(binFor(CHOROPLETHS.county.bins, 61).label).toBe("61+");
  });
});
