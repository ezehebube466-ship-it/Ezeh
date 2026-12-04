import { useCallback, useEffect, useRef, useState } from 'react';
import { Crown, Flag, Pause, Play, RotateCcw, Trophy } from 'lucide-react';

interface RunnerObstacle {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'crate' | 'spike' | 'drone';
}

interface RunnerCoin {
  id: number;
  x: number;
  y: number;
  radius: number;
  collected: boolean;
}

interface RunnerParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  label?: string;
}

const LEVEL_THEMES = [
  { name: 'Level 1 · City Skyline', sky: '#09090B', ground: '#18181B', accent: '#F2B705', speed: 290 },
  { name: 'Level 2 · Neon Highway', sky: '#090D16', ground: '#0F172A', accent: '#38BDF8', speed: 335 },
  { name: 'Level 3 · Rooftop Rush', sky: '#110B14', ground: '#1F1226', accent: '#A78BFA', speed: 380 },
  { name: 'Level 4 · Canyon Dash', sky: '#140C09', ground: '#24140E', accent: '#FB7185', speed: 425 },
  { name: 'Level 5 · Champion Finale', sky: '#091410', ground: '#0D211A', accent: '#34D399', speed: 470 },
];

function playRunTone(enabled: boolean, freq: number, dur = 0.08, type: OscillatorType = 'triangle') {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
    osc.onended = () => ctx.close().catch(() => {});
  } catch {
    // ignore browser audio limits
  }
}

