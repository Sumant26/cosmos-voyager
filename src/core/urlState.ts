export interface VoyagerUrlParams {
  readonly targetId?: string;
  readonly cameraMode?: 'cockpit' | 'chase' | 'cinema';
  readonly tourId?: string;
}

/**
 * Parse `?target=...&cam=...&tour=...` deep-link parameters safely.
 */
export function parseVoyagerUrlParams(search: string): VoyagerUrlParams {
  const params = new URLSearchParams(search);
  const target = params.get('target')?.trim();
  const cam = params.get('cam')?.trim();
  const tour = params.get('tour')?.trim();

  const validCam = cam === 'cockpit' || cam === 'chase' || cam === 'cinema' ? cam : undefined;
  return {
    ...(target ? { targetId: target } : {}),
    ...(validCam ? { cameraMode: validCam } : {}),
    ...(tour ? { tourId: tour } : {}),
  };
}

/**
 * Build a shareable Cosmos Voyager URL pointing straight to the current destination & camera view.
 */
export function buildVoyagerShareUrl(
  originAndPath: string,
  state: {
    readonly targetId: string;
    readonly cameraMode: 'cockpit' | 'chase' | 'cinema';
    readonly tourId?: string | null;
  },
): string {
  const params = new URLSearchParams();
  params.set('target', state.targetId);
  params.set('cam', state.cameraMode);
  if (state.tourId) {
    params.set('tour', state.tourId);
  }
  const base = originAndPath.split('?')[0] ?? originAndPath;
  return `${base}?${params.toString()}`;
}
