import React, { useRef, useState } from 'react';
import type { VariantId } from '../utils/toolsCatalog';

interface ToolCard3DProps {
  variant: VariantId;
  className?: string;
  children: React.ReactNode;
}

export const ToolCard3D: React.FC<ToolCard3DProps> = ({ variant, className = '', children }) => {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });
  const isDark = variant === 'midnight';

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const px = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const py = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    const ry = (px - 0.5) * 26; // ±13 deg spatial parallax
    const rx = (0.5 - py) * 22; // ±11 deg spatial pitch

    setTilt({
      rx,
      ry,
      gx: px * 100,
      gy: py * 100,
      active: true,
    });
  };

  const handlePointerLeave = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });
  };

  return (
    <div
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`relative rounded-2xl overflow-hidden bh-card-3d transition-transform duration-200 ease-out will-change-transform ${className}`}
      style={{
        transformStyle: 'preserve-3d',
        transform: tilt.active
          ? `perspective(960px) rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg) translate3d(0, -6px, 14px) scale3d(1.015, 1.015, 1.015)`
          : 'perspective(960px) rotateX(0deg) rotateY(0deg) translate3d(0, 0, 0) scale3d(1, 1, 1)',
        boxShadow: tilt.active
          ? isDark
            ? '0 26px 52px -18px rgba(249, 115, 22, 0.36), 0 14px 28px -12px rgba(0, 0, 0, 0.88), 0 0 0 1px rgba(249, 115, 22, 0.35)'
            : '0 24px 44px -18px rgba(234, 88, 12, 0.24), 0 12px 24px -12px rgba(28, 25, 23, 0.2), 0 0 0 1px rgba(234, 88, 12, 0.22)'
          : undefined,
      }}
    >
      {/* Holographic prism sweep overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-2xl transition-opacity duration-200 z-10 mix-blend-screen"
        style={{
          opacity: tilt.active ? 1 : 0,
          background: isDark
            ? `radial-gradient(280px circle at ${tilt.gx}% ${tilt.gy}%, rgba(249, 115, 22, 0.24), rgba(245, 158, 11, 0.08) 45%, transparent 74%)`
            : `radial-gradient(280px circle at ${tilt.gx}% ${tilt.gy}%, rgba(234, 88, 12, 0.14), rgba(245, 158, 11, 0.06) 45%, transparent 74%)`,
        }}
      />

      {/* Specular rim highlight along directional edge */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-2xl transition-opacity duration-200 z-10"
        style={{
          opacity: tilt.active ? 0.85 : 0,
          boxShadow: isDark
            ? `inset ${(tilt.ry * -0.4).toFixed(1)}px ${(tilt.rx * 0.4).toFixed(1)}px 18px rgba(251, 146, 60, 0.22)`
            : `inset ${(tilt.ry * -0.4).toFixed(1)}px ${(tilt.rx * 0.4).toFixed(1)}px 16px rgba(234, 88, 12, 0.14)`,
        }}
      />

      <div className="h-full rounded-2xl overflow-hidden" style={{ transform: tilt.active ? 'translateZ(6px)' : 'translateZ(0px)', transition: 'transform 200ms ease-out' }}>
        {children}
      </div>
    </div>
  );
};
