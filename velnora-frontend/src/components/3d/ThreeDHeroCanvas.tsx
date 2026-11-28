'use client';

import { useEffect, useRef, useState } from 'react';

export default function ThreeDHeroCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isLight, setIsLight] = useState(false);

  useEffect(() => {
    const checkTheme = () => {
      const isL = document.body.classList.contains('light-theme') ||
                  document.documentElement.classList.contains('light-theme');
      setIsLight(isL);
    };
    checkTheme();

    const observer = new MutationObserver(checkTheme);
    observer.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    // Mouse interactive target and smoothed current coordinates
    let mouse = { x: width / 2, y: height / 2, targetX: width / 2, targetY: height / 2 };

    const handleMouseMove = (e: MouseEvent) => {
      mouse.targetX = e.clientX;
      mouse.targetY = e.clientY;
    };
    window.addEventListener('mousemove', handleMouseMove);

    // Generate 3D Sphere Particle Points (Fibonacci Lattice algorithm for uniform 3D distribution)
    const particleCount = width < 768 ? 220 : 420;
    interface Point3D {
      x: number;
      y: number;
      z: number;
      baseX: number;
      baseY: number;
      baseZ: number;
      radius: number;
      darkColor: string;
      lightColor: string;
      glow: number;
    }

    const points: Point3D[] = [];
    const sphereRadius = Math.min(width, height) * 0.28;
    const goldenRatio = (1 + Math.sqrt(5)) / 2;

    const darkColors = ['#c084fc', '#a855f7', '#38bdf8', '#818cf8', '#f472b6'];
    const lightColors = ['#6d28d9', '#4f46e5', '#0284c7', '#2563eb', '#c026d3'];

    for (let i = 0; i < particleCount; i++) {
      const theta = (2 * Math.PI * i) / goldenRatio;
      const phi = Math.acos(1 - (2 * (i + 0.5)) / particleCount);

      const x = sphereRadius * Math.sin(phi) * Math.cos(theta);
      const y = sphereRadius * Math.sin(phi) * Math.sin(theta);
      const z = sphereRadius * Math.cos(phi);

      points.push({
        x,
        y,
        z,
        baseX: x,
        baseY: y,
        baseZ: z,
        radius: Math.random() * 2.0 + 0.9,
        darkColor: darkColors[i % darkColors.length],
        lightColor: lightColors[i % lightColors.length],
        glow: Math.random() * 0.8 + 0.2,
      });
    }

    // Generate 3D Torus Ring Lattice Nodes
    interface RingNode {
      angle: number;
      tubeAngle: number;
      radius: number;
      tubeRadius: number;
      speed: number;
    }
    const ringNodes: RingNode[] = [];
    const ringCount = 120;
    const torusRadius = sphereRadius * 1.4;
    const tubeRadius = sphereRadius * 0.35;

    for (let i = 0; i < ringCount; i++) {
      ringNodes.push({
        angle: (i / ringCount) * Math.PI * 2,
        tubeAngle: Math.random() * Math.PI * 2,
        radius: torusRadius,
        tubeRadius: tubeRadius,
        speed: (Math.random() * 0.005 + 0.002) * (i % 2 === 0 ? 1 : -1),
      });
    }

    // Rotational angles
    let angleX = 0;
    let angleY = 0;
    let targetAngleX = 0;
    let targetAngleY = 0;

    // Render loop with 3D matrix rotation and perspective projection
    const render = () => {
      ctx.clearRect(0, 0, width, height);

      // Lerp mouse coordinates
      mouse.x += (mouse.targetX - mouse.x) * 0.05;
      mouse.y += (mouse.targetY - mouse.y) * 0.05;

      // Mouse influence on rotation angles
      targetAngleY = ((mouse.x - width / 2) / width) * 1.2;
      targetAngleX = ((mouse.y - height / 2) / height) * 1.2;

      angleX += (targetAngleX - angleX) * 0.04;
      angleY += (targetAngleY - angleY) * 0.04;

      // Auto rotation velocity
      const autoRotY = 0.003;
      const cosX = Math.cos(angleX);
      const sinX = Math.sin(angleX);
      const cosY = Math.cos(angleY + autoRotY);
      const sinY = Math.sin(angleY + autoRotY);

      angleY += autoRotY;

      const centerX = width / 2;
      const centerY = height / 2;
      const fov = 480; // Perspective distance

      // Project and render 3D Points
      const projectedPoints: { x: number; y: number; z: number; radius: number; color: string; alpha: number }[] = [];

      for (let i = 0; i < points.length; i++) {
        const p = points[i];

        // 3D Y-rotation
        let x1 = p.baseX * cosY - p.baseZ * sinY;
        let z1 = p.baseZ * cosY + p.baseX * sinY;

        // 3D X-rotation
        let y1 = p.baseY * cosX - z1 * sinX;
        let z2 = z1 * cosX + p.baseY * sinX;

        // Interactive displacement near cursor
        const projX = centerX + (x1 * fov) / (z2 + fov + sphereRadius);
        const projY = centerY + (y1 * fov) / (z2 + fov + sphereRadius);

        const dx = mouse.x - projX;
        const dy = mouse.y - projY;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < 140) {
          const force = (140 - dist) / 140;
          x1 -= (dx / dist) * force * 25;
          y1 -= (dy / dist) * force * 25;
        }

        // Perspective scale factor
        const scale = fov / (z2 + fov + sphereRadius * 1.2);
        const screenX = centerX + x1 * scale;
        const screenY = centerY + y1 * scale;
        const alpha = Math.max(0.2, Math.min(1, (z2 + sphereRadius) / (sphereRadius * 2)));

        projectedPoints.push({
          x: screenX,
          y: screenY,
          z: z2,
          radius: Math.max(0.5, p.radius * scale),
          color: isLight ? p.lightColor : p.darkColor,
          alpha,
        });
      }

      // Sort by Z index for realistic rendering depth (Painter's algorithm)
      projectedPoints.sort((a, b) => a.z - b.z);

      // Render 3D Constellation Web Lines between nearby points
      ctx.lineWidth = isLight ? 0.9 : 0.6;
      for (let i = 0; i < projectedPoints.length; i++) {
        const p1 = projectedPoints[i];
        if (p1.z < -sphereRadius * 0.6) continue;

        for (let j = i + 1; j < projectedPoints.length; j++) {
          const p2 = projectedPoints[j];
          const dx = p1.x - p2.x;
          const dy = p1.y - p2.y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < 65) {
            const lineAlpha = (1 - dist / 65) * (isLight ? 0.35 : 0.25) * p1.alpha * p2.alpha;
            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.strokeStyle = isLight
              ? `rgba(99, 102, 241, ${lineAlpha})`
              : `rgba(168, 85, 247, ${lineAlpha})`;
            ctx.stroke();
          }
        }
      }

      // Render 3D Particles
      for (let i = 0; i < projectedPoints.length; i++) {
        const p = projectedPoints[i];

        // Volumetric Glow gradient for foreground points
        if (p.z > 0) {
          const glowRad = p.radius * (isLight ? 3.5 : 4);
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, glowRad);
          g.addColorStop(0, p.color);
          g.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(p.x, p.y, glowRad, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.alpha;
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      // Draw 3D Torus Orbital Ring Lattice Nodes
      for (let i = 0; i < ringNodes.length; i++) {
        const r = ringNodes[i];
        r.angle += r.speed;

        // Torus parametric equation
        const tx = (r.radius + r.tubeRadius * Math.cos(r.tubeAngle)) * Math.cos(r.angle);
        const ty = (r.radius + r.tubeRadius * Math.cos(r.tubeAngle)) * Math.sin(r.angle);
        const tz = r.tubeRadius * Math.sin(r.tubeAngle);

        // 3D rotations
        let x1 = tx * cosY - tz * sinY;
        let z1 = tz * cosY + tx * sinY;
        let y1 = ty * cosX - z1 * sinX;
        let z2 = z1 * cosX + ty * sinX;

        const scale = fov / (z2 + fov + torusRadius);
        const sx = centerX + x1 * scale;
        const sy = centerY + y1 * scale;
        const alpha = Math.max(0.15, Math.min(0.75, (z2 + torusRadius) / (torusRadius * 2)));

        if (z2 > -torusRadius * 0.4) {
          ctx.beginPath();
          ctx.arc(sx, sy, 1.4 * scale, 0, Math.PI * 2);
          ctx.fillStyle = isLight
            ? i % 2 === 0 ? 'rgba(2, 132, 199, 0.8)' : 'rgba(192, 38, 211, 0.8)'
            : i % 2 === 0 ? 'rgba(56, 189, 248, 0.7)' : 'rgba(236, 72, 153, 0.7)';
          ctx.globalAlpha = alpha;
          ctx.fill();
          ctx.globalAlpha = 1;
        }
      }

      animId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, [isLight]);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 z-0 pointer-events-none opacity-90 transition-opacity duration-1000"
    />
  );
}
