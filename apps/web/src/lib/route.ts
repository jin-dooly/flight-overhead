import { findAirport, type FlightRoute, type RouteAirport } from '@flight/shared';
import { bearingDeg } from './geo/bearing';
import { distanceKm, type LatLon } from './geo/distance';

/**
 * 출발지 → 지금 위치 → 도착지 거리가 출발지 → 도착지보다 이만큼 넘게 길면 "노선 위에 있지 않음".
 * 2026-12-01 실제 확인: 맞는 노선 13편은 1.00~1.06, 같은 편명이 두 대에 찍혀 틀린 JJA1305는 1.55
 */
export const MAX_DETOUR_RATIO = 1.3;
/** 순항 중인데 진행 방향이 도착지 쪽과 이만큼 넘게 다르면 반대 방향 편으로 봄 */
const MAX_HEADING_OFF_DEG = 90;
/** 방향 검사는 이 고도 이상, 두 공항에서 이 거리 넘게 떨어졌을 때만. 이착륙 중에는 공항 절차 때문에 크게 돌아감 */
const HEADING_CHECK_MIN_ALT_FT = 10_000;
const HEADING_CHECK_MIN_AIRPORT_KM = 100;
/** 두 공항이 이보다 가까우면 우회비가 의미 없어서 검사하지 않음 */
const MIN_ROUTE_KM = 30;

export type RouteFit = {
  /** 출발지에서 도착지까지 얼마나 왔는지 0~1 */
  progress: number;
  /** 지금 위치와 진행 방향이 이 노선과 맞는지. 아니면 "확인 안 됨"으로 표시 */
  plausible: boolean;
};

type Plane = LatLon & { altFt?: number; trackDeg?: number };

/** 예상 노선이 지금 비행기 위치와 맞는지, 얼마나 왔는지 */
export const fitRoute = (route: FlightRoute, plane: Plane): RouteFit => {
  const fromOrigin = distanceKm(route.origin, plane);
  const toDest = distanceKm(plane, route.destination);
  const total = distanceKm(route.origin, route.destination);
  // 출발지 쪽 거리 / (출발지 쪽 + 도착지 쪽): 노선에서 조금 벗어나 있어도 0~1 안에서 자연스럽게 움직임
  const progress = fromOrigin + toDest > 0 ? fromOrigin / (fromOrigin + toDest) : 0;

  if (total < MIN_ROUTE_KM) return { progress, plausible: true };
  const detourOk = (fromOrigin + toDest) / total <= MAX_DETOUR_RATIO;

  const checkHeading =
    plane.trackDeg !== undefined &&
    (plane.altFt ?? 0) >= HEADING_CHECK_MIN_ALT_FT &&
    fromOrigin > HEADING_CHECK_MIN_AIRPORT_KM &&
    toDest > HEADING_CHECK_MIN_AIRPORT_KM;
  const headingOk =
    !checkHeading ||
    Math.abs(((bearingDeg(plane, route.destination) - (plane.trackDeg ?? 0) + 540) % 360) - 180) <=
      MAX_HEADING_OFF_DEG;

  return { progress, plausible: detourOk && headingOk };
};

/**
 * 공항 표시 이름. 공항 표(@flight/shared airports.ts)에 있으면 한글 도시 이름, 없으면 adsbdb의 영어 도시 이름.
 * 코드는 IATA(ICN), 없으면 ICAO(RKSI)
 */
export const airportLabel = (airport: RouteAirport): { code: string; city: string } => {
  const known = findAirport(airport.iata);
  return {
    code: airport.iata ?? airport.icao,
    city: known?.city ?? (airport.city || airport.name),
  };
};
