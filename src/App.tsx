
import { useEffect, useState, useRef } from "react";
import Eye from "./Eye-tracker";
import Full_heart from "./assets/full_heart.png";
import Empty_heart from "./assets/empty_heart.png";

interface EyeData {
  id: number;
  x: number;
  y: number;
  size: number;
  width: number;
  height: number;
  pixelX: number;
  pixelY: number;
}

interface HeartPosition {
  left: number;
  top: number;
  width: number;
}

const PADDING = 12;
const MAX_ATTEMPTS = 500;
const MOBILE_MARGIN = 12;

function generateEyes(): EyeData[] {
  const screenWidth = window.innerWidth;
  const screenHeight = window.innerHeight;

  const isMobile = screenWidth < 768;
  const isPortrait = screenHeight >= screenWidth;

  const EYE_COUNT = isMobile ? 10 : 30;
  const MIN_SIZE = isMobile ? 70 : 60;
  const MAX_SIZE = isMobile ? 150 : 180;

  const eyes: EyeData[] = [];

  // Mobile portrait: five eyes on each side.
  if (isMobile && isPortrait) {
    const sideWidth =
      (screenWidth - MOBILE_MARGIN * 2) * 0.30;

    const actualMaxSize = Math.min(MAX_SIZE, sideWidth);
    const actualMinSize = Math.min(MIN_SIZE, actualMaxSize);

    const eyesPerSide = 5;

    for (let i = 0; i < EYE_COUNT; i++) {
      const size =
        Math.random() * (actualMaxSize - actualMinSize) +
        actualMinSize;

      const width = size;
      const height = size * 0.67;

      const side = i < eyesPerSide ? "left" : "right";
      const index = i % eyesPerSide;

      const availableHeight = screenHeight - height;
      const spacing = availableHeight / eyesPerSide;

      const pixelY =
        spacing * index + spacing / 2 + height / 2;

      const pixelX =
        side === "left"
          ? MOBILE_MARGIN + sideWidth / 2
          : screenWidth - MOBILE_MARGIN - sideWidth / 2;

      eyes.push({
        id: i,
        x: (pixelX / screenWidth) * 100,
        y: (pixelY / screenHeight) * 100,
        size,
        width,
        height,
        pixelX,
        pixelY,
      });
    }

    return eyes;
  }

  // Mobile landscape and desktop: randomized eyes.
  const sideWidth = isMobile
    ? (screenWidth - MOBILE_MARGIN * 2) * 0.30
    : screenWidth * 0.125;

  const actualMaxSize = isMobile
    ? Math.min(MAX_SIZE, sideWidth)
    : MAX_SIZE;

  const actualMinSize = isMobile
    ? Math.min(MIN_SIZE, actualMaxSize)
    : MIN_SIZE;

  for (let i = 0; i < EYE_COUNT; i++) {
    let placed = false;

    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
      const size =
        Math.random() * (actualMaxSize - actualMinSize) +
        actualMinSize;

      const width = size;
      const height = size * 0.67;

      const side = Math.random() < 0.5 ? "left" : "right";

      const pixelX = isMobile
        ? side === "left"
          ? MOBILE_MARGIN +
            Math.random() * (sideWidth - width) +
            width / 2
          : screenWidth -
            MOBILE_MARGIN -
            sideWidth +
            Math.random() * (sideWidth - width) +
            width / 2
        : side === "left"
          ? Math.random() * (sideWidth - width) +
            width / 2
          : screenWidth * 0.875 +
            Math.random() * (sideWidth - width) +
            width / 2;

      const pixelY =
        Math.random() * (screenHeight - height) +
        height / 2;

      const overlaps = eyes.some((eye) => {
        return (
          Math.abs(eye.pixelX - pixelX) <
            (eye.width + width) / 2 + PADDING &&
          Math.abs(eye.pixelY - pixelY) <
            (eye.height + height) / 2 + PADDING
        );
      });

      if (!overlaps) {
        eyes.push({
          id: i,
          x: (pixelX / screenWidth) * 100,
          y: (pixelY / screenHeight) * 100,
          size,
          width,
          height,
          pixelX,
          pixelY,
        });

        placed = true;
        break;
      }
    }

    if (!placed) {
      console.warn(`Could not place eye ${i + 1}`);
    }
  }

  return eyes;
}

