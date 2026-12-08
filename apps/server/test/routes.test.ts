import { findAirport, type FlightRoute, type RouteResponse } from '@flight/shared';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { startServer, type RunningServer } from '../src/app';
import { loadConfig } from '../src/config';
import { createMissingAirports, type MissingAirportsReport } from '../src/missingAirports';
import { createRouteCache, RouteBusyError } from '../src/routes';
import { createAdsbdbRouteSource, normalizeRouteResponse } from '../src/sources/adsbdb';
import adsbdbRoute from './fixtures/adsbdbRoute.json';

const TWB304: FlightRoute = {
  callsign: 'TWB304',
  origin: {
    iata: 'KIX',
    icao: 'RJBB',
    name: 'Kansai International Airport',
    city: 'Osaka',
    lat: 34.4273,
    lon: 135.244,
  },
  destination: {
    iata: 'ICN',
    icao: 'RKSI',
    name: 'Incheon International Airport',
    city: 'Seoul',
    lat: 37.4691,
    lon: 126.451,
  },
};

describe('adsbdb 노선 정규화', () => {
  it('실제 응답(TWB304, 2026-12-01)에서 출발지와 도착지를 꺼낸다', () => {
    expect(normalizeRouteResponse(adsbdbRoute, 'TWB304')).toEqual(TWB304);
  });

  it('모르는 편명 응답이나 좌표 없는 공항은 노선 없음', () => {
    expect(normalizeRouteResponse({ response: 'unknown callsign' }, 'X1')).toBeNull();
    const noCoord = structuredClone(adsbdbRoute);
    delete (noCoord.response.flightroute.origin as { latitude?: number }).latitude;
    expect(normalizeRouteResponse(noCoord, 'TWB304')).toBeNull();
    expect(normalizeRouteResponse(null, 'TWB304')).toBeNull();
  });

  it('IATA 코드가 없는 공항은 iata 없이 둔다', () => {
    const body = structuredClone(adsbdbRoute);
    (body.response.flightroute.origin as { iata_code?: string }).iata_code = '';
    expect(normalizeRouteResponse(body, 'TWB304')?.origin.iata).toBeUndefined();
  });
});

