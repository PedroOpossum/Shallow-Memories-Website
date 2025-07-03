import React, { useRef, useEffect } from "react";
import Eye from "./assets/Eyes.png";
import Pupil from "./assets/pupil.png"; // optional

const angle = (cx: number, cy: number, ex: number, ey: number): number => {
  const dy = ey - cy;
  const dx = ex - cx;
  const rad = Math.atan2(dy, dx);
  return rad * (180 / Math.PI);
};

  const eyeRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      eyeRefs.current.forEach((eye) => {
        if (!eye) return;

        const rect = eye.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;

        const deg = angle(centerX, centerY, e.clientX, e.clientY);
        eye.style.transform = `rotate(${deg + 90}deg)`;
      });
    };
  document.addEventListener("mousemove", handleMouseMove);
    return () => document.removeEventListener("mousemove", handleMouseMove);
  }, []);
