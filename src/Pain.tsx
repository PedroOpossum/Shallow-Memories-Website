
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

  const audioContextRef = useRef<AudioContext | null>(null);
  const beepBufferRef = useRef<AudioBuffer | null>(null);
  const loadingRef = useRef<Promise<AudioBuffer> | null>(null);

  const beepSequenceIdRef = useRef(0);
  const activeSourcesRef = useRef(
    new Set<AudioBufferSourceNode>()
  );

  // Create or reuse the AudioContext.
  function getAudioContext(): AudioContext {
    const existing = audioContextRef.current;

    if (existing && existing.state !== "closed") {
      return existing;
    }

    const context = new AudioContext();
    audioContextRef.current = context;

    return context;
  }

  // Load and decode the beep audio only once.
  async function getBeepBuffer(
    context: AudioContext
  ): Promise<AudioBuffer> {
    if (beepBufferRef.current) {
      return beepBufferRef.current;
    }

    let loading = loadingRef.current;

    if (!loading) {
      loading = fetch(Beep)
        .then((response) => {
          if (!response.ok) {
            throw new Error("Failed to fetch beep audio");
          }

          return response.arrayBuffer();
        })
        .then((arrayBuffer) => {
          return context.decodeAudioData(arrayBuffer);
        });

      loadingRef.current = loading;
    }

    try {
      const buffer = await loading;

      beepBufferRef.current = buffer;

      return buffer;
    } finally {
      if (loadingRef.current === loading) {
        loadingRef.current = null;
      }
    }
  }

  // Stop all currently playing or scheduled beeps.
  function stopBeeps() {
    beepSequenceIdRef.current++;

    activeSourcesRef.current.forEach((source) => {
      try {
        source.stop();
      } catch {
        // Source may have already stopped.
      }
    });

    activeSourcesRef.current.clear();
  }

  // Play one beep for each word and whitespace group.
  async function playBeeps(
    message: string,
    context: AudioContext,
    resumePromise: Promise<void>,
    sequenceId: number
  ) {
    try {
      await resumePromise;

      const buffer = await getBeepBuffer(context);

      // Ignore this sequence if dialogue was reset.
      if (sequenceId !== beepSequenceIdRef.current) {
        return;
      }

      // Resume again if the browser suspended the context.
      if (context.state !== "running") {
        await context.resume();
      }

      if (
        context.state !== "running" ||
        sequenceId !== beepSequenceIdRef.current
      ) {
        return;
      }

      const tokens = message.trim().split(/\s+/).filter(Boolean);

      // 1.5 times closer together without changing pitch.
      const interval = buffer.duration / 1.4;

      const startTime = context.currentTime;

      tokens.forEach((_, index) => {
        const source = context.createBufferSource();
        const gain = context.createGain();

        source.buffer = buffer;

        // Keep the original pitch and playback speed.
        source.playbackRate.value = 1;

        // Beep volume.
        gain.gain.value = 0.04;

        source.connect(gain);
        gain.connect(context.destination);

        activeSourcesRef.current.add(source);

        source.onended = () => {
          activeSourcesRef.current.delete(source);
          source.disconnect();
          gain.disconnect();
        };

        // Schedule playback using the Web Audio clock.
        source.start(startTime + index * interval);
      });
    } catch (error) {
      console.error("Beep playback failed:", error);
    }
  }

  // Automatically attempt to play background wind.
  useEffect(() => {
    const wind = audioRef.current;

    if (!wind) return;

    wind.volume = 0.023;
    wind.loop = true;

    wind.play().catch((error) => {
      console.error("Wind autoplay was blocked:", error);
    });
  }, []);

  // Focus dialogue when it appears.
  useEffect(() => {
    if (dialogue) {
      dialogueRef.current?.focus();
    }
  }, [dialogue]);

  // Stop audio and close the AudioContext when unmounting.
  useEffect(() => {
    return () => {
      stopBeeps();

      const context = audioContextRef.current;

      audioContextRef.current = null;
      beepBufferRef.current = null;
      loadingRef.current = null;

      if (context && context.state !== "closed") {
        void context.close();
      }
    };
  }, []);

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
    "\u2C31\u2C4F\u2C35\u2C32\u2C43\u2C4F\u2C43":
      "Please remember me Kai"
  };

  function resetDialogue() {
    stopBeeps();
    setDialogue("");
    setText("");
  }

  function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    // Retry wind playback after user interaction.
    const wind = audioRef.current;

    if (wind && wind.paused) {
      wind.play().catch((error) => {
        console.error("Wind playback failed:", error);
      });
    }

    const word = text.trim().toLowerCase();
    const response = responses[word];

    // Stop any previous beep sequence.
    stopBeeps();

    if (!response) {
      setDialogue("");
      return;
    }

    setDialogue(response);

    try {
      // Create and resume the context during user interaction.
      const context = getAudioContext();
      const resumePromise = context.resume();

      const sequenceId = beepSequenceIdRef.current;

      void playBeeps(
        response,
        context,
        resumePromise,
        sequenceId
      );
    } catch (error) {
      console.error("AudioContext initialization failed:", error);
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
        preload="auto"
      />

      {!dialogue && (
        <form
          onSubmit={handleSubmit}
          className="w-full max-w-2xl"
        >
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
