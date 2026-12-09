// src/guards/throttle.decorator.ts

import { SetMetadata } from '@nestjs/common';

export const THROTTLE_KEY = 'app:throttle';

export interface ThrottleOptions {
  limit: number;
  /** millisecond */
  ttl: number;
}

/**
 * Route-specific rate limit.
 * Usage: @Throttle({ default: { limit: 5, ttl: 60 * 1000 } })
 */
export const Throttle = (options: { default: ThrottleOptions }) =>
  SetMetadata(THROTTLE_KEY, options.default);
