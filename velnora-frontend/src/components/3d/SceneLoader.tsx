'use client';

import React from 'react';

export default function SceneLoader() {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none z-10">
      <div className="relative flex items-center justify-center">
        <div className="w-14 h-14 border-2 border-purple-500/20 border-t-purple-500 rounded-full animate-spin" />
        <div className="absolute w-8 h-8 border-2 border-cyan-500/20 border-b-cyan-400 rounded-full animate-[spin_1.5s_linear_infinite_reverse]" />
      </div>
      <span className="mt-3 text-[10px] uppercase font-bold tracking-[0.2em] text-purple-300/70 font-mono-data">
        Initializing 3D Canvas
      </span>
    </div>
  );
}
