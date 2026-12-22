
import { useEffect, useRef, useState } from "react";
import type { PointerEvent } from "react";
import { useNavigate } from "react-router-dom";
import Eye from "./Eye-tracker";
import Full_heart from "./assets/full_heart.png";
import Empty_heart from "./assets/empty_heart.png";
import Knife from "./assets/Knife.png";
import ⰁⰟⰅⰂⰓⰟⰓ from "./assets/ⰁⰟⰅⰂⰓⰟⰓ.png"
import Nadia from "./assets/Nadia.png"
import Kai from "./assets/Kai.png"

interface EyeData {
  id: number;
  x: number;
  y: number;
  size: number;
}

interface HeartPosition {
  left: number;
  top: number;
  width: number;
}

interface KnifePosition {
  left: number;
  top: number;
  width: number;
  rotation: number;
}

const PADDING = 12;
const MAX_ATTEMPTS = 500;
const MOBILE_MARGIN = 12;
const MOBILE_TOP_OFFSET = 180;

function createPainAccessSecret() {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }

  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

function generateEyes(
  screenWidth: number,
  pageHeight: number
): EyeData[] {
  const isMobile = screenWidth < 768;
  const isPortrait = window.innerHeight >= screenWidth;

  const eyes: EyeData[] = [];

  // Desktop settings and placement.
  if (!isMobile) {
    const eyeCount = 30;
    const sideWidth = screenWidth * 0.125;

    for (let i = 0; i < eyeCount; i++) {
      let placed = false;

      for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
        const size = Math.random() * 120 + 60;
        const width = size;
        const height = size * 0.67;

        const side = Math.random() < 0.5 ? "left" : "right";

        const pixelX =
          side === "left"
            ? Math.random() * (sideWidth - width) + width / 2
            : screenWidth * 0.875 +
              Math.random() * (sideWidth - width) +
              width / 2;

        const pixelY =
          Math.random() * (pageHeight - height) + height / 2;

        const overlaps = eyes.some((eye) => {
          const eyeX = (eye.x / 100) * screenWidth;
          const eyeY = (eye.y / 100) * pageHeight;
          const eyeHeight = eye.size * 0.67;

          return (
            Math.abs(eyeX - pixelX) <
              (eye.size + width) / 2 + PADDING &&
            Math.abs(eyeY - pixelY) <
              (eyeHeight + height) / 2 + PADDING
          );
        });

        if (!overlaps) {
          eyes.push({
            id: i,
            x: (pixelX / screenWidth) * 100,
            y: (pixelY / pageHeight) * 100,
            size,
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

  // Mobile: reserve space above the eyes for the heading.
  const availableHeight = Math.max(0, pageHeight - MOBILE_TOP_OFFSET);

  // Mobile portrait: five eyes on each side.
  if (isPortrait) {
    const eyesPerSide = 5;

    for (let i = 0; i < 10; i++) {
      const maxSize = Math.min(
        70,
        (screenWidth - MOBILE_MARGIN * 2) / 2
      );

      const minSize = Math.min(40, maxSize);

      const size = Math.random() * (maxSize - minSize) + minSize;

      const side = i < eyesPerSide ? "left" : "right";
      const index = i % eyesPerSide;

      const pixelX =
        side === "left"
          ? MOBILE_MARGIN + size / 2
          : screenWidth - MOBILE_MARGIN - size / 2;

      const spacing = availableHeight / eyesPerSide;
      const pixelY =
        MOBILE_TOP_OFFSET + spacing * index + spacing / 2;

      eyes.push({
        id: i,
        x: (pixelX / screenWidth) * 100,
        y: (pixelY / pageHeight) * 100,
        size,
      });
    }

    return eyes;
  }

  // Mobile landscape: randomized eyes on both sides.
  const eyeCount = 10;
  const sideWidth = (screenWidth - MOBILE_MARGIN * 2) * 0.30;

  const maxSize = Math.min(1600, sideWidth);
  const minSize = Math.min(60, maxSize);

  for (let i = 0; i < eyeCount; i++) {
    let placed = false;

    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
      const size = Math.random() * (maxSize - minSize) + minSize;

      const width = size;
      const height = size * 0.67;

      const side = Math.random() < 0.5 ? "left" : "right";

      const pixelX =
        side === "left"
          ? MOBILE_MARGIN +
            Math.random() * Math.max(0, sideWidth - width) +
            width / 2
          : screenWidth -
            MOBILE_MARGIN -
            sideWidth +
            Math.random() * Math.max(0, sideWidth - width) +
            width / 2;

      const pixelY =
        MOBILE_TOP_OFFSET +
        Math.random() * Math.max(0, availableHeight - height) +
        height / 2;

      const overlaps = eyes.some((eye) => {
        const eyeX = (eye.x / 100) * screenWidth;
        const eyeY = (eye.y / 100) * pageHeight;
        const eyeHeight = eye.size * 0.67;

        return (
          Math.abs(eyeX - pixelX) <
            (eye.size + width) / 2 + PADDING &&
          Math.abs(eyeY - pixelY) <
            (eyeHeight + height) / 2 + PADDING
        );
      });

      if (!overlaps) {
        eyes.push({
          id: i,
          x: (pixelX / screenWidth) * 100,
          y: (pixelY / pageHeight) * 100,
          size,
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
  const navigate = useNavigate();

  const pageRef = useRef<HTMLDivElement>(null);
  const whiteBoxRef = useRef<HTMLDivElement>(null);
  const emptyHeartRef = useRef<HTMLImageElement>(null);
  const fullHeartRef = useRef<HTMLImageElement>(null);
  const knifeOriginRef = useRef<HTMLDivElement>(null);
  const knifeImageRef = useRef<HTMLImageElement>(null);

  const dragOffset = useRef({ x: 0, y: 0 });
  const knifeDragOffset = useRef({ x: 0, y: 0 });

  const [isMobile, setIsMobile] = useState(
    () => window.innerWidth < 768
  );

  const [pageHeight, setPageHeight] = useState(
    () => window.innerHeight
  );

  const [eyes, setEyes] = useState<EyeData[]>([]);

  const [isDragging, setIsDragging] = useState(false);
  const [fallFinished, setFallFinished] = useState(false);
  const [heartPlaced, setHeartPlaced] = useState(false);
  const [hasBeenDragged, setHasBeenDragged] = useState(false);

  const [heartPosition, setHeartPosition] =
    useState<HeartPosition | null>(null);

  // Three-click eye interaction.
  const [eyeClickCount, setEyeClickCount] = useState(0);

  // Knife states.
  const [knifePosition, setKnifePosition] =
    useState<KnifePosition | null>(null);

  const [isKnifeAnimating, setIsKnifeAnimating] = useState(false);
  const [isKnifeDragging, setIsKnifeDragging] = useState(false);

  function handleEyeClick() {
    setEyeClickCount((previous) => Math.min(previous + 1, 3));
  }

  // Measure the full page and generate eyes.
  useEffect(() => {
    const page = pageRef.current;
    if (!page) return;

    let previousWidth = 0;
    let previousHeight = 0;

    const updateLayout = () => {
      const width = window.innerWidth;

      const height = Math.max(
        page.scrollHeight,
        window.innerHeight
      );

      if (width === previousWidth && height === previousHeight) {
        return;
      }

      previousWidth = width;
      previousHeight = height;

      setIsMobile(width < 768);
      setPageHeight(height);
      setEyes(generateEyes(width, height));
    };

    const observer = new ResizeObserver(updateLayout);
    observer.observe(page);

    window.addEventListener("resize", updateLayout);
    updateLayout();

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updateLayout);
    };
  }, []);

  // Launch the knife after the third eye click.
  useEffect(() => {
    if (eyeClickCount !== 3) return;

    const origin = knifeOriginRef.current?.getBoundingClientRect();
    const box = whiteBoxRef.current?.getBoundingClientRect();

    if (!origin || !box) return;

    const mobile = window.innerWidth < 768;
    const knifeWidth = mobile ? 90 : 150;

    const startLeft =
      origin.left +
      window.scrollX +
      origin.width / 2 -
      knifeWidth / 2;

    const startTop =
      origin.top +
      window.scrollY +
      origin.height / 2 -
      knifeWidth / 2;

    const direction = Math.random() < 0.5 ? -1 : 1;
    const distance = mobile ? 70 : 180;

    const targetLeft = Math.max(
      8,
      Math.min(
        window.innerWidth - knifeWidth - 8,
        startLeft + direction * distance
      )
    );

    const targetTop = box.bottom + window.scrollY + 30;

    const start: KnifePosition = {
      left: startLeft,
      top: startTop,
      width: knifeWidth,
      rotation: -30,
    };

    const target: KnifePosition = {
      left: targetLeft,
      top: targetTop,
      width: knifeWidth,
      rotation: 360,
    };

    setKnifePosition(start);
    setIsKnifeAnimating(true);

    const duration = 850;
    const dy = targetTop - startTop;
    const dx = targetLeft - startLeft;

    const arcHeight = Math.max(
      mobile ? 160 : 220,
      Math.min(mobile ? 280 : 400, dy * 0.8)
    );

    let startTime: number | null = null;
    let animationFrame = 0;

    const animateKnife = (timestamp: number) => {
      if (startTime === null) {
        startTime = timestamp;
      }

      const elapsed = timestamp - startTime;
      const progress = Math.min(elapsed / duration, 1);

      const currentX = startLeft + dx * progress;

      const currentY =
        startTop +
        dy * progress -
        4 * arcHeight * progress * (1 - progress);

      const currentRotation = -30 + 390 * progress;

      setKnifePosition({
        left: currentX,
        top: currentY,
        width: knifeWidth,
        rotation: currentRotation,
      });

      if (progress < 1) {
        animationFrame = requestAnimationFrame(animateKnife);
      } else {
        setKnifePosition(target);
        setIsKnifeAnimating(false);
      }
    };

    animationFrame = requestAnimationFrame(animateKnife);

    return () => {
      cancelAnimationFrame(animationFrame);
    };
  }, [eyeClickCount]);

  // Start dragging the heart.
  function handleDragStart(
    event: PointerEvent<HTMLImageElement>
  ) {
    if (!fallFinished || heartPlaced) return;

    event.preventDefault();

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
    setHasBeenDragged(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  // Move the heart using document coordinates.
  function handleDragMove(
    event: PointerEvent<HTMLImageElement>
  ) {
    if (!isDragging) return;

    event.preventDefault();

    setHeartPosition((previous) => {
      if (!previous) return previous;

      return {
        ...previous,
        left:
          event.clientX +
          window.scrollX -
          dragOffset.current.x,
        top:
          event.clientY +
          window.scrollY -
          dragOffset.current.y,
      };
    });
  }

  // Drop the heart into the empty frame.
  function handleDragEnd(
    event: PointerEvent<HTMLImageElement>
  ) {
    if (!isDragging || !heartPosition) return;

    const target = emptyHeartRef.current?.getBoundingClientRect();
    const heart = fullHeartRef.current?.getBoundingClientRect();

    if (target && heart) {
      const heartCenterX = heart.left + heart.width / 2;
      const heartCenterY = heart.top + heart.height / 2;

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

  // Position the heart 30px beneath the white box after falling.
  function handleHeartFall() {
    const box = whiteBoxRef.current?.getBoundingClientRect();

    if (!box) return;

    const heartWidth = isMobile ? 60 : 110;

    setHeartPosition({
      left: window.innerWidth / 2 - heartWidth / 2,
      top: box.bottom + window.scrollY + 30,
      width: heartWidth,
    });

    setFallFinished(true);
  }

  // Start dragging the knife.
  function handleKnifeDragStart(
    event: PointerEvent<HTMLImageElement>
  ) {
    if (isKnifeAnimating || !knifePosition) return;

    event.preventDefault();

    const rect = event.currentTarget.getBoundingClientRect();

    knifeDragOffset.current = {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    };

    setIsKnifeDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  // Move the knife using document coordinates.
  function handleKnifeDragMove(
    event: PointerEvent<HTMLImageElement>
  ) {
    if (!isKnifeDragging) return;

    event.preventDefault();

    setKnifePosition((previous) => {
      if (!previous) return previous;

      return {
        ...previous,
        left:
          event.clientX +
          window.scrollX -
          knifeDragOffset.current.x,
        top:
          event.clientY +
          window.scrollY -
          knifeDragOffset.current.y,
      };
    });
  }

  // Release the knife. Navigate only if the heart has been placed.
  function handleKnifeDragEnd(
    event: PointerEvent<HTMLImageElement>
  ) {
    if (!isKnifeDragging) return;

    event.preventDefault();

    const heart = fullHeartRef.current?.getBoundingClientRect();
    const knifeRect = event.currentTarget.getBoundingClientRect();

    if (heart) {
      const knifeLeft =
        event.clientX - knifeDragOffset.current.x;

      const knifeTop =
        event.clientY - knifeDragOffset.current.y;

      const knifeWidth = knifeRect.width;
      const knifeHeight = knifeRect.height;

      const isOverHeart =
        knifeLeft < heart.right &&
        knifeLeft + knifeWidth > heart.left &&
        knifeTop < heart.bottom &&
        knifeTop + knifeHeight > heart.top;

      // Navigation is locked until the heart is placed in its frame.
      if (isOverHeart && heartPlaced && fallFinished) {
        setIsKnifeDragging(false);

        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
          event.currentTarget.releasePointerCapture(event.pointerId);
        }

        const secret = createPainAccessSecret();

        sessionStorage.setItem("PainAccess", secret);

        navigate(`/Pain/${secret}`);
        return;
      }
    }

    setIsKnifeDragging(false);

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }

  // Start at the top of the page on refresh.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div
      ref={pageRef}
      className="relative isolate min-h-screen w-full overflow-x-clip bg-black text-white"
    >
      {/* Eyes covering the entire page */}
      <div
        className="absolute top-0 left-0 w-full overflow-hidden pointer-events-none z-0"
        style={{ height: `${pageHeight}px` }}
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

      {/* Empty Heart */}
      <div className="relative z-10 flex justify-center w-full pt-4">
        <img
          ref={emptyHeartRef}
          src={Empty_heart}
          alt="Empty Frame Heart"
          className={isMobile ? "w-15" : "w-27.5"}
          draggable={false}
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

      {/* White Box */}
      <div
        ref={whiteBoxRef}
        className={`relative z-10 mx-auto mt-8 bg-white ${
          isMobile
            ? "w-50"
            : "w-225"
        }`}
      >
        <div className="w-full font-pixel2 text-center">
          Shallow Memories is a rhythmic journey through the corridors of a traumatic
          <span className=" text-[#fbff00]! [text-shadow:1px_1px_1px_#a4a700] md:[text-shadow:2px_2px_2px_#a4a700]">
            {" "}memory
          </span>. There you'll find yourself in a world where the echoes of a forgotten past resonate with every beat. As you progress, you'll uncover hidden truths and confront the shadows that linger in your mind.
          
          <span className="block text-[13px] md:text-[30px] mt-10 underline decoration-black decoration-2 underline-offset-4">
            Characters
          </span>

          <ul className="w-full mx-auto mt-15 list-none text-center space-y-4 md:list-disc md:list-outside md:text-left md:pl-10 md:space-y-15 [&>li]:flex [&>li]:flex-col [&>li]:items-center [&>li]:text-center [&>li]:gap-4 md:[&>li]:flex-row md:[&>li]:text-left md:[&>li]:gap-15 [&>li>img]:w-auto [&>li>img]:object-contain [&>li>img]:[image-rendering:pixelated]">
            <li>Kai: The heroic adventurer 
              <img
              src ={Kai}
              alt = "Kai"
              className = "md:w-45!"
              />
            </li>
            <li>Nadia: The awesome sidequest companion 
              <img 
               src = {Nadia}
               alt = "Nadia"
               className="md:w-55!"
               />
            </li>
            <li>ⰁⰟⰅⰂⰓⰟⰓ: DᴇⱯᴅ
              <img 
                src={ⰁⰟⰅⰂⰓⰟⰓ}
                alt="ⰁⰟⰅⰂⰓⰟⰓ"
                className="md:w-25!"
              />
            </li>
          </ul>

          {/* Small Black Box with Eye */}
          <div
            ref={knifeOriginRef}
            className="relative mx-auto mt-8 w-25 translate-y-15 h-25 md:w-37.5 md:h-37.5 bg-black flex items-center justify-center z-20"
          >
            {eyeClickCount < 3 && (
              <div
                onClick={handleEyeClick}
                className="cursor-pointer transition-all duration-500"
                style={{
                  filter:
                    eyeClickCount === 0
                      ? "none"
                      : eyeClickCount === 1
                      ? "brightness(1.3) saturate(3) hue-rotate(339deg)"
                      : "brightness(1.3) saturate(3) hue-rotate(691deg)",
                }}
              >
                <Eye
                  x={50}
                  y={50}
                  size={window.innerWidth < 768 ? 100 : 200}
                />
              </div>
            )}
          </div>

          <span className="block text-[13px] md:text-[30px] mt-40 underline decoration-black decoration-2 underline-offset-4">
            Trigger Warnings
          </span>

           <ul className="list-disc list-outside mt-4 text-left pl-5 space-y-2 md:pl-10 md:space-y-4">
            <li>Suicide/Suicidal Ideations </li>
            <li>Abuse</li>
            <li>Murder</li>
          </ul>

        </div>
      </div>

      {/* Falling / Draggable Knife */}
      {knifePosition && (
        <div
          className="absolute top-0 left-0 w-full pointer-events-none z-10000"
          style={{ height: `${pageHeight}px` }}
        >
          <img
            ref={knifeImageRef}
            src={Knife}
            alt="Draggable Knife"
            draggable={false}
            onPointerDown={handleKnifeDragStart}
            onPointerMove={handleKnifeDragMove}
            onPointerUp={handleKnifeDragEnd}
            onPointerCancel={() => {
              setIsKnifeDragging(false);
            }}
            style={{
              position: "absolute",
              left: `${knifePosition.left}px`,
              top: `${knifePosition.top}px`,
              width: `${knifePosition.width}px`,
              transform: `rotate(${knifePosition.rotation}deg)`,
              pointerEvents: isKnifeAnimating ? "none" : "auto",
              touchAction: "none",
              userSelect: "none",
              cursor: isKnifeDragging ? "grabbing" : "grab",
              zIndex: 10000,
            }}
          />
        </div>
      )}

      {/* Falling / Draggable Heart */}
      <div
        className="absolute top-0 left-0 w-full pointer-events-none z-9999"
        style={{ height: `${pageHeight}px` }}
      >
        <img
          ref={fullHeartRef}
          src={Full_heart}
          alt="Draggable Heart"
          draggable={false}
          onAnimationEnd={handleHeartFall}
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
                  transform: hasBeenDragged ? "none" : "rotate(45deg)",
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
