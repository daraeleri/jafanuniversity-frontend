"use client";

import { useCallback, useEffect, useRef } from "react";

interface Particle {
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  originX: number;
  originY: number;
  vx: number;
  vy: number;
  alpha: number;
  scatterX: number;
  scatterY: number;
}

interface ParticleTextProps {
  text: string;
}

export default function ParticleText({ text }: ParticleTextProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const mouseRef = useRef({ x: -1000, y: -1000 });
  const touchRef = useRef({ x: -1000, y: -1000 });
  const animationRef = useRef<number | null>(null);
  const isVisibleRef = useRef(true);
  const isSettledRef = useRef(true);
  const mouseNearRef = useRef(false);
  const introProgressRef = useRef(0);
  const introCompleteRef = useRef(false);

  const PARTICLE_RADIUS = 1.0;

  const initParticles = useCallback(
    (canvas: HTMLCanvasElement) => {
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const rect = canvas.getBoundingClientRect();
      const width = Math.max(1, Math.floor(rect.width));
      const height = Math.max(1, Math.floor(rect.height));

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // --- Font size to fill full canvas width, tighter letter spacing ---
      const textLength = text.length;
      const padding = width * 0.04;
      const targetWidth = width - padding * 2;

      // Tighter multiplier = less space between letters
      let fontSize = targetWidth / (textLength * 0.52);
      fontSize = Math.min(fontSize, height * 0.85);
      fontSize = Math.max(fontSize, 14);

      // --- Offscreen canvas to sample text pixels ---
      const offscreen = document.createElement("canvas");
      offscreen.width = width;
      offscreen.height = height;

      const offCtx = offscreen.getContext("2d");
      if (!offCtx) return;

      offCtx.clearRect(0, 0, width, height);
      offCtx.font = `900 ${fontSize}px ui-sans-serif, system-ui, sans-serif`;
      offCtx.textAlign = "center";
      offCtx.textBaseline = "middle";
      offCtx.fillStyle = "#000";
      // Tighter letter spacing via canvas letterSpacing
      offCtx.letterSpacing = "-0.04em";
      offCtx.fillText(text, width / 2, height / 2);

      const imageData = offCtx.getImageData(0, 0, width, height);
      const data = imageData.data;

      const gap = width < 640 ? 6 : 8;

      const particles: Particle[] = [];

      for (let y = 0; y < height; y += gap) {
        for (let x = 0; x < width; x += gap) {
          const index = (y * width + x) * 4;
          const alpha = data[index + 3];

          if (alpha > 100) {
            const scatterX = Math.random() * width;
            const scatterY = Math.random() * height;

            particles.push({
              x: scatterX,
              y: scatterY,
              targetX: x,
              targetY: y,
              originX: x,
              originY: y,
              vx: 0,
              vy: 0,
              alpha: 0.55 + (alpha / 255) * 0.45,
              scatterX,
              scatterY,
            });
          }
        }
      }

      particlesRef.current = particles;

      introProgressRef.current = 0;
      introCompleteRef.current = false;
    },
    [text]
  );

  const animate = useCallback(
    (canvas: HTMLCanvasElement) => {
      if (!isVisibleRef.current) {
        animationRef.current = null;
        return;
      }

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const rect = canvas.getBoundingClientRect();
      const mouseX = mouseRef.current.x;
      const mouseY = mouseRef.current.y;
      const touchX = touchRef.current.x;
      const touchY = touchRef.current.y;

      const activeX = touchX > -500 ? touchX : mouseX;
      const activeY = touchY > -500 ? touchY : mouseY;
      const isActive = touchX > -500 || mouseX > -500;

      const scatterRadius = 100;
      const scatterForce = 4;
      const returnSpeed = 0.06;
      const friction = 0.92;

      // Entrance animation
      if (!introCompleteRef.current) {
        introProgressRef.current += 0.012;
        if (introProgressRef.current >= 1) {
          introProgressRef.current = 1;
          introCompleteRef.current = true;
        }
      }

      const t = introProgressRef.current;
      const ease =
        t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

      ctx.clearRect(0, 0, rect.width, rect.height);

      let maxVelocity = 0;

      ctx.beginPath();

      for (const p of particlesRef.current) {
        if (!introCompleteRef.current) {
          const ix = p.scatterX + (p.targetX - p.scatterX) * ease;
          const iy = p.scatterY + (p.targetY - p.scatterY) * ease;

          const drift = (1 - ease) * 3;
          p.x = ix + Math.sin(Date.now() * 0.003 + p.originX) * drift;
          p.y = iy + Math.cos(Date.now() * 0.004 + p.originY) * drift;
        } else {
          const dx = p.x - activeX;
          const dy = p.y - activeY;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (isActive && dist < scatterRadius && dist > 0.001) {
            const strength = (1 - dist / scatterRadius) * scatterForce;
            p.vx += (dx / dist) * strength;
            p.vy += (dy / dist) * strength;
          }

          p.vx += (p.originX - p.x) * returnSpeed;
          p.vy += (p.originY - p.y) * returnSpeed;
          p.vx *= friction;
          p.vy *= friction;
          p.x += p.vx;
          p.y += p.vy;

          const speed = Math.abs(p.vx) + Math.abs(p.vy);
          if (speed > maxVelocity) maxVelocity = speed;
        }

        ctx.moveTo(p.x + PARTICLE_RADIUS, p.y);
        ctx.arc(p.x, p.y, PARTICLE_RADIUS, 0, Math.PI * 2);
      }

      ctx.fillStyle = "rgba(30, 30, 55, 0.88)";
      ctx.fill();

      // Glow halo
      ctx.beginPath();
      for (const p of particlesRef.current) {
        ctx.moveTo(p.x + PARTICLE_RADIUS * 2.5, p.y);
        ctx.arc(p.x, p.y, PARTICLE_RADIUS * 2.5, 0, Math.PI * 2);
      }
      ctx.fillStyle = "rgba(30, 30, 55, 0.08)";
      ctx.fill();

      isSettledRef.current = maxVelocity < 0.15;
      mouseNearRef.current = false;

      animationRef.current = requestAnimationFrame(() => animate(canvas));
    },
    []
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    initParticles(canvas);

    let frameQueued = false;

    const handleMouseMove = (event: MouseEvent) => {
      if (frameQueued) return;
      frameQueued = true;
      requestAnimationFrame(() => {
        const rect = canvas.getBoundingClientRect();
        mouseRef.current = {
          x: event.clientX - rect.left,
          y: event.clientY - rect.top,
        };
        mouseNearRef.current = true;
        isSettledRef.current = false;
        frameQueued = false;
      });
    };

    const handleMouseLeave = () => {
      mouseRef.current = { x: -1000, y: -1000 };
    };

    const handleTouchStart = (event: TouchEvent) => {
      event.preventDefault();
      const touch = event.touches[0];
      const rect = canvas.getBoundingClientRect();
      touchRef.current = {
        x: touch.clientX - rect.left,
        y: touch.clientY - rect.top,
      };
      mouseNearRef.current = true;
      isSettledRef.current = false;
    };

    const handleTouchMove = (event: TouchEvent) => {
      event.preventDefault();
      if (frameQueued) return;
      frameQueued = true;
      requestAnimationFrame(() => {
        const touch = event.touches[0];
        const rect = canvas.getBoundingClientRect();
        touchRef.current = {
          x: touch.clientX - rect.left,
          y: touch.clientY - rect.top,
        };
        mouseNearRef.current = true;
        isSettledRef.current = false;
        frameQueued = false;
      });
    };

    const handleTouchEnd = () => {
      touchRef.current = { x: -1000, y: -1000 };
    };

    const handleResize = () => {
      initParticles(canvas);
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        const visible = entry.isIntersecting;
        isVisibleRef.current = visible;
        if (visible && animationRef.current === null) {
          animationRef.current = requestAnimationFrame(() => animate(canvas));
        }
      },
      { threshold: 0 }
    );

    observer.observe(canvas);
    canvas.addEventListener("mousemove", handleMouseMove);
    canvas.addEventListener("mouseleave", handleMouseLeave);
    canvas.addEventListener("touchstart", handleTouchStart, { passive: false });
    canvas.addEventListener("touchmove", handleTouchMove, { passive: false });
    canvas.addEventListener("touchend", handleTouchEnd);
    window.addEventListener("resize", handleResize);

    animationRef.current = requestAnimationFrame(() => animate(canvas));

    return () => {
      canvas.removeEventListener("mousemove", handleMouseMove);
      canvas.removeEventListener("mouseleave", handleMouseLeave);
      canvas.removeEventListener("touchstart", handleTouchStart);
      canvas.removeEventListener("touchmove", handleTouchMove);
      canvas.removeEventListener("touchend", handleTouchEnd);
      window.removeEventListener("resize", handleResize);
      observer.disconnect();

      if (animationRef.current !== null) {
        cancelAnimationFrame(animationRef.current);
        animationRef.current = null;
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
