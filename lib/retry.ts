/**
 * Executes an async function with exponential backoff retries for network resilience.
 */
export async function withRetry<T>(
  fn: () => Promise<T>,
  options: {
    retries?: number;
    delayMs?: number;
    backoffFactor?: number;
    onRetry?: (attempt: number, err: any) => void;
  } = {}
): Promise<T> {
  const retries = options.retries ?? 3;
  let delay = options.delayMs ?? 800;
  const factor = options.backoffFactor ?? 2;

  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err: any) {
      if (attempt === retries) throw err;
      if (options.onRetry) {
        options.onRetry(attempt, err);
      }
      await new Promise((res) => setTimeout(res, delay));
      delay *= factor;
    }
  }
  return fn();
}
