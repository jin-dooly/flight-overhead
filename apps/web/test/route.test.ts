import type { FlightRoute, RouteAirport } from '@flight/shared';
import { describe, expect, it } from 'vitest';
import { toHttpBase } from '../src/config';
import { airportLabel, fitRoute } from '../src/lib/route';

// adsbdb 응답의 공항 좌표 (2026-12-01)
const ICN: RouteAirport = { iata: 'ICN', icao: 'RKSI', name: 'Incheon International Airport', city: 'Seoul', lat: 37.4691, lon: 126.451 };
const KIX: RouteAirport = { iata: 'KIX', icao: 'RJBB', name: 'Kansai International Airport', city: 'Osaka', lat: 34.4273, lon: 135.244 };
const NRT: RouteAirport = { iata: 'NRT', icao: 'RJAA', name: 'Narita International Airport', city: 'Tokyo', lat: 35.7647, lon: 140.386 };
const SIN: RouteAirport = { iata: 'SIN', icao: 'WSSS', name: 'Singapore Changi Airport', city: 'Singapore', lat: 1.35019, lon: 103.994 };

const route = (callsign: string, origin: RouteAirport, destination: RouteAirport): FlightRoute => ({
  callsign,
  origin,
  destination,
});

// 아래 위치는 2026-12-01 저녁 adsb.lol에서 실제로 받은 값
describe('fitRoute', () => {
  it('인천 착륙 직전(TWB304 오사카 → 인천)은 노선과 맞고 거의 다 왔다', () => {
    const fit = fitRoute(route('TWB304', KIX, ICN), { lat: 37.2865, lon: 126.6154, altFt: 3800, trackDeg: 324.9 });
    expect(fit.plausible).toBe(true);
    expect(fit.progress).toBeGreaterThan(0.95);
  });

  it('이륙 직후 공항 절차로 도착지와 다른 방향이어도(ASV267 인천 → 나리타, 5,075ft) 맞다고 본다', () => {
    const fit = fitRoute(route('ASV267', ICN, NRT), { lat: 37.6214, lon: 126.3541, altFt: 5075, trackDeg: 2.24 });
    expect(fit.plausible).toBe(true);
    expect(fit.progress).toBeLessThan(0.05);
  });

  it('순항 중 노선 위(AAR751 인천 → 싱가포르)는 맞다', () => {
    const fit = fitRoute(route('AAR751', ICN, SIN), { lat: 34.0136, lon: 125.9987, altFt: 36000, trackDeg: 192.8 });
    expect(fit.plausible).toBe(true);
    expect(fit.progress).toBeGreaterThan(0.05);
    expect(fit.progress).toBeLessThan(0.2);
  });

  it('같은 편명이 두 대에 찍힌 JJA1305: 서해로 가는 쪽은 맞지 않고, 동쪽으로 가는 쪽은 맞다', () => {
    const r = route('JJA1305', ICN, KIX);
    expect(fitRoute(r, { lat: 36.9903, lon: 123.6587, altFt: 30100, trackDeg: 236.97 }).plausible).toBe(false);
    expect(fitRoute(r, { lat: 37.5705, lon: 127.9, altFt: 29000, trackDeg: 78.82 }).plausible).toBe(true);
  });

  it('노선 위에 있어도 순항 중 반대 방향으로 가면 맞지 않는다 (돌아오는 편의 편명)', () => {
    // 인천 → 싱가포르 노선 한가운데쯤에서 북쪽(인천 방향)으로 순항
    const fit = fitRoute(route('X1', ICN, SIN), { lat: 20, lon: 115, altFt: 35000, trackDeg: 30 });
    expect(fit.plausible).toBe(false);
  });

  it('출발지에 서 있으면 진행 0, 도착지에 있으면 1', () => {
    const r = route('X1', ICN, KIX);
    expect(fitRoute(r, ICN).progress).toBeCloseTo(0, 5);
    expect(fitRoute(r, KIX).progress).toBeCloseTo(1, 5);
  });
});

describe('airportLabel', () => {
  it('공항 표에 있으면 한글 도시 이름 (adsbdb는 인천공항 도시를 Seoul로 줌)', () => {
    expect(airportLabel(ICN)).toEqual({ code: 'ICN', city: '인천' });
  });

  it('표에 없으면 adsbdb 영어 도시, IATA가 없으면 ICAO 코드', () => {
    expect(airportLabel({ ...SIN, iata: 'XXX', city: 'Somewhere' })).toEqual({ code: 'XXX', city: 'Somewhere' });
    expect(airportLabel({ icao: 'ZZZZ', name: 'Some Field', city: '', lat: 0, lon: 0 })).toEqual({
      code: 'ZZZZ',
      city: 'Some Field',
    });
  });
});

describe('toHttpBase', () => {
  it('MQTT 주소에서 같은 서버의 HTTP 주소를 만든다', () => {
    expect(toHttpBase('wss://flight-overhead.onrender.com/mqtt')).toBe('https://flight-overhead.onrender.com');
    expect(toHttpBase('ws://localhost:4000/mqtt')).toBe('http://localhost:4000');
  });
});
