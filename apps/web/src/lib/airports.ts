import { AIRPORTS, type Airport } from '@flight/shared';
import { distanceKm, type LatLon } from './geo/distance';

// 표는 서버와 같이 쓰려고 @flight/shared로 옮김(2026-12-01). 기존 import 경로는 그대로 둠
export { AIRPORTS, type Airport };

/**
 * 이 거리 안이면 "그 공항"으로 봄. 활주로 끝이나 유도로뿐 아니라, 착륙 직전 마지막으로 위치를 받은
 * 접근 경로(공항 10km 안팎)에서도 같은 공항으로 잡히게 15km
 */
export const AT_AIRPORT_KM = 15;
/** 이 거리 안이면 "그 도시 근처/상공"으로 말함 */
const NEAR_CITY_KM = 80;

export type Place =
  | { kind: 'airport'; airport: Airport }
  | { kind: 'near'; airport: Airport }
  | { kind: 'unknown' };

/** 가장 가까운 공항과 거리 */
export const nearestAirport = (
  pos: LatLon,
  airports: readonly Airport[] = AIRPORTS
): { airport: Airport; km: number } | null => {
  let best: Airport | null = null;
  let bestKm = Infinity;
  for (const a of airports) {
    const km = distanceKm(pos, a);
    if (km < bestKm) {
      best = a;
      bestKm = km;
    }
  }
  return best ? { airport: best, km: bestKm } : null;
};

/** 가장 가까운 공항을 기준으로 위치를 말로 바꿈 */
export const describePlace = (pos: LatLon, airports: readonly Airport[] = AIRPORTS): Place => {
  const nearest = nearestAirport(pos, airports);
  if (!nearest || nearest.km > NEAR_CITY_KM) return { kind: 'unknown' };
  const { airport: best, km: bestKm } = nearest;
  return bestKm <= AT_AIRPORT_KM ? { kind: 'airport', airport: best } : { kind: 'near', airport: best };
};

/**
 * 탑승권 한쪽 끝의 표시. 공항 코드는 이름 줄이 아니라 시각 줄("GMP · 14:58")에 따로 붙임.
 * "김포(서울)"처럼 괄호가 있는 이름에 "(GMP)"까지 붙이면 괄호가 겹쳐서 (2026-12-01 사용자 결정, 목업 12-1 C안)
 */
export type TicketEnd = { place: string; code?: string };

/** 도착지 표시: 위쪽 띠는 title("제주국제공항"), 탑승권은 place("제주") + code("CJU") */
export const arrivalLabel = (place: Place): TicketEnd & { title: string } => {
  if (place.kind === 'airport') {
    return { title: place.airport.name, place: place.airport.city, code: place.airport.iata };
  }
  if (place.kind === 'near') return { title: `${place.airport.city} 근처`, place: `${place.airport.city} 근처` };
  return { title: '도착 지점', place: '도착 지점' };
};

/** 출발지 표시: 따라가기를 시작한 곳. 비행 중에 시작하는 경우가 많아서 "인천 상공"처럼 */
export const departureLabel = (place: Place): TicketEnd => {
  if (place.kind === 'airport') return { place: place.airport.city, code: place.airport.iata };
  if (place.kind === 'near') return { place: `${place.airport.city} 상공` };
  return { place: '출발 지점' };
};