describe('adsbdb 노선 조회', () => {
  const respond = (status: number, body: unknown) =>
    vi.fn(async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;

  it('User-Agent를 붙여 편명 주소로 부른다', async () => {
    const fetchImpl = respond(200, adsbdbRoute);
    const fetchRoute = createAdsbdbRouteSource({ userAgent: 'test/1', timeoutMs: 1000, fetchImpl });
    expect(await fetchRoute('TWB304')).toEqual(TWB304);
    const [url, init] = vi.mocked(fetchImpl).mock.calls[0];
    expect(url).toBe('https://api.adsbdb.com/v0/callsign/TWB304');
    expect((init?.headers as Record<string, string>)['User-Agent']).toBe('test/1');
  });

  it('404(모르는 편명)는 노선 없음, 그 밖의 실패는 throw', async () => {
    const unknown = createAdsbdbRouteSource({
      userAgent: 't',
      timeoutMs: 1000,
      fetchImpl: respond(404, { response: 'unknown callsign' }),
    });
    expect(await unknown('KEEP30')).toBeNull();
    const limited = createAdsbdbRouteSource({ userAgent: 't', timeoutMs: 1000, fetchImpl: respond(429, {}) });
    await expect(limited('KAL1')).rejects.toThrow('HTTP 429');
  });
});

describe('노선 캐시', () => {
  it('같은 편명은 유효 시간 동안 한 번만 물어보고, 지나면 다시 물어본다', async () => {
    let t = 0;
    const fetchRoute = vi.fn(async () => TWB304);
    const cache = createRouteCache({ fetchRoute, foundTtlMs: 1000, now: () => t });
    await cache.get('TWB304');
    await cache.get('TWB304');
    expect(fetchRoute).toHaveBeenCalledTimes(1);
    t = 1000;
    await cache.get('TWB304');
    expect(fetchRoute).toHaveBeenCalledTimes(2);
  });

  it('"노선 없음"은 더 짧게 다시 쓰고, 실패는 캐시하지 않는다', async () => {
    let t = 0;
    const fetchRoute = vi
      .fn<(c: string) => Promise<FlightRoute | null>>()
      .mockRejectedValueOnce(new Error('HTTP 429'))
      .mockResolvedValue(null);
    const cache = createRouteCache({ fetchRoute, missingTtlMs: 100, now: () => t });
    await expect(cache.get('KEEP30')).rejects.toThrow();
    expect(await cache.get('KEEP30')).toBeNull();
    expect(await cache.get('KEEP30')).toBeNull();
    expect(fetchRoute).toHaveBeenCalledTimes(2);
    t = 100;
    await cache.get('KEEP30');
    expect(fetchRoute).toHaveBeenCalledTimes(3);
  });

  it('동시에 물어본 같은 편명은 요청 하나를 같이 기다린다', async () => {
    let resolve!: (r: FlightRoute) => void;
    const fetchRoute = vi.fn(() => new Promise<FlightRoute>((r) => (resolve = r)));
    const cache = createRouteCache({ fetchRoute });
    const both = Promise.all([cache.get('TWB304'), cache.get('TWB304')]);
    resolve(TWB304);
    expect(await both).toEqual([TWB304, TWB304]);
    expect(fetchRoute).toHaveBeenCalledTimes(1);
  });

  it('1분 한도를 넘으면 캐시에 없는 편명은 바로 거절하고, 1분이 지나면 다시 받는다', async () => {
    let t = 0;
    const fetchRoute = vi.fn(async () => null);
    const cache = createRouteCache({ fetchRoute, maxPerMinute: 2, now: () => t });
    await cache.get('A1');
    await cache.get('A2');
    await expect(cache.get('A3')).rejects.toBeInstanceOf(RouteBusyError);
    // 캐시에 있는 편명은 한도와 상관없이 답함
    expect(await cache.get('A1')).toBeNull();
    t = 60_000;
    await cache.get('A3');
    expect(fetchRoute).toHaveBeenCalledTimes(3);
  });

  it('가득 차면 가장 오래된 편명부터 지운다', async () => {
    const fetchRoute = vi.fn(async () => null);
    const cache = createRouteCache({ fetchRoute, maxEntries: 2 });
    await cache.get('A1');
    await cache.get('A2');
    await cache.get('A3');
    expect(cache.size).toBe(2);
    await cache.get('A1');
    expect(fetchRoute).toHaveBeenCalledTimes(4);
  });
});

describe('GET /route/:callsign', () => {
  let running: RunningServer | null = null;
  afterEach(async () => {
    await running?.close();
    running = null;
  });

  const start = async (fetchRoute: (c: string) => Promise<FlightRoute | null>) => {
    running = await startServer(
      { ...loadConfig({}), port: 0 },
      {
        fetchSnapshot: async () => ({
          status: 'ok',
          snapshot: { aircraft: [], source: 'adsb.lol', fetchedAt: 1 },
        }),
        fetchRoute,
        host: '127.0.0.1',
        log: () => {},
      }
    );
    return `http://127.0.0.1:${running.port}`;
  };

  it('노선을 돌려주고, 다른 도메인에서 부를 수 있게 CORS 헤더를 붙인다', async () => {
    const fetchRoute = vi.fn(async () => TWB304);
    const base = await start(fetchRoute);
    // 소문자로 물어봐도 대문자 편명으로 찾음
    const res = await fetch(`${base}/route/twb304`);
    expect(res.status).toBe(200);
    expect(res.headers.get('access-control-allow-origin')).toBe('*');
    expect((await res.json()) as RouteResponse).toEqual({ route: TWB304 });
    expect(fetchRoute).toHaveBeenCalledWith('TWB304');
  });

  it('노선이 없으면 route: null, 형식이 틀린 편명은 400, 외부 실패는 502', async () => {
    const fetchRoute = vi
      .fn<(c: string) => Promise<FlightRoute | null>>()
      .mockResolvedValueOnce(null)
      .mockRejectedValueOnce(new Error('HTTP 500'));
    const base = await start(fetchRoute);
    expect(await (await fetch(`${base}/route/KEEP30`)).json()).toEqual({ route: null });
    expect((await fetch(`${base}/route/KAL-123`)).status).toBe(400);
    expect((await fetch(`${base}/route/TOOLONG123`)).status).toBe(400);
    expect((await fetch(`${base}/route/KAL123`)).status).toBe(502);
    expect(fetchRoute).toHaveBeenCalledTimes(2);
  });
});

describe('공항 표에 없는 공항 세기', () => {
  const airport = (iata: string, city: string) => ({ iata, icao: `X${iata}`, name: `${city} Airport`, city, lat: 0, lon: 0 });
  const r = (callsign: string, from: string, to: string): FlightRoute => ({
    callsign,
    origin: airport(from, from),
    destination: airport(to, to),
  });

  // 표에 공항을 추가해도 깨지지 않게, 실제로 없는 가짜 코드를 씀 (DLC, YVR로 썼다가 표에 추가되며 깨졌음)
  const NOT_IN_TABLE = ['QQA', 'QQB'] as const;

  it('가짜 코드는 공항 표에 없다 (아래 테스트의 전제)', () => {
    for (const code of NOT_IN_TABLE) expect(findAirport(code)).toBeUndefined();
  });

  it('표에 있는 공항(ICN)은 세지 않고, 없는 공항은 편명 수를 세어 많은 순으로 보여 준다', () => {
    const logs: string[] = [];
    const missing = createMissingAirports({ now: () => 5, log: (m) => logs.push(m) });
    missing.record(r('A1', 'ICN', 'QQA'));
    missing.record(r('A2', 'QQA', 'ICN'));
    missing.record(r('A3', 'ICN', 'QQB'));
    const report = missing.report();
    expect(report.since).toBe(5);
    expect(report.airports.map((a) => [a.code, a.callsigns])).toEqual([
      ['QQA', 2],
      ['QQB', 1],
    ]);
    // 로그는 표에 없는 공항이 나올 때마다 편명과 함께 한 줄씩 (Render 로그로 일주일치를 셈). ICN은 남기지 않음
    expect(logs).toEqual([
      '표에 없는 공항: QQA (QQA Airport, QQA) · 편명 A1',
      '표에 없는 공항: QQA (QQA Airport, QQA) · 편명 A2',
      '표에 없는 공항: QQB (QQB Airport, QQB) · 편명 A3',
    ]);
  });

  it('IATA가 없으면 ICAO 코드로 센다', () => {
    const missing = createMissingAirports();
    missing.record({ callsign: 'B1', origin: { icao: 'ZZZZ', name: 'Field', city: '', lat: 0, lon: 0 }, destination: airport('ICN', 'Seoul') });
    expect(missing.report().airports[0].code).toBe('ZZZZ');
  });

  it('서버: adsbdb에서 새로 받은 노선만 세고 /stats/missing-airports로 알려 준다', async () => {
    const running = await startServer(
      { ...loadConfig({}), port: 0 },
      {
        fetchSnapshot: async () => ({ status: 'ok', snapshot: { aircraft: [], source: 'adsb.lol', fetchedAt: 1 } }),
        fetchRoute: async (c) => r(c, 'ICN', 'QQA'),
        host: '127.0.0.1',
        log: () => {},
      }
    );
    try {
      const base = `http://127.0.0.1:${running.port}`;
      await fetch(`${base}/route/CSN696`);
      await fetch(`${base}/route/CSN696`); // 캐시에서 답함 → 세지 않음
      await fetch(`${base}/route/CSN682`);
      const report = (await (await fetch(`${base}/stats/missing-airports`)).json()) as MissingAirportsReport;
      expect(report.airports.map((a) => [a.code, a.callsigns])).toEqual([['QQA', 2]]);
    } finally {
      await running.close();
    }
  });
});
