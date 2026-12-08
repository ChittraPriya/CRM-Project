import React from 'react';

interface Hotspot {
  id: string;
  label: string;
  cx: number;
  cy: number;
  pct: number;
}

export function WorldHotspotsMap({ hotspots }: { hotspots: Hotspot[] }) {
  return (
    <div className="relative w-full h-36 rounded-xl bg-gradient-to-b from-[#FAF7FD] to-[#F3EFFA] dark:from-[#1A122E] dark:to-[#150E24] overflow-hidden border border-[var(--nexa-border)]">
      <svg viewBox="0 0 400 180" className="w-full h-full" role="img" aria-label="Audience global hotspots map">
        {/* Stylized continental silhouettes */}
        <g fill="#E2D9EE" className="dark:fill-[#2D2248]">
          {/* North America */}
          <path d="M38 35 L110 26 L132 45 L118 76 L92 84 L74 102 L58 84 L36 62 Z" />
          {/* South America */}
          <path d="M98 104 L126 106 L136 132 L116 164 L96 150 L92 122 Z" />
          {/* Europe */}
          <path d="M180 34 L222 28 L236 48 L216 66 L184 62 Z" />
          {/* Africa */}
          <path d="M182 72 L224 72 L240 98 L224 142 L198 140 L182 106 Z" />
          {/* Asia */}
          <path d="M234 32 L338 28 L354 64 L322 92 L274 96 L242 74 Z" />
          {/* Australia */}
          <path d="M312 118 L356 116 L364 146 L326 154 L308 138 Z" />
        </g>

        {/* Glowing Regional Hotspots */}
        <defs>
          <radialGradient id="nexaHotspotGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#EC4899" stopOpacity="0.85" />
            <stop offset="55%" stopColor="#8B5CF6" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#EC4899" stopOpacity="0" />
          </radialGradient>
        </defs>

        {hotspots.map((spot) => (
          <g key={spot.id}>
            <circle cx={spot.cx} cy={spot.cy} r={Math.max(12, spot.pct * 0.55)} fill="url(#nexaHotspotGlow)" />
            <circle cx={spot.cx} cy={spot.cy} r={3.5} fill="#EC4899" stroke="#FFFFFF" strokeWidth="1.5" />
          </g>
        ))}
      </svg>
    </div>
  );
}
