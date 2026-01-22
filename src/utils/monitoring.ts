export const logError = (error: Error | string, context?: Record<string, any>) => {
  console.error('[Error]', error, context);
};
