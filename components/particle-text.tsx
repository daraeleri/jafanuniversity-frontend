"use client";

import { useEffect, useRef, useCallback } from "react";

interface Particle {
  x: number;
  y: number;
  originX: number;
  originY: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
}

export default function ParticleText({ text }: { text: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const mouseRef = useRef({ x: -1000, y: -1000 });
  const animFrameRef = useRef<number>(0);

  const initParticles = useCallback((canvas: HTMLCanvasElement) => {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    // Draw text to offscreen canvas to sample pixel positions
    const offscreen = document.createElement("canvas");
    offscreen.width = canvas.width;
    offscreen.height = canvas.height;
    const offCtx = offscreen.getContext("2d")!;
    offCtx.scale(dpr, dpr);

    const fontSize = Math.min(rect.width * 0.08, 120);
    offCtx.font = `900 ${fontSize}px ui-sans-serif, system-ui, sans-serif`;
    offCtx.textAlign = "center";
    offCtx.textBaseline = "middle";
    offCtx.fillStyle = "#000";
    offCtx.fillText(text, rect.width / 2, rect.height / 2);

    // Sample particle positions from the text pixels
    const imageData = offCtx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;
    const gap = 5;
    const particles: Particle[] = [];

    for (let y = 0; y < canvas.height; y += gap) {
      for (let x = 0; x < canvas.width; x += gap) {
        const i = (y * canvas.width + x) * 4;
        const alpha = data[i + 3];
        if (alpha > 128) {
          const px = x / dpr;
          const py = y / dpr;
          particles.push({
            x: px,
            y: py,
            originX: px,
            originY: py,
            vx: 0,
            vy: 0,
            radius: 0.8,
            color: `rgba(160, 160, 170, ${0.3 * (alpha / 255)})`,
          });
        }
      }
    }

    particlesRef.current = particles;
  }, [text]);

  const animate = useCallback((canvas: HTMLCanvasElement) => {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const mx = mouseRef.current.x;
    const my = mouseRef.current.y;
    const scatterRadius = 80;
    const scatterForce = 10;
    const returnSpeed = 0.18;
    const friction = 0.82;

    ctx.clearRect(0, 0, rect.width, rect.height);

    for (const p of particlesRef.current) {
      const dx = p.x - mx;
      const dy = p.y - my;
      const dist = Math.sqrt(dx * dx + dy * dy);

      // Scatter particles away from mouse
      if (dist < scatterRadius && dist > 0) {
        const force = (1 - dist / scatterRadius) * scatterForce;
        p.vx += (dx / dist) * force;
        p.vy += (dy / dist) * force;
      }

      // Return to origin
      p.vx += (p.originX - p.x) * returnSpeed;
      p.vy += (p.originY - p.y) * returnSpeed;

      // Apply friction
      p.vx *= friction;
      p.vy *= friction;

      // Update position
      p.x += p.vx;
      p.y += p.vy;

      // Draw particle
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.fill();
    }

    animFrameRef.current = requestAnimationFrame(() => animate(canvas));
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    initParticles(canvas);

    const handleMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouseRef.current = {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      };
    };

    const handleMouseLeave = () => {
      mouseRef.current = { x: -1000, y: -1000 };
    };

    const handleResize = () => {
      initParticles(canvas);
    };

    canvas.addEventListener("mousemove", handleMouseMove);
    canvas.addEventListener("mouseleave", handleMouseLeave);
    window.addEventListener("resize", handleResize);

    animFrameRef.current = requestAnimationFrame(() => animate(canvas));

    return () => {
      canvas.removeEventListener("mousemove", handleMouseMove);
      canvas.removeEventListener("mouseleave", handleMouseLeave);
      window.removeEventListener("resize", handleResize);
      cancelAnimationFrame(animFrameRef.current);
    };
  }, [initParticles, animate]);

  return (
    <canvas
      ref={canvasRef}
      className="h-[120px] w-full md:h-[180px]"
      style={{ display: "block" }}
    />
  );
  
}
