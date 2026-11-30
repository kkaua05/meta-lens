import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createRateLimiter } from "./rate-limit";

describe("createRateLimiter", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("allows up to maxRequests within the window", () => {
    const limiter = createRateLimiter(3, 60_000);
    expect(limiter.isLimited("a")).toBe(false);
    expect(limiter.isLimited("a")).toBe(false);
    expect(limiter.isLimited("a")).toBe(false);
    expect(limiter.isLimited("a")).toBe(true);
  });

  it("tracks each key independently", () => {
    const limiter = createRateLimiter(1, 60_000);
    expect(limiter.isLimited("a")).toBe(false);
    expect(limiter.isLimited("b")).toBe(false);
    expect(limiter.isLimited("a")).toBe(true);
    expect(limiter.isLimited("b")).toBe(true);
  });

  it("allows requests again once the window has passed", () => {
    const limiter = createRateLimiter(1, 60_000);
    expect(limiter.isLimited("a")).toBe(false);
    expect(limiter.isLimited("a")).toBe(true);
    vi.advanceTimersByTime(60_001);
    expect(limiter.isLimited("a")).toBe(false);
  });
});
