"use client";

import { useCallback, useEffect, useRef } from "react";

interface Particle {
  x: number;
  y: number;
  originX: number;
  originY: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
}

interface ParticleTextProps {
  text: string;
}

export default function ParticleText({ text }: ParticleTextProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const mouseRef = useRef({ x: -1000, y: -1000 });
  const animationRef = useRef<number | null>(null);

  const initParticles = useCallback(
    (canvas: HTMLCanvasElement) => {
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const rect = canvas.getBoundingClientRect();

      const width = Math.max(1, Math.floor(rect.width));
      const height = Math.max(1, Math.floor(rect.height));

      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      // Set actual canvas resolution
      canvas.width = width * dpr;
      canvas.height = height * dpr;

      // Set CSS size
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      // Reset transform before applying DPR
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      /*
       * Offscreen canvas works in CSS pixels.
       * This makes particle sampling predictable across
       * normal and high-DPI displays.
       */
      const offscreen = document.createElement("canvas");
      offscreen.width = width;
      offscreen.height = height;

      const offCtx = offscreen.getContext("2d");
      if (!offCtx) return;

      offCtx.clearRect(0, 0, width, height);

      // Responsive font size
      const fontSize = Math.min(width * 0.08, 120);

      offCtx.font = `900 ${fontSize}px ui-sans-serif, system-ui, sans-serif`;
      offCtx.textAlign = "center";
      offCtx.textBaseline = "middle";
      offCtx.fillStyle = "#000";

      offCtx.fillText(text, width / 2, height / 2);

      const imageData = offCtx.getImageData(0, 0, width, height);
      const data = imageData.data;

      const particles: Particle[] = [];

      /*
       * Lower = more particles.
       * Higher = better performance.
       */
      const gap = width < 640 ? 4 : 5;

      for (let y = 0; y < height; y += gap) {
        for (let x = 0; x < width; x += gap) {
          const index = (y * width + x) * 4;
          const alpha = data[index + 3];

          if (alpha > 100) {
            particles.push({
              x,
              y,
              originX: x,
              originY: y,
              vx: 0,
              vy: 0,
              radius: width < 640 ? 0.7 : 0.9,
              alpha: 0.25 + (alpha / 255) * 0.45,
            });
          }
        }
      }

      particlesRef.current = particles;
    },
    [text]
  );

  const animate = useCallback((canvas: HTMLCanvasElement) => {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();

    const mouseX = mouseRef.current.x;
    const mouseY = mouseRef.current.y;

    const scatterRadius = 90;
    const scatterForce = 7;
    const returnSpeed = 0.12;
    const friction = 0.86;

    ctx.clearRect(0, 0, rect.width, rect.height);

    for (const particle of particlesRef.current) {
      const dx = particle.x - mouseX;
      const dy = particle.y - mouseY;

      const distance = Math.sqrt(dx * dx + dy * dy);

      // Mouse interaction
      if (distance < scatterRadius && distance > 0.001) {
        const strength =
          (1 - distance / scatterRadius) * scatterForce;

        particle.vx += (dx / distance) * strength;
        particle.vy += (dy / distance) * strength;
      }

      // Spring back to original text position
      particle.vx +=
        (particle.originX - particle.x) * returnSpeed;

      particle.vy +=
        (particle.originY - particle.y) * returnSpeed;

      // Friction
      particle.vx *= friction;
      particle.vy *= friction;

      // Move
      particle.x += particle.vx;
      particle.y += particle.vy;

      // Draw
      ctx.beginPath();
      ctx.arc(
        particle.x,
        particle.y,
        particle.radius,
        0,
        Math.PI * 2
      );

      ctx.fillStyle = `rgba(160, 160, 170, ${particle.alpha})`;
      ctx.fill();
    }

    animationRef.current = requestAnimationFrame(() =>
      animate(canvas)
    );
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;

    if (!canvas) return;

    initParticles(canvas);

    const handleMouseMove = (event: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();

      mouseRef.current = {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
      };
    };

    const handleMouseLeave = () => {
      mouseRef.current = {
        x: -1000,
        y: -1000,
      };
    };

    const handleResize = () => {
      initParticles(canvas);
    };

    canvas.addEventListener("mousemove", handleMouseMove);
    canvas.addEventListener("mouseleave", handleMouseLeave);
    window.addEventListener("resize", handleResize);

    animationRef.current = requestAnimationFrame(() =>
      animate(canvas)
    );

    return () => {
      canvas.removeEventListener("mousemove", handleMouseMove);
      canvas.removeEventListener("mouseleave", handleMouseLeave);
      window.removeEventListener("resize", handleResize);

      if (animationRef.current !== null) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [initParticles, animate]);

  return (
    <canvas
      ref={canvasRef}
      className="block h-[120px] w-full md:h-[180px]"
      aria-hidden="true"
    />
  );
}