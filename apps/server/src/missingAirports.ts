import { findAirport, type FlightRoute, type RouteAirport } from '@flight/shared';

export type MissingAirport = {
  /** IATA 코드, 없으면 ICAO 코드 */
  code: string;
  icao: string;
  /** adsbdb의 영어 이름과 도시. 한글 이름을 정할 때 참고 */
  name: string;
  city: string;
  /** 이 공항이 나온 서로 다른 편명 수 */
  callsigns: number;
  lastSeenAt: number;
};

export type MissingAirportsReport = {
  /** 집계를 시작한 시각(서버가 켜진 시각). Render 무료 서버는 밤에 잠들어서 보통 그날 아침부터 */
  since: number;
  airports: MissingAirport[];
};

/**
 * 예상 노선에 나왔는데 한글 공항 표에 없는 공항을 셈.
 * 주기적으로 `/stats/missing-airports`를 보고 자주 나온 공항부터 표에 넣으려는 것(2026-12-01 결정).
 * - 편명 조회가 adsbdb까지 간 때(캐시에 없는 새 편명)만 세서, 같은 비행기를 여러 사람이 눌러도 한 번만 셈.
 *   그래서 숫자는 "그 공항을 오가는 서로 다른 편명 수"에 가까움
 * - 메모리 집계는 서버가 다시 켜지면 비므로, 오래 모아 보는 기준은 로그임
 * - 로그: 표에 없는 공항이 새 편명의 노선에 나올 때마다 한 줄(2026-12-09 사용자 결정).
 *   Render가 로그를 7일 보관하므로 `표에 없는 공항`으로 검색해 일주일치를 세어 보고 표를 업데이트함.
 *   같은 편명은 노선 캐시(6시간) 동안 다시 조회하지 않아서 한 편명이 계속 찍히지 않음.
 *   공항 코드·이름과 편명은 공개 정보라 개인 정보가 아님
 */
export const createMissingAirports = ({
  now = Date.now,
  log,
  maxEntries = 1000,
}: { now?: () => number; log?: (message: string) => void; maxEntries?: number } = {}) => {
  const since = now();
  const missing = new Map<string, MissingAirport>();

  const note = (airport: RouteAirport, callsign: string) => {
    if (findAirport(airport.iata)) return;
    const code = airport.iata ?? airport.icao;
    // 메모리 상한과 상관없이 로그는 매번 남김 (로그가 일주일치 집계의 기준)
    log?.(`표에 없는 공항: ${code} (${airport.name}, ${airport.city || '-'}) · 편명 ${callsign}`);
    const entry = missing.get(code);
    if (entry) {
      entry.callsigns += 1;
      entry.lastSeenAt = now();
      return;
    }
    // 아무 편명이나 물어봐서 메모리를 채우지 못하게 상한을 둠 (노선 조회 자체도 1분 60번 제한)
    if (missing.size >= maxEntries) return;
    missing.set(code, {
      code,
      icao: airport.icao,
      name: airport.name,
      city: airport.city,
      callsigns: 1,
      lastSeenAt: now(),
    });
  };

  return {
    record(route: FlightRoute) {
      note(route.origin, route.callsign);
      note(route.destination, route.callsign);
    },
    report(): MissingAirportsReport {
      return {
        since,
        airports: [...missing.values()].sort((a, b) => b.callsigns - a.callsigns || a.code.localeCompare(b.code)),
      };
    },
  };
};

export type MissingAirports = ReturnType<typeof createMissingAirports>;
