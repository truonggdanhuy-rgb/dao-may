import React, { useRef, useState } from 'react';

interface TouchJoystickProps {
  moveInputRef: React.MutableRefObject<{ x: number; y: number }>;
  visible: boolean;
}

export const TouchJoystick: React.FC<TouchJoystickProps> = ({
  moveInputRef,
  visible,
}) => {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const activePointerId = useRef<number | null>(null);

  const maxRadius = 22;

  const updateFromClient = (clientX: number, clientY: number) => {
    const base = baseRef.current;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    setKnobOffset({ x: dx, y: dy });
    moveInputRef.current.x = dx / maxRadius;
    moveInputRef.current.y = dy / maxRadius;
  };

  const resetStick = () => {
    activePointerId.current = null;
    setKnobOffset({ x: 0, y: 0 });
    moveInputRef.current.x = 0;
    moveInputRef.current.y = 0;
  };

  if (!visible) return null;

  return (
    <div
      ref={baseRef}
      role="slider"
      aria-label="Cần điều khiển di chuyển nhân vật"
      aria-valuetext={`${Math.round(knobOffset.x)}, ${Math.round(knobOffset.y)}`}
      onPointerDown={(e) => {
        e.stopPropagation();
        activePointerId.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        updateFromClient(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (activePointerId.current !== e.pointerId) return;
        updateFromClient(e.clientX, e.clientY);
      }}
      onPointerUp={(e) => {
        if (activePointerId.current !== e.pointerId) return;
        resetStick();
      }}
      onPointerCancel={() => resetStick()}
      className="relative flex h-16 w-16 touch-none items-center justify-center rounded-full border-2 border-[#D9CCB8] bg-[#FFFDF7]/85 shadow-sm"
    >
      <div
        className="h-7 w-7 rounded-full border border-[#C66634] bg-[#E07A42] shadow-sm transition-transform duration-75"
        style={{
          transform: `translate3d(${knobOffset.x}px, ${knobOffset.y}px, 0)`,
        }}
      />
    </div>
  );
};
