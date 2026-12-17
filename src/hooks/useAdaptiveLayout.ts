import { useEffect, useState } from 'react';

export type LayoutMode = 'desktop' | 'split-cluster' | 'mobile-portrait';

export interface AdaptiveLayoutState {
  mode: LayoutMode;
  width: number;
  height: number;
  isLandscapePhone: boolean;
  isTabletOrFoldable: boolean;
}

export function useAdaptiveLayout(): AdaptiveLayoutState {
  const compute = (): AdaptiveLayoutState => {
    if (typeof window === 'undefined') {
      return {
        mode: 'desktop',
        width: 1280,
        height: 800,
        isLandscapePhone: false,
        isTabletOrFoldable: false,
      };
    }

    const w = window.innerWidth;
    const h = window.innerHeight;
    const isLandscape = w > h;
    const isLandscapePhone = isLandscape && h <= 540;
    const isTabletOrFoldable = w >= 768 && w < 1024 && !isLandscapePhone;

    let mode: LayoutMode = 'mobile-portrait';
    if (isLandscapePhone || isTabletOrFoldable) {
      mode = 'split-cluster';
    } else if (w >= 1024) {
      mode = 'desktop';
    } else {
      mode = 'mobile-portrait';
    }

    return {
      mode,
      width: w,
      height: h,
      isLandscapePhone,
      isTabletOrFoldable,
    };
  };

  const [state, setState] = useState<AdaptiveLayoutState>(compute);

  useEffect(() => {
    const onResize = () => setState(compute());
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
    };
  }, []);

  return state;
}
