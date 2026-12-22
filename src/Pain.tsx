
import { Navigate, useParams } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import Wind from "./assets/Wind.mp3";
import Beep from "./assets/Beep.wav";

function Pain() {
  const { secret } = useParams();

  const hasAccess =
    !!secret &&
    sessionStorage.getItem("PainAccess") === secret;

  const [text, setText] = useState("");
  const [dialogue, setDialogue] = useState("");

  const dialogueRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const beepRef = useRef<HTMLAudioElement>(null);

  // Focus dialogue when it appears
  useEffect(() => {
    if (dialogue) {
      dialogueRef.current?.focus();
    }
  }, [dialogue]);

  // Background wind audio
  useEffect(() => {
    const audio = audioRef.current;

    if (audio) {
      audio.volume = 0.3;
      audio.loop = true;
      audio.play().catch(() => {});
    }
  }, []);

  // Plays a beep for each whitespace and word
  useEffect(() => {
    const beep = beepRef.current;

    if (!beep || !dialogue) return;

    const words = dialogue.trim().split(/(\s+)/).filter(Boolean);
    let index = 0;
    let cancelled = false;

    beep.volume = 0.35;
    beep.playbackRate = 1.5;

    function playNext() {
      if (cancelled || index >= words.length) return;

      beep!.currentTime = 0;
      beep!.play().catch(() => {});

      index++;
    }

    beep.addEventListener("ended", playNext);
    playNext();

    return () => {
      cancelled = true;
      beep.pause();
      beep.currentTime = 0;
      beep.removeEventListener("ended", playNext);
    };
  }, [dialogue]);

  if (!hasAccess) {
    return <Navigate to="/" replace />;
  }

  const responses: Record<string, string> = {
    love: "I wonder how long it will last...",
    pain: "You can't escape it, can you?",
    memory: "The past is a heavy burden, don't you agree Kai?",
    family: "Your family... they don't understand you, do they?",
    abuse: "The scars run deep, both inside and outside the house",
    murder: "A breaking point for escapism",
    suicide: "Find me Kai",
    kai: "I'm here, Kai. I'm always here for you",
    nadia: "Don't leave me",
    "\u2C31\u2C4F\u2C35\u2C32\u2C43\u2C4F\u2C43": "Please remember me Kai"
  };

  function resetDialogue() {
    setDialogue("");
    setText("");
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const word = text.trim().toLowerCase();

    if (responses[word]) {
      setDialogue(responses[word]);
    } else {
      setDialogue("");
    }
  }

  function handleDialogueKeyDown(
    event: React.KeyboardEvent<HTMLDivElement>
  ) {
    if (event.key === "Enter") {
      event.preventDefault();
      resetDialogue();
    }
  }

  return (
    <main
      onClick={dialogue ? resetDialogue : undefined}
      className={`flex min-h-screen w-full flex-col items-center justify-center bg-black px-6 ${
        dialogue ? "cursor-pointer" : ""
      }`}
    >
      {/* Background wind */}
      <audio
        ref={audioRef}
        src={Wind}
        loop
      />

      {/* Word-by-word beep */}
      <audio
        ref={beepRef}
        src={Beep}
      />

      {!dialogue && (
        <form onSubmit={handleSubmit} className="w-full max-w-2xl">
          <input
            type="text"
            aria-label="Text input"
            autoFocus
            value={text}
            onChange={(event) => setText(event.target.value)}
            className="font-pixel2 w-full bg-transparent px-4 py-5 text-center text-xl sm:text-2xl md:text-3xl tracking-[0.2em] sm:tracking-[0.3em] text-white! caret-white outline-none"
          />
        </form>
      )}

      {dialogue && (
        <div
          ref={dialogueRef}
          tabIndex={0}
          onKeyDown={handleDialogueKeyDown}
          className="flex w-full wrap-anywhere justify-center text-center outline-none"
        >
          {dialogue.split("").map((character, index) => (
            <span
              key={index}
              className="font-pixel2 block text-xl sm:text-2xl md:text-3xl text-white!"
              style={{
                animation: "wave 2.5s ease-in-out infinite",
                animationDelay: `-${index * 0.08}s`,
              }}
            >
              {character === " " ? "\u00A0" : character}
            </span>
          ))}
        </div>
      )}
    </main>
  );
}

export default Pain;
