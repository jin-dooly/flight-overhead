import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createHiddenPause, HIDDEN_PAUSE_MS } from '../src/lib/hiddenPause';

describe('createHiddenPause', () => {
  let hidden = false;
  let changes: boolean[] = [];
  const make = () =>
    createHiddenPause({
      isHidden: () => hidden,
      onChange: (paused) => changes.push(paused),
    });

  beforeEach(() => {
    vi.useFakeTimers();
    hidden = false;
    changes = [];
  });
  afterEach(() => vi.useRealTimers());

  it('기본 대기 시간은 3분이다', () => {
    expect(HIDDEN_PAUSE_MS).toBe(180_000);
  });

  it('숨긴 지 3분이 지나야 멈추고, 다시 보이면 바로 풀린다', () => {
    const pause = make();
    hidden = true;
    pause.update();

    vi.advanceTimersByTime(HIDDEN_PAUSE_MS - 1);
    expect(changes).toEqual([]);
    vi.advanceTimersByTime(1);
    expect(changes).toEqual([true]);

    hidden = false;
    pause.update();
    expect(changes).toEqual([true, false]);
  });

  it('3분이 되기 전에 다시 보이면 멈추지 않는다', () => {
    const pause = make();
    hidden = true;
    pause.update();
    vi.advanceTimersByTime(60_000);

    hidden = false;
    pause.update();
    vi.advanceTimersByTime(HIDDEN_PAUSE_MS);
    expect(changes).toEqual([]);
  });

  it('숨김 이벤트가 여러 번 와도 처음 숨긴 때부터 3분을 센다', () => {
    const pause = make();
    hidden = true;
    pause.update();
    vi.advanceTimersByTime(120_000);
    pause.update(); // 같은 숨김 상태로 다시 불림
    vi.advanceTimersByTime(60_000);
    expect(changes).toEqual([true]);
  });

  it('다시 숨기면 새로 3분을 센다', () => {
    const pause = make();
    hidden = true;
    pause.update();
    vi.advanceTimersByTime(HIDDEN_PAUSE_MS);
    hidden = false;
    pause.update();

    hidden = true;
    pause.update();
    vi.advanceTimersByTime(HIDDEN_PAUSE_MS - 1);
    expect(changes).toEqual([true, false]);
    vi.advanceTimersByTime(1);
    expect(changes).toEqual([true, false, true]);
  });

  it('dispose하면 기다리던 멈춤이 일어나지 않는다', () => {
    const pause = make();
    hidden = true;
    pause.update();
    pause.dispose();
    vi.advanceTimersByTime(HIDDEN_PAUSE_MS);
    expect(changes).toEqual([]);
  });
});