export function Runner5LevelsGame({
  soundOn,
  highScore,
  maxUnlockedLevel,
  onNewRecord,
  onGameStarted,
}: {
  soundOn: boolean;
  highScore: number;
  maxUnlockedLevel: number;
  onNewRecord: (score: number, unlockedLevel: number) => void;
  onGameStarted: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [gameState, setGameState] = useState<
    'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'LEVEL_PASS' | 'ALL_COMPLETE' | 'GAME_OVER'
  >('TITLE_MENU');
  const [level, setLevel] = useState(1);
  const [chapter, setChapter] = useState(1);
  const [chapterProgressPct, setChapterProgressPct] = useState(0);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);

  const playerRef = useRef({
    x: 110,
    y: 286,
    vy: 0,
    jumpsLeft: 2,
    sliding: false,
    slideTimer: 0,
    invulnTimer: 0,
    runCycle: 0,
  });

  const obstaclesRef = useRef<RunnerObstacle[]>([]);
  const coinsRef = useRef<RunnerCoin[]>([]);
  const particlesRef = useRef<RunnerParticle[]>([]);
  const spawnObsTimerRef = useRef(0.9);
  const spawnCoinTimerRef = useRef(0.6);
  const nextIdRef = useRef(1);
  const distanceInChapterRef = useRef(0);
  const levelRef = useRef(1);
  const chapterRef = useRef(1);
  const scoreRef = useRef(0);
  const livesRef = useRef(3);
  const soundRef = useRef(soundOn);
  const highScoreRef = useRef(highScore);
  const maxUnlockedRef = useRef(maxUnlockedLevel);

  const CHAPTER_DISTANCE = 1550; // ~4.5-5 seconds per chapter across 10 chapters per level

  useEffect(() => {
    soundRef.current = soundOn;
  }, [soundOn]);
  useEffect(() => {
    highScoreRef.current = highScore;
  }, [highScore]);
  useEffect(() => {
    maxUnlockedRef.current = maxUnlockedLevel;
  }, [maxUnlockedLevel]);

  const initLevel = useCallback((targetLevel: number, keepScore: boolean) => {
    const clampedLvl = Math.min(5, Math.max(1, targetLevel));
    levelRef.current = clampedLvl;
    chapterRef.current = 1;
    distanceInChapterRef.current = 0;
    obstaclesRef.current = [];
    coinsRef.current = [];
    particlesRef.current = [];
    spawnObsTimerRef.current = 1.0;
    spawnCoinTimerRef.current = 0.5;
    playerRef.current = {
      x: 110,
      y: 286,
      vy: 0,
      jumpsLeft: 2,
      sliding: false,
      slideTimer: 0,
      invulnTimer: 1.0,
      runCycle: 0,
    };

    if (!keepScore) {
      scoreRef.current = 0;
      livesRef.current = 3;
      setScore(0);
      setLives(3);
    }

    setLevel(clampedLvl);
    setChapter(1);
    setChapterProgressPct(0);
    setGameState('PLAYING');
  }, []);

  const startFromLevel = useCallback(
    (lvl = 1) => {
      initLevel(lvl, false);
      playRunTone(soundRef.current, 523.25, 0.1);
      onGameStarted();
    },
    [initLevel, onGameStarted]
  );

  const triggerJump = useCallback(() => {
    const p = playerRef.current;
    if (p.jumpsLeft > 0) {
      p.vy = -480;
      p.jumpsLeft -= 1;
      p.sliding = false;
      p.slideTimer = 0;
      playRunTone(soundRef.current, 440, 0.06);
    }
  }, []);

  const triggerSlide = useCallback((active: boolean) => {
    const p = playerRef.current;
    if (active) {
      p.sliding = true;
      p.slideTimer = 0.55;
      if (p.y < 286) {
        p.vy = Math.max(p.vy, 380); // Fast drop into slide
      }
    } else {
      p.sliding = false;
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (gameState !== 'PLAYING') return;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === ' ') {
        e.preventDefault();
        triggerJump();
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        triggerSlide(true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        triggerSlide(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [gameState, triggerJump, triggerSlide]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let lastTs = performance.now();

    const addBurst = (x: number, y: number, color: string, label?: string) => {
      for (let i = 0; i < 6; i++) {
        const ang = (Math.PI * 2 * i) / 6;
        particlesRef.current.push({
          x,
          y,
          vx: Math.cos(ang) * (70 + Math.random() * 60),
          vy: Math.sin(ang) * (70 + Math.random() * 60),
          life: 0.4,
          color,
        });
      }
      if (label) {
        particlesRef.current.push({ x, y: y - 16, vx: 0, vy: -35, life: 0.85, color, label });
      }
    };

    const loop = (now: number) => {
      const dt = Math.min(0.045, (now - lastTs) / 1000);
      lastTs = now;

      const W = canvas.width;
      const H = canvas.height;
      const groundY = 286;
      const lvl = levelRef.current;
      const theme = LEVEL_THEMES[lvl - 1] ?? LEVEL_THEMES[0];
      const p = playerRef.current;

      if (gameState === 'PLAYING') {
        const speed = theme.speed + (chapterRef.current - 1) * 14;
        p.runCycle += dt * (speed / 35);
        if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
        if (p.slideTimer > 0) {
          p.slideTimer = Math.max(0, p.slideTimer - dt);
          if (p.slideTimer === 0) p.sliding = false;
        }

        // Gravity
        p.vy += 1280 * dt;
        p.y += p.vy * dt;
        if (p.y >= groundY) {
          p.y = groundY;
          p.vy = 0;
          p.jumpsLeft = 2;
        }

        // Chapter Progression (10 Chapters per Level)
        distanceInChapterRef.current += speed * dt;
        scoreRef.current += Math.round(speed * dt * 0.15);
        setScore(scoreRef.current);
        setChapterProgressPct(
          Math.min(100, Math.round((distanceInChapterRef.current / CHAPTER_DISTANCE) * 100))
        );

        if (distanceInChapterRef.current >= CHAPTER_DISTANCE) {
          distanceInChapterRef.current = 0;
          if (chapterRef.current >= 10) {
            const nextLvl = Math.min(5, lvl + 1);
            scoreRef.current += lvl * 500;
            setScore(scoreRef.current);
            onNewRecord(scoreRef.current, Math.max(maxUnlockedRef.current, nextLvl));
            playRunTone(soundRef.current, 880, 0.22);
            setGameState(lvl >= 5 ? 'ALL_COMPLETE' : 'LEVEL_PASS');
          } else {
            chapterRef.current += 1;
            setChapter(chapterRef.current);
            scoreRef.current += 150;
            setScore(scoreRef.current);
            addBurst(p.x + 40, p.y - 45, theme.accent, `CHAPTER ${chapterRef.current}!`);
            playRunTone(soundRef.current, 659.25, 0.12);
          }
        }

        // Spawn obstacles
        spawnObsTimerRef.current -= dt;
        if (spawnObsTimerRef.current <= 0) {
          spawnObsTimerRef.current = Math.max(0.68, 1.45 - lvl * 0.12 - chapterRef.current * 0.03) + Math.random() * 0.45;
          const roll = Math.random();
          if (roll < 0.32 && (lvl >= 2 || chapterRef.current >= 3)) {
            // High flying drone (slide under or double jump over)
            obstaclesRef.current.push({
              id: nextIdRef.current++,
              x: W + 30,
              y: groundY - 56,
              w: 36,
              h: 22,
              kind: 'drone',
            });
          } else if (roll < 0.65) {
            obstaclesRef.current.push({
              id: nextIdRef.current++,
              x: W + 30,
              y: groundY - 36,
              w: 28,
              h: 36,
              kind: 'crate',
            });
          } else {
            obstaclesRef.current.push({
              id: nextIdRef.current++,
              x: W + 30,
              y: groundY - 48,
              w: 24,
              h: 48,
              kind: 'spike',
            });
          }
        }

        // Spawn coins
        spawnCoinTimerRef.current -= dt;
        if (spawnCoinTimerRef.current <= 0) {
          spawnCoinTimerRef.current = 0.8 + Math.random() * 0.5;
          const heightOffset = Math.random() < 0.5 ? 24 : 84;
          coinsRef.current.push({
            id: nextIdRef.current++,
            x: W + 24,
            y: groundY - heightOffset,
            radius: 10,
            collected: false,
          });
        }

        const pW = p.sliding ? 30 : 24;
        const pH = p.sliding ? 22 : 46;
        const pLeft = p.x - pW / 2 + 4;
        const pRight = p.x + pW / 2 - 4;
        const pTop = p.y - pH + 4;
        const pBottom = p.y - 2;

        // Move & check coins
        const nextCoins: RunnerCoin[] = [];
        for (const coin of coinsRef.current) {
          coin.x -= speed * dt;
          if (!coin.collected) {
            const cx = Math.max(pLeft, Math.min(pRight, coin.x));
            const cy = Math.max(pTop, Math.min(pBottom, coin.y));
            if (Math.hypot(coin.x - cx, coin.y - cy) < coin.radius + 4) {
              coin.collected = true;
              scoreRef.current += 30;
              setScore(scoreRef.current);
              addBurst(coin.x, coin.y, '#F2B705', '+30');
              playRunTone(soundRef.current, 784, 0.06);
              continue;
            }
          }
          if (coin.x > -24 && !coin.collected) nextCoins.push(coin);
        }
        coinsRef.current = nextCoins;

        // Move & check obstacles
        const nextObs: RunnerObstacle[] = [];
        for (const ob of obstaclesRef.current) {
          ob.x -= speed * dt;
          const hit =
            pRight > ob.x + 3 &&
            pLeft < ob.x + ob.w - 3 &&
            pBottom > ob.y + 3 &&
            pTop < ob.y + ob.h - 3;

          if (hit && p.invulnTimer <= 0) {
            livesRef.current -= 1;
            setLives(livesRef.current);
            p.invulnTimer = 1.25;
            addBurst(p.x, p.y - 24, '#FB7185', 'OUCH!');
            playRunTone(soundRef.current, 150, 0.16, 'sawtooth');
            if (livesRef.current <= 0) {
              onNewRecord(scoreRef.current, maxUnlockedRef.current);
              setGameState('GAME_OVER');
            }
            continue;
          }

          if (ob.x + ob.w > -30) nextObs.push(ob);
        }
        obstaclesRef.current = nextObs;
      }

      // Particles update
      particlesRef.current = particlesRef.current
        .map((pt) => ({ ...pt, x: pt.x + pt.vx * dt, y: pt.y + pt.vy * dt, life: pt.life - dt }))
        .filter((pt) => pt.life > 0);

      // Draw Sky
      ctx.fillStyle = theme.sky;
      ctx.fillRect(0, 0, W, H);

      // Moving horizon skyline lines
      const offset = (now * 0.12) % 80;
      ctx.strokeStyle = 'rgba(255,255,255,0.04)';
      ctx.lineWidth = 1;
      for (let gx = -offset; gx < W; gx += 80) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, groundY);
        ctx.stroke();
      }

      // Draw Chapter Flag Marker near end of chapter
      if (distanceInChapterRef.current > CHAPTER_DISTANCE * 0.72) {
        const remRatio = Math.max(0, (CHAPTER_DISTANCE - distanceInChapterRef.current) / (CHAPTER_DISTANCE * 0.28));
        const gateX = Math.max(p.x + 12, p.x + remRatio * 420);
        ctx.strokeStyle = theme.accent;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(gateX, groundY);
        ctx.lineTo(gateX, groundY - 95);
        ctx.stroke();
        ctx.fillStyle = theme.accent;
        ctx.fillRect(gateX, groundY - 95, 58, 22);
        ctx.fillStyle = '#09090B';
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`CH ${chapterRef.current}`, gateX + 29, groundY - 80);
      }

      // Ground
      ctx.fillStyle = theme.ground;
      ctx.fillRect(0, groundY, W, H - groundY);
      ctx.fillStyle = theme.accent;
      ctx.fillRect(0, groundY, W, 3);

      // Coins
      for (const c of coinsRef.current) {
        ctx.fillStyle = '#F2B705';
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#09090B';
        ctx.beginPath();
        ctx.arc(c.x, c.y, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Obstacles
      for (const ob of obstaclesRef.current) {
        if (ob.kind === 'drone') {
          ctx.fillStyle = '#FB7185';
          ctx.beginPath();
          ctx.roundRect(ob.x, ob.y, ob.w, ob.h, 8);
          ctx.fill();
          ctx.fillStyle = '#09090B';
          ctx.fillRect(ob.x + 8, ob.y + 7, 20, 6);
        } else if (ob.kind === 'crate') {
          ctx.fillStyle = '#F97316';
          ctx.beginPath();
          ctx.roundRect(ob.x, ob.y, ob.w, ob.h, 4);
          ctx.fill();
          ctx.strokeStyle = '#09090B';
          ctx.lineWidth = 2;
          ctx.strokeRect(ob.x + 4, ob.y + 4, ob.w - 8, ob.h - 8);
        } else {
          ctx.fillStyle = '#EF4444';
          ctx.beginPath();
          ctx.moveTo(ob.x, ob.y + ob.h);
          ctx.lineTo(ob.x + ob.w / 2, ob.y);
          ctx.lineTo(ob.x + ob.w, ob.y + ob.h);
          ctx.closePath();
          ctx.fill();
        }
      }

      // Runner Hero
      ctx.save();
      ctx.translate(p.x, p.y);
      if (p.invulnTimer > 0 && Math.floor(now / 80) % 2 === 0) {
        ctx.globalAlpha = 0.5;
      }

      if (p.sliding) {
        ctx.fillStyle = theme.accent;
        ctx.beginPath();
        ctx.roundRect(-16, -20, 32, 16, 6);
        ctx.fill();
        ctx.fillStyle = '#FDE68A';
        ctx.beginPath();
        ctx.arc(12, -16, 7, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const legSwing = p.y >= groundY - 2 ? Math.sin(p.runCycle) * 8 : 5;
        // Legs
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-2, -16);
        ctx.lineTo(-2 + legSwing, -2);
        ctx.moveTo(2, -16);
        ctx.lineTo(2 - legSwing, -2);
        ctx.stroke();

        // Body
        ctx.fillStyle = theme.accent;
        ctx.beginPath();
        ctx.roundRect(-9, -36, 18, 22, 5);
        ctx.fill();

        // Head
        ctx.fillStyle = '#FDE68A';
        ctx.beginPath();
        ctx.arc(0, -44, 7.5, 0, Math.PI * 2);
        ctx.fill();

        // Streaming Scarf
        ctx.fillStyle = '#EF4444';
        ctx.fillRect(-16, -36, 10, 4);
      }
      ctx.restore();

      // Particles
      for (const pt of particlesRef.current) {
        ctx.globalAlpha = Math.max(0, pt.life * 2);
        if (pt.label) {
          ctx.fillStyle = pt.color;
          ctx.font = 'bold 12px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(pt.label, pt.x, pt.y);
        } else {
          ctx.fillStyle = pt.color;
          ctx.fillRect(pt.x - 2, pt.y - 2, 4, 4);
        }
      }
      ctx.globalAlpha = 1;

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [gameState, onNewRecord]);

  const currentTheme = LEVEL_THEMES[level - 1] ?? LEVEL_THEMES[0];

  return (
    <div className="rounded-2xl border border-white/10 bg-[#131317] p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div>
          <h3 className="font-display text-lg font-semibold text-[#F4F4F5]">
            Sprint Runner · 5 Levels &amp; 10 Chapters Each
          </h3>
          <p className="text-xs text-zinc-400">
            Jump &amp; slide through 10 chapters to pass each level across 5 escalating worlds.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs font-mono tabular-nums">
          <span className="text-[#F2B705]">Level: {level}/5</span>
          <span className="text-emerald-400">Chapter: {chapter}/10</span>
          <span className="text-zinc-200">Score: {score}</span>
          <span className="text-rose-400">Lives: {'♥'.repeat(Math.max(0, lives)) || '0'}</span>
          {gameState === 'PLAYING' && (
            <button
              type="button"
              onClick={() => setGameState('PAUSED')}
              className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-[#09090B] px-3 py-1.5 font-sans text-xs font-medium text-zinc-200 hover:border-[#F2B705]/50"
            >
              <Pause className="h-3.5 w-3.5" />
              <span>Pause</span>
            </button>
          )}
        </div>
      </div>

      {/* 5 Levels + 10 Chapters Progress Strip */}
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[11px] font-medium text-zinc-400">Levels:</span>
          {[1, 2, 3, 4, 5].map((lvlNum) => {
            const unlocked = lvlNum <= maxUnlockedLevel;
            const current = lvlNum === level;
            return (
              <button
                key={lvlNum}
                type="button"
                disabled={!unlocked}
                onClick={() => startFromLevel(lvlNum)}
                className={`h-7 rounded px-2.5 font-mono text-[11px] font-semibold tabular-nums transition-colors ${
                  current
                    ? 'bg-[#F2B705] text-[#09090B]'
                    : unlocked
                      ? 'border border-white/15 bg-[#09090B] text-zinc-300 hover:border-[#F2B705]/50'
                      : 'bg-[#09090B]/50 text-zinc-600 opacity-60 cursor-not-allowed'
                }`}
              >
                L{lvlNum}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5">
          <span className="text-[11px] text-zinc-400">Chapters:</span>
          {Array.from({ length: 10 }, (_, i) => i + 1).map((chNum) => (
            <span
              key={chNum}
              className={`flex h-5 w-5 items-center justify-center rounded font-mono text-[10px] font-semibold tabular-nums ${
                chNum < chapter || gameState === 'LEVEL_PASS' || gameState === 'ALL_COMPLETE'
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : chNum === chapter
                    ? 'bg-[#F2B705] text-[#09090B]'
                    : 'bg-[#09090B] text-zinc-600'
              }`}
            >
              {chNum}
            </span>
          ))}
        </div>
      </div>

      {/* Chapter Progress Bar */}
      <div className="mt-3 flex items-center gap-3 text-[11px] text-zinc-400">
        <span className="font-medium text-zinc-300 whitespace-nowrap">{currentTheme.name}</span>
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#09090B]">
          <div
            className="h-full transition-all duration-150"
            style={{ width: `${chapterProgressPct}%`, backgroundColor: currentTheme.accent }}
          />
        </div>
        <span className="font-mono tabular-nums">{chapterProgressPct}%</span>
      </div>

      <div className="relative mt-4 overflow-hidden rounded-xl border border-white/10 bg-[#09090B]">
        <canvas
          ref={canvasRef}
          width={680}
          height={330}
          onPointerDown={() => {
            if (gameState === 'PLAYING') triggerJump();
          }}
          className="block h-auto w-full touch-none cursor-pointer"
        />

        {gameState !== 'PLAYING' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/82 p-6 text-center backdrop-blur-[2px]">
            {gameState === 'TITLE_MENU' && (
              <>
                <Flag className="h-9 w-9 text-[#F2B705]" />
                <h4 className="mt-3 font-display text-2xl font-bold text-white">
                  Sprint Runner: 5 Levels × 10 Chapters
                </h4>
                <p className="mt-2 max-w-md text-xs leading-relaxed text-zinc-300">
                  Dash forward, jump over crates &amp; spikes (double-jump enabled), and slide under
                  flying drones! Complete all 10 Chapters to pass each of the 5 Levels.
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => startFromLevel(1)}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#F2B705] px-6 py-3 text-sm font-semibold text-[#09090B] hover:bg-[#F5C531]"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    <span>Start Level 1 · Chapter 1</span>
                  </button>
                  {maxUnlockedLevel > 1 && (
                    <button
                      type="button"
                      onClick={() => startFromLevel(maxUnlockedLevel)}
                      className="rounded-xl border border-[#F2B705]/40 bg-[#F2B705]/10 px-5 py-3 text-xs font-semibold text-[#F2B705]"
                    >
                      Continue Level {maxUnlockedLevel}
                    </button>
                  )}
                </div>
              </>
            )}

            {gameState === 'PAUSED' && (
              <>
                <h4 className="font-display text-2xl font-bold text-white">
                  Level {level} · Chapter {chapter} Paused
                </h4>
                <div className="mt-5 flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setGameState('PLAYING')}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#F2B705] px-5 py-2.5 text-xs font-semibold text-[#09090B]"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    <span>Resume Run</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => startFromLevel(level)}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-[#131317] px-5 py-2.5 text-xs font-semibold text-zinc-200"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Restart Level</span>
                  </button>
                </div>
              </>
            )}

            {gameState === 'LEVEL_PASS' && (
              <>
                <Trophy className="h-9 w-9 text-[#F2B705]" />
                <h4 className="mt-3 font-display text-2xl font-bold text-white">
                  Level {level} Passed! All 10 Chapters Complete!
                </h4>
                <p className="mt-1 font-mono text-xs text-emerald-400 tabular-nums">
                  Score: {score} · Unlocking Level {level + 1} of 5
                </p>
                <button
                  type="button"
                  onClick={() => initLevel(level + 1, true)}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#F2B705] px-6 py-3 text-sm font-semibold text-[#09090B] hover:bg-[#F5C531]"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>Start Level {level + 1} (Chapter 1/10)</span>
                </button>
              </>
            )}

            {gameState === 'ALL_COMPLETE' && (
              <>
                <Crown className="h-10 w-10 text-[#F2B705]" />
                <h4 className="mt-3 font-display text-2xl font-bold text-white">
                  All 5 Levels &amp; 50 Chapters Completed!
                </h4>
                <p className="mt-1 font-mono text-xs text-[#F2B705] tabular-nums">
                  Grand Final Score: {score}
                </p>
                <button
                  type="button"
                  onClick={() => startFromLevel(1)}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#F2B705] px-6 py-3 text-sm font-semibold text-[#09090B]"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Run Again From Level 1</span>
                </button>
              </>
            )}

            {gameState === 'GAME_OVER' && (
              <>
                <Flag className="h-9 w-9 text-rose-400" />
                <h4 className="mt-3 font-display text-2xl font-bold text-white">
                  Run Ended on Level {level} · Chapter {chapter}/10
                </h4>
                <p className="mt-1 font-mono text-xs text-[#F2B705] tabular-nums">
                  Score: {score} · Best Score: {Math.max(score, highScore)}
                </p>
                <button
                  type="button"
                  onClick={() => startFromLevel(level)}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#F2B705] px-6 py-3 text-sm font-semibold text-[#09090B]"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Retry Level {level}</span>
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="grid flex-1 grid-cols-2 gap-3 sm:max-w-xs">
          <button
            type="button"
            onPointerDown={() => {
              if (gameState === 'PLAYING') triggerJump();
            }}
            className="min-h-[44px] rounded-xl border border-[#F2B705]/40 bg-[#F2B705]/15 text-xs font-semibold text-[#F2B705] active:bg-[#F2B705] active:text-[#09090B]"
          >
            ▲ Jump (2x Jump)
          </button>
          <button
            type="button"
            onPointerDown={() => {
              if (gameState === 'PLAYING') triggerSlide(true);
            }}
            onPointerUp={() => triggerSlide(false)}
            onPointerLeave={() => triggerSlide(false)}
            className="min-h-[44px] rounded-xl border border-white/15 bg-[#09090B] text-xs font-semibold text-zinc-200 active:bg-sky-500 active:text-white"
          >
            ▼ Slide / Duck
          </button>
        </div>
        <span className="hidden text-xs text-zinc-500 sm:inline">
          Tap screen or Space / W / Up to Jump · S / Down to Slide under Drones
        </span>
      </div>
    </div>
  );
}
