import { afterEach, describe, expect, it, vi } from "vitest";
import { createLogger, resolveDefaultLevel } from "./logger";

type Level = "debug" | "info" | "warn" | "error";

const LEVEL_TO_METHOD: Record<Level, keyof typeof console> = {
  debug: "debug",
  info: "info",
  warn: "warn",
  error: "error",
};

function spyConsole() {
  const spies: Record<Level, ReturnType<typeof vi.fn>> = {
    debug: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  };
  for (const [level, method] of Object.entries(LEVEL_TO_METHOD) as [Level, string][]) {
    vi.spyOn(console, method as keyof typeof console).mockImplementation(spies[level]);
  }
  return spies;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("createLogger", () => {
  it("logs error at the default level via console.error with a scope prefix", () => {
    const spies = spyConsole();
    const log = createLogger({ scope: "knaben/search" });

    log.error("upstream failed");

    expect(spies.error).toHaveBeenCalledWith("[knaben/search] upstream failed");
    expect(spies.warn).not.toHaveBeenCalled();
  });

  it("suppresses debug messages at the default info level", () => {
    const spies = spyConsole();
    const log = createLogger({});

    log.debug("attempt 1");

    expect(spies.debug).not.toHaveBeenCalled();
  });

  it("shows debug messages when the level is debug", () => {
    const spies = spyConsole();
    const log = createLogger({ level: "debug" });

    log.debug("attempt 1");

    expect(spies.debug).toHaveBeenCalledWith("attempt 1");
  });

  it("maps each level to its console method", () => {
    const spies = spyConsole();
    const log = createLogger({ level: "debug" });

    log.info("hello");
    log.warn("careful");
    log.error("boom");

    expect(spies.info).toHaveBeenCalledWith("hello");
    expect(spies.warn).toHaveBeenCalledWith("careful");
    expect(spies.error).toHaveBeenCalledWith("boom");
  });

  it("passes extra data through untouched, preserving Error identity", () => {
    const spies = spyConsole();
    const log = createLogger({});
    const error = new Error("boom");

    log.error("upstream failed", error, { attempt: 2 });

    expect(spies.error).toHaveBeenCalledWith("upstream failed", error, { attempt: 2 });
  });

  it("child loggers concatenate scope prefixes", () => {
    const spies = spyConsole();
    const log = createLogger({ scope: "knaben" }).child("search");

    log.error("failed");

    expect(spies.error).toHaveBeenCalledWith("[knaben/search] failed");
  });

  it("omits the prefix when there is no scope", () => {
    const spies = spyConsole();
    const log = createLogger({});

    log.error("boom");

    expect(spies.error).toHaveBeenCalledWith("boom");
  });

  it("logs nothing at the off level, even for errors", () => {
    const spies = spyConsole();
    const log = createLogger({ level: "off" });

    log.error("boom");

    expect(spies.error).not.toHaveBeenCalled();
  });
});

describe("resolveDefaultLevel", () => {
  it("silences logging in the browser in production", () => {
    expect(resolveDefaultLevel(true, "production", undefined)).toBe("off");
    expect(resolveDefaultLevel(true, "production", "debug")).toBe("off");
  });

  it("logs in the browser in development, honoring LOG_LEVEL", () => {
    expect(resolveDefaultLevel(true, "development", undefined)).toBe("info");
    expect(resolveDefaultLevel(true, "development", "debug")).toBe("debug");
  });

  it("always logs on the server, honoring LOG_LEVEL", () => {
    expect(resolveDefaultLevel(false, "production", undefined)).toBe("info");
    expect(resolveDefaultLevel(false, "production", "debug")).toBe("debug");
    expect(resolveDefaultLevel(false, "development", undefined)).toBe("info");
  });

  it("falls back to info on an invalid LOG_LEVEL", () => {
    expect(resolveDefaultLevel(false, "production", "loud")).toBe("info");
  });
});
