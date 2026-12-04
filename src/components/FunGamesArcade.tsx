import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Code2,
  Crown,
  Gamepad2,
  Link as LinkIcon,
  ListChecks,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Shield,
  Trash2,
  Trophy,
  Volume2,
  VolumeX,
  X,
  XCircle,
  Zap,
} from 'lucide-react';
import { Fighter25Game } from './Fighter25Game';
import { Runner5LevelsGame } from './Runner5LevelsGame';
import { SonicShadowGame } from './SonicShadowGame';
import { PopularGamesHub } from './PopularGamesHub';
import {
  getStoredViewerName,
  getVisitorId,
  setStoredViewerName,
  trackActivity,
} from '../utils/activityTracker';

export type MiniGameId =
  | 'sonic'
  | 'strongman'
  | 'fighter25'
  | 'runner'
  | 'popular'
  | 'custom';

export interface CustomTriviaQuestion {
  prompt: string;
  options: string[];
  answerIdx: number;
}

export interface CustomGameItem {
  id: string;
  title: string;
  creator: string;
  mode: 'html' | 'trivia' | 'link';
  description: string;
  htmlCode?: string;
  gameUrl?: string;
  questions?: CustomTriviaQuestion[];
  posterAccent: string;
  posterTone: string;
  visitorId?: string;
  createdAt: string;
}

interface FunGamesArcadeProps {
  selectedGame?: MiniGameId;
  selectTriggerKey?: number;
  onActivityTracked?: () => void;
  openCreateInitially?: boolean;
}

interface ArcadeRecords {
  sonicHigh: number;
  sonicBestFriends: number;
  sonicShadowWins: number;
  strongmanHigh: number;
  strongmanMaxLevel: number;
  fighter25High: number;
  fighter25MaxLevel: number;
  runnerHigh: number;
  runnerMaxLevel: number;
  popularHigh: number;
}

const RECORDS_STORAGE_KEY = 'myreel_arcade_records';

const HTML_GAME_TEMPLATES: Record<string, { label: string; title: string; code: string }> = {
  dodge: {
    label: 'Star Dodge',
    title: 'Star Dodge Arcade',
    code: `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: #09090b; color: #f4f4f5; font-family: system-ui, sans-serif; display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100vh; overflow: hidden; }
  canvas { border: 1px solid rgba(255,255,255,0.15); border-radius: 12px; background: #131317; max-width: 96vw; touch-action: none; }
  #hud { margin-bottom: 10px; font-size: 14px; font-weight: 600; color: #f2b705; }
</style>
</head>
<body>
  <div id="hud">Score: <span id="score">0</span> &nbsp;|&nbsp; Move mouse or drag to dodge</div>
  <canvas id="c" width="520" height="320"></canvas>
  <script>
    const c = document.getElementById('c');
    const ctx = c.getContext('2d');
    const scoreEl = document.getElementById('score');
    let px = 260, score = 0, over = false;
    const rocks = [];
    function move(clientX) {
      const r = c.getBoundingClientRect();
      px = Math.max(20, Math.min(c.width - 20, ((clientX - r.left) / r.width) * c.width));
    }
    c.addEventListener('pointermove', (e) => move(e.clientX));
    c.addEventListener('pointerdown', (e) => {
      if (over) { rocks.length = 0; score = 0; over = false; }
      move(e.clientX);
    });
    setInterval(() => {
      if (!over) rocks.push({ x: Math.random() * (c.width - 20) + 10, y: -15, vy: 2.5 + Math.random() * 2.5 });
    }, 450);
    function loop() {
      ctx.fillStyle = '#131317';
      ctx.fillRect(0, 0, c.width, c.height);
      if (!over) {
        score++;
        scoreEl.textContent = score;
        for (let i = rocks.length - 1; i >= 0; i--) {
          const r = rocks[i];
          r.y += r.vy;
          ctx.fillStyle = '#fb7185';
          ctx.beginPath(); ctx.arc(r.x, r.y, 10, 0, Math.PI * 2); ctx.fill();
          if (Math.hypot(r.x - px, r.y - (c.height - 28)) < 22) over = true;
          if (r.y > c.height + 20) rocks.splice(i, 1);
        }
      } else {
        ctx.fillStyle = '#f4f4f5';
        ctx.font = 'bold 20px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Game Over! Click to Restart', c.width / 2, c.height / 2);
      }
      ctx.fillStyle = '#f2b705';
      ctx.beginPath(); ctx.arc(px, c.height - 28, 12, 0, Math.PI * 2); ctx.fill();
      requestAnimationFrame(loop);
    }
    loop();
  </script>
</body>
</html>`,
  },
  clicker: {
    label: 'Target Rush',
    title: 'Gold Target Rush',
    code: `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  body { background: #09090b; color: #f4f4f5; font-family: system-ui, sans-serif; display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100vh; margin: 0; }
  #arena { position: relative; width: 480px; max-width: 92vw; height: 280px; border: 1px solid rgba(255,255,255,0.15); border-radius: 14px; background: #131317; overflow: hidden; }
  #target { position: absolute; width: 44px; height: 44px; border-radius: 999px; background: #f2b705; border: none; cursor: pointer; font-weight: bold; color: #09090b; }
  #bar { margin-bottom: 10px; font-size: 14px; font-weight: 600; color: #f2b705; }
</style>
</head>
<body>
  <div id="bar">Score: <span id="s">0</span></div>
  <div id="arena"><button id="target">★</button></div>
  <script>
    const btn = document.getElementById('target');
    const arena = document.getElementById('arena');
    const s = document.getElementById('s');
    let score = 0;
    function jump() {
      btn.style.left = Math.random() * (arena.clientWidth - 52) + 'px';
      btn.style.top = Math.random() * (arena.clientHeight - 52) + 'px';
    }
    btn.addEventListener('click', () => {
      score += 10;
      s.textContent = score;
      jump();
    });
    jump();
  </script>
</body>
</html>`,
  },
  pong: {
    label: 'Paddle Bounce',
    title: 'Neon Paddle Bounce',
    code: `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  body { background: #09090b; color: #f4f4f5; font-family: system-ui, sans-serif; display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100vh; margin: 0; }
  canvas { border: 1px solid rgba(255,255,255,0.15); border-radius: 12px; background: #131317; max-width: 95vw; touch-action: none; }
  p { margin-bottom: 8px; font-size: 13px; color: #f2b705; font-weight: 600; }
</style>
</head>
<body>
  <p>Bounces: <span id="b">0</span></p>
  <canvas id="c" width="520" height="300"></canvas>
  <script>
    const c = document.getElementById('c'), ctx = c.getContext('2d'), b = document.getElementById('b');
    let px = 220, bx = 260, by = 100, vx = 3.2, vy = 3.2, hits = 0;
    c.addEventListener('pointermove', (e) => {
      const r = c.getBoundingClientRect();
      px = Math.max(0, Math.min(c.width - 90, ((e.clientX - r.left) / r.width) * c.width - 45));
    });
    function draw() {
      ctx.fillStyle = '#131317'; ctx.fillRect(0, 0, c.width, c.height);
      bx += vx; by += vy;
      if (bx < 8 || bx > c.width - 8) vx *= -1;
      if (by < 8) vy *= -1;
      if (by > c.height - 26 && bx >= px && bx <= px + 90 && vy > 0) {
        vy = -Math.abs(vy) * 1.03; hits++; b.textContent = hits;
      }
      if (by > c.height + 12) { bx = 260; by = 80; vx = 3.2; vy = 3.2; hits = 0; b.textContent = 0; }
      ctx.fillStyle = '#f2b705'; ctx.fillRect(px, c.height - 18, 90, 10);
      ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(bx, by, 8, 0, Math.PI * 2); ctx.fill();
      requestAnimationFrame(draw);
    }
    draw();
  </script>
</body>
</html>`,
  },
};

