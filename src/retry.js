import { createModuleLogger } from './logger.js';

const logger = createModuleLogger('retry');

const defaultConfig = {
  maxRetries: 3,
  initialDelayMs: 1000,
  maxDelayMs: 10000,
  factor: 2,
  jitter: true,
};

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const calculateDelay = (attempt, config) => {
  const { initialDelayMs, maxDelayMs, factor, jitter } = config;
  let delay = initialDelayMs * Math.pow(factor, attempt);
  
  if (jitter) {
    delay = delay * (0.5 + Math.random() * 0.5);
  }
  
  return Math.min(delay, maxDelayMs);
};

const isRetryableError = (error) => {
  // Network errors
  if (error.code === 'ECONNRESET' || 
      error.code === 'ETIMEDOUT' ||
      error.code === 'ECONNREFUSED' ||
      error.code === 'ENOTFOUND') {
    return true;
  }
  
  // HTTP status codes
  if (error.response) {
    const status = error.response.status;
    // Retry on 5xx (server errors) and 429 (rate limit)
    return status >= 500 || status === 429;
  }
  
  return false;
};

export async function withRetry(fn, config = {}, onRetry = null) {
  const mergedConfig = { ...defaultConfig, ...config };
  const { maxRetries } = mergedConfig;
  
  let lastError;
  
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const result = await fn();
      
      if (attempt > 0) {
        logger.info(`Operation succeeded on attempt ${attempt + 1}`);
      }
      
      return result;
    } catch (error) {
      lastError = error;
      
      // Don't retry if it's the last attempt
      if (attempt === maxRetries) {
        logger.error(`Operation failed after ${maxRetries + 1} attempts`, {
          error: error.message,
          code: error.code,
        });
        break;
      }
      
      // Check if error is retryable
      if (!isRetryableError(error)) {
        logger.warn(`Non-retryable error encountered: ${error.message}`);
        throw error;
      }
      
      const delay = calculateDelay(attempt, mergedConfig);
      
      if (onRetry) {
        onRetry(error, attempt, delay);
      }
      
      logger.warn(`Attempt ${attempt + 1} failed. Retrying in ${Math.round(delay)}ms...`, {
        error: error.message,
        attempt: attempt + 1,
        nextAttempt: attempt + 2,
      });
      
      await wait(delay);
    }
  }
  
  throw lastError;
}

// Retry decorator for class methods
export function retryable(config = {}) {
  return function (target, propertyName, descriptor) {
    const originalMethod = descriptor.value;
    
    descriptor.value = async function (...args) {
      return withRetry(() => originalMethod.apply(this, args), config);
    };
    
    return descriptor;
  };
}

export default {
  withRetry,
  retryable,
};
