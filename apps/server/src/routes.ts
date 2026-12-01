import type { FlightRoute } from '@flight/shared';
import type { RouteFetcher } from './sources/adsbdb';

/** 외부 조회 한도를 넘어서 지금은 물어보지 않음 → HTTP 503 */
export class RouteBusyError extends Error {
  constructor() {
    super('노선 조회 한도 초과');
  }
}

export type RouteCacheOptions = {
  fetchRoute: RouteFetcher;
  /** 노선을 찾았을 때 다시 쓰는 시간 */
  foundTtlMs?: number;
  /** "노선 없음"을 다시 쓰는 시간 */
  missingTtlMs?: number;
  /** 1분에 adsbdb에 보내는 최대 요청 수 */
  maxPerMinute?: number;
  /** 캐시에 두는 최대 편명 수 */
  maxEntries?: number;
  /** adsbdb에서 새로 받은 노선마다 부름 (공항 표에 없는 공항 세기) */
  onFetched?: (route: FlightRoute) => void;
  now?: () => number;
};

type Entry = { route: FlightRoute | null; expiresAt: number };

/**
 * 편명별 예상 노선 캐시.
 * - 노선은 하루 중에 거의 바뀌지 않아서, 찾은 노선은 6시간, "노선 없음"은 1시간 다시 씀.
 *   같은 비행기를 여러 사람이 눌러도 adsbdb에는 한 번만 물어봄
 * - 실패(429, 타임아웃 등)는 캐시하지 않음. 잠깐의 오류가 몇 시간 동안 "노선 없음"으로 남지 않게
 * - 같은 편명을 동시에 물어보면 진행 중인 요청 하나를 같이 기다림
 * - 1분 한도: 누가 아무 편명이나 계속 물어봐도 adsbdb 제한(1분 512번)에 걸려 서비스 전체가
 *   막히지 않게, 캐시에 없는 요청만 1분에 60번까지 보냄
 */
export const createRouteCache = ({
  fetchRoute,
  foundTtlMs = 6 * 60 * 60_000,
  missingTtlMs = 60 * 60_000,
  maxPerMinute = 60,
  maxEntries = 5000,
  onFetched,
  now = Date.now,
}: RouteCacheOptions) => {
  const cache = new Map<string, Entry>();
  const inFlight = new Map<string, Promise<FlightRoute | null>>();
  let windowStart = now();
  let windowCount = 0;

  const takeBudget = () => {
    const t = now();
    if (t - windowStart >= 60_000) {
      windowStart = t;
      windowCount = 0;
    }
    if (windowCount >= maxPerMinute) return false;
    windowCount += 1;
    return true;
  };

  const remember = (callsign: string, route: FlightRoute | null) => {
    cache.delete(callsign);
    // Map은 넣은 순서를 기억하므로, 가득 차면 가장 오래 전에 넣은 편명부터 지움
    while (cache.size >= maxEntries) {
      const oldest = cache.keys().next().value;
      if (oldest === undefined) break;
      cache.delete(oldest);
    }
    cache.set(callsign, { route, expiresAt: now() + (route ? foundTtlMs : missingTtlMs) });
  };

  const get = async (callsign: string): Promise<FlightRoute | null> => {
    const hit = cache.get(callsign);
    if (hit && hit.expiresAt > now()) return hit.route;
    const pending = inFlight.get(callsign);
    if (pending) return pending;
    if (!takeBudget()) throw new RouteBusyError();

    const request = fetchRoute(callsign)
      .then((route) => {
        remember(callsign, route);
        if (route) onFetched?.(route);
        return route;
      })
      .finally(() => inFlight.delete(callsign));
    inFlight.set(callsign, request);
    return request;
  };

  return {
    get,
    get size() {
      return cache.size;
    },
  };
};

export type RouteCache = ReturnType<typeof createRouteCache>;
