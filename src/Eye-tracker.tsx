
import { useEffect, useRef } from "react";
import eyeImage from "./assets/Eyes.png";
import pupilImage from "./assets/pupil.png";

interface EyeProps {
  x: number;
  y: number;
  size: number;
}

function Eye({ x, y, size }: EyeProps) {
  const eyeRef = useRef<HTMLDivElement | null>(null);
  const pupilRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      if (!eyeRef.current || !pupilRef.current) return;

      const rect = eyeRef.current.getBoundingClientRect();

      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;

      const dx = e.clientX - centerX;
      const dy = e.clientY - centerY;

      const angle = Math.atan2(dy, dx);

      const distance = size * 0.024;

      const moveX = Math.cos(angle) * distance * 2;
      const moveY = Math.sin(angle) * distance + 1;

      pupilRef.current.style.transform =
        `translate(calc(-50% + ${moveX}px), calc(-50% + ${moveY}px))`;
    };

    window.addEventListener("pointermove", handlePointerMove);

    return () => {
      window.removeEventListener(
        "pointermove",
        handlePointerMove
      );
    };
  }, [size]);

  return (
    <div
      ref={eyeRef}
      style={{
        position: "absolute",
        left: `${x}%`,
        top: `${y}%`,
        width: `${size}px`,
        height: `${size * 0.67}px`,
        transform: "translate(-50%, -50%)",
      }}
    >
      <img
        src={eyeImage}
        alt=""
        draggable={false}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "contain",
        }}
      />

      <img
        ref={pupilRef}
        src={pupilImage}
        alt=""
        draggable={false}
        style={{
          position: "absolute",
          width: "70%",
          height: "auto",
          left: "50%",
          top: "50%",
          transform: "translate(-50%, -50%)",
          objectFit: "contain",
          pointerEvents: "none",
          transition: "transform 0.08s ease-out",
        }}
      />
    </div>
  );
}

export default Eye;
