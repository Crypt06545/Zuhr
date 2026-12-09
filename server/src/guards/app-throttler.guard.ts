// src/guards/app-throttler.guard.ts

import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import type { CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request, Response } from 'express';
import { THROTTLE_KEY } from './throttle.decorator.js';
import type { ThrottleOptions } from './throttle.decorator.js';

// Kono route e @Throttle() na thakle: minute e 100 request
const DEFAULT_LIMIT: ThrottleOptions = { limit: 100, ttl: 60_000 };

// Memory bhore na jaoar jonno, eto gulo entry hole expired gulo muche fela hoy
const SWEEP_THRESHOLD = 5_000;

type Bucket = { count: number; resetAt: number };

/**
 * Rate limit guard (in-memory, fixed window).
 *
 * Request gula kar tar hishab rakhar jonno ekta "tracker key" lage:
 *  - body te email thakle  -> "IP|email"  (login, forgot-password, ...)
 *  - na thakle             -> shudhu IP
 *
 * Counter prottek (controller, handler, tracker) er jonno alada.
 * Note: counter process er memory te thake, tai prottek server instance
 * alada alada ganona kore.
 */
@Injectable()
export class AppThrottlerGuard implements CanActivate {
  private readonly buckets = new Map<string, Bucket>();

  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    if (context.getType() !== 'http') return true;

    const { limit, ttl } =
      this.reflector.getAllAndOverride<ThrottleOptions | undefined>(
        THROTTLE_KEY,
        [context.getHandler(), context.getClass()],
      ) ?? DEFAULT_LIMIT;

    const http = context.switchToHttp();
    const req = http.getRequest<Request>();
    const res = http.getResponse<Response>();

    const key = `${context.getClass().name}:${context.getHandler().name}:${this.getTracker(req)}`;
    const now = Date.now();

    if (this.buckets.size > SWEEP_THRESHOLD) {
      this.sweep(now);
    }

    let bucket = this.buckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      bucket = { count: 0, resetAt: now + ttl };
      this.buckets.set(key, bucket);
    }

    bucket.count += 1;

    const remaining = Math.max(0, limit - bucket.count);
    const resetInSeconds = Math.max(
      1,
      Math.ceil((bucket.resetAt - now) / 1000),
    );

    res.setHeader('X-RateLimit-Limit', String(limit));
    res.setHeader('X-RateLimit-Remaining', String(remaining));
    res.setHeader('X-RateLimit-Reset', String(resetInSeconds));

    if (bucket.count > limit) {
      res.setHeader('Retry-After', String(resetInSeconds));
      throw new HttpException(
        'Too Many Requests',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    return true;
  }

  private getTracker(req: Request): string {
    const body = (req.body ?? {}) as { email?: unknown };
    const email =
      typeof body.email === 'string' ? body.email.toLowerCase().trim() : '';

    return email ? `${req.ip}|${email}` : String(req.ip);
  }

  private sweep(now: number) {
    for (const [key, bucket] of this.buckets) {
      if (bucket.resetAt <= now) {
        this.buckets.delete(key);
      }
    }
  }
}
