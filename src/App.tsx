
import { useState } from "react";
import "./index.css";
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

const EYE_COUNT = 30;
const MIN_SIZE = 60;
const MAX_SIZE = 180;
const PADDING = 12;
const MAX_ATTEMPTS = 500;

function generateEyes(): EyeData[] {
  const eyes: EyeData[] = [];

  const screenWidth = window.innerWidth;
  const screenHeight = window.innerHeight;

  for (let i = 0; i < EYE_COUNT; i++) {
    let placed = false;

    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
      const size =
        Math.random() * (MAX_SIZE - MIN_SIZE) + MIN_SIZE;

      const width = size;
      const height = size * 0.67;

      const side = Math.random() < 0.5 ? "left" : "right";

      // Generate horizontal position
      const pixelX =
        side === "left"
          ? Math.random() * (screenWidth * 0.125 - width) + width / 2
          : screenWidth * 0.875 +
            Math.random() * (screenWidth * 0.125 - width) +
            width / 2;

      // Generate vertical position
      const pixelY =
        Math.random() * (screenHeight - height) + height / 2;

      // Check for overlapping eyes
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
  }

  return eyes;
}

function App() {
  const [eyes] = useState<EyeData[]>(() => generateEyes());

  return (
    <>
      <div className="min-h-screen bg-black">
        <h1 className="text-3xl justify-center pt-4 text-center font-pixel">
          Shallow Memories
        </h1>

        <div className="border-t border-gray-300 w-350 mx-auto"></div>

        <div
          style={{
            position: "relative",
            width: "100vw",
            height: "100vh",
            overflow: "hidden",
          }}
        >
          {eyes.map((eye) => (
            <Eye
              key={eye.id}
              x={eye.x}
              y={eye.y}
              size={eye.size}
            />
          ))}
        </div>
      </div>
    </>
  );
}

export default App;