function App() {

  
  const [eyes, setEyes] = useState<EyeData[]>(() =>
    generateEyes()
  );

  const [isMobile, setIsMobile] = useState(
    () => window.innerWidth < 768
  );

  // References to the actual heart images.
  const emptyHeartRef = useRef<HTMLImageElement>(null);
  const fullHeartRef = useRef<HTMLImageElement>(null);

  const dragOffset = useRef({ x: 0, y: 0 });

  const [isDragging, setIsDragging] = useState(false);
  const [fallFinished, setFallFinished] = useState(false);
  const [heartPlaced, setHeartPlaced] = useState(false);

  const [heartPosition, setHeartPosition] =
    useState<HeartPosition | null>(null);

  // Handle resizing and orientation changes.
  useEffect(() => {
    let previousWidth = window.innerWidth;
    let previousHeight = window.innerHeight;

    const handleResize = () => {
      const currentWidth = window.innerWidth;
      const currentHeight = window.innerHeight;

      const orientationChanged =
        (previousWidth < previousHeight) !==
        (currentWidth < currentHeight);

      const breakpointChanged =
        (previousWidth < 768) !== (currentWidth < 768);

      if (orientationChanged || breakpointChanged) {
        previousWidth = currentWidth;
        previousHeight = currentHeight;

        setIsMobile(currentWidth < 768);
        setEyes(generateEyes());
      } else {
        previousWidth = currentWidth;
        previousHeight = currentHeight;
      }
    };

    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  // Start dragging only after the falling animation finishes.
  function handleDragStart(
    event: React.PointerEvent<HTMLImageElement>
  ) {
    if (!fallFinished || heartPlaced) return;

    const rect = event.currentTarget.getBoundingClientRect();

    dragOffset.current = {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    };

    setHeartPosition({
      left: rect.left + window.scrollX,
      top: rect.top + window.scrollY,
      width: isMobile ? 60 : 110,
    });

    setIsDragging(true);

    event.currentTarget.setPointerCapture(event.pointerId);
  }

  // Move the heart.
  function handleDragMove(
    event: React.PointerEvent<HTMLImageElement>
  ) {
    if (!isDragging) return;

    setHeartPosition((previous) => {
      if (!previous) return previous;

      return {
        ...previous,
        left: event.clientX + window.scrollX - dragOffset.current.x,
        top: event.clientY + window.scrollY - dragOffset.current.y,
      };
    });
  }

  // Release the heart and check whether it is over the frame.
  function handleDragEnd(
    event: React.PointerEvent<HTMLImageElement>
  ) {
    if (!isDragging || !heartPosition) return;

    const target =
      emptyHeartRef.current?.getBoundingClientRect();

    const heart =
      fullHeartRef.current?.getBoundingClientRect();

    if (target && heart) {
      const heartCenterX =
        heartPosition.left + heart.width / 2;

      const heartCenterY =
        heartPosition.top + heart.height / 2;

      const isOverTarget =
        heartCenterX >= target.left &&
        heartCenterX <= target.right &&
        heartCenterY >= target.top &&
        heartCenterY <= target.bottom;

      if (isOverTarget) {
        setHeartPosition({
        left:
          target.left +
          window.scrollX +
          (target.width - heart.width) / 2,
        top:
          target.top +
          window.scrollY +
          (target.height - heart.height) / 2,
        width: heartPosition.width,
      });

        setHeartPlaced(true);
      }
    }

    setIsDragging(false);

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }

  useEffect(() => {
  window.scrollTo(0, 0);
  }, []);

  return (
    <div
      className="relative isolate min-h-screen w-full bg-black text-white"
    >
      {/* Eye container */}
      <div className="absolute z-0 top-0 left-0 w-full h-full overflow-hidden">
        {eyes.map((eye) => (
          <Eye
            key={eye.id}
            x={eye.x}
            y={eye.y}
            size={eye.size}
          />
        ))}
      </div>

      {/* Empty Heart */}
      <div className="relative z-10 flex justify-center w-full pt-4">
        <img
          ref={emptyHeartRef}
          src={Empty_heart}
          alt="Empty Frame Heart"
          className={isMobile ? "w-[60px]" : "w-[110px]"}
        />
      </div>

      {/* Heading */}
      <h1
        className={`relative z-10 text-center font-pixel ${
          isMobile ? "text-2xl pt-4" : "text-3xl pt-4"
        }`}
      >
        Shallow Memories
      </h1>

      {/* White box */}
      <div className="relative z-10 mx-auto mt-8 w-[900px] h-[1000px] bg-white" />

      {/* Falling / Draggable Heart */}
      <div className="absolute top-0 bottom-0 left-0 w-full overflow-hidden pointer-events-none z-[9999]">
        <img
          ref={fullHeartRef}
          src={Full_heart}
          alt="Draggable Heart"
          draggable={false}
          onAnimationEnd={() => setFallFinished(true)}
          onPointerDown={handleDragStart}
          onPointerMove={handleDragMove}
          onPointerUp={handleDragEnd}
          onPointerCancel={handleDragEnd}
          className={heartPosition ? "" : "heart-falling"}
          style={
            heartPosition
              ? {
                  position: "absolute",
                  left: `${heartPosition.left}px`,
                  top: `${heartPosition.top}px`,
                  width: `${heartPosition.width}px`,
                  transform: "none",
                  pointerEvents: "auto",
                  touchAction: "none",
                  userSelect: "none",
                  cursor: isDragging ? "grabbing" : "grab",
                  zIndex: 9999,
                }
              : {
                  position: "absolute",
                  left: "50%",
                  width: isMobile ? "60px" : "110px",
                  pointerEvents: fallFinished ? "auto" : "none",
                  touchAction: "none",
                  userSelect: "none",
                }
          }
        />
      </div>
    </div>
  );
}

export default App;