function loadArcadeRecords(): ArcadeRecords {
  try {
    const raw = localStorage.getItem(RECORDS_STORAGE_KEY);
    if (!raw) {
      return {
        sonicHigh: 0,
        sonicBestFriends: 0,
        sonicShadowWins: 0,
        strongmanHigh: 0,
        strongmanMaxLevel: 1,
        fighter25High: 0,
        fighter25MaxLevel: 1,
        runnerHigh: 0,
        runnerMaxLevel: 1,
        popularHigh: 0,
      };
    }
    const parsed = JSON.parse(raw) as Partial<ArcadeRecords>;
    return {
      sonicHigh: Number(parsed.sonicHigh) || 0,
      sonicBestFriends: Math.min(7, Math.max(0, Number(parsed.sonicBestFriends) || 0)),
      sonicShadowWins: Number(parsed.sonicShadowWins) || 0,
      strongmanHigh: Number(parsed.strongmanHigh) || 0,
      strongmanMaxLevel: Math.min(20, Math.max(1, Number(parsed.strongmanMaxLevel) || 1)),
      fighter25High: Number(parsed.fighter25High) || 0,
      fighter25MaxLevel: Math.min(10, Math.max(1, Number(parsed.fighter25MaxLevel) || 1)),
      runnerHigh: Number(parsed.runnerHigh) || 0,
      runnerMaxLevel: Math.min(5, Math.max(1, Number(parsed.runnerMaxLevel) || 1)),
      popularHigh: Number(parsed.popularHigh) || 0,
    };
  } catch {
    return {
      sonicHigh: 0,
      sonicBestFriends: 0,
      sonicShadowWins: 0,
      strongmanHigh: 0,
      strongmanMaxLevel: 1,
      fighter25High: 0,
      fighter25MaxLevel: 1,
      runnerHigh: 0,
      runnerMaxLevel: 1,
      popularHigh: 0,
    };
  }
}

function saveArcadeRecords(records: ArcadeRecords) {
  try {
    localStorage.setItem(RECORDS_STORAGE_KEY, JSON.stringify(records));
  } catch {
    // ignore storage quota errors
  }
}

function playSynthTone(
  enabled: boolean,
  freq: number,
  durationSec = 0.08,
  type: OscillatorType = 'triangle',
  volume = 0.08
) {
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
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + durationSec);
    osc.onended = () => {
      ctx.close().catch(() => {});
    };
  } catch {
    // ignore browser audio restrictions
  }
}

// ---------- Game 0 (Headline): Strongman Rescue — 10 People & 20 Levels ----------
interface PlatformDef {
  x: number;
  y: number;
  w: number;
}

interface PersonToSave {
  id: number;
  x: number;
  y: number;
  saved: boolean;
  bobPhase: number;
  shirtColor: string;
}

interface StrongmanHazard {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  kind: 'boulder' | 'drone';
}

interface StrongmanParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  label?: string;
}

const PERSON_COLORS = ['#38BDF8', '#34D399', '#FB7185', '#A78BFA', '#FBBF24'];

function buildLevelLayout(levelNum: number): {
  platforms: PlatformDef[];
  people: PersonToSave[];
} {
  // 20 progressively arranged platform layouts with 10 people to save per level
  const variant = (levelNum - 1) % 4;
  const platforms: PlatformDef[] = [{ x: 0, y: 344, w: 680 }];

  if (variant === 0) {
    platforms.push(
      { x: 40, y: 268, w: 150 },
      { x: 265, y: 238, w: 150 },
      { x: 490, y: 268, w: 150 },
      { x: 140, y: 162, w: 160 },
      { x: 380, y: 162, w: 160 },
      { x: 255, y: 92, w: 170 }
    );
  } else if (variant === 1) {
    platforms.push(
      { x: 35, y: 274, w: 140 },
      { x: 205, y: 215, w: 130 },
      { x: 375, y: 215, w: 130 },
      { x: 520, y: 274, w: 125 },
      { x: 95, y: 138, w: 170 },
      { x: 415, y: 138, w: 170 }
    );
  } else if (variant === 2) {
    platforms.push(
      { x: 60, y: 278, w: 175 },
      { x: 445, y: 278, w: 175 },
      { x: 245, y: 218, w: 190 },
      { x: 60, y: 148, w: 155 },
      { x: 465, y: 148, w: 155 },
      { x: 255, y: 92, w: 170 }
    );
  } else {
    platforms.push(
      { x: 45, y: 276, w: 130 },
      { x: 205, y: 252, w: 120 },
      { x: 365, y: 252, w: 120 },
      { x: 515, y: 276, w: 120 },
      { x: 115, y: 166, w: 150 },
      { x: 415, y: 166, w: 150 },
      { x: 265, y: 98, w: 150 }
    );
  }

  // Place exactly 10 people across the ground and upper platforms
  const spawnSlots: Array<{ x: number; y: number }> = [];
  const upperPlatforms = platforms.slice(1);
  for (let i = 0; i < 8; i++) {
    const plat = upperPlatforms[i % upperPlatforms.length];
    const offset = i >= upperPlatforms.length ? plat.w * 0.72 : plat.w * 0.28;
    spawnSlots.push({ x: plat.x + offset, y: plat.y });
  }
  spawnSlots.push({ x: 110, y: 344 }, { x: 570, y: 344 });

  const people: PersonToSave[] = spawnSlots.slice(0, 10).map((slot, idx) => ({
    id: idx + 1,
    x: slot.x,
    y: slot.y,
    saved: false,
    bobPhase: idx * 0.65,
    shirtColor: PERSON_COLORS[(idx + levelNum) % PERSON_COLORS.length],
  }));

  return { platforms, people };
}

