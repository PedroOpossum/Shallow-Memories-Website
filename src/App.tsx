
import { useEffect, useState } from "react";
import Eye from "./Eye-tracker";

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

  return (
    <div
      id="page-container"
      className="relative isolate min-h-screen w-full bg-black text-white"
    >
      {/* Heading */}
      <h1
        className={`relative z-0 text-center font-pixel ${
          isMobile ? "text-2xl pt-4" : "text-3xl pt-4"
        }`}
      >
        Shallow Memories
      </h1>

      {/* Divider */}
      <div className="relative z-0 border-t border-gray-300 w-full max-w-[1400px] mx-auto mt-4" />

      {/* Eye container */}
      <div className="relative z-0 w-full h-screen overflow-hidden">
        {eyes.map((eye) => (
          <Eye
            key={eye.id}
            x={eye.x}
            y={eye.y}
            size={eye.size}
          />
        ))}
      </div>

      {/* Falling heart */}
      <div className="absolute top-0 bottom-0 left-0 w-full overflow-clip pointer-events-none z-[9999]">
        <img
          src="/full_heart.png"
          alt="Falling heart"
          className={`absolute left-1/2 ${
            isMobile ? "w-[60px]" : "w-[110px]"
          } heart-falling`}
        />
      </div>
    </div>
  );
}

export default App;
