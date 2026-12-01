import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { isCallsign, parseFollowTopic, type RouteResponse, type SourceStatus } from '@flight/shared';
import express from 'express';
import { attachMqttWebSocket, createBroker } from './broker';
import type { Config } from './config';
import {
  connectFollowPollerToBroker,
  connectPollerToBroker,
  type FollowPoller,
} from './realtime';
import {
  createDefaultFetcher,
  createDefaultFollowFetcher,
  type FollowFetcher,
  type SnapshotFetcher,
} from './sources';
import { createMissingAirports } from './missingAirports';
import { createRouteCache, RouteBusyError } from './routes';
import { createAdsbdbRouteSource, type RouteFetcher } from './sources/adsbdb';
import { createRegionalFetcher } from './sources/regional';
import { RequestSpacer, spaced } from './topicPoller';

export type HealthResponse = {
  status: 'ok';
  activeGrids: number;
  activeFollows: number;
  source: SourceStatus;
};

export type StartOptions = {
  /** 테스트에서 외부 API 대신 가짜 조회 함수를 넣기 위한 주입점 */
  fetchSnapshot?: SnapshotFetcher;
  fetchFollow?: FollowFetcher;
  fetchRoute?: RouteFetcher;
  host?: string;
  log?: (message: string) => void;
};

export type RunningServer = {
  server: Server;
  port: number;
  close: () => Promise<void>;
};

export const startServer = async (
  config: Config,
  { fetchSnapshot, fetchFollow, fetchRoute, host, log }: StartOptions = {}
): Promise<RunningServer> => {
  // 따라가기 폴러는 브로커를 만든 뒤에 생기므로, 구독 검사에서는 나중에 채워지는 변수를 봄
  let followPoller: FollowPoller | null = null;
  const broker = await createBroker({
    // 서버 전체 따라가기 수가 상한이면 "새 기체" 따라가기만 거절. 이미 누가 따라가는 기체는 추가 비용이 없어서 허용
    allowSubscribe: (topic) =>
      parseFollowTopic(topic) === null ||
      followPoller === null ||
      followPoller.isActive(topic) ||
      followPoller.activeCount < config.maxFollows,
  });
  const sourceOptions = {
    userAgent: config.userAgent,
    timeoutMs: config.requestTimeoutMs,
    adsbLolApiKey: config.adsbLolApiKey,
  };
  // 외부 API 요청 사이 간격 예약표 하나를 격자와 따라가기가 같이 씀.
  // 간격 1.1초: 예비 adsb.fi의 "1초에 1번" 제한을 넘지 않게. 메인 adsb.lol의 호출 제한에도 여유를 줌.
  // 실제로 외부에 나가는 요청(지역 조회, 한반도 밖 격자 조회, 따라가기 조회)만 줄을 세우고,
  // 지역 결과를 다시 쓰기만 하는 격자 폴링은 줄을 서지 않음(폴러에는 spacer: null)
  const spacer = new RequestSpacer(config.minRequestGapMs);
  const areaFetcher = spaced(spacer, fetchSnapshot ?? createDefaultFetcher(sourceOptions));
  const poller = connectPollerToBroker(broker, {
    // 지역(한반도) 안 격자는 지역 통째 조회 결과를 나눠 씀. 결과는 격자 폴링 간격보다 조금 짧게 재사용
    fetchSnapshot: createRegionalFetcher({
      region: config.region,
      fetchArea: areaFetcher,
      ttlMs: Math.max(1000, config.pollIntervalMs - 500),
    }),
    intervalMs: config.pollIntervalMs,
    maxIntervalMs: config.maxPollIntervalMs,
    radiusNm: config.radiusNm,
    spacer: null,
    log,
  });
  followPoller = connectFollowPollerToBroker(broker, {
    fetchFollow: spaced(spacer, fetchFollow ?? createDefaultFollowFetcher(sourceOptions)),
    intervalMs: config.followIntervalMs,
    maxIntervalMs: config.maxPollIntervalMs,
    spacer: null,
    log,
  });
  const follows = followPoller;

  const app = express();
  app.disable('x-powered-by');
  app.get('/health', (_req, res) => {
    const body: HealthResponse = {
      status: 'ok',
      activeGrids: poller.activeGrids,
      activeFollows: follows.activeCount,
      source: poller.status,
    };
    res.json(body);
  });

  // 예상 노선(출발지·도착지). 한 번 묻고 끝나는 조회라 MQTT 토픽 대신 HTTP로 받음.
  // adsbdb는 1.1초 간격 예약표(adsb.lol, adsb.fi 제한용)와 상관없는 다른 서비스라 줄을 세우지 않음
  const missingAirports = createMissingAirports({ log });
  const routes = createRouteCache({
    onFetched: (route) => missingAirports.record(route),
    fetchRoute:
      fetchRoute ??
      createAdsbdbRouteSource({ userAgent: config.userAgent, timeoutMs: config.requestTimeoutMs }),
  });
  app.get('/route/:callsign', async (req, res) => {
    // 웹은 다른 도메인(Vercel)에서 부름. 공개 데이터라 출처를 가리지 않음
    res.set('Access-Control-Allow-Origin', '*');
    const callsign = req.params.callsign.trim().toUpperCase();
    if (!isCallsign(callsign)) {
      res.status(400).json({ error: 'invalid callsign' });
      return;
    }
    try {
      const body: RouteResponse = { route: await routes.get(callsign) };
      // 브라우저도 10분 동안 다시 쓰게 해서 카드를 여닫을 때마다 서버에 오지 않게 함
      res.set('Cache-Control', 'public, max-age=600');
      res.json(body);
    } catch (err) {
      if (err instanceof RouteBusyError) {
        res.status(503).json({ error: 'busy' });
        return;
      }
      log?.(`노선 조회 실패 ${callsign}: ${err instanceof Error ? err.message : String(err)}`);
      res.status(502).json({ error: 'upstream' });
    }
  });

  // 한글 공항 표에 없어서 영어로 보인 공항 (주 1회 확인해 표에 추가). 공개 정보라 따로 막지 않음
  app.get('/stats/missing-airports', (_req, res) => {
    res.json(missingAirports.report());
  });

  const server = createServer(app);
  const ws = attachMqttWebSocket(server, broker);

  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(config.port, host, () => {
      server.off('error', reject);
      resolve();
    });
  });

  const close = async () => {
    poller.stopAll();
    follows.stopAll();
    await ws.close();
    await new Promise<void>((r) => broker.close(() => r()));
    await new Promise<void>((r) => server.close(() => r()));
  };

  return { server, port: (server.address() as AddressInfo).port, close };
};
