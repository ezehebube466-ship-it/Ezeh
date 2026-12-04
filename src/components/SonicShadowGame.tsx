import { useCallback, useEffect, useRef, useState } from 'react';
import { Crown, Pause, Play, RotateCcw, Shield, Sparkles, Trophy, Zap } from 'lucide-react';

interface FriendDef {
  id: string;
  name: string;
  color: string;
  accent: string;
  ability: string;
}

const SONIC_FRIENDS: FriendDef[] = [
  { id: 'tails', name: 'Tails', color: '#F59E0B', accent: '#FEF3C7', ability: 'Air Ring Drop' },
  { id: 'knuckles', name: 'Knuckles', color: '#EF4444', accent: '#FCA5A5', ability: 'Power Break' },
  { id: 'amy', name: 'Amy Rose', color: '#EC4899', accent: '#FBCFE8', ability: 'Hammer Shock' },
  { id: 'cream', name: 'Cream', color: '#FDE68A', accent: '#F97316', ability: 'Shield Cheer' },
  { id: 'rouge', name: 'Rouge', color: '#A855F7', accent: '#F8FAFC', ability: 'Speed Ring' },
  { id: 'blaze', name: 'Blaze', color: '#8B5CF6', accent: '#FB923C', ability: '2x Flame Hit' },
  { id: 'silver', name: 'Silver', color: '#38BDF8', accent: '#E2E8F0', ability: 'Spear Freeze' },
];

const ZONES = [
  {
    id: 1,
    name: 'Zone 1 · Emerald Coast',
    skyTop: '#071B30',
    skyBottom: '#0F3D5E',
    hillColor: '#115E59',
    grassColor: '#22C55E',
    dirtA: '#92400E',
    dirtB: '#78350F',
    friendIndices: [0, 1],
    width: 2600,
  },
  {
    id: 2,
    name: 'Zone 2 · Neon Chemical Park',
    skyTop: '#160B29',
    skyBottom: '#2A124C',
    hillColor: '#3B0764',
    grassColor: '#38BDF8',
    dirtA: '#1E293B',
    dirtB: '#0F172A',
    friendIndices: [2, 3],
    width: 2800,
  },
  {
    id: 3,
    name: 'Zone 3 · Starlight Orbit',
    skyTop: '#050814',
    skyBottom: '#111827',
    hillColor: '#1E1B4B',
    grassColor: '#A78BFA',
    dirtA: '#312E81',
    dirtB: '#1E1B4B',
    friendIndices: [4, 5, 6],
    width: 3000,
  },
  {
    id: 4,
    name: 'Final Zone · Shadow Showdown',
    skyTop: '#140509',
    skyBottom: '#2B0A13',
    hillColor: '#450A0A',
    grassColor: '#EF4444',
    dirtA: '#27272A',
    dirtB: '#18181B',
    friendIndices: [],
    width: 840,
  },
];

interface Platform {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface SpringPad {
  x: number;
  y: number;
  bounceVy: number;
  compress: number;
}

interface RingItem {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  loose: boolean;
  life: number;
  collected: boolean;
}

interface BadnikBot {
  id: number;
  x: number;
  y: number;
  minX: number;
  maxX: number;
  vx: number;
  alive: boolean;
}

interface FriendCapsule {
  friendIdx: number;
  x: number;
  y: number;
  rescued: boolean;
}

interface ChaosSpear {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  size: number;
  label?: string;
}

function playSonicTone(
  enabled: boolean,
  freq: number,
  dur = 0.08,
  type: OscillatorType = 'triangle',
  endFreq?: number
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
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, ctx.currentTime + dur);
    }
    gain.gain.setValueAtTime(0.07, ctx.currentTime);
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