function StrongmanRescueGame({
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
    'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'LEVEL_CLEAR' | 'GAME_OVER' | 'VICTORY_ALL_20'
  >('TITLE_MENU');
  const [level, setLevel] = useState(1);
  const [score, setScore] = useState(0);
  const [savedCount, setSavedCount] = useState(0);
  const [strengthShields, setStrengthShields] = useState(3);
  const [smashCooldownPct, setSmashCooldownPct] = useState(100);

  const keysRef = useRef({ left: false, right: false, jump: false, smash: false });
  const playerRef = useRef({
    x: 340,
    y: 310,
    vx: 0,
    vy: 0,
    facing: 1,
    onGround: false,
    jumpsLeft: 2,
    smashTimer: 0,
    smashCooldown: 0,
    invulnTimer: 0,
  });
  const levelDataRef = useRef(buildLevelLayout(1));
  const hazardsRef = useRef<StrongmanHazard[]>([]);
  const particlesRef = useRef<StrongmanParticle[]>([]);
  const spawnTimerRef = useRef(0);
  const nextHazardIdRef = useRef(1);
  const scoreRef = useRef(0);
  const levelRef = useRef(1);
  const shieldsRef = useRef(3);
  const soundOnRef = useRef(soundOn);
  const highScoreRef = useRef(highScore);
  const maxUnlockedRef = useRef(maxUnlockedLevel);

  useEffect(() => {
    soundOnRef.current = soundOn;
  }, [soundOn]);
  useEffect(() => {
    highScoreRef.current = highScore;
  }, [highScore]);
  useEffect(() => {
    maxUnlockedRef.current = maxUnlockedLevel;
  }, [maxUnlockedLevel]);

  const initLevel = useCallback((targetLevel: number, keepScore: boolean) => {
    const clamped = Math.min(20, Math.max(1, targetLevel));
    levelRef.current = clamped;
    levelDataRef.current = buildLevelLayout(clamped);
    hazardsRef.current = [];
    particlesRef.current = [];
    spawnTimerRef.current = 0;

    // On harder levels (5+), add fast horizontal patrol drones scaled with level
    const droneCount = clamped >= 14 ? 3 : clamped >= 7 ? 2 : clamped >= 3 ? 1 : 0;
    for (let d = 0; d < droneCount; d++) {
      hazardsRef.current.push({
        id: nextHazardIdRef.current++,
        x: 120 + d * 210,
        y: 120 + (d % 2) * 100,
        vx: (d % 2 === 0 ? 1 : -1) * (105 + clamped * 9),
        vy: 0,
        radius: 13,
        kind: 'drone',
      });
    }

    playerRef.current = {
      x: 340,
      y: 310,
      vx: 0,
      vy: 0,
      facing: 1,
      onGround: false,
      jumpsLeft: 2,
      smashTimer: 0,
      smashCooldown: 0,
      invulnTimer: 1.0,
    };

    if (!keepScore) {
      scoreRef.current = 0;
      shieldsRef.current = 3;
      setScore(0);
      setStrengthShields(3);
    }

    setLevel(clamped);
    setSavedCount(0);
    setSmashCooldownPct(100);
    setGameState('PLAYING');
  }, []);

  const startFromLevel = useCallback(
    (startLvl = 1) => {
      initLevel(startLvl, false);
      playSynthTone(soundOnRef.current, 523.25, 0.12, 'triangle', 0.08);
      onGameStarted();
    },
    [initLevel, onGameStarted]
  );

  const triggerJump = useCallback(() => {
    const p = playerRef.current;
    if (p.jumpsLeft > 0) {
      p.vy = -445;
      p.onGround = false;
      p.jumpsLeft -= 1;
      playSynthTone(soundOnRef.current, 420, 0.07, 'triangle', 0.06);
    }
  }, []);

  const triggerSmash = useCallback(() => {
    const p = playerRef.current;
    if (p.smashCooldown > 0) return;
    p.smashTimer = 0.28;
    p.smashCooldown = 1.2;
    playSynthTone(soundOnRef.current, 210, 0.12, 'square', 0.08);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (gameState !== 'PLAYING') return;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        keysRef.current.left = true;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        keysRef.current.right = true;
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === ' ') {
        e.preventDefault();
        if (!keysRef.current.jump) {
          keysRef.current.jump = true;
          triggerJump();
        }
      } else if (e.key === 'f' || e.key === 'F' || e.key === 'Shift') {
        triggerSmash();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        keysRef.current.left = false;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        keysRef.current.right = false;
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === ' ') {
        keysRef.current.jump = false;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [gameState, triggerJump, triggerSmash]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let lastTs = performance.now();

    const addBurst = (x: number, y: number, color: string, label?: string) => {
      for (let i = 0; i < 8; i++) {
        const angle = (Math.PI * 2 * i) / 8;
        particlesRef.current.push({
          x,
          y,
          vx: Math.cos(angle) * (70 + Math.random() * 80),
          vy: Math.sin(angle) * (70 + Math.random() * 80),
          life: 0.45,
          color,
        });
      }
      if (label) {
        particlesRef.current.push({
          x,
          y: y - 16,
          vx: 0,
          vy: -36,
          life: 0.75,
          color,
          label,
        });
      }
    };

    const loop = (now: number) => {
      const dt = Math.min(0.045, (now - lastTs) / 1000);
      lastTs = now;
      const W = canvas.width;
      const H = canvas.height;
      const p = playerRef.current;
      const lvl = levelRef.current;
      const { platforms, people } = levelDataRef.current;

      if (gameState === 'PLAYING') {
        if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
        if (p.smashTimer > 0) p.smashTimer = Math.max(0, p.smashTimer - dt);
        if (p.smashCooldown > 0) {
          p.smashCooldown = Math.max(0, p.smashCooldown - dt);
        }
        setSmashCooldownPct(Math.round(((1.2 - p.smashCooldown) / 1.2) * 100));

        const speed = 285;
        if (keysRef.current.left) {
          p.vx = -speed;
          p.facing = -1;
        } else if (keysRef.current.right) {
          p.vx = speed;
          p.facing = 1;
        } else {
          p.vx *= 0.75;
        }

        const prevY = p.y;
        p.vy += 1080 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        p.x = Math.max(18, Math.min(W - 18, p.x));
        p.onGround = false;

        // Land on platforms when descending
        for (const plat of platforms) {
          const halfW = 14;
          if (
            p.vy >= 0 &&
            p.x + halfW >= plat.x &&
            p.x - halfW <= plat.x + plat.w &&
            prevY <= plat.y + 4 &&
            p.y >= plat.y
          ) {
            p.y = plat.y;
            p.vy = 0;
            p.onGround = true;
            p.jumpsLeft = 2;
          }
        }
        if (p.y > H - 16) {
          p.y = H - 16;
          p.vy = 0;
          p.onGround = true;
          p.jumpsLeft = 2;
        }

        // Check rescue of all 10 people
        let newlySaved = 0;
        for (const person of people) {
          if (!person.saved) {
            const dist = Math.hypot(person.x - p.x, person.y - 12 - (p.y - 18));
            if (dist < 32) {
              person.saved = true;
              newlySaved += 1;
              scoreRef.current += 100 + lvl * 15;
              // Every person saved strengthens the hero (caps at 5 shields)!
              if (shieldsRef.current < 5 && person.id % 4 === 0) {
                shieldsRef.current += 1;
                setStrengthShields(shieldsRef.current);
              }
              addBurst(person.x, person.y - 18, '#34D399', 'SAVED!');
              playSynthTone(soundOnRef.current, 698.46, 0.1, 'triangle', 0.08);
            }
          }
        }

        const totalSavedNow = people.filter((pe) => pe.saved).length;
        if (newlySaved > 0) {
          setSavedCount(totalSavedNow);
          setScore(scoreRef.current);
          if (scoreRef.current > highScoreRef.current) {
            onNewRecord(scoreRef.current, maxUnlockedRef.current);
          }
        }

        if (totalSavedNow >= 10) {
          const nextLvl = Math.min(20, lvl + 1);
          const bonus = lvl * 200;
          scoreRef.current += bonus;
          setScore(scoreRef.current);
          onNewRecord(scoreRef.current, Math.max(maxUnlockedRef.current, nextLvl));
          playSynthTone(soundOnRef.current, 880, 0.2, 'triangle', 0.09);
          setGameState(lvl >= 20 ? 'VICTORY_ALL_20' : 'LEVEL_CLEAR');
        }

        // Spawn boulders scaled across all 20 levels
        spawnTimerRef.current += dt;
        const spawnEvery = Math.max(0.42, 1.35 - (lvl - 1) * 0.048);
        if (spawnTimerRef.current >= spawnEvery) {
          spawnTimerRef.current = 0;
          hazardsRef.current.push({
            id: nextHazardIdRef.current++,
            x: 24 + Math.random() * (W - 48),
            y: -18,
            vx: (Math.random() - 0.5) * (lvl * 4),
            vy: 135 + lvl * 9 + Math.random() * 45,
            radius: 13,
            kind: 'boulder',
          });
        }

        // Update hazards & check Strongman Smash or Damage
        const nextHazards: StrongmanHazard[] = [];
        for (const hz of hazardsRef.current) {
          hz.x += hz.vx * dt;
          hz.y += hz.vy * dt;

          if (hz.kind === 'drone') {
            if (hz.x < 24 || hz.x > W - 24) hz.vx *= -1;
          }

          const dToHero = Math.hypot(hz.x - p.x, hz.y - (p.y - 20));
          if (p.smashTimer > 0 && dToHero < 64) {
            // Smashed hazard!
            scoreRef.current += 40;
            setScore(scoreRef.current);
            addBurst(hz.x, hz.y, '#F2B705', '+40 SMASH');
            playSynthTone(soundOnRef.current, 320, 0.09, 'square', 0.07);
            if (hz.kind === 'drone') {
              // Respawn drone away from hero
              hz.x = p.x > W / 2 ? 40 : W - 40;
              nextHazards.push(hz);
            }
            continue;
          }

          if (p.invulnTimer <= 0 && dToHero < hz.radius + 14) {
            shieldsRef.current -= 1;
            setStrengthShields(shieldsRef.current);
            p.invulnTimer = 1.25;
            addBurst(p.x, p.y - 20, '#FB7185', 'HIT!');
            playSynthTone(soundOnRef.current, 145, 0.16, 'sawtooth', 0.09);
            if (shieldsRef.current <= 0) {
              onNewRecord(scoreRef.current, maxUnlockedRef.current);
              setGameState('GAME_OVER');
            }
            if (hz.kind === 'boulder') continue;
          }

          if (hz.kind === 'drone' || hz.y < H + 30) {
            nextHazards.push(hz);
          }
        }
        hazardsRef.current = nextHazards;
      }

      // Update floating particles
      particlesRef.current = particlesRef.current
        .map((pt) => ({
          ...pt,
          x: pt.x + pt.vx * dt,
          y: pt.y + pt.vy * dt,
          life: pt.life - dt,
        }))
        .filter((pt) => pt.life > 0);

      // Draw Arena
      ctx.fillStyle = '#09090B';
      ctx.fillRect(0, 0, W, H);

      // Subtle architectural backdrop grid
      ctx.strokeStyle = 'rgba(255,255,255,0.04)';
      ctx.lineWidth = 1;
      for (let gx = 40; gx < W; gx += 68) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, H);
        ctx.stroke();
      }

      // Draw Platforms
      for (let i = 0; i < platforms.length; i++) {
        const plat = platforms[i];
        ctx.fillStyle = i === 0 ? '#18181B' : '#27272A';
        ctx.fillRect(plat.x, plat.y, plat.w, 10);
        ctx.fillStyle = '#F2B705';
        ctx.fillRect(plat.x, plat.y, plat.w, 2.5);
      }

      // Draw 10 People to Save (unsaved waving on platforms)
      const timeSec = now / 1000;
      for (const person of people) {
        if (person.saved) continue;
        const bob = Math.sin(timeSec * 4 + person.bobPhase) * 2.5;
        const px = person.x;
        const py = person.y + bob;

        // Help beacon ring
        ctx.strokeStyle = 'rgba(52, 211, 153, 0.35)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(px, py - 14, 15 + Math.sin(timeSec * 5 + person.id) * 2, 0, Math.PI * 2);
        ctx.stroke();

        // Body & Head
        ctx.fillStyle = person.shirtColor;
        ctx.beginPath();
        ctx.roundRect(px - 6, py - 18, 12, 14, 3);
        ctx.fill();
        ctx.fillStyle = '#FDE68A';
        ctx.beginPath();
        ctx.arc(px, py - 24, 5.5, 0, Math.PI * 2);
        ctx.fill();

        // Waving arms
        ctx.strokeStyle = '#FDE68A';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px - 6, py - 15);
        ctx.lineTo(px - 11, py - 21 + Math.sin(timeSec * 8 + person.id) * 3);
        ctx.moveTo(px + 6, py - 15);
        ctx.lineTo(px + 11, py - 21 - Math.sin(timeSec * 8 + person.id) * 3);
        ctx.stroke();
      }

      // Draw Hazards
      for (const hz of hazardsRef.current) {
        ctx.save();
        ctx.translate(hz.x, hz.y);
        if (hz.kind === 'boulder') {
          ctx.fillStyle = '#52525B';
          ctx.beginPath();
          ctx.arc(0, 0, hz.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#FB7185';
          ctx.lineWidth = 2;
          ctx.stroke();
        } else {
          ctx.fillStyle = '#FB7185';
          ctx.beginPath();
          ctx.roundRect(-14, -9, 28, 18, 6);
          ctx.fill();
          ctx.fillStyle = '#09090B';
          ctx.beginPath();
          ctx.arc(-5, 0, 3, 0, Math.PI * 2);
          ctx.arc(5, 0, 3, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Draw Strong Man Hero
      ctx.save();
      ctx.translate(p.x, p.y);
      if (p.invulnTimer > 0 && Math.floor(timeSec * 12) % 2 === 0) {
        ctx.globalAlpha = 0.55;
      }

      // Strongman Power Smash Shockwave
      if (p.smashTimer > 0) {
        ctx.strokeStyle = '#F2B705';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, -18, 56 * (1 - p.smashTimer / 0.28) + 18, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Cape
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.moveTo(-p.facing * 8, -28);
      ctx.lineTo(-p.facing * 20, -6);
      ctx.lineTo(-p.facing * 4, -8);
      ctx.closePath();
      ctx.fill();

      // Broad Muscular Torso & Legs
      ctx.fillStyle = '#1D4ED8';
      ctx.fillRect(-9, -12, 7, 12);
      ctx.fillRect(2, -12, 7, 12);
      ctx.fillStyle = '#F2B705';
      ctx.beginPath();
      ctx.roundRect(-14, -30, 28, 19, 5);
      ctx.fill();

      // Muscular Arms
      ctx.fillStyle = '#FDBA74';
      ctx.beginPath();
      ctx.arc(-16, -23, 5.5, 0, Math.PI * 2);
      ctx.arc(16, -23, 5.5, 0, Math.PI * 2);
      ctx.fill();

      // Head + Gold Band
      ctx.fillStyle = '#FDE68A';
      ctx.beginPath();
      ctx.arc(0, -37, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#EF4444';
      ctx.fillRect(-8, -42, 16, 3.5);
      ctx.restore();

      // Draw Particles & Floating Labels
      for (const pt of particlesRef.current) {
        ctx.globalAlpha = Math.max(0, pt.life * 1.8);
        if (pt.label) {
          ctx.fillStyle = pt.color;
          ctx.font = 'bold 11px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(pt.label, pt.x, pt.y);
        } else {
          ctx.fillStyle = pt.color;
          ctx.fillRect(pt.x - 2.5, pt.y - 2.5, 5, 5);
        }
      }
      ctx.globalAlpha = 1;

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [gameState, onNewRecord]);

  return (
    <div className="rounded-2xl border border-white/10 bg-[#131317] p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div>
          <h3 className="font-display text-lg font-semibold text-[#F4F4F5]">
            Strongman Rescue · 10 People &amp; 20 Levels
          </h3>
          <p className="text-xs text-zinc-400">
            Play as the Strong Man! Rescue all 10 people on each stage to unlock Levels 1 through 20.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs font-mono tabular-nums">
          <span className="text-[#F2B705]">Level: {level}/20</span>
          <span className="text-emerald-400">Saved: {savedCount}/10</span>
          <span className="text-zinc-200">Score: {score}</span>
          <span className="inline-flex items-center gap-1 text-sky-400">
            <Shield className="h-3.5 w-3.5" />
            <span>{strengthShields}</span>
          </span>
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

      {/* Level Progress Strip (1 to 20) */}
      <div className="mt-4 flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-[11px] font-medium text-zinc-400">Levels:</span>
        {Array.from({ length: 20 }, (_, i) => i + 1).map((lvlNum) => {
          const unlockedLvl = lvlNum <= maxUnlockedLevel;
          const isCurrent = lvlNum === level;
          return (
            <button
              key={lvlNum}
              type="button"
              disabled={!unlockedLvl}
              onClick={() => startFromLevel(lvlNum)}
              title={unlockedLvl ? `Play Level ${lvlNum}` : `Reach Level ${lvlNum} to unlock`}
              className={`h-6 min-w-[26px] rounded px-1.5 font-mono text-[11px] font-semibold tabular-nums transition-colors ${
                isCurrent
                  ? 'bg-[#F2B705] text-[#09090B]'
                  : unlockedLvl
                    ? 'border border-white/15 bg-[#09090B] text-zinc-300 hover:border-[#F2B705]/50'
                    : 'bg-[#09090B]/50 text-zinc-600 opacity-60 cursor-not-allowed'
              }`}
            >
              {lvlNum}
            </button>
          );
        })}
      </div>

      {/* Canvas Stage */}
      <div className="relative mt-4 overflow-hidden rounded-xl border border-white/10 bg-[#09090B]">
        <canvas
          ref={canvasRef}
          width={680}
          height={360}
          className="block h-auto w-full touch-none"
        />

        {gameState !== 'PLAYING' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/82 p-6 text-center backdrop-blur-[2px]">
            {gameState === 'TITLE_MENU' && (
              <>
                <Shield className="h-9 w-9 text-[#F2B705]" />
                <h4 className="mt-3 font-display text-2xl font-bold text-white">
                  Strongman Rescue
                </h4>
                <p className="mt-2 max-w-md text-xs leading-relaxed text-zinc-300">
                  Run, double-jump across platforms, and rescue all 10 stranded people in every
                  level! Every 4 people saved restores a shield, and your Power Smash (F / Shift)
                  shatters falling boulders &amp; patrol drones across all 20 levels.
                </p>
                <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => startFromLevel(1)}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#F2B705] px-6 py-3 text-sm font-semibold text-[#09090B] transition-colors hover:bg-[#F5C531]"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    <span>Start Level 1</span>
                  </button>
                  {maxUnlockedLevel > 1 && (
                    <button
                      type="button"
                      onClick={() => startFromLevel(maxUnlockedLevel)}
                      className="inline-flex items-center gap-2 rounded-xl border border-[#F2B705]/40 bg-[#F2B705]/10 px-5 py-3 text-xs font-semibold text-[#F2B705] hover:bg-[#F2B705]/20"
                    >
                      <span>Continue Level {maxUnlockedLevel}</span>
                    </button>
                  )}
                </div>
              </>
            )}

            {gameState === 'PAUSED' && (
              <>
                <h4 className="font-display text-2xl font-bold text-white">
                  Level {level} Paused
                </h4>
                <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setGameState('PLAYING')}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#F2B705] px-5 py-2.5 text-xs font-semibold text-[#09090B] hover:bg-[#F5C531]"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    <span>Resume</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => startFromLevel(level)}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-[#131317] px-5 py-2.5 text-xs font-semibold text-zinc-200 hover:text-white"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Restart Level</span>
                  </button>
                </div>
              </>
            )}

            {gameState === 'LEVEL_CLEAR' && (
              <>
                <Trophy className="h-9 w-9 text-[#F2B705]" />
                <h4 className="mt-3 font-display text-2xl font-bold text-white">
                  Level {level} Complete — All 10 People Saved!
                </h4>
                <p className="mt-1 font-mono text-xs text-emerald-400 tabular-nums">
                  Current Score: {score} · Ready for Level {level + 1} of 20
                </p>
                <button
                  type="button"
                  onClick={() => initLevel(level + 1, true)}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#F2B705] px-6 py-3 text-sm font-semibold text-[#09090B] transition-colors hover:bg-[#F5C531]"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>Start Level {level + 1}</span>
                </button>
              </>
            )}

            {gameState === 'VICTORY_ALL_20' && (
              <>
                <Crown className="h-10 w-10 text-[#F2B705]" />
                <h4 className="mt-3 font-display text-2xl font-bold text-white">
                  Champion! All 20 Levels Completed!
                </h4>
                <p className="mt-1 max-w-md text-xs text-zinc-300 tabular-nums">
                  The Strong Man saved 200 people across all 20 stages! Final Score: {score}
                </p>
                <button
                  type="button"
                  onClick={() => startFromLevel(1)}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#F2B705] px-6 py-3 text-sm font-semibold text-[#09090B] transition-colors hover:bg-[#F5C531]"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Play Again From Level 1</span>
                </button>
              </>
            )}

            {gameState === 'GAME_OVER' && (
              <>
                <Shield className="h-9 w-9 text-rose-400" />
                <h4 className="mt-3 font-display text-2xl font-bold text-white">
                  Out of Strength on Level {level}
                </h4>
                <p className="mt-1 font-mono text-xs text-[#F2B705] tabular-nums">
                  Score: {score} · Best Score: {Math.max(score, highScore)}
                </p>
                <button
                  type="button"
                  onClick={() => startFromLevel(level)}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#F2B705] px-6 py-3 text-sm font-semibold text-[#09090B] transition-colors hover:bg-[#F5C531]"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Retry Level {level}</span>
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* Controls Bar (Keyboard + Mobile Touch) */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="grid flex-1 grid-cols-4 gap-2 sm:max-w-md">
          <button
            type="button"
            onPointerDown={() => {
              keysRef.current.left = true;
            }}
            onPointerUp={() => {
              keysRef.current.left = false;
            }}
            onPointerLeave={() => {
              keysRef.current.left = false;
            }}
            className="min-h-[44px] rounded-xl border border-white/15 bg-[#09090B] text-xs font-semibold text-zinc-200 active:bg-[#F2B705] active:text-[#09090B]"
          >
            ◀ Left
          </button>
          <button
            type="button"
            onPointerDown={() => {
              keysRef.current.right = true;
            }}
            onPointerUp={() => {
              keysRef.current.right = false;
            }}
            onPointerLeave={() => {
              keysRef.current.right = false;
            }}
            className="min-h-[44px] rounded-xl border border-white/15 bg-[#09090B] text-xs font-semibold text-zinc-200 active:bg-[#F2B705] active:text-[#09090B]"
          >
            Right ▶
          </button>
          <button
            type="button"
            onPointerDown={() => triggerJump()}
            className="min-h-[44px] rounded-xl border border-white/15 bg-[#09090B] text-xs font-semibold text-zinc-200 active:bg-[#F2B705] active:text-[#09090B]"
          >
            ▲ Jump
          </button>
          <button
            type="button"
            onPointerDown={() => triggerSmash()}
            className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-[#F2B705]/40 bg-[#F2B705]/15 text-xs font-semibold text-[#F2B705] active:bg-[#F2B705] active:text-[#09090B]"
          >
            <Zap className="h-3.5 w-3.5" />
            <span>{smashCooldownPct >= 100 ? 'Smash' : `${smashCooldownPct}%`}</span>
          </button>
        </div>

        <span className="hidden text-xs text-zinc-500 lg:inline">
          Move: A / D or Arrow Keys · Jump: W / Space (2x Jump) · Smash: F / Shift
        </span>
      </div>
    </div>
  );
}

// ---------- Interactive Runner for Custom Trivia Games ----------
function CustomTriviaPlayer({
  game,
  soundOn,
  onClose,
}: {
  game: CustomGameItem;
  soundOn: boolean;
  onClose: () => void;
}) {
  const questions = game.questions ?? [];
  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [done, setDone] = useState(false);

  const q = questions[idx];

  const handleRestart = () => {
    setIdx(0);
    setScore(0);
    setPicked(null);
    setDone(false);
  };

  if (questions.length === 0) {
    return (
      <div className="p-8 text-center text-sm text-zinc-400">
        This quiz has no questions yet.
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div>
          <h4 className="font-display text-lg font-semibold text-white">{game.title}</h4>
          <p className="text-xs text-zinc-400">Created by {game.creator}</p>
        </div>
        <div className="flex items-center gap-3 font-mono text-xs tabular-nums">
          <span className="text-[#F2B705]">Score: {score}</span>
          {!done && (
            <span className="text-zinc-400">
              Q {idx + 1} / {questions.length}
            </span>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-white/15 bg-[#09090B] px-3 py-1.5 font-sans text-xs text-zinc-300 hover:text-white"
          >
            Close
          </button>
        </div>
      </div>

      {done ? (
        <div className="py-10 text-center">
          <Trophy className="mx-auto h-9 w-9 text-[#F2B705]" />
          <h5 className="mt-3 font-display text-2xl font-bold text-white">
            Final Score: {score}
          </h5>
          <p className="mt-1 text-xs text-zinc-400 tabular-nums">
            Out of {questions.length * 100} points
          </p>
          <button
            type="button"
            onClick={handleRestart}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#F2B705] px-5 py-2.5 text-xs font-semibold text-[#09090B] hover:bg-[#F5C531]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Play Again</span>
          </button>
        </div>
      ) : (
        <div className="mt-5">
          <h5 className="font-display text-xl font-semibold text-[#F4F4F5]">{q.prompt}</h5>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {q.options.map((opt, oIdx) => {
              const revealed = picked !== null;
              const isCorrect = oIdx === q.answerIdx;
              const isChosen = oIdx === picked;
              let cls =
                'border-white/15 bg-[#09090B] text-zinc-200 hover:border-[#F2B705]/60 hover:text-white';
              if (revealed) {
                if (isCorrect) cls = 'border-emerald-500/60 bg-emerald-500/15 text-emerald-200';
                else if (isChosen) cls = 'border-rose-500/60 bg-rose-500/15 text-rose-200';
                else cls = 'border-white/10 bg-[#09090B]/50 text-zinc-500';
              }
              return (
                <button
                  key={`${idx}-${oIdx}`}
                  type="button"
                  disabled={revealed}
                  onClick={() => {
                    setPicked(oIdx);
                    if (oIdx === q.answerIdx) {
                      setScore((s) => s + 100);
                      playSynthTone(soundOn, 659.25, 0.1, 'triangle');
                    } else {
                      playSynthTone(soundOn, 196, 0.14, 'sawtooth');
                    }
                  }}
                  className={`flex min-h-[48px] items-center justify-between gap-2 rounded-xl border px-4 py-3 text-left text-sm font-medium transition-colors ${cls}`}
                >
                  <span>{opt}</span>
                  {revealed && isCorrect && (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                  )}
                  {revealed && isChosen && !isCorrect && (
                    <XCircle className="h-4 w-4 shrink-0 text-rose-400" />
                  )}
                </button>
              );
            })}
          </div>
          {picked !== null && (
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  if (idx + 1 >= questions.length) {
                    setDone(true);
                  } else {
                    setIdx((i) => i + 1);
                    setPicked(null);
                  }
                }}
                className="rounded-lg bg-[#F2B705] px-5 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#F5C531]"
              >
                {idx + 1 >= questions.length ? 'Finish Quiz' : 'Next Question'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ---------- Main Games Studio & Arcade Hub ----------
export function FunGamesArcade({
  selectedGame,
  selectTriggerKey,
  onActivityTracked,
  openCreateInitially = false,
}: FunGamesArcadeProps) {
  const [activeGame, setActiveGame] = useState<MiniGameId>(selectedGame ?? 'sonic');
  const [soundOn, setSoundOn] = useState<boolean>(true);
  const [records, setRecords] = useState<ArcadeRecords>(() => loadArcadeRecords());

  // Custom Games Studio State
  const [customGames, setCustomGames] = useState<CustomGameItem[]>([]);
  const [loadingCustom, setLoadingCustom] = useState(true);
  const [activeCustomGame, setActiveCustomGame] = useState<CustomGameItem | null>(null);
  const [creatorOpen, setCreatorOpen] = useState(openCreateInitially);
  const [previewHtmlLive, setPreviewHtmlLive] = useState(false);

  // Builder Form State
  const [builderMode, setBuilderMode] = useState<'html' | 'trivia' | 'link'>('html');
  const [gameTitle, setGameTitle] = useState('');
  const [creatorName, setCreatorName] = useState(() => getStoredViewerName());
  const [gameDescription, setGameDescription] = useState('');
  const [htmlCode, setHtmlCode] = useState(HTML_GAME_TEMPLATES.dodge.code);
  const [gameUrl, setGameUrl] = useState('');
  const [triviaQuestions, setTriviaQuestions] = useState<CustomTriviaQuestion[]>([
    { prompt: '', options: ['', '', '', ''], answerIdx: 0 },
  ]);
  const [submittingGame, setSubmittingGame] = useState(false);
  const [builderError, setBuilderError] = useState<string | null>(null);
  const [builderSuccess, setBuilderSuccess] = useState<string | null>(null);

  const myVisitorId = getVisitorId();

  const loadCustomGames = useCallback(async () => {
    setLoadingCustom(true);
    try {
      const res = await fetch('/api/user-games');
      if (!res.ok) return;
      const json = (await res.json()) as { games?: CustomGameItem[] };
      if (Array.isArray(json.games)) {
        setCustomGames(json.games);
        if (json.games.length === 0) {
          setCreatorOpen(true);
        }
      }
    } catch {
      // ignore transient errors
    } finally {
      setLoadingCustom(false);
    }
  }, []);

  useEffect(() => {
    loadCustomGames();
  }, [loadCustomGames]);

  useEffect(() => {
    if (selectedGame && selectTriggerKey) {
      setActiveGame(selectedGame);
    }
  }, [selectedGame, selectTriggerKey]);

  const updateRecords = useCallback((updater: (prev: ArcadeRecords) => ArcadeRecords) => {
    setRecords((prev) => {
      const next = updater(prev);
      saveArcadeRecords(next);
      return next;
    });
  }, []);

  const reportGameStart = useCallback(
    (gameTitleToTrack: string) => {
      trackActivity({
        action: 'play_game',
        targetId: `game-${gameTitleToTrack.toLowerCase().replace(/\s+/g, '-')}`,
        targetTitle: gameTitleToTrack,
      }).then(() => onActivityTracked?.());
    },
    [onActivityTracked]
  );

  const handlePublishGame = async (e: FormEvent) => {
    e.preventDefault();
    setBuilderError(null);
    setBuilderSuccess(null);

    if (!gameTitle.trim()) {
      setBuilderError('Please enter a title for your game.');
      return;
    }
    if (!creatorName.trim()) {
      setBuilderError('Please enter your name as the game creator.');
      return;
    }

    setStoredViewerName(creatorName.trim());

    const payload: Record<string, unknown> = {
      title: gameTitle.trim(),
      creator: creatorName.trim(),
      mode: builderMode,
      description: gameDescription.trim(),
      visitorId: myVisitorId,
    };

    if (builderMode === 'html') {
      payload.htmlCode = htmlCode;
    } else if (builderMode === 'link') {
      payload.gameUrl = gameUrl.trim();
    } else {
      payload.questions = triviaQuestions.map((q) => ({
        prompt: q.prompt.trim(),
        options: q.options.map((o) => o.trim()).filter(Boolean),
        answerIdx: q.answerIdx,
      }));
    }

    setSubmittingGame(true);
    try {
      const res = await fetch('/api/user-games', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        game?: CustomGameItem;
        games?: CustomGameItem[];
        error?: string;
      };
      if (!res.ok) {
        setBuilderError(json.error || 'Could not publish your game.');
        return;
      }

      if (Array.isArray(json.games)) {
        setCustomGames(json.games);
      }
      if (json.game) {
        setActiveCustomGame(json.game);
      }
      setGameTitle('');
      setGameDescription('');
      setGameUrl('');
      setPreviewHtmlLive(false);
      setCreatorOpen(false);
      setBuilderSuccess('Your game is now live inside MyReel!');
      onActivityTracked?.();
    } catch {
      setBuilderError('Network error while saving your game.');
    } finally {
      setSubmittingGame(false);
    }
  };

  const handleDeleteCustomGame = async (id: string) => {
    try {
      const res = await fetch(
        `/api/user-games/${encodeURIComponent(id)}?visitorId=${encodeURIComponent(myVisitorId)}`,
        { method: 'DELETE' }
      );
      const json = (await res.json()) as { games?: CustomGameItem[]; error?: string };
      if (!res.ok) {
        setBuilderError(json.error || 'Could not remove game.');
        return;
      }
      if (Array.isArray(json.games)) {
        setCustomGames(json.games);
      }
      if (activeCustomGame?.id === id) {
        setActiveCustomGame(null);
      }
    } catch {
      setBuilderError('Unable to remove game right now.');
    }
  };

  return (
    <section id="fun-games" className="border-t border-white/10 py-14">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-medium tracking-wide text-[#F2B705]">
            MyReel Arcade &amp; Creator Studio
          </p>
          <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight text-[#F4F4F5] sm:text-3xl">
            Your Custom Arcade, Popular Hits &amp; Game Maker
          </h2>
          <p className="mt-1.5 text-sm text-zinc-400">
            Play Sonic &amp; Friends vs. Shadow, Strongman Rescue (20 levels), 25-Fighter Arena,
            Sprint Runner (5x10), today’s Popular Games, or build your own games.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setSoundOn((s) => !s)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#131317] px-3.5 py-2 text-xs font-medium text-zinc-200 transition-colors hover:border-[#F2B705]/50 hover:text-white whitespace-nowrap shrink-0"
          >
            {soundOn ? (
              <Volume2 className="h-3.5 w-3.5 text-[#F2B705]" />
            ) : (
              <VolumeX className="h-3.5 w-3.5 text-zinc-500" />
            )}
            <span>{soundOn ? 'Sound: On' : 'Sound: Off'}</span>
          </button>

          <div className="flex flex-wrap items-center gap-1 rounded-xl border border-white/10 bg-[#131317] p-1">
            {(
              [
                { id: 'sonic', label: 'Sonic & Shadow' },
                { id: 'strongman', label: 'Strongman (20 Lvls)' },
                { id: 'fighter25', label: '25-Fighter Arena' },
                { id: 'runner', label: 'Sprint Runner (5x10)' },
                { id: 'popular', label: 'Popular Games' },
                { id: 'custom', label: 'Make Your Games' },
              ] as const
            ).map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setActiveGame(g.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  activeGame === g.id
                    ? 'bg-[#F2B705] text-[#09090B]'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Saved High Scores Strip */}
      <div className="mt-6 grid grid-cols-2 gap-4 rounded-2xl border border-white/10 bg-[#131317] p-4 text-xs tabular-nums sm:grid-cols-3 lg:grid-cols-5">
        <div>
          <p className="text-zinc-400">Sonic &amp; Shadow</p>
          <p className="mt-0.5 font-mono text-lg font-semibold text-[#F2B705]">
            {records.sonicBestFriends}/7 Friends · {records.sonicHigh}
          </p>
        </div>
        <div>
          <p className="text-zinc-400">Strongman Rescue</p>
          <p className="mt-0.5 font-mono text-lg font-semibold text-[#F2B705]">
            Lvl {records.strongmanMaxLevel}/20 · {records.strongmanHigh}
          </p>
        </div>
        <div>
          <p className="text-zinc-400">25-Fighter Arena</p>
          <p className="mt-0.5 font-mono text-lg font-semibold text-[#F2B705]">
            Lvl {records.fighter25MaxLevel}/10 · {records.fighter25High}
          </p>
        </div>
        <div>
          <p className="text-zinc-400">Sprint Runner</p>
          <p className="mt-0.5 font-mono text-lg font-semibold text-[#F2B705]">
            Lvl {records.runnerMaxLevel}/5 · {records.runnerHigh}
          </p>
        </div>
        <div>
          <p className="text-zinc-400">Popular Games Best</p>
          <p className="mt-0.5 font-mono text-lg font-semibold text-[#F4F4F5]">
            {records.popularHigh}
          </p>
        </div>
      </div>

      {activeGame === 'sonic' && (
        <div className="mt-6">
          <SonicShadowGame
            soundOn={soundOn}
            highScore={records.sonicHigh}
            bestFriends={records.sonicBestFriends}
            shadowDefeatedCount={records.sonicShadowWins}
            onNewRecord={(nextScore, friendsCount, defeatedShadow) =>
              updateRecords((prev) => ({
                ...prev,
                sonicHigh: Math.max(prev.sonicHigh, nextScore),
                sonicBestFriends: Math.max(prev.sonicBestFriends, friendsCount),
                sonicShadowWins: prev.sonicShadowWins + (defeatedShadow ? 1 : 0),
              }))
            }
            onGameStarted={() => reportGameStart('Sonic & Friends: Shadow Showdown')}
          />
        </div>
      )}

      {activeGame === 'strongman' && (
        <div className="mt-6">
          <StrongmanRescueGame
            soundOn={soundOn}
            highScore={records.strongmanHigh}
            maxUnlockedLevel={records.strongmanMaxLevel}
            onNewRecord={(nextScore, unlockedLvl) =>
              updateRecords((prev) => ({
                ...prev,
                strongmanHigh: Math.max(prev.strongmanHigh, nextScore),
                strongmanMaxLevel: Math.max(prev.strongmanMaxLevel, unlockedLvl),
              }))
            }
            onGameStarted={() => reportGameStart('Strongman Rescue')}
          />
        </div>
      )}

      {activeGame === 'fighter25' && (
        <div className="mt-6">
          <Fighter25Game
            soundOn={soundOn}
            highScore={records.fighter25High}
            maxUnlockedLevel={records.fighter25MaxLevel}
            onNewRecord={(nextScore, unlockedLvl) =>
              updateRecords((prev) => ({
                ...prev,
                fighter25High: Math.max(prev.fighter25High, nextScore),
                fighter25MaxLevel: Math.max(prev.fighter25MaxLevel, unlockedLvl),
              }))
            }
            onGameStarted={() => reportGameStart('Arena 25 Championship Fighters')}
          />
        </div>
      )}

      {activeGame === 'runner' && (
        <div className="mt-6">
          <Runner5LevelsGame
            soundOn={soundOn}
            highScore={records.runnerHigh}
            maxUnlockedLevel={records.runnerMaxLevel}
            onNewRecord={(nextScore, unlockedLvl) =>
              updateRecords((prev) => ({
                ...prev,
                runnerHigh: Math.max(prev.runnerHigh, nextScore),
                runnerMaxLevel: Math.max(prev.runnerMaxLevel, unlockedLvl),
              }))
            }
            onGameStarted={() => reportGameStart('Sprint Runner')}
          />
        </div>
      )}

      {activeGame === 'popular' && (
        <div className="mt-6">
          <PopularGamesHub
            bestScore={records.popularHigh}
            onNewScore={(nextScore) =>
              updateRecords((prev) => ({
                ...prev,
                popularHigh: Math.max(prev.popularHigh, nextScore),
              }))
            }
            onOpenOtherGame={(id) => setActiveGame(id)}
          />
        </div>
      )}

      {activeGame === 'custom' && (
        <div className="mt-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#131317] p-5">
            <div>
              <h3 className="font-display text-lg font-semibold text-[#F4F4F5]">
                Your Custom Games ({customGames.length})
              </h3>
              <p className="text-xs text-zinc-400">
                Make your own games with HTML5/JavaScript, the no-code Quiz Maker, or your own web
                game link.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setCreatorOpen((o) => !o);
                setBuilderError(null);
                setBuilderSuccess(null);
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-[#F2B705] px-4 py-2.5 text-xs font-semibold text-[#09090B] transition-colors hover:bg-[#F5C531] whitespace-nowrap shrink-0"
            >
              {creatorOpen ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
              <span>{creatorOpen ? 'Close Game Maker' : 'Make a New Game'}</span>
            </button>
          </div>

          {builderSuccess && (
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-300">
              {builderSuccess}
            </div>
          )}

          {activeCustomGame && (
            <div className="overflow-hidden rounded-2xl border border-[#F2B705]/40 bg-[#131317]">
              {activeCustomGame.mode === 'trivia' ? (
                <CustomTriviaPlayer
                  game={activeCustomGame}
                  soundOn={soundOn}
                  onClose={() => setActiveCustomGame(null)}
                />
              ) : (
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-3.5">
                    <div>
                      <p className="font-display text-base font-semibold text-white">
                        {activeCustomGame.title}
                      </p>
                      <p className="text-xs text-zinc-400">
                        By {activeCustomGame.creator} ·{' '}
                        {activeCustomGame.mode === 'html' ? 'HTML5 Game' : 'Embedded Web Game'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveCustomGame(null)}
                      className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-[#09090B] px-3 py-1.5 text-xs font-medium text-zinc-300 hover:text-white"
                    >
                      <X className="h-3.5 w-3.5" />
                      <span>Close Game</span>
                    </button>
                  </div>
                  <div className="aspect-[16/9] min-h-[360px] w-full bg-[#09090B]">
                    {activeCustomGame.mode === 'html' ? (
                      <iframe
                        title={activeCustomGame.title}
                        srcDoc={activeCustomGame.htmlCode}
                        sandbox="allow-scripts"
                        className="h-full w-full border-0"
                      />
                    ) : (
                      <iframe
                        title={activeCustomGame.title}
                        src={activeCustomGame.gameUrl}
                        sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                        className="h-full w-full border-0"
                      />
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {creatorOpen && (
            <form
              onSubmit={handlePublishGame}
              className="rounded-2xl border border-white/10 bg-[#131317] p-6 space-y-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
                <div>
                  <h4 className="font-display text-lg font-semibold text-[#F4F4F5]">
                    Create &amp; Publish Your Game
                  </h4>
                  <p className="text-xs text-zinc-400">
                    Choose how you want to make your game — write code, build a quiz, or embed a
                    game link.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1 rounded-xl border border-white/10 bg-[#09090B] p-1">
                  <button
                    type="button"
                    onClick={() => setBuilderMode('html')}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                      builderMode === 'html'
                        ? 'bg-[#F2B705] text-[#09090B]'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    <Code2 className="h-3.5 w-3.5" />
                    <span>HTML5 / JS Code</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setBuilderMode('trivia')}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                      builderMode === 'trivia'
                        ? 'bg-[#F2B705] text-[#09090B]'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    <ListChecks className="h-3.5 w-3.5" />
                    <span>Quiz Maker</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setBuilderMode('link')}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                      builderMode === 'link'
                        ? 'bg-[#F2B705] text-[#09090B]'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    <LinkIcon className="h-3.5 w-3.5" />
                    <span>Game Link</span>
                  </button>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="cg-title" className="block text-xs text-zinc-400">
                    Game Title
                  </label>
                  <input
                    id="cg-title"
                    type="text"
                    maxLength={80}
                    value={gameTitle}
                    onChange={(e) => setGameTitle(e.target.value)}
                    placeholder="e.g. Space Ninja Dash"
                    className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#09090B] px-4 py-2.5 text-sm text-[#F4F4F5] placeholder:text-zinc-500 focus:border-[#F2B705] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="cg-creator" className="block text-xs text-zinc-400">
                    Your Name
                  </label>
                  <input
                    id="cg-creator"
                    type="text"
                    maxLength={40}
                    value={creatorName}
                    onChange={(e) => setCreatorName(e.target.value)}
                    placeholder="Your creator name"
                    className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#09090B] px-4 py-2.5 text-sm text-[#F4F4F5] placeholder:text-zinc-500 focus:border-[#F2B705] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="cg-desc" className="block text-xs text-zinc-400">
                  Short Description (optional)
                </label>
                <input
                  id="cg-desc"
                  type="text"
                  maxLength={240}
                  value={gameDescription}
                  onChange={(e) => setGameDescription(e.target.value)}
                  placeholder="How to play and win your game..."
                  className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#09090B] px-4 py-2.5 text-sm text-[#F4F4F5] placeholder:text-zinc-500 focus:border-[#F2B705] focus:outline-none"
                />
              </div>

              {builderMode === 'html' && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs text-zinc-400">Starter templates:</span>
                      {Object.entries(HTML_GAME_TEMPLATES).map(([key, tpl]) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() => {
                            setHtmlCode(tpl.code);
                            if (!gameTitle.trim()) setGameTitle(tpl.title);
                          }}
                          className="rounded-lg border border-white/15 bg-[#09090B] px-3 py-1 text-xs text-zinc-300 hover:border-[#F2B705]/50 hover:text-white"
                        >
                          {tpl.label}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => setPreviewHtmlLive((p) => !p)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#F2B705]/40 bg-[#F2B705]/10 px-3 py-1.5 text-xs font-semibold text-[#F2B705] hover:bg-[#F2B705]/20"
                    >
                      <Play className="h-3 w-3 fill-current" />
                      <span>{previewHtmlLive ? 'Hide Live Test' : 'Test Game Live'}</span>
                    </button>
                  </div>

                  <div className={previewHtmlLive ? 'grid gap-4 lg:grid-cols-2' : ''}>
                    <div>
                      <label htmlFor="cg-code" className="block text-xs text-zinc-400">
                        HTML / CSS / JavaScript Code
                      </label>
                      <textarea
                        id="cg-code"
                        rows={11}
                        value={htmlCode}
                        onChange={(e) => setHtmlCode(e.target.value)}
                        spellCheck={false}
                        className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#09090B] p-3.5 font-mono text-xs leading-relaxed text-zinc-200 focus:border-[#F2B705] focus:outline-none"
                      />
                    </div>
                    {previewHtmlLive && (
                      <div>
                        <p className="text-xs text-zinc-400">Live Sandbox Preview</p>
                        <div className="mt-1.5 h-[270px] overflow-hidden rounded-xl border border-[#F2B705]/40 bg-[#09090B]">
                          <iframe
                            title="Game Live Preview"
                            srcDoc={htmlCode}
                            sandbox="allow-scripts"
                            className="h-full w-full border-0"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {builderMode === 'trivia' && (
                <div className="space-y-4">
                  {triviaQuestions.map((qItem, qIdx) => (
                    <div
                      key={qIdx}
                      className="rounded-xl border border-white/10 bg-[#09090B] p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs text-[#F2B705]">
                          Question {qIdx + 1}
                        </span>
                        {triviaQuestions.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setTriviaQuestions((prev) => prev.filter((_, i) => i !== qIdx))
                            }
                            className="text-xs text-zinc-400 hover:text-rose-400"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                      <input
                        type="text"
                        value={qItem.prompt}
                        onChange={(e) => {
                          const val = e.target.value;
                          setTriviaQuestions((prev) =>
                            prev.map((item, i) => (i === qIdx ? { ...item, prompt: val } : item))
                          );
                        }}
                        placeholder="Enter your question..."
                        className="w-full rounded-lg border border-white/10 bg-[#131317] px-3 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-[#F2B705] focus:outline-none"
                      />
                      <div className="grid gap-2 sm:grid-cols-2">
                        {qItem.options.map((opt, oIdx) => (
                          <div key={oIdx} className="flex items-center gap-2">
                            <input
                              type="radio"
                              name={`correct-${qIdx}`}
                              checked={qItem.answerIdx === oIdx}
                              onChange={() =>
                                setTriviaQuestions((prev) =>
                                  prev.map((item, i) =>
                                    i === qIdx ? { ...item, answerIdx: oIdx } : item
                                  )
                                )
                              }
                              aria-label={`Mark option ${oIdx + 1} as correct`}
                              className="accent-[#F2B705]"
                            />
                            <input
                              type="text"
                              value={opt}
                              onChange={(e) => {
                                const val = e.target.value;
                                setTriviaQuestions((prev) =>
                                  prev.map((item, i) =>
                                    i === qIdx
                                      ? {
                                          ...item,
                                          options: item.options.map((o, oi) =>
                                            oi === oIdx ? val : o
                                          ),
                                        }
                                      : item
                                  )
                                );
                              }}
                              placeholder={`Choice ${oIdx + 1}`}
                              className="flex-1 rounded-lg border border-white/10 bg-[#131317] px-3 py-1.5 text-xs text-white placeholder:text-zinc-500 focus:border-[#F2B705] focus:outline-none"
                            />
                          </div>
                        ))}
                      </div>
                      <p className="text-[11px] text-zinc-500">
                        Select the radio circle next to the correct answer.
                      </p>
                    </div>
                  ))}

                  <button
                    type="button"
                    onClick={() =>
                      setTriviaQuestions((prev) => [
                        ...prev,
                        { prompt: '', options: ['', '', '', ''], answerIdx: 0 },
                      ])
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#09090B] px-3.5 py-2 text-xs font-medium text-zinc-300 hover:border-[#F2B705]/50 hover:text-white"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Question</span>
                  </button>
                </div>
              )}

              {builderMode === 'link' && (
                <div>
                  <label htmlFor="cg-url" className="block text-xs text-zinc-400">
                    Playable Web Game URL (Scratch, itch.io, CodePen, or your own hosted game)
                  </label>
                  <input
                    id="cg-url"
                    type="url"
                    value={gameUrl}
                    onChange={(e) => setGameUrl(e.target.value)}
                    placeholder="https://..."
                    className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#09090B] px-4 py-2.5 text-sm text-[#F4F4F5] placeholder:text-zinc-500 focus:border-[#F2B705] focus:outline-none"
                  />
                </div>
              )}

              {builderError && <p className="text-xs text-rose-400">{builderError}</p>}

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={submittingGame}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#F2B705] px-5 py-2.5 text-xs font-semibold text-[#09090B] transition-colors hover:bg-[#F5C531] disabled:opacity-50"
                >
                  <Gamepad2 className="h-4 w-4" />
                  <span>{submittingGame ? 'Publishing...' : 'Publish Game to MyReel'}</span>
                </button>
              </div>
            </form>
          )}

          {loadingCustom ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="h-44 animate-pulse rounded-2xl border border-white/10 bg-[#131317]"
                />
              ))}
            </div>
          ) : customGames.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-[#131317] p-8 text-center">
              <Gamepad2 className="mx-auto h-8 w-8 text-[#F2B705]" />
              <p className="mt-3 font-display text-lg font-semibold text-white">
                No Custom Games Published Yet
              </p>
              <p className="mx-auto mt-1 max-w-md text-xs text-zinc-400">
                Use the Game Maker above to write an HTML5 game, customize a starter template, or
                build your own trivia challenge.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {customGames.map((game) => {
                const canDelete = !game.visitorId || game.visitorId === myVisitorId;
                return (
                  <article
                    key={game.id}
                    className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#131317] p-5 transition-colors hover:border-[#F2B705]/40"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs font-mono text-[#F2B705]">
                        <span>
                          {game.mode === 'html'
                            ? 'HTML5 Game'
                            : game.mode === 'trivia'
                              ? `Custom Quiz · ${game.questions?.length ?? 0} Qs`
                              : 'Web Game'}
                        </span>
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => handleDeleteCustomGame(game.id)}
                            aria-label={`Delete ${game.title}`}
                            className="text-zinc-500 transition-colors hover:text-rose-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                      <h4 className="mt-2 font-display text-lg font-semibold text-[#F4F4F5]">
                        {game.title}
                      </h4>
                      <p className="mt-0.5 text-xs text-zinc-500">By {game.creator}</p>
                      <p className="mt-2 text-xs leading-relaxed text-zinc-400 line-clamp-2">
                        {game.description}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setActiveCustomGame(game);
                        reportGameStart(game.title);
                      }}
                      className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#F2B705] px-4 py-2 text-xs font-semibold text-[#09090B] transition-colors hover:bg-[#F5C531]"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      <span>Play Your Game</span>
                    </button>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

    </section>
  );
}
