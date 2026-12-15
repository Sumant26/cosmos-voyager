import { useEffect, useRef } from 'react';
import { fetchLiveIssPosition, fetchSpaceWeatherTelemetry } from '../core/liveTelemetry';
import { parseVoyagerUrlParams } from '../core/urlState';
import { SpaceEngine } from '../engine/SpaceEngine';
import { useVoyagerStore } from '../state/useVoyagerStore';

export function SpaceCanvas() {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const urlParams = parseVoyagerUrlParams(window.location.search);
    useVoyagerStore.getState().applyUrlParams(urlParams);

    const engine = new SpaceEngine(container);
    engine.start();

    void fetchLiveIssPosition().then((iss) => {
      useVoyagerStore.getState().setLiveIss(iss);
    });
    void fetchSpaceWeatherTelemetry().then((weather) => {
      useVoyagerStore.getState().setSpaceWeather(weather);
    });

    return () => {
      engine.dispose();
    };
  }, []);

  return <div ref={containerRef} className="canvas-layer" data-testid="space-canvas" />;
}