export function SonicShadowGame({
  soundOn,
  highScore,
  bestFriends,
  shadowDefeatedCount,
  onNewRecord,
  onGameStarted,
}: {
  soundOn: boolean;
  highScore: number;
  bestFriends: number;
  shadowDefeatedCount: number;
  onNewRecord: (score: number, friendsCount: number, defeatedShadow: boolean) => void;
  onGameStarted: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [gameState, setGameState] = useState<
    'TITLE' | 'PLAYING' | 'PAUSED' | 'ZONE_CLEAR' | 'VICTORY' | 'GAME_OVER'
  >('TITLE');
  const [zoneNum, setZoneNum] = useState(1);
  const [score, setScore] = useState(0);
  const [rings, setRings] = useState(5);
  const [lives, setLives] = useState(3);
  const [rescuedIds, setRescuedIds] = useState<string[]>([]);
  const [bossHp, setBossHp] = useState(10);
  const [statusMessage, setStatusMessage] = useState(
    'Rescue all 7 friends, then defeat Shadow!'
  );

  const keysRef = useRef({ left: false, right: false });
  const sonicRef = useRef({
    x: 90,
    y: 280,
    vx: 0,
    vy: 0,
    facing: 1 as 1 | -1,
    grounded: false,
    jumpsUsed: 0,
    spinning: false,
    spinDashTimer: 0,
    invulnTimer: 0,
    flamePower: false,
    animTick: 0,
  });

  const shadowRef = useRef({
    x: 690,
    y: 274,
    vx: -140,
    vy: 0,
    hp: 10,
    maxHp: 10,
    state: 'PATROL' as 'PATROL' | 'CHARGE' | 'DASH' | 'RECOVER',
    timer: 1.5,
    hitFlash: 0,
    facing: -1 as 1 | -1,
  });

  const cameraXRef = useRef(0);
  const platformsRef = useRef<Platform[]>([]);
  const springsRef = useRef<SpringPad[]>([]);
  const ringsRef = useRef<RingItem[]>([]);
  const botsRef = useRef<BadnikBot[]>([]);
  const capsulesRef = useRef<FriendCapsule[]>([]);
  const spearsRef = useRef<ChaosSpear[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const assistTimerRef = useRef(3.5);
  const assistIdxRef = useRef(0);
  const nextIdRef = useRef(1);

  const zoneRef = useRef(1);
  const scoreRef = useRef(0);
  const ringCountRef = useRef(5);
  const livesRef = useRef(3);
  const rescuedRef = useRef<string[]>([]);
  const soundRef = useRef(soundOn);
  const highScoreRef = useRef(highScore);

  const CANVAS_W = 840;
  const CANVAS_H = 400;
  const GROUND_Y = 336;

  useEffect(() => {
    soundRef.current = soundOn;
  }, [soundOn]);
  useEffect(() => {
    highScoreRef.current = highScore;
  }, [highScore]);

  const spawnBurst = useCallback(
    (x: number, y: number, color: string, count = 12, label?: string) => {
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
        const speed = 70 + Math.random() * 190;
        particlesRef.current.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 40,
          life: 0.55 + Math.random() * 0.35,
          color,
          size: 3 + Math.random() * 3,
          label: i === 0 ? label : undefined,
        });
      }
    },
    []
  );

  const loadZone = useCallback((targetZone: number, startPlay: boolean) => {
    const zoneDef = ZONES[Math.max(0, Math.min(ZONES.length - 1, targetZone - 1))];
    zoneRef.current = zoneDef.id;
    setZoneNum(zoneDef.id);
    cameraXRef.current = 0;

    sonicRef.current = {
      x: 90,
      y: GROUND_Y - 22,
      vx: 0,
      vy: 0,
      facing: 1,
      grounded: true,
      jumpsUsed: 0,
      spinning: false,
      spinDashTimer: 0,
      invulnTimer: 0.8,
      flamePower: false,
      animTick: 0,
    };

    spearsRef.current = [];
    particlesRef.current = [];

    if (zoneDef.id === 4) {
      // Final Boss Arena: Shadow Showdown
      platformsRef.current = [
        { x: 110, y: 245, w: 150, h: 16 },
        { x: 345, y: 205, w: 150, h: 16 },
        { x: 580, y: 245, w: 150, h: 16 },
      ];
      springsRef.current = [
        { x: 52, y: GROUND_Y - 14, bounceVy: -620, compress: 0 },
        { x: 788, y: GROUND_Y - 14, bounceVy: -620, compress: 0 },
      ];
      ringsRef.current = [
        { id: nextIdRef.current++, x: 185, y: 215, vx: 0, vy: 0, loose: false, life: 999, collected: false },
        { id: nextIdRef.current++, x: 420, y: 172, vx: 0, vy: 0, loose: false, life: 999, collected: false },
        { id: nextIdRef.current++, x: 655, y: 215, vx: 0, vy: 0, loose: false, life: 999, collected: false },
      ];
      botsRef.current = [];
      capsulesRef.current = [];
      shadowRef.current = {
        x: 680,
        y: GROUND_Y - 24,
        vx: -135,
        vy: 0,
        hp: 10,
        maxHp: 10,
        state: 'PATROL',
        timer: 1.4,
        hitFlash: 0,
        facing: -1,
      };
      assistTimerRef.current = 3.6;
      setBossHp(10);
      setStatusMessage(
        'FINAL SHOWDOWN! Jump or Spin-Attack Shadow while your 7 friends assist you!'
      );
    } else {
      const zWidth = zoneDef.width;
      const platforms: Platform[] = [];
      const springs: SpringPad[] = [];
      const ringItems: RingItem[] = [];
      const bots: BadnikBot[] = [];
      const capsules: FriendCapsule[] = [];

      // Build dynamic elevated platforms across the zone
      const stepCount = Math.floor((zWidth - 400) / 280);
      for (let i = 0; i < stepCount; i++) {
        const px = 260 + i * 270;
        const py = i % 2 === 0 ? 242 : 195;
        platforms.push({ x: px, y: py, w: 145, h: 16 });
        if (i % 3 === 1) {
          springs.push({ x: px - 42, y: GROUND_Y - 14, bounceVy: -635, compress: 0 });
        }
        // Rings arc above platforms
        for (let r = 0; r < 4; r++) {
          ringItems.push({
            id: nextIdRef.current++,
            x: px + 22 + r * 34,
            y: py - 34 - (r === 1 || r === 2 ? 14 : 0),
            vx: 0,
            vy: 0,
            loose: false,
            life: 999,
            collected: false,
          });
        }
      }

      // Ground trail rings
      for (let rx = 180; rx < zWidth - 280; rx += 220) {
        for (let k = 0; k < 3; k++) {
          ringItems.push({
            id: nextIdRef.current++,
            x: rx + k * 28,
            y: GROUND_Y - 24,
            vx: 0,
            vy: 0,
            loose: false,
            life: 999,
            collected: false,
          });
        }
      }

      // Patrol Badnik robots
      for (let bx = 380; bx < zWidth - 360; bx += 340 + zoneDef.id * 10) {
        bots.push({
          id: nextIdRef.current++,
          x: bx,
          y: GROUND_Y - 18,
          minX: bx - 90,
          maxX: bx + 90,
          vx: (zoneDef.id === 1 ? 75 : zoneDef.id === 2 ? 95 : 115) * (bots.length % 2 === 0 ? 1 : -1),
          alive: true,
        });
      }

      // Place this zone's trapped Friend Capsules
      const fIndices = zoneDef.friendIndices;
      fIndices.forEach((friendIdx, slot) => {
        const ratio = (slot + 1) / (fIndices.length + 1);
        const cx = Math.round(520 + ratio * (zWidth - 820));
        const high = slot % 2 === 1;
        const cy = high ? 175 : GROUND_Y - 30;
        if (high) {
          platforms.push({ x: cx - 75, y: 205, w: 150, h: 16 });
          springs.push({ x: cx - 120, y: GROUND_Y - 14, bounceVy: -620, compress: 0 });
        }
        capsules.push({
          friendIdx,
          x: cx,
          y: cy,
          rescued: rescuedRef.current.includes(SONIC_FRIENDS[friendIdx].id),
        });
      });

      platformsRef.current = platforms;
      springsRef.current = springs;
      ringsRef.current = ringItems;
      botsRef.current = bots;
      capsulesRef.current = capsules;

      const friendNames = fIndices.map((idx) => SONIC_FRIENDS[idx].name).join(', ');
      setStatusMessage(
        `${zoneDef.name}: Smash capsules to rescue ${friendNames}, then reach the Goal Ring!`
      );
    }

    if (startPlay) {
      setGameState('PLAYING');
    }
  }, []);

  const startNewRun = useCallback(() => {
    scoreRef.current = 0;
    ringCountRef.current = 5;
    livesRef.current = 3;
    rescuedRef.current = [];
    setScore(0);
    setRings(5);
    setLives(3);
    setRescuedIds([]);
    loadZone(1, true);
    playSonicTone(soundRef.current, 523, 0.14, 'triangle', 784);
    onGameStarted();
  }, [loadZone, onGameStarted]);

  const jumpOrHoming = useCallback(() => {
    const s = sonicRef.current;
    if (s.grounded) {
      s.vy = -530;
      s.grounded = false;
      s.jumpsUsed = 1;
      s.spinning = true;
      playSonicTone(soundRef.current, 420, 0.11, 'square', 680);
      return;
    }

    if (s.jumpsUsed < 2) {
      s.jumpsUsed = 2;
      s.spinning = true;

      // Look for nearest Homing Attack target within range
      let bestTarget: { x: number; y: number } | null = null;
      let bestDist = 230;

      for (const cap of capsulesRef.current) {
        if (cap.rescued) continue;
        const d = Math.hypot(cap.x - s.x, cap.y - s.y);
        if (d < bestDist) {
          bestDist = d;
          bestTarget = { x: cap.x, y: cap.y };
        }
      }
      for (const bot of botsRef.current) {
        if (!bot.alive) continue;
        const d = Math.hypot(bot.x - s.x, bot.y - s.y);
        if (d < bestDist) {
          bestDist = d;
          bestTarget = { x: bot.x, y: bot.y };
        }
      }
      if (zoneRef.current === 4 && shadowRef.current.hp > 0) {
        const sh = shadowRef.current;
        const d = Math.hypot(sh.x - s.x, sh.y - s.y);
        if (d < 260) {
          bestTarget = { x: sh.x, y: sh.y };
        }
      }

      if (bestTarget) {
        const dx = bestTarget.x - s.x;
        const dy = bestTarget.y - s.y;
        const mag = Math.max(1, Math.hypot(dx, dy));
        s.vx = (dx / mag) * 620;
        s.vy = (dy / mag) * 620;
        s.facing = dx >= 0 ? 1 : -1;
        spawnBurst(s.x, s.y, '#38BDF8', 8, 'HOMING!');
      } else {
        s.vy = -450;
        s.vx += s.facing * 95;
      }
      playSonicTone(soundRef.current, 620, 0.1, 'triangle', 920);
    }
  }, [spawnBurst]);

  const triggerSpinDash = useCallback(() => {
    const s = sonicRef.current;
    s.spinning = true;
    s.spinDashTimer = 0.42;
    s.vx = s.facing * 560;
    spawnBurst(s.x - s.facing * 12, s.y + 8, '#38BDF8', 10, 'SPIN DASH!');
    playSonicTone(soundRef.current, 280, 0.14, 'sawtooth', 740);
  }, [spawnBurst]);

  // Keyboard controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        keysRef.current.left = true;
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        keysRef.current.right = true;
      } else if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        if (gameState === 'PLAYING') jumpOrHoming();
        else if (gameState === 'TITLE') startNewRun();
        else if (gameState === 'ZONE_CLEAR') loadZone(zoneRef.current + 1, true);
      } else if (
        e.code === 'ArrowDown' ||
        e.code === 'KeyS' ||
        e.code === 'ShiftLeft' ||
        e.code === 'ShiftRight'
      ) {
        if (gameState === 'PLAYING') {
          e.preventDefault();
          triggerSpinDash();
        }
      } else if (e.code === 'KeyP') {
        if (gameState === 'PLAYING') setGameState('PAUSED');
        else if (gameState === 'PAUSED') setGameState('PLAYING');
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') keysRef.current.left = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') keysRef.current.right = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [gameState, jumpOrHoming, loadZone, startNewRun, triggerSpinDash]);

  // Main 60fps simulation + renderer
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTime = performance.now();

    const hurtSonic = () => {
      const s = sonicRef.current;
      if (s.invulnTimer > 0) return;

      if (ringCountRef.current > 0) {
        const dropCount = Math.min(10, ringCountRef.current);
        ringCountRef.current = 0;
        setRings(0);
        for (let i = 0; i < dropCount; i++) {
          const ang = -Math.PI * 0.85 + (Math.PI * 0.7 * i) / Math.max(1, dropCount - 1);
          ringsRef.current.push({
            id: nextIdRef.current++,
            x: s.x,
            y: s.y - 12,
            vx: Math.cos(ang) * (150 + (i % 3) * 45),
            vy: Math.sin(ang) * 260,
            loose: true,
            life: 4.5,
            collected: false,
          });
        }
        s.invulnTimer = 1.45;
        s.vy = -260;
        s.vx = -s.facing * 180;
        spawnBurst(s.x, s.y, '#FACC15', 14, 'RINGS LOST!');
        playSonicTone(soundRef.current, 620, 0.16, 'sawtooth', 240);
      } else {
        livesRef.current -= 1;
        setLives(livesRef.current);
        playSonicTone(soundRef.current, 320, 0.28, 'sawtooth', 110);
        if (livesRef.current <= 0) {
          onNewRecord(scoreRef.current, rescuedRef.current.length, false);
          setGameState('GAME_OVER');
        } else {
          ringCountRef.current = 5;
          setRings(5);
          s.x = zoneRef.current === 4 ? 120 : Math.max(90, s.x - 160);
          s.y = GROUND_Y - 40;
          s.vx = 0;
          s.vy = 0;
          s.invulnTimer = 2.0;
        }
      }
    };

    const step = (now: number) => {
      const dt = Math.min(0.035, (now - lastTime) / 1000);
      lastTime = now;

      const zoneDef = ZONES[Math.max(0, Math.min(ZONES.length - 1, zoneRef.current - 1))];
      const s = sonicRef.current;

      if (gameState === 'PLAYING') {
        s.animTick += dt * 16;
        if (s.invulnTimer > 0) s.invulnTimer = Math.max(0, s.invulnTimer - dt);
        if (s.spinDashTimer > 0) s.spinDashTimer = Math.max(0, s.spinDashTimer - dt);

        // Horizontal velocity & speed build-up
        const accel = s.grounded ? 1250 : 880;
        const maxSpeed = s.spinDashTimer > 0 ? 580 : 375 + rescuedRef.current.length * 8;
        if (keysRef.current.left) {
          s.vx = Math.max(-maxSpeed, s.vx - accel * dt);
          s.facing = -1;
        } else if (keysRef.current.right) {
          s.vx = Math.min(maxSpeed, s.vx + accel * dt);
          s.facing = 1;
        } else if (s.spinDashTimer <= 0) {
          const friction = s.grounded ? 0.85 : 0.96;
          s.vx *= Math.pow(friction, dt * 60);
          if (Math.abs(s.vx) < 8) s.vx = 0;
        }

        // Gravity & Position
        const prevY = s.y;
        s.vy += 1260 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;

        // Zone horizontal bounds
        s.x = Math.max(24, Math.min(zoneDef.width - 24, s.x));

        // Ground & platform collisions
        s.grounded = false;
        if (s.y >= GROUND_Y - 20) {
          s.y = GROUND_Y - 20;
          s.vy = 0;
          s.grounded = true;
          s.jumpsUsed = 0;
          if (s.spinDashTimer <= 0) s.spinning = false;
        }

        if (s.vy >= 0) {
          for (const plat of platformsRef.current) {
            if (
              s.x + 14 >= plat.x &&
              s.x - 14 <= plat.x + plat.w &&
              prevY + 20 <= plat.y + 8 &&
              s.y + 20 >= plat.y
            ) {
              s.y = plat.y - 20;
              s.vy = 0;
              s.grounded = true;
              s.jumpsUsed = 0;
              if (s.spinDashTimer <= 0) s.spinning = false;
              break;
            }
          }
        }

        // Springs
        for (const sp of springsRef.current) {
          if (sp.compress > 0) sp.compress = Math.max(0, sp.compress - dt * 4);
          if (Math.abs(s.x - sp.x) < 26 && Math.abs(s.y + 18 - sp.y) < 18 && s.vy >= -40) {
            s.vy = sp.bounceVy;
            s.grounded = false;
            s.spinning = true;
            s.jumpsUsed = 1;
            sp.compress = 1;
            playSonicTone(soundRef.current, 380, 0.14, 'triangle', 840);
          }
        }

        // Rings update & collection
        for (const r of ringsRef.current) {
          if (r.collected) continue;
          if (r.loose) {
            r.life -= dt;
            r.vy += 880 * dt;
            r.x += r.vx * dt;
            r.y += r.vy * dt;
            if (r.y > GROUND_Y - 10) {
              r.y = GROUND_Y - 10;
              r.vy = -Math.abs(r.vy) * 0.65;
            }
            if (r.life <= 0) {
              r.collected = true;
              continue;
            }
          }
          // Ignore freshly dropped loose rings for first 0.5s
          if (r.loose && r.life > 4.0) continue;

          if (Math.hypot(s.x - r.x, s.y - r.y) < 28) {
            r.collected = true;
            ringCountRef.current += 1;
            scoreRef.current += 25;
            setRings(ringCountRef.current);
            setScore(scoreRef.current);
            spawnBurst(r.x, r.y, '#FACC15', 5);
            playSonicTone(soundRef.current, 1180, 0.06, 'sine', 1520);
          }
        }

        // Badnik robots
        for (const bot of botsRef.current) {
          if (!bot.alive) continue;
          bot.x += bot.vx * dt;
          if (bot.x <= bot.minX) {
            bot.x = bot.minX;
            bot.vx = Math.abs(bot.vx);
          } else if (bot.x >= bot.maxX) {
            bot.x = bot.maxX;
            bot.vx = -Math.abs(bot.vx);
          }

          if (Math.hypot(s.x - bot.x, s.y - bot.y) < 32) {
            if (s.spinning || s.spinDashTimer > 0 || s.vy > 40) {
              bot.alive = false;
              scoreRef.current += 120;
              setScore(scoreRef.current);
              if (!s.grounded) s.vy = -380;
              spawnBurst(bot.x, bot.y, '#38BDF8', 14, '+120');
              playSonicTone(soundRef.current, 460, 0.1, 'square', 220);
            } else {
              hurtSonic();
            }
          }
        }

        // Friend Capsules rescue check
        for (const cap of capsulesRef.current) {
          if (cap.rescued) continue;
          if (Math.hypot(s.x - cap.x, s.y - cap.y) < 42) {
            cap.rescued = true;
            const friend = SONIC_FRIENDS[cap.friendIdx];
            if (!rescuedRef.current.includes(friend.id)) {
              rescuedRef.current = [...rescuedRef.current, friend.id];
              setRescuedIds(rescuedRef.current);
            }
            scoreRef.current += 400;
            setScore(scoreRef.current);
            onNewRecord(scoreRef.current, rescuedRef.current.length, false);
            if (!s.grounded) s.vy = -360;
            spawnBurst(cap.x, cap.y, friend.color, 20, `${friend.name.toUpperCase()} RESCUED!`);
            setStatusMessage(
              `Rescued ${friend.name}! (${rescuedRef.current.length}/7 friends free — ${friend.ability})`
            );
            playSonicTone(soundRef.current, 587, 0.16, 'triangle', 1046);
          }
        }

        // Goal Ring Check (Zones 1-3)
        if (zoneDef.id < 4) {
          const goalX = zoneDef.width - 140;
          const allZoneCapsulesFree = capsulesRef.current.every((c) => c.rescued);
          if (Math.abs(s.x - goalX) < 38 && s.y > GROUND_Y - 105) {
            if (allZoneCapsulesFree) {
              scoreRef.current += 500 + ringCountRef.current * 20;
              setScore(scoreRef.current);
              onNewRecord(scoreRef.current, rescuedRef.current.length, false);
              playSonicTone(soundRef.current, 659, 0.22, 'triangle', 1318);
              setGameState('ZONE_CLEAR');
            } else {
              const remaining = capsulesRef.current.filter((c) => !c.rescued).length;
              setStatusMessage(
                `${remaining} trapped friend(s) still in this zone! Head left to rescue them first.`
              );
            }
          }
        }

        // Zone 4: Shadow Boss AI + Friend Assists
        if (zoneDef.id === 4) {
          const sh = shadowRef.current;
          if (sh.hitFlash > 0) sh.hitFlash = Math.max(0, sh.hitFlash - dt);

          // Rescued friends assist cycle
          assistTimerRef.current -= dt;
          if (assistTimerRef.current <= 0 && sh.hp > 0) {
            assistTimerRef.current = 4.6;
            const helper = SONIC_FRIENDS[assistIdxRef.current % SONIC_FRIENDS.length];
            assistIdxRef.current += 1;

            if (helper.id === 'tails' || helper.id === 'rouge' || helper.id === 'cream') {
              ringCountRef.current += 3;
              setRings(ringCountRef.current);
              ringsRef.current.push({
                id: nextIdRef.current++,
                x: Math.max(120, Math.min(720, s.x + (Math.random() > 0.5 ? 70 : -70))),
                y: 120,
                vx: 0,
                vy: 90,
                loose: true,
                life: 4.0,
                collected: false,
              });
              spawnBurst(s.x, s.y - 30, helper.color, 10, `${helper.name}: +Rings!`);
              setStatusMessage(`${helper.name} flew in and dropped Chaos Rings for Sonic!`);
            } else if (helper.id === 'blaze' || helper.id === 'amy' || helper.id === 'knuckles') {
              s.flamePower = true;
              spawnBurst(s.x, s.y, '#FB923C', 14, `${helper.name}: 2X POWER!`);
              setStatusMessage(`${helper.name} boosted Sonic — next hit deals 2x damage!`);
            } else if (helper.id === 'silver') {
              spearsRef.current = [];
              sh.vx *= 0.4;
              spawnBurst(sh.x, sh.y, '#38BDF8', 14, 'Silver: Spears Cleared!');
              setStatusMessage('Silver used psychokinesis to clear Shadow’s Chaos Spears!');
            }
          }

          if (sh.hp > 0) {
            sh.timer -= dt;
            if (sh.state === 'PATROL') {
              sh.x += sh.vx * dt;
              if (sh.x < 110) {
                sh.x = 110;
                sh.vx = Math.abs(sh.vx);
              } else if (sh.x > 730) {
                sh.x = 730;
                sh.vx = -Math.abs(sh.vx);
              }
              sh.facing = s.x < sh.x ? -1 : 1;

              if (sh.timer <= 0) {
                sh.state = Math.random() > 0.45 ? 'CHARGE' : 'DASH';
                sh.timer = sh.state === 'CHARGE' ? 0.75 : 1.05;
              }
            } else if (sh.state === 'CHARGE') {
              sh.facing = s.x < sh.x ? -1 : 1;
              if (sh.timer <= 0) {
                // Fire 2 Chaos Spears
                const dir = sh.facing;
                spearsRef.current.push(
                  { id: nextIdRef.current++, x: sh.x + dir * 20, y: sh.y - 8, vx: dir * 340, vy: 0 },
                  { id: nextIdRef.current++, x: sh.x + dir * 20, y: sh.y - 24, vx: dir * 290, vy: -95 }
                );
                playSonicTone(soundRef.current, 290, 0.12, 'sawtooth', 520);
                sh.state = 'RECOVER';
                sh.timer = 1.0;
              }
            } else if (sh.state === 'DASH') {
              const dir = sh.facing;
              sh.x = Math.max(70, Math.min(770, sh.x + dir * 350 * dt));
              if (sh.timer <= 0 || sh.x <= 72 || sh.x >= 768) {
                sh.state = 'RECOVER';
                sh.timer = 1.15;
              }
            } else if (sh.state === 'RECOVER') {
              if (sh.timer <= 0) {
                sh.state = 'PATROL';
                sh.timer = 1.6;
                sh.vx = (s.x > sh.x ? 1 : -1) * 155;
              }
            }

            // Sonic vs Shadow collision
            if (Math.hypot(s.x - sh.x, s.y - sh.y) < 42) {
              const attacking = s.spinning || s.spinDashTimer > 0 || s.vy > 30;
              if (attacking && sh.hitFlash <= 0) {
                const dmg = s.flamePower ? 2 : 1;
                s.flamePower = false;
                sh.hp = Math.max(0, sh.hp - dmg);
                sh.hitFlash = 0.6;
                setBossHp(sh.hp);
                s.vy = -420;
                s.vx = (s.x < sh.x ? -1 : 1) * 230;
                scoreRef.current += dmg * 300;
                setScore(scoreRef.current);
                spawnBurst(
                  sh.x,
                  sh.y,
                  dmg > 1 ? '#FB923C' : '#EF4444',
                  18,
                  dmg > 1 ? 'SUPER HIT -2!' : 'HIT!'
                );
                playSonicTone(soundRef.current, 540, 0.14, 'square', 260);

                if (sh.hp <= 0) {
                  scoreRef.current += 2000 + ringCountRef.current * 40;
                  setScore(scoreRef.current);
                  onNewRecord(scoreRef.current, 7, true);
                  spawnBurst(sh.x, sh.y, '#FACC15', 32, 'SHADOW DEFEATED!');
                  playSonicTone(soundRef.current, 523, 0.28, 'triangle', 1046);
                  setGameState('VICTORY');
                }
              } else if (sh.hitFlash <= 0) {
                hurtSonic();
              }
            }
          }

          // Chaos Spears update
          for (const sp of spearsRef.current) {
            sp.x += sp.vx * dt;
            sp.y += sp.vy * dt;
            if (Math.hypot(s.x - sp.x, s.y - sp.y) < 22) {
              sp.x = -999;
              hurtSonic();
            }
          }
          spearsRef.current = spearsRef.current.filter(
            (sp) => sp.x > -40 && sp.x < CANVAS_W + 40 && sp.y > -40 && sp.y < CANVAS_H + 40
          );
        }

        // Camera smooth scroll
        const targetCam = Math.max(0, Math.min(zoneDef.width - CANVAS_W, s.x - CANVAS_W * 0.38));
        cameraXRef.current += (targetCam - cameraXRef.current) * Math.min(1, dt * 8);
      }

      // Update particles even on Victory
      for (const p of particlesRef.current) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 320 * dt;
        p.life -= dt;
      }
      particlesRef.current = particlesRef.current.filter((p) => p.life > 0);

      // ========== DRAW SCENE ==========
      const camX = cameraXRef.current;
      const skyGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
      skyGrad.addColorStop(0, zoneDef.skyTop);
      skyGrad.addColorStop(1, zoneDef.skyBottom);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      // Parallax rolling hills / skyscrapers
      ctx.fillStyle = zoneDef.hillColor;
      for (let i = -1; i < 6; i++) {
        const hx = i * 240 - ((camX * 0.3) % 240);
        ctx.beginPath();
        ctx.moveTo(hx, GROUND_Y);
        ctx.quadraticCurveTo(hx + 120, GROUND_Y - 125, hx + 240, GROUND_Y);
        ctx.closePath();
        ctx.fill();
      }

      // Checkered Sonic ground
      const tileSize = 28;
      const startCol = Math.floor(camX / tileSize);
      const endCol = startCol + Math.ceil(CANVAS_W / tileSize) + 2;
      for (let col = startCol; col < endCol; col++) {
        const drawX = col * tileSize - camX;
        for (let row = 0; row < 3; row++) {
          ctx.fillStyle = (col + row) % 2 === 0 ? zoneDef.dirtA : zoneDef.dirtB;
          ctx.fillRect(drawX, GROUND_Y + row * tileSize, tileSize + 1, tileSize);
        }
        ctx.fillStyle = zoneDef.grassColor;
        ctx.fillRect(drawX, GROUND_Y, tileSize + 1, 9);
      }

      ctx.save();
      ctx.translate(-camX, 0);

      // Platforms
      for (const plat of platformsRef.current) {
        ctx.fillStyle = '#18181B';
        ctx.fillRect(plat.x, plat.y, plat.w, plat.h);
        ctx.fillStyle = zoneDef.grassColor;
        ctx.fillRect(plat.x, plat.y, plat.w, 6);
      }

      // Springs
      for (const sp of springsRef.current) {
        const sy = sp.y + sp.compress * 5;
        ctx.fillStyle = '#E4E4E7';
        ctx.fillRect(sp.x - 10, sy + 6, 20, 8);
        ctx.fillStyle = '#EF4444';
        ctx.fillRect(sp.x - 16, sy, 32, 7);
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(sp.x - 12, sy + 2, 24, 3);
      }

      // Gold Rings
      const ringPulse = Math.abs(Math.cos(now * 0.007));
      for (const r of ringsRef.current) {
        if (r.collected) continue;
        ctx.strokeStyle = '#FACC15';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.ellipse(r.x, r.y, Math.max(3, 10 * ringPulse), 10, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Badnik Robots
      for (const bot of botsRef.current) {
        if (!bot.alive) continue;
        ctx.fillStyle = '#DC2626';
        ctx.beginPath();
        ctx.arc(bot.x, bot.y, 15, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = '#27272A';
        ctx.fillRect(bot.x - 16, bot.y, 32, 11);
        ctx.fillStyle = '#FACC15';
        ctx.beginPath();
        ctx.arc(bot.x - 8, bot.y + 13, 4.5, 0, Math.PI * 2);
        ctx.arc(bot.x + 8, bot.y + 13, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(bot.x + (bot.vx >= 0 ? 4 : -10), bot.y - 9, 6, 4);
      }

      // Friend Capsules (Zones 1-3)
      for (const cap of capsulesRef.current) {
        const friend = SONIC_FRIENDS[cap.friendIdx];
        if (cap.rescued) {
          ctx.fillStyle = '#3F3F46';
          ctx.fillRect(cap.x - 20, cap.y + 18, 40, 10);
          ctx.fillStyle = '#10B981';
          ctx.font = 'bold 11px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(`${friend.name} FREE!`, cap.x, cap.y + 6);
          continue;
        }
        // Glass dome capsule with friend portrait inside
        ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(cap.x - 22, cap.y - 26, 44, 48, 12);
        ctx.fill();
        ctx.stroke();

        // Trapped Friend Face
        ctx.fillStyle = friend.color;
        ctx.beginPath();
        ctx.arc(cap.x, cap.y - 3, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = friend.accent;
        ctx.beginPath();
        ctx.arc(cap.x, cap.y + 1, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#09090B';
        ctx.fillRect(cap.x - 5, cap.y - 6, 3, 4);
        ctx.fillRect(cap.x + 2, cap.y - 6, 3, 4);

        // Capsule base
        ctx.fillStyle = '#F2B705';
        ctx.fillRect(cap.x - 24, cap.y + 18, 48, 10);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 11px system-ui';
        ctx.textAlign = 'center';
        ctx.fillText(friend.name, cap.x, cap.y - 34);
      }

      // Goal Ring at end of Zones 1-3
      if (zoneDef.id < 4) {
        const goalX = zoneDef.width - 140;
        const allClear = capsulesRef.current.every((c) => c.rescued);
        ctx.strokeStyle = allClear ? '#FACC15' : '#71717A';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(goalX, GROUND_Y - 50, 34, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = allClear ? '#FACC15' : '#A1A1AA';
        ctx.font = 'bold 12px system-ui';
        ctx.textAlign = 'center';
        ctx.fillText(allClear ? 'ZONE GOAL!' : 'GOAL LOCKED', goalX, GROUND_Y - 94);
      }

      // Shadow Boss (Zone 4)
      if (zoneDef.id === 4 && shadowRef.current.hp > 0) {
        const sh = shadowRef.current;
        const bob = Math.sin(now * 0.008) * 3;
        ctx.save();
        ctx.translate(sh.x, sh.y + bob);
        if (sh.hitFlash > 0 && Math.floor(now / 60) % 2 === 0) {
          ctx.globalAlpha = 0.45;
        }
        // Chaos Aura
        ctx.strokeStyle = sh.state === 'CHARGE' ? '#FACC15' : '#EF4444';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, 28, 0, Math.PI * 2);
        ctx.stroke();

        // Black quills + crimson stripes
        ctx.fillStyle = '#09090B';
        ctx.beginPath();
        ctx.arc(0, -4, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#EF4444';
        ctx.beginPath();
        ctx.moveTo(-sh.facing * 12, -14);
        ctx.lineTo(-sh.facing * 27, -20);
        ctx.lineTo(-sh.facing * 14, -4);
        ctx.closePath();
        ctx.fill();
        // Muzzle & fierce red eye
        ctx.fillStyle = '#FDBA74';
        ctx.beginPath();
        ctx.ellipse(sh.facing * 7, 1, 8, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#EF4444';
        ctx.fillRect(sh.facing * 5, -7, 5, 4);
        // Hover Air Shoes
        ctx.fillStyle = '#DC2626';
        ctx.fillRect(-12, 13, 10, 7);
        ctx.fillRect(2, 13, 10, 7);
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(-10, 11, 20, 3);
        ctx.restore();
      }

      // Chaos Spears
      for (const sp of spearsRef.current) {
        ctx.fillStyle = '#FACC15';
        ctx.strokeStyle = '#EF4444';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(sp.x, sp.y, 13, 4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Draw Sonic
      ctx.save();
      ctx.translate(s.x, s.y);
      if (s.invulnTimer > 0 && Math.floor(now / 70) % 2 === 0) {
        ctx.globalAlpha = 0.45;
      }
      if (s.flamePower) {
        ctx.strokeStyle = '#FB923C';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 26, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (s.spinning || s.spinDashTimer > 0) {
        // Blue Spin Ball
        ctx.fillStyle = '#2563EB';
        ctx.beginPath();
        ctx.arc(0, 0, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#60A5FA';
        ctx.lineWidth = 3;
        ctx.beginPath();
        const rot = now * 0.025;
        ctx.arc(0, 0, 13, rot, rot + Math.PI * 1.2);
        ctx.stroke();
      } else {
        // Sonic Standing / Running
        // Quills back
        ctx.fillStyle = '#1D4ED8';
        ctx.beginPath();
        ctx.moveTo(-s.facing * 4, -14);
        ctx.lineTo(-s.facing * 24, -18);
        ctx.lineTo(-s.facing * 10, -4);
        ctx.lineTo(-s.facing * 22, 0);
        ctx.lineTo(-s.facing * 6, 8);
        ctx.closePath();
        ctx.fill();
        // Head & body
        ctx.fillStyle = '#2563EB';
        ctx.beginPath();
        ctx.arc(0, -5, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(-7, 4, 14, 10);
        // Peach muzzle & belly
        ctx.fillStyle = '#FDBA74';
        ctx.beginPath();
        ctx.ellipse(s.facing * 6, -1, 7, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        // Green eyes
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(s.facing * 3, -10, 5, 6);
        ctx.fillStyle = '#10B981';
        ctx.fillRect(s.facing * 5, -8, 2.5, 4);
        // Red & white speed shoes
        const stride = Math.abs(s.vx) > 25 ? Math.sin(s.animTick) * 6 : 0;
        ctx.fillStyle = '#DC2626';
        ctx.fillRect(-9 + stride, 14, 10, 6);
        ctx.fillRect(0 - stride, 14, 10, 6);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(-9 + stride, 16, 10, 2);
        ctx.fillRect(0 - stride, 16, 10, 2);
      }
      ctx.restore();

      // Particles & Popups
      for (const p of particlesRef.current) {
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.5));
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, p.size, p.size);
        if (p.label) {
          ctx.font = 'bold 12px system-ui';
          ctx.textAlign = 'center';
          ctx.fillText(p.label, p.x, p.y - 10);
        }
      }
      ctx.globalAlpha = 1;

      ctx.restore();

      // On-canvas pointer radar toward remaining friend capsules in Zones 1-3
      if (zoneDef.id < 4 && gameState === 'PLAYING') {
        const nextCap = capsulesRef.current.find((c) => !c.rescued);
        if (nextCap) {
          const relX = nextCap.x - camX;
          if (relX < 0 || relX > CANVAS_W) {
            const arrowText =
              relX < 0
                ? `◀ ${SONIC_FRIENDS[nextCap.friendIdx].name} trapped left`
                : `${SONIC_FRIENDS[nextCap.friendIdx].name} trapped right ▶`;
            ctx.fillStyle = 'rgba(9,9,11,0.78)';
            ctx.fillRect(CANVAS_W / 2 - 115, 10, 230, 24);
            ctx.fillStyle = '#F2B705';
            ctx.font = 'bold 12px system-ui';
            ctx.textAlign = 'center';
            ctx.fillText(arrowText, CANVAS_W / 2, 26);
          }
        }
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [gameState, onNewRecord, spawnBurst]);

  const currentZone = ZONES[Math.max(0, Math.min(ZONES.length - 1, zoneNum - 1))];

  return (
    <div className="rounded-2xl border border-white/10 bg-[#131317] p-5 sm:p-6">
      {/* Header & Top HUD */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <p className="text-xs font-medium tracking-wide text-[#F2B705]">
            Rescue All 7 Friends &amp; Defeat Shadow
          </p>
          <h3 className="mt-1 font-display text-xl font-semibold text-[#F4F4F5]">
            Sonic &amp; Friends: Shadow Showdown
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs tabular-nums">
          <div className="rounded-lg border border-white/10 bg-[#09090B] px-3 py-1.5">
            <span className="text-zinc-400">Zone: </span>
            <span className="font-mono font-semibold text-[#F2B705]">{zoneNum}/4</span>
          </div>
          <div className="rounded-lg border border-white/10 bg-[#09090B] px-3 py-1.5">
            <span className="text-zinc-400">Rings: </span>
            <span className="font-mono font-semibold text-amber-300">{rings}</span>
          </div>
          <div className="rounded-lg border border-white/10 bg-[#09090B] px-3 py-1.5">
            <span className="text-zinc-400">Friends: </span>
            <span className="font-mono font-semibold text-emerald-400">{rescuedIds.length}/7</span>
          </div>
          <div className="rounded-lg border border-white/10 bg-[#09090B] px-3 py-1.5">
            <span className="text-zinc-400">Lives: </span>
            <span className="font-mono font-semibold text-sky-400">{lives}</span>
          </div>
          <div className="rounded-lg border border-white/10 bg-[#09090B] px-3 py-1.5">
            <span className="text-zinc-400">Score: </span>
            <span className="font-mono font-semibold text-white">{score}</span>
          </div>

          {gameState === 'PLAYING' && (
            <button
              type="button"
              onClick={() => setGameState('PAUSED')}
              className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-[#09090B] px-3 py-1.5 font-medium text-zinc-200 hover:border-[#F2B705]/50 whitespace-nowrap shrink-0"
            >
              <Pause className="h-3.5 w-3.5" />
              <span>Pause</span>
            </button>
          )}
        </div>
      </div>

      {/* Friend Roster Status Strip */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#09090B] p-3">
        <div className="flex flex-wrap items-center gap-2">
          {SONIC_FRIENDS.map((f) => {
            const free = rescuedIds.includes(f.id);
            return (
              <div
                key={f.id}
                className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                  free
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                    : 'border-white/10 bg-[#131317] text-zinc-500'
                }`}
              >
                <span
                  className="h-2.5 w-2.5 rounded-sm shrink-0"
                  style={{ backgroundColor: free ? f.color : '#3F3F46' }}
                />
                <span>{f.name}</span>
              </div>
            );
          })}
        </div>

        {zoneNum === 4 && (
          <div className="flex items-center gap-2 text-xs tabular-nums">
            <span className="font-semibold text-rose-400">Shadow HP:</span>
            <div className="h-2.5 w-28 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full bg-rose-500 transition-all"
                style={{ width: `${(bossHp / 10) * 100}%` }}
              />
            </div>
            <span className="font-mono text-zinc-300">{bossHp}/10</span>
          </div>
        )}
      </div>

      <p className="mt-2.5 text-xs text-zinc-400">{statusMessage}</p>

      {/* Canvas Viewport */}
      <div className="relative mt-3 overflow-hidden rounded-xl border border-white/10 bg-[#09090B]">
        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          className="block h-auto w-full touch-none"
        />

        {gameState !== 'PLAYING' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#09090B]/88 p-6 text-center backdrop-blur-sm">
            {gameState === 'TITLE' && (
              <>
                <Sparkles className="h-9 w-9 text-[#F2B705]" />
                <h4 className="mt-3 font-display text-2xl font-bold text-white">
                  Sonic &amp; Friends vs. Shadow
                </h4>
                <p className="mt-2 max-w-md text-xs leading-relaxed text-zinc-300">
                  Run, Spin-Dash, and Homing-Attack across 3 zones to free all 7 friends (Tails,
                  Knuckles, Amy, Cream, Rouge, Blaze, Silver), then team up to defeat Shadow in the
                  Final Arena!
                </p>
                <p className="mt-2 font-mono text-xs text-[#F2B705] tabular-nums">
                  Best Friends: {bestFriends}/7 · Shadow Wins: {shadowDefeatedCount} · Top Score:{' '}
                  {highScore}
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={startNewRun}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#F2B705] px-6 py-3 text-sm font-semibold text-[#09090B] hover:bg-[#F5C531]"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    <span>Start Zone 1</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      scoreRef.current = 1200;
                      ringCountRef.current = 8;
                      livesRef.current = 3;
                      rescuedRef.current = SONIC_FRIENDS.map((f) => f.id);
                      setScore(1200);
                      setRings(8);
                      setLives(3);
                      setRescuedIds(rescuedRef.current);
                      loadZone(4, true);
                      onGameStarted();
                    }}
                    className="inline-flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-5 py-3 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
                  >
                    <Shield className="h-4 w-4" />
                    <span>Practice Shadow Boss</span>
                  </button>
                </div>
              </>
            )}

            {gameState === 'PAUSED' && (
              <>
                <h4 className="font-display text-2xl font-bold text-white">
                  {currentZone.name} Paused
                </h4>
                <div className="mt-5 flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setGameState('PLAYING')}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#F2B705] px-5 py-2.5 text-xs font-semibold text-[#09090B]"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    <span>Resume</span>
                  </button>
                  <button
                    type="button"
                    onClick={startNewRun}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-[#131317] px-5 py-2.5 text-xs font-semibold text-zinc-200"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Restart Run</span>
                  </button>
                </div>
              </>
            )}

            {gameState === 'ZONE_CLEAR' && (
              <>
                <Trophy className="h-9 w-9 text-[#F2B705]" />
                <h4 className="mt-3 font-display text-2xl font-bold text-white">
                  {currentZone.name} Cleared!
                </h4>
                <p className="mt-1 font-mono text-xs text-emerald-400 tabular-nums">
                  Friends Free: {rescuedIds.length}/7 · Score: {score}
                </p>
                <button
                  type="button"
                  onClick={() => loadZone(zoneNum + 1, true)}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#F2B705] px-6 py-3 text-sm font-semibold text-[#09090B] hover:bg-[#F5C531]"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>
                    {zoneNum === 3 ? 'Enter Final Boss: Shadow!' : `Continue to Zone ${zoneNum + 1}`}
                  </span>
                </button>
              </>
            )}

            {gameState === 'VICTORY' && (
              <>
                <Crown className="h-10 w-10 text-[#F2B705]" />
                <h4 className="mt-3 font-display text-2xl font-bold text-white">
                  Shadow Defeated! All 7 Friends Saved!
                </h4>
                <p className="mt-2 max-w-md text-xs text-zinc-300">
                  Sonic, Tails, Knuckles, Amy, Cream, Rouge, Blaze, and Silver saved the world!
                </p>
                <p className="mt-2 font-mono text-xs text-[#F2B705] tabular-nums">
                  Final Victory Score: {score}
                </p>
                <button
                  type="button"
                  onClick={startNewRun}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#F2B705] px-6 py-3 text-sm font-semibold text-[#09090B]"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Play Again</span>
                </button>
              </>
            )}

            {gameState === 'GAME_OVER' && (
              <>
                <Zap className="h-9 w-9 text-rose-400" />
                <h4 className="mt-3 font-display text-2xl font-bold text-white">
                  Game Over in {currentZone.name}
                </h4>
                <p className="mt-1 font-mono text-xs text-[#F2B705] tabular-nums">
                  Friends Rescued: {rescuedIds.length}/7 · Score: {score}
                </p>
                <button
                  type="button"
                  onClick={startNewRun}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#F2B705] px-6 py-3 text-sm font-semibold text-[#09090B]"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Try Again From Zone 1</span>
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* Controls */}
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
            onPointerDown={() => {
              if (gameState === 'PLAYING') triggerSpinDash();
            }}
            className="min-h-[44px] rounded-xl border border-sky-500/40 bg-sky-500/15 text-xs font-semibold text-sky-300 active:bg-sky-500 active:text-white"
          >
            ⚡ Spin Dash
          </button>
          <button
            type="button"
            onPointerDown={() => {
              if (gameState === 'PLAYING') jumpOrHoming();
            }}
            className="min-h-[44px] rounded-xl border border-[#F2B705]/40 bg-[#F2B705]/15 text-xs font-semibold text-[#F2B705] active:bg-[#F2B705] active:text-[#09090B]"
          >
            ▲ Jump / Attack
          </button>
        </div>

        <span className="hidden text-xs text-zinc-500 sm:inline">
          Move: A/D or Arrows · Jump / Homing Attack: Space / W / Up · Spin Dash: S / Down / Shift
        </span>
      </div>
    </div>
  );
}
