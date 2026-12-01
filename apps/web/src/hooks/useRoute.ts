import { isCallsign, type FlightRoute, type RouteResponse } from '@flight/shared';
import { useEffect, useState } from 'react';
import { API_BASE_URL } from '../config';

export type RouteState =
  | { status: 'loading' }
  | { status: 'found'; route: FlightRoute }
  /** adsbdb에 없는 편명(개인기, 군용기 등)이거나 편명이 없음 */
  | { status: 'none' }
  /** 서버나 adsbdb 오류. 잠시 뒤 다시 물어봄 */
  | { status: 'error' };

/** 오류는 이 시간이 지나면 다시 물어봄. 카드를 다시 열거나 다른 비행기를 고를 때 */
const RETRY_AFTER_ERROR_MS = 30_000;

type Cached = { state: RouteState; at: number };
const cache = new Map<string, Cached>();
const pending = new Map<string, Promise<RouteState>>();

const load = (callsign: string): Promise<RouteState> => {
  const running = pending.get(callsign);
  if (running) return running;
  const request = fetch(`${API_BASE_URL}/route/${encodeURIComponent(callsign)}`)
    .then(async (res): Promise<RouteState> => {
      if (!res.ok) return { status: 'error' };
      const { route } = (await res.json()) as RouteResponse;
      return route ? { status: 'found', route } : { status: 'none' };
    })
    .catch((): RouteState => ({ status: 'error' }))
    .then((state) => {
      cache.set(callsign, { state, at: Date.now() });
      pending.delete(callsign);
      return state;
    });
  pending.set(callsign, request);
  return request;
};

const cached = (callsign: string): RouteState | null => {
  const hit = cache.get(callsign);
  if (!hit) return null;
  if (hit.state.status === 'error' && Date.now() - hit.at > RETRY_AFTER_ERROR_MS) return null;
  return hit.state;
};

/**
 * 편명의 예상 노선. 서버(`GET /route/{편명}`)가 adsbdb 결과를 편명별로 캐시하고,
 * 브라우저도 한 번 받은 편명은 페이지를 닫을 때까지 다시 쓰므로 카드를 여닫아도 다시 부르지 않음.
 * 하루 넘게 열어 둔 탭에서 노선이 바뀌는 경우는 드물어서 받아들임
 */
export const useRoute = (callsign: string | undefined): RouteState => {
  const key = callsign?.trim().toUpperCase() ?? '';
  const valid = isCallsign(key);
  const [state, setState] = useState<{ key: string; value: RouteState } | null>(null);

  useEffect(() => {
    if (!valid || cached(key)) return;
    let alive = true;
    load(key).then((value) => {
      if (alive) setState({ key, value });
    });
    return () => {
      alive = false;
    };
  }, [key, valid]);

  if (!valid) return { status: 'none' };
  return cached(key) ?? (state?.key === key ? state.value : { status: 'loading' });
};
