import { useEffect } from 'react';
import { createHiddenPause } from '../lib/hiddenPause';
import { useFlightsStore } from '../store/flights';

/** 탭 숨김 상태를 지켜보다가 3분 넘게 숨겨지면 `paused`를 켜고, 다시 보이면 끔 (lib/hiddenPause.ts) */
export const useHiddenPause = () => {
  useEffect(() => {
    const pause = createHiddenPause({
      isHidden: () => document.visibilityState === 'hidden',
      onChange: (paused) => useFlightsStore.setState({ paused }),
    });
    const onVisibility = () => pause.update();
    document.addEventListener('visibilitychange', onVisibility);
    pause.update(); // 숨긴 채로 열린 탭(예: 새 탭을 뒤에서 열기)도 처리
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      pause.dispose();
    };
  }, []);
};
