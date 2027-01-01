type LogContext = Record<string, unknown>;

function formatMessage(scope: string, message: string): string {
  return `[${scope}] ${message}`;
}

export const logger = {
  info(scope: string, message: string, context?: LogContext) {
    if (context) {
      console.info(formatMessage(scope, message), context);
      return;
    }
    console.info(formatMessage(scope, message));
  },
  warn(scope: string, message: string, error?: unknown) {
    if (error !== undefined) {
      console.warn(formatMessage(scope, message), error);
      return;
    }
    console.warn(formatMessage(scope, message));
  },
  error(scope: string, message: string, error?: unknown) {
    if (error !== undefined) {
      console.error(formatMessage(scope, message), error);
      return;
    }
    console.error(formatMessage(scope, message));
  },
};
