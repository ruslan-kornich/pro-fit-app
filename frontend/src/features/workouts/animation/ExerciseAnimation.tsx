import { useEffect, useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import { useTranslation } from 'react-i18next';
import Card from '../../../components/Card';
import type { ExerciseAnimationDefinition } from './exerciseAnimations';
import { ExerciseScene } from './exerciseScene';
import mannequinUrl from './mannequin.bin?url';
import type { Muscle } from './restSkeleton';

const DEGREES_PER_PIXEL = 0.6;
const MAX_FRAME_SECONDS = 0.1;

interface ExerciseAnimationProps {
  definition: ExerciseAnimationDefinition;
}

export default function ExerciseAnimation({ definition }: ExerciseAnimationProps) {
  const { t } = useTranslation('workouts');
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const yawRef = useRef(0);
  const lastPointerXRef = useRef<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(
    () => !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;
  const [isReady, setIsReady] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) {
      return;
    }
    const abortController = new AbortController();
    let exerciseScene: ExerciseScene | null = null;
    let resizeObserver: ResizeObserver | null = null;
    let visibilityObserver: IntersectionObserver | null = null;
    let frameId = 0;
    let previousTimestamp = 0;
    let elapsedSeconds = 0;

    const renderFrame = (timestamp: number) => {
      if (isPlayingRef.current) {
        elapsedSeconds += Math.min((timestamp - previousTimestamp) / 1000, MAX_FRAME_SECONDS);
      }
      previousTimestamp = timestamp;
      exerciseScene?.render(elapsedSeconds, yawRef.current);
      frameId = requestAnimationFrame(renderFrame);
    };

    const start = async () => {
      const response = await fetch(mannequinUrl, { signal: abortController.signal });
      if (!response.ok) {
        throw new Error(`Mannequin request failed: ${response.status}`);
      }
      const mannequinData = await response.arrayBuffer();
      if (abortController.signal.aborted) {
        return;
      }
      exerciseScene = new ExerciseScene(canvas, mannequinData, definition);
      resizeObserver = new ResizeObserver(() => {
        exerciseScene?.resize(container.clientWidth, container.clientHeight);
        exerciseScene?.render(elapsedSeconds, yawRef.current);
      });
      resizeObserver.observe(container);
      visibilityObserver = new IntersectionObserver(([entry]) => {
        cancelAnimationFrame(frameId);
        if (entry.isIntersecting) {
          previousTimestamp = performance.now();
          frameId = requestAnimationFrame(renderFrame);
        }
      });
      visibilityObserver.observe(container);
      setIsReady(true);
    };

    start().catch((error) => {
      if (!abortController.signal.aborted) {
        console.error('Exercise animation failed to load:', error);
        setHasFailed(true);
      }
    });

    return () => {
      abortController.abort();
      cancelAnimationFrame(frameId);
      resizeObserver?.disconnect();
      visibilityObserver?.disconnect();
      exerciseScene?.dispose();
    };
  }, [definition]);

  const handlePointerDown = (event: PointerEvent<HTMLCanvasElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    lastPointerXRef.current = event.clientX;
  };

  const handlePointerMove = (event: PointerEvent<HTMLCanvasElement>) => {
    if (lastPointerXRef.current === null) {
      return;
    }
    yawRef.current -= (event.clientX - lastPointerXRef.current) * DEGREES_PER_PIXEL;
    lastPointerXRef.current = event.clientX;
  };

  const handlePointerEnd = () => {
    lastPointerXRef.current = null;
  };

  if (hasFailed) {
    return null;
  }

  const renderMuscles = (muscles: Muscle[], dotClassName: string) =>
    muscles.map((muscle) => (
      <span key={muscle} className="flex items-center gap-1.5">
        <span className={`w-2 h-2 rounded-full ${dotClassName}`} />
        {t(`animation.muscles.${muscle}`)}
      </span>
    ));

  return (
    <Card className="p-0 overflow-hidden">
      <div ref={containerRef} className="relative h-72 bg-gradient-to-b from-surface-50 to-surface-100">
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={t('animation.label')}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          className={`w-full h-full touch-pan-y cursor-grab active:cursor-grabbing transition-opacity duration-300 ${
            isReady ? 'opacity-100' : 'opacity-0'
          }`}
        />
        <button
          onClick={() => setIsPlaying((current) => !current)}
          aria-label={t(isPlaying ? 'animation.pause' : 'animation.play')}
          className="absolute right-2 bottom-2 w-11 h-11 flex items-center justify-center rounded-full bg-white/80 text-surface-600"
        >
          <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor" aria-hidden="true">
            <path d={isPlaying ? 'M7 5h3.5v14H7zM13.5 5H17v14h-3.5z' : 'M8 5v14l11-7z'} />
          </svg>
        </button>
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 px-4 py-3 text-sm text-surface-500">
        {renderMuscles(definition.primaryMuscles, 'bg-[#ef3e23]')}
        {renderMuscles(definition.secondaryMuscles, 'bg-[#f5a35c]')}
      </div>
    </Card>
  );
}
