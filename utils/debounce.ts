interface DebounceOptions {
  delay?: number;
  immediate?: boolean;
  maxWait?: number;
}

interface ThrottleOptions {
  delay?: number;
  leading?: boolean;
  trailing?: boolean;
}

class DebounceManager {
  private timers: Map<string, ReturnType<typeof setTimeout>> = new Map();
  private lastExecution: Map<string, number> = new Map();
  private pendingPromises: Map<string, Promise<any>> = new Map();

  debounce<T extends (...args: any[]) => any>(
    key: string,
    func: T,
    options: DebounceOptions = {}
  ): (...args: Parameters<T>) => Promise<ReturnType<T>> {
    const { delay = 300, immediate = false, maxWait } = options;

    return (...args: Parameters<T>): Promise<ReturnType<T>> => {
      return new Promise((resolve, reject) => {
        const now = Date.now();
        const lastExec = this.lastExecution.get(key) || 0;
        const timeSinceLastExec = now - lastExec;

        const execute = () => {
          this.lastExecution.set(key, Date.now());
          this.timers.delete(key);
          
          try {
            const result = func(...args);
            if (result instanceof Promise) {
              result.then(resolve).catch(reject);
            } else {
              resolve(result);
            }
          } catch (error: any) {
            reject(error);
          }
        };

        const existingTimer = this.timers.get(key);
        if (existingTimer) {
          clearTimeout(existingTimer);
        }

        if (immediate && timeSinceLastExec >= delay) {
          execute();
        } else if (maxWait && timeSinceLastExec >= maxWait) {
          execute();
        } else {
          const timer = setTimeout(execute, delay);
          this.timers.set(key, timer);
        }
      });
    };
  }

  throttle<T extends (...args: any[]) => any>(
    key: string,
    func: T,
    options: ThrottleOptions = {}
  ): (...args: Parameters<T>) => Promise<ReturnType<T> | null> {
    const { delay = 300, leading = true, trailing = true } = options;

    return (...args: Parameters<T>): Promise<ReturnType<T> | null> => {
      return new Promise((resolve, reject) => {
        const now = Date.now();
        const lastExec = this.lastExecution.get(key) || 0;
        const timeSinceLastExec = now - lastExec;

        const execute = () => {
          this.lastExecution.set(key, Date.now());
          
          try {
            const result = func(...args);
            if (result instanceof Promise) {
              result.then(resolve).catch(reject);
            } else {
              resolve(result);
            }
          } catch (error: any) {
            reject(error);
          }
        };

        if (timeSinceLastExec >= delay) {
          if (leading) {
            execute();
          } else {
            resolve(null);
          }
        } else if (trailing) {
          const existingTimer = this.timers.get(key);
          if (existingTimer) {
            clearTimeout(existingTimer);
          }

          const remainingTime = delay - timeSinceLastExec;
          const timer = setTimeout(execute, remainingTime);
          this.timers.set(key, timer);
        } else {
          resolve(null);
        }
      });
    };
  }

  async dedupe<T>(
    key: string,
    promiseFactory: () => Promise<T>
  ): Promise<T> {
    const existingPromise = this.pendingPromises.get(key);
    if (existingPromise) {
      return existingPromise;
    }

    const promise = promiseFactory();
    this.pendingPromises.set(key, promise);

    try {
      const result = await promise;
      return result;
    } finally {
      this.pendingPromises.delete(key);
    }
  }

  cancel(key: string): void {
    const timer = this.timers.get(key);
    if (timer) {
      clearTimeout(timer);
      this.timers.delete(key);
    }
    this.pendingPromises.delete(key);
  }

  cancelAll(): void {
    this.timers.forEach(timer => clearTimeout(timer));
    this.timers.clear();
    this.pendingPromises.clear();
    this.lastExecution.clear();
  }

  isActive(key: string): boolean {
    return this.timers.has(key) || this.pendingPromises.has(key);
  }
}

export const debounceManager = new DebounceManager();

export function createDebounced<T extends (...args: any[]) => any>(
  key: string,
  func: T,
  delay = 300
): (...args: Parameters<T>) => Promise<ReturnType<T>> {
  return debounceManager.debounce(key, func, { delay });
}

export function createThrottled<T extends (...args: any[]) => any>(
  key: string,
  func: T,
  delay = 300
): (...args: Parameters<T>) => Promise<ReturnType<T> | null> {
  return debounceManager.throttle(key, func, { delay });
}

export function createDeduped<T>(
  key: string,
  promiseFactory: () => Promise<T>
): () => Promise<T> {
  return () => debounceManager.dedupe(key, promiseFactory);
}
