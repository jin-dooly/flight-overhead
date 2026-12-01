import type { FlightRoute, RouteAirport } from '@flight/shared';

export const ADSBDB_BASE = 'https://api.adsbdb.com/v0';

type RouteSourceOptions = {
  userAgent: string;
  timeoutMs: number;
  fetchImpl?: typeof fetch;
};

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;
const str = (v: unknown): string | undefined =>
  typeof v === 'string' && v.trim() !== '' ? v.trim() : undefined;
const num = (v: unknown): number | undefined =>
  typeof v === 'number' && Number.isFinite(v) ? v : undefined;

const toAirport = (raw: unknown): RouteAirport | null => {
  if (!isRecord(raw)) return null;
  const icao = str(raw.icao_code);
  const lat = num(raw.latitude);
  const lon = num(raw.longitude);
  if (!icao || lat === undefined || lon === undefined) return null;
  return {
    iata: str(raw.iata_code),
    icao,
    name: str(raw.name) ?? icao,
    city: str(raw.municipality) ?? '',
    lat,
    lon,
  };
};

/**
 * adsbdb `/callsign/{편명}` 응답을 공통 모델로 바꿈. 경유지(midpoint)는 쓰지 않음.
 * 출발지나 도착지에 좌표가 없으면 진행 막대와 위치 검사를 못 하므로 노선 없음(null)으로 봄
 */
export const normalizeRouteResponse = (body: unknown, callsign: string): FlightRoute | null => {
  if (!isRecord(body) || !isRecord(body.response)) return null;
  const route = body.response.flightroute;
  if (!isRecord(route)) return null;
  const origin = toAirport(route.origin);
  const destination = toAirport(route.destination);
  if (!origin || !destination) return null;
  return { callsign, origin, destination };
};

/**
 * 편명으로 예상 노선을 조회. 모르는 편명은 adsbdb가 404 + `"unknown callsign"`으로 답하므로 null.
 * 그 밖의 실패(네트워크, 타임아웃, 5xx, 429, JSON 오류)는 throw → 캐시하지 않고 다음에 다시 물어봄
 */
export const createAdsbdbRouteSource = ({ userAgent, timeoutMs, fetchImpl = fetch }: RouteSourceOptions) =>
  async (callsign: string): Promise<FlightRoute | null> => {
    const res = await fetchImpl(`${ADSBDB_BASE}/callsign/${encodeURIComponent(callsign)}`, {
      headers: { 'User-Agent': userAgent, Accept: 'application/json' },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return normalizeRouteResponse(await res.json(), callsign);
  };

export type RouteFetcher = (callsign: string) => Promise<FlightRoute | null>;
