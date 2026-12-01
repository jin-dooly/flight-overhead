import type { LatLon } from '../../lib/geo/distance';
import { airportLabel, fitRoute } from '../../lib/route';
import { useRoute } from '../../hooks/useRoute';
import './route.css';

type Props = {
  callsign: string | undefined;
  /** 지금 예상 위치. 진행 막대와 노선이 맞는지 검사에 씀 */
  position: (LatLon & { altFt?: number; trackDeg?: number }) | null;
  /** light: 지도·따라가기 카드, sky: 하늘 모드의 어두운 카드 */
  tone?: 'light' | 'sky';
};

/**
 * 카드의 "예상 노선" 줄 (2026-12-01 사용자 결정, 목업 A~D).
 * A 노선 있음: 출발 → 도착과 진행 막대 / B 불러오는 중 / C 정보 없음 /
 * D 위치와 안 맞음: 점선과 "확인 안 됨". 숨기면 C와 구분되지 않아서 보여 주되 확정처럼 보이지 않게 함
 */
export const RouteRow = ({ callsign, position, tone = 'light' }: Props) => {
  const state = useRoute(callsign);
  const className = `route-row${tone === 'sky' ? ' is-sky' : ''}`;

  if (state.status === 'none' || state.status === 'error') {
    return (
      <div className={`${className} is-compact`}>
        <div className="route-head">
          <span>예상 노선</span>
          <span>{state.status === 'none' ? '정보가 없어요' : '불러오지 못했어요'}</span>
        </div>
      </div>
    );
  }

  if (state.status === 'loading') {
    return (
      <div className={className} aria-busy="true">
        <div className="route-head">
          <span>예상 노선</span>
        </div>
        <div className="route-ends">
          <span className="route-skeleton" />
          <span className="route-track" />
          <span className="route-skeleton" />
        </div>
      </div>
    );
  }

  const { route } = state;
  const from = airportLabel(route.origin);
  const to = airportLabel(route.destination);
  const fit = position ? fitRoute(route, position) : null;
  const plausible = fit?.plausible ?? true;
  const percent = Math.round((fit?.progress ?? 0) * 100);

  return (
    <div
      className={`${className}${plausible ? '' : ' is-unsure'}`}
      aria-label={`예상 노선 ${from.city}(${from.code}) 출발, ${to.city}(${to.code}) 도착${
        plausible ? (fit ? `, ${percent}% 왔어요` : '') : ', 지금 위치와 맞지 않아 확인되지 않았어요'
      }`}
    >
      <div className="route-head">
        <span>예상 노선</span>
        <span className="route-badge">{plausible ? '편명 기준' : '확인 안 됨'}</span>
      </div>
      <div className="route-ends" aria-hidden="true">
        <span className="route-end">
          <span className="route-code">{from.code}</span>
          <span className="route-city">{from.city}</span>
        </span>
        <span className="route-track">
          {plausible && fit && (
            <>
              <span className="route-fill" style={{ width: `${percent}%` }} />
              <span className="route-plane" style={{ left: `${percent}%` }}>
                <PlaneIcon />
              </span>
            </>
          )}
        </span>
        <span className="route-end is-to">
          <span className="route-code">{to.code}</span>
          <span className="route-city">{to.city}</span>
        </span>
      </div>
    </div>
  );
};

/** 오른쪽(도착지 쪽)을 향한 비행기 */
const PlaneIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" style={{ transform: 'rotate(90deg)' }}>
    <path
      d="M12 2c.8 0 1.3.7 1.3 1.6V9l7.7 4.6v2l-7.7-2.3v4.9l2.2 1.7V21L12 20.2 8.5 21v-1.1l2.2-1.7v-4.9L3 15.6v-2L10.7 9V3.6C10.7 2.7 11.2 2 12 2z"
      fill="currentColor"
    />
  </svg>
);
