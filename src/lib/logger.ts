const LEVEL_WEIGHT = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
  off: 4,
} as const;

export type LogLevel = keyof typeof LEVEL_WEIGHT;

export interface Logger {
  debug(message: string, ...data: unknown[]): void;
  info(message: string, ...data: unknown[]): void;
  warn(message: string, ...data: unknown[]): void;
  error(message: string, ...data: unknown[]): void;
  child(scope: string): Logger;
}

export interface CreateLoggerOptions {
  level?: LogLevel;
  scope?: string;
}

function createEmit(level: LogLevel, scope: string | undefined) {
  const min = LEVEL_WEIGHT[level];
  const prefix = scope ? `[${scope}] ` : "";
  type EmittableLevel = Exclude<LogLevel, "off">;
  return (loggerLevel: EmittableLevel, message: string, data: unknown[]) => {
    if (LEVEL_WEIGHT[loggerLevel] < min) return;
    console[loggerLevel](`${prefix}${message}`, ...data);
  };
}

function createScope(level: LogLevel, scope: string | undefined): Logger {
  const emit = createEmit(level, scope);
  return {
    debug: (message, ...data) => emit("debug", message, data),
    info: (message, ...data) => emit("info", message, data),
    warn: (message, ...data) => emit("warn", message, data),
    error: (message, ...data) => emit("error", message, data),
    child: (childScope: string) =>
      createScope(level, scope ? `${scope}/${childScope}` : childScope),
  };
}

export function createLogger(options: CreateLoggerOptions = {}): Logger {
  return createScope(options.level ?? "info", options.scope);
}

/**
 * Default level for the module-level `logger`:
 * - browser + production: silent (never log in the shipped client bundle)
 * - browser + development: LOG_LEVEL or "info"
 * - server (any mode): LOG_LEVEL or "info"
 */
export function resolveDefaultLevel(
  isBrowser: boolean,
  nodeEnv: string | undefined,
  logLevelEnv: string | undefined,
): LogLevel {
  if (isBrowser && nodeEnv === "production") return "off";
  return normalizeLevel(logLevelEnv);
}

function normalizeLevel(raw: string | undefined): LogLevel {
  if (raw && raw in LEVEL_WEIGHT) return raw as LogLevel;
  return "info";
}

export const logger: Logger = createLogger({
  level: resolveDefaultLevel(
    typeof window !== "undefined",
    process.env.NODE_ENV,
    process.env.LOG_LEVEL,
  ),
});
