/**
 * 탭이 이 시간 넘게 숨겨져 있으면 격자 구독을 잠시 풂 (2026-12-01 사용자 결정: 3분).
 * 서버는 구독자가 있는 격자만 외부 API로 조회하므로, 열어만 두고 안 보는 탭이 호출 한도를 쓰지 않게 함.
 * 브라우저는 숨긴 탭의 타이머를 늦추기도 해서(크롬은 5분 넘게 숨기면 1분 단위로 묶음) 실제로는 조금 늦게 풀릴 수 있음
 */
export const HIDDEN_PAUSE_MS = 3 * 60_000;

/**
 * 숨김 상태가 바뀔 때마다 `update()`를 부르면, 숨긴 지 `delayMs`가 지났을 때 `onChange(true)`,
 * 다시 보이면 바로 `onChange(false)`를 부름. 상태가 실제로 바뀔 때만 부름.
 *
 * 숨김 여부(`isHidden`)만 밖에서 받음: 테스트는 Node에서 돌아 `document`가 없어서.
 * 타이머는 전역 `setTimeout`을 그대로 부름. 테스트는 `vi.useFakeTimers()`로 전역을 바꿔 끼워서 확인하고,
 * 부를 때마다 전역을 찾으므로 가짜 타이머가 그대로 먹힘.
 * (예전에는 타이머도 `timers` 객체로 받았는데, 쓰는 테스트가 없었고 `timers.setTimeout(...)`처럼 객체에서
 * 꺼내 부르면 브라우저가 "Illegal invocation" 오류를 내서 지움, 2026-12-01)
 */
export const createHiddenPause = ({
  isHidden,
  onChange,
  delayMs = HIDDEN_PAUSE_MS,
}: {
  isHidden: () => boolean;
  onChange: (paused: boolean) => void;
  delayMs?: number;
}) => {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let paused = false;

  const clearTimer = () => {
    if (timer !== null) clearTimeout(timer);
    timer = null;
  };
  const setPaused = (next: boolean) => {
    if (next === paused) return;
    paused = next;
    onChange(next);
  };

  return {
    update() {
      if (!isHidden()) {
        clearTimer();
        setPaused(false);
        return;
      }
      // 이미 기다리는 중이거나 멈춘 상태면 타이머를 새로 걸지 않음 (숨김 이벤트가 여러 번 와도 3분은 처음 숨긴 때부터)
      if (timer !== null || paused) return;
      timer = setTimeout(() => {
        timer = null;
        setPaused(true);
      }, delayMs);
    },
    dispose: clearTimer,
  };
};
