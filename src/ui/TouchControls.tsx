import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Zap } from 'lucide-react';
import { useVoyagerStore } from '../state/useVoyagerStore';

export function TouchControls() {
  const touchControlsVisible = useVoyagerStore((s) => s.touchControlsVisible);
  const setVirtualInput = useVoyagerStore((s) => s.setVirtualInput);

  if (!touchControlsVisible) return null;

  return (
    <div
      className="hud-panel"
      style={{
        position: 'absolute',
        left: 18,
        bottom: 68,
        padding: 10,
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 38px)',
        gap: 6,
        zIndex: 20,
      }}
      aria-label="Touch Flight Controls"
    >
      <div />
      <button
        type="button"
        className="hud-btn"
        aria-label="Touch Forward"
        onPointerDown={() => {
          setVirtualInput({ forward: 1 });
        }}
        onPointerUp={() => {
          setVirtualInput({ forward: 0 });
        }}
        onPointerLeave={() => {
          setVirtualInput({ forward: 0 });
        }}
      >
        <ArrowUp size={14} />
      </button>
      <button
        type="button"
        className="hud-btn"
        aria-label="Touch Boost"
        onPointerDown={() => {
          setVirtualInput({ boost: true, forward: 1 });
        }}
        onPointerUp={() => {
          setVirtualInput({ boost: false, forward: 0 });
        }}
        onPointerLeave={() => {
          setVirtualInput({ boost: false, forward: 0 });
        }}
      >
        <Zap size={13} />
      </button>

      <button
        type="button"
        className="hud-btn"
        aria-label="Touch Turn Left"
        onPointerDown={() => {
          setVirtualInput({ yaw: 1 });
        }}
        onPointerUp={() => {
          setVirtualInput({ yaw: 0 });
        }}
        onPointerLeave={() => {
          setVirtualInput({ yaw: 0 });
        }}
      >
        <ArrowLeft size={14} />
      </button>
      <button
        type="button"
        className="hud-btn"
        aria-label="Touch Reverse"
        onPointerDown={() => {
          setVirtualInput({ forward: -1 });
        }}
        onPointerUp={() => {
          setVirtualInput({ forward: 0 });
        }}
        onPointerLeave={() => {
          setVirtualInput({ forward: 0 });
        }}
      >
        <ArrowDown size={14} />
      </button>
      <button
        type="button"
        className="hud-btn"
        aria-label="Touch Turn Right"
        onPointerDown={() => {
          setVirtualInput({ yaw: -1 });
        }}
        onPointerUp={() => {
          setVirtualInput({ yaw: 0 });
        }}
        onPointerLeave={() => {
          setVirtualInput({ yaw: 0 });
        }}
      >
        <ArrowRight size={14} />
      </button>
    </div>
  );
}
