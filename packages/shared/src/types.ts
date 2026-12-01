/** 서버가 두 데이터 소스의 응답을 정규화한 공통 기체 모델 */
export type Aircraft = {
  /** 기체 고유 ID(ICAO 24비트 주소), 마커 key */
  hex: string;
  /** 편명. 없을 수 있음 */
  callsign?: string;
  lat: number;
  lon: number;
  /** 고도(ft). 기하 고도(GPS)가 있으면 그 값, 없으면 기압 고도. 지상 기체는 서버에서 제외하므로 공중 기체만 옴 */
  altFt?: number;
  /** 대지 속도(kt) */
  speedKt?: number;
  /** 진행 방향 0~360 */
  trackDeg?: number;
  /** 선회율(초당 도). +는 오른쪽(시계 방향)으로 도는 중. 선회 중 위치를 곡선으로 예측하는 데 씀 */
  trackRateDegS?: number;
  /** 위치를 받은 시각(ms) */
  seenAt: number;
};

export type SourceName = 'adsb.lol' | 'adsb.fi';

/** `flights/{lat}/{lon}` 토픽에 retained로 발행되는 격자 스냅샷 */
export type Snapshot = {
  aircraft: Aircraft[];
  source: SourceName;
  fetchedAt: number;
};

/** `status/source` 토픽 값. ok = 메인 소스, fallback = 예비 소스, degraded = 둘 다 실패 */
export type SourceStatus = 'ok' | 'fallback' | 'degraded';

/** 따라가기 토픽의 기체. 격자와 달리 지상 기체도 버리지 않고 "착륙했어요"를 보여 주려고 지상 여부를 같이 보냄 */
export type FollowedAircraft = Aircraft & {
  onGround: boolean;
};

/** 예상 노선의 공항. 이름과 도시는 adsbdb가 주는 영어 그대로이고, 한글 이름은 브라우저의 공항 표에서 붙임 */
export type RouteAirport = {
  /** IATA 코드(예: ICN). 없는 공항도 있음 */
  iata?: string;
  /** ICAO 코드(예: RKSI) */
  icao: string;
  /** 공항 이름(영어) */
  name: string;
  /** 도시(영어). 인천공항이 "Seoul"처럼 공항 소재지와 다를 수 있음 */
  city: string;
  lat: number;
  lon: number;
};

/** 편명으로 찾은 예상 노선. 편명 기준 추정이라 실제와 다를 수 있음 */
export type FlightRoute = {
  callsign: string;
  origin: RouteAirport;
  destination: RouteAirport;
};

/** `GET /route/{callsign}` 응답. 노선 정보가 없는 편명이면 route가 null */
export type RouteResponse = {
  route: FlightRoute | null;
};

/** 노선을 물어볼 수 있는 편명 형식. 영문 대문자와 숫자 2~8자(ADS-B 편명 최대 8자) */
export const isCallsign = (value: string): boolean => /^[A-Z0-9]{2,8}$/.test(value);

/** `aircraft/{hex}` 토픽에 retained로 발행되는 따라가기 스냅샷 */
export type FollowSnapshot = {
  hex: string;
  /** 응답에 그 기체가 없으면(수신 범위 밖, 신호 끊김) null */
  aircraft: FollowedAircraft | null;
  source: SourceName;
  fetchedAt: number;
};
