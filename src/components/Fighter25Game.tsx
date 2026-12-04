import { useCallback, useEffect, useRef, useState } from 'react';
import { Crown, Pause, Play, RotateCcw, Shield, Swords, Trophy, Zap } from 'lucide-react';

export interface FighterProfile {
  id: number;
  name: string;
  style: string;
  primaryColor: string;
  accentColor: string;
  power: number; // 1-10
  speed: number; // 1-10
  defense: number; // 1-10
  specialName: string;
}

export const FIGHTERS_25: FighterProfile[] = [
  { id: 1, name: 'Iron Atlas', style: 'Strongman', primaryColor: '#F2B705', accentColor: '#DC2626', power: 9, speed: 6, defense: 8, specialName: 'Titan Slam' },
  { id: 2, name: 'Blaze Kenji', style: 'Flame Arts', primaryColor: '#EF4444', accentColor: '#FDE047', power: 8, speed: 8, defense: 6, specialName: 'Inferno Fist' },
  { id: 3, name: 'Shadow Kunoichi', style: 'Ninja', primaryColor: '#6366F1', accentColor: '#C084FC', power: 7, speed: 10, defense: 5, specialName: 'Shadow Dash' },
  { id: 4, name: 'Volt Striker', style: 'Lightning', primaryColor: '#38BDF8', accentColor: '#F2B705', power: 8, speed: 9, defense: 6, specialName: 'Thunder Bolt' },
  { id: 5, name: 'Cyber Rex', style: 'Mecha', primaryColor: '#10B981', accentColor: '#38BDF8', power: 9, speed: 6, defense: 9, specialName: 'Plasma Beam' },
  { id: 6, name: 'Sailor Anchor', style: 'Brawler', primaryColor: '#2563EB', accentColor: '#F8FAFC', power: 8, speed: 7, defense: 7, specialName: 'Anchor Uppercut' },
  { id: 7, name: 'Crimson Knight', style: 'Paladin', primaryColor: '#B91C1C', accentColor: '#FBBF24', power: 8, speed: 6, defense: 9, specialName: 'Royal Cleave' },
  { id: 8, name: 'Emerald Monk', style: 'Shaolin', primaryColor: '#059669', accentColor: '#FDE68A', power: 7, speed: 9, defense: 7, specialName: 'Dragon Palm' },
  { id: 9, name: 'Frost Valkyrie', style: 'Ice Blade', primaryColor: '#0EA5E9', accentColor: '#E0F2FE', power: 7, speed: 8, defense: 7, specialName: 'Glacier Wave' },
  { id: 10, name: 'Sonic Viper', style: 'Speedster', primaryColor: '#84CC16', accentColor: '#18181B', power: 6, speed: 10, defense: 6, specialName: 'Viper Flurry' },
  { id: 11, name: 'Stone Golem', style: 'Tank', primaryColor: '#78716C', accentColor: '#F59E0B', power: 10, speed: 4, defense: 10, specialName: 'Quake Smash' },
  { id: 12, name: 'Star Ranger', style: 'Cosmic', primaryColor: '#8B5CF6', accentColor: '#38BDF8', power: 7, speed: 8, defense: 7, specialName: 'Nova Burst' },
  { id: 13, name: 'Neon Samurai', style: 'Katana', primaryColor: '#EC4899', accentColor: '#22D3EE', power: 8, speed: 9, defense: 6, specialName: 'Cyber Slash' },
  { id: 14, name: 'Phantom Boxer', style: 'Ring Champ', primaryColor: '#F97316', accentColor: '#F4F4F5', power: 8, speed: 8, defense: 7, specialName: 'KO Hook' },
  { id: 15, name: 'Solar Phoenix', style: 'Aerial', primaryColor: '#F59E0B', accentColor: '#EF4444', power: 8, speed: 9, defense: 6, specialName: 'Sunburst Dive' },
  { id: 16, name: 'Thunder Bear', style: 'Grappler', primaryColor: '#92400E', accentColor: '#F2B705', power: 10, speed: 5, defense: 9, specialName: 'Bear Crush' },
  { id: 17, name: 'Silver Wolf', style: 'Hunter', primaryColor: '#94A3B8', accentColor: '#38BDF8', power: 7, speed: 9, defense: 7, specialName: 'Fang Strike' },
  { id: 18, name: 'Jade Dragon', style: 'Kung Fu', primaryColor: '#16A34A', accentColor: '#FACC15', power: 8, speed: 8, defense: 7, specialName: 'Jade Kick' },
  { id: 19, name: 'Cobalt Mech', style: 'Laser Unit', primaryColor: '#1D4ED8', accentColor: '#60A5FA', power: 8, speed: 6, defense: 9, specialName: 'Ion Cannon' },
  { id: 20, name: 'Golden King', style: 'Royal Guard', primaryColor: '#D97706', accentColor: '#FEF08A', power: 9, speed: 7, defense: 8, specialName: 'Crown Judgment' },
  { id: 21, name: 'Storm Ronin', style: 'Blade Master', primaryColor: '#0284C7', accentColor: '#E2E8F0', power: 9, speed: 8, defense: 7, specialName: 'Tempest Cut' },
  { id: 22, name: 'Gravity Monk', style: 'Psychic', primaryColor: '#7C3AED', accentColor: '#A7F3D0', power: 8, speed: 8, defense: 8, specialName: 'Pulse Shock' },
  { id: 23, name: 'Inferno Bull', style: 'Powerhouse', primaryColor: '#DC2626', accentColor: '#F97316', power: 10, speed: 5, defense: 9, specialName: 'Horn Charge' },
  { id: 24, name: 'Obsidian Boss', style: 'Shadow Lord', primaryColor: '#3F3F46', accentColor: '#FB7185', power: 9, speed: 8, defense: 9, specialName: 'Eclipse Wave' },
  { id: 25, name: 'Omega Champion', style: 'Grandmaster', primaryColor: '#F2B705', accentColor: '#FFFFFF', power: 10, speed: 9, defense: 9, specialName: 'Omega Nova' },
];

interface CombatSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  label?: string;
}

interface FighterState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  superMeter: number;
  guarding: boolean;
  attackType: 'none' | 'punch' | 'kick' | 'special';
  attackTimer: number;
  attackCooldown: number;
  hitApplied: boolean;
  hitFlash: number;
}

function playBeep(enabled: boolean, freq: number, dur = 0.08, type: OscillatorType = 'triangle') {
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
    gain.gain.setValueAtTime(0.07, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
    osc.onended = () => ctx.close().catch(() => {});
  } catch {
    // ignore browser audio restriction
  }
}

export function Fighter25Game({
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
  const [selectedId, setSelectedId] = useState<number>(1);
  const [level, setLevel] = useState<number>(1);
  const [score, setScore] = useState<number>(0);
  const [gameState, setGameState] = useState<
    'ROSTER' | 'PLAYING' | 'PAUSED' | 'LEVEL_WIN' | 'TOURNAMENT_WIN' | 'DEFEAT'
  >('ROSTER');

  const [hud, setHud] = useState({
    pHp: 120,
    pMax: 120,
    pSuper: 0,
    eHp: 100,
    eMax: 100,
  });

  const playerHero = FIGHTERS_25.find((f) => f.id === selectedId) ?? FIGHTERS_25[0];
  // Pick progressive opponents across the 25-fighter pool for Levels 1..10
  const getOpponentForLevel = useCallback(
    (lvl: number): FighterProfile => {
      const pool = FIGHTERS_25.filter((f) => f.id !== selectedId);
      const index = Math.min(pool.length - 1, Math.floor(((lvl - 1) * pool.length) / 9));
      return pool[index] ?? FIGHTERS_25[24];
    },
    [selectedId]
  );

  const opponentHero = getOpponentForLevel(level);

  const keysRef = useRef({ left: false, right: false, guard: false });
  const pRef = useRef<FighterState>({
    x: 170,
    y: 316,
    vx: 0,
    vy: 0,
    facing: 1,
    hp: 120,
    maxHp: 120,
    superMeter: 0,
    guarding: false,
    attackType: 'none',
    attackTimer: 0,
    attackCooldown: 0,
    hitApplied: false,
    hitFlash: 0,
  });
  const eRef = useRef<FighterState>({
    x: 510,
    y: 316,
    vx: 0,
    vy: 0,
    facing: -1,
    hp: 100,
    maxHp: 100,
    superMeter: 0,
    guarding: false,
    attackType: 'none',
    attackTimer: 0,
    attackCooldown: 0,
    hitApplied: false,
    hitFlash: 0,
  });
  const sparksRef = useRef<CombatSpark[]>([]);
  const aiTimerRef = useRef(0);
  const levelRef = useRef(1);
  const scoreRef = useRef(0);
  const soundRef = useRef(soundOn);
  const playerHeroRef = useRef(playerHero);
  const opponentHeroRef = useRef(opponentHero);
  const highScoreRef = useRef(highScore);
  const maxUnlockedRef = useRef(maxUnlockedLevel);

  useEffect(() => {
    soundRef.current = soundOn;
  }, [soundOn]);
  useEffect(() => {
    playerHeroRef.current = playerHero;
  }, [playerHero]);
  useEffect(() => {
    opponentHeroRef.current = opponentHero;
  }, [opponentHero]);
  useEffect(() => {
    highScoreRef.current = highScore;
  }, [highScore]);
  useEffect(() => {
    maxUnlockedRef.current = maxUnlockedLevel;
  }, [maxUnlockedLevel]);

  const initMatch = useCallback(
    (targetLevel: number, keepScore: boolean) => {
      const lvl = Math.min(10, Math.max(1, targetLevel));
      const pHero = FIGHTERS_25.find((f) => f.id === selectedId) ?? FIGHTERS_25[0];
      const eHero = getOpponentForLevel(lvl);
      const pMax = 110 + pHero.defense * 5;
      const eMax = 90 + lvl * 14 + eHero.defense * 3;

      levelRef.current = lvl;
      if (!keepScore) {
        scoreRef.current = 0;
        setScore(0);
      }

      pRef.current = {
        x: 170,
        y: 316,
        vx: 0,
        vy: 0,
        facing: 1,
        hp: pMax,
        maxHp: pMax,
        superMeter: keepScore ? Math.min(50, pRef.current.superMeter) : 25,
        guarding: false,
        attackType: 'none',
        attackTimer: 0,
        attackCooldown: 0,
        hitApplied: false,
        hitFlash: 0,
      };
      eRef.current = {
        x: 510,
        y: 316,
        vx: 0,
        vy: 0,
        facing: -1,
        hp: eMax,
        maxHp: eMax,
        superMeter: 0,
        guarding: false,
        attackType: 'none',
        attackTimer: 0,
        attackCooldown: 0,
        hitApplied: false,
        hitFlash: 0,
      };
      sparksRef.current = [];
      aiTimerRef.current = 0.4;
      setLevel(lvl);
      setHud({ pHp: pMax, pMax, pSuper: pRef.current.superMeter, eHp: eMax, eMax });
      setGameState('PLAYING');
    },
    [selectedId, getOpponentForLevel]
  );

  const startTournament = useCallback(
    (lvl = 1) => {
      initMatch(lvl, false);
      playBeep(soundRef.current, 523.25, 0.12);
      onGameStarted();
    },
    [initMatch, onGameStarted]
  );

  const performPlayerJump = useCallback(() => {
    const p = pRef.current;
    if (p.y >= 315) {
      p.vy = -460;
      playBeep(soundRef.current, 380, 0.06);
    }
  }, []);

  const performPlayerAttack = useCallback((kind: 'punch' | 'kick' | 'special') => {
    const p = pRef.current;
    if (p.attackCooldown > 0 || p.guarding) return;
    if (kind === 'special') {
      if (p.superMeter < 100) return;
      p.superMeter = 0;
      p.attackType = 'special';
      p.attackTimer = 0.34;
      p.attackCooldown = 0.45;
      p.hitApplied = false;
      playBeep(soundRef.current, 680, 0.14, 'square');
    } else if (kind === 'kick') {
      p.attackType = 'kick';
      p.attackTimer = 0.25;
      p.attackCooldown = 0.36;
      p.hitApplied = false;
      playBeep(soundRef.current, 280, 0.07, 'triangle');
    } else {
      p.attackType = 'punch';
      p.attackTimer = 0.18;
      p.attackCooldown = 0.24;
      p.hitApplied = false;
      playBeep(soundRef.current, 340, 0.05, 'triangle');
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (gameState !== 'PLAYING') return;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        keysRef.current.left = true;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        keysRef.current.right = true;
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        keysRef.current.guard = true;
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === ' ') {
        e.preventDefault();
        performPlayerJump();
      } else if (e.key === 'j' || e.key === 'J' || e.key === 'z' || e.key === 'Z') {
        performPlayerAttack('punch');
      } else if (e.key === 'k' || e.key === 'K' || e.key === 'x' || e.key === 'X') {
        performPlayerAttack('kick');
      } else if (e.key === 'l' || e.key === 'L' || e.key === 'c' || e.key === 'C') {
        performPlayerAttack('special');
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysRef.current.left = false;
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysRef.current.right = false;
      else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keysRef.current.guard = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [gameState, performPlayerJump, performPlayerAttack]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let lastTs = performance.now();

    const spawnHitSparks = (x: number, y: number, color: string, label: string) => {
      for (let i = 0; i < 8; i++) {
        const ang = (Math.PI * 2 * i) / 8;
        sparksRef.current.push({
          x,
          y,
          vx: Math.cos(ang) * (90 + Math.random() * 80),
          vy: Math.sin(ang) * (90 + Math.random() * 80),
          life: 0.35,
          color,
        });
      }
      sparksRef.current.push({ x, y: y - 16, vx: 0, vy: -42, life: 0.6, color, label });
    };

    const drawFighter = (
      st: FighterState,
      hero: FighterProfile,
      isPlayer: boolean
    ) => {
      ctx.save();
      ctx.translate(st.x, st.y);
      if (st.hitFlash > 0) ctx.globalAlpha = 0.65;

      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath();
      ctx.ellipse(0, 4, 22, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      // Super aura when full
      if (isPlayer && st.superMeter >= 100) {
        ctx.strokeStyle = '#F2B705';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, -28, 34, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Guard shield
      if (st.guarding) {
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(st.facing * 12, -26, 26, -Math.PI / 2, Math.PI / 2, st.facing < 0);
        ctx.stroke();
      }

      // Legs
      ctx.fillStyle = '#18181B';
      const kickExt = st.attackType === 'kick' && st.attackTimer > 0 ? st.facing * 24 : 0;
      ctx.fillRect(-11, -18, 8, 18);
      if (kickExt !== 0) {
        ctx.fillStyle = hero.accentColor;
        ctx.fillRect(0, -22, kickExt, 8);
      } else {
        ctx.fillRect(3, -18, 8, 18);
      }

      // Torso
      ctx.fillStyle = hero.primaryColor;
      ctx.beginPath();
      ctx.roundRect(-14, -44, 28, 28, 6);
      ctx.fill();

      // Sash / chest emblem
      ctx.fillStyle = hero.accentColor;
      ctx.fillRect(-6, -38, 12, 8);

      // Punch / Special Arm
      if ((st.attackType === 'punch' || st.attackType === 'special') && st.attackTimer > 0) {
        const reach = st.attackType === 'special' ? 42 : 28;
        ctx.fillStyle = st.attackType === 'special' ? '#F2B705' : hero.accentColor;
        ctx.beginPath();
        ctx.roundRect(st.facing > 0 ? 8 : -8 - reach, -38, reach, 10, 4);
        ctx.fill();
      }

      // Head + Headband
      ctx.fillStyle = '#FDE68A';
      ctx.beginPath();
      ctx.arc(0, -54, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = hero.accentColor;
      ctx.fillRect(-10, -59, 20, 4);

      ctx.restore();
    };

    const loop = (now: number) => {
      const dt = Math.min(0.045, (now - lastTs) / 1000);
      lastTs = now;
      const W = canvas.width;
      const H = canvas.height;
      const floorY = 316;

      const p = pRef.current;
      const e = eRef.current;
      const pHero = playerHeroRef.current;
      const eHero = opponentHeroRef.current;
      const lvl = levelRef.current;

      if (gameState === 'PLAYING') {
        // Update timers
        p.attackTimer = Math.max(0, p.attackTimer - dt);
        p.attackCooldown = Math.max(0, p.attackCooldown - dt);
        p.hitFlash = Math.max(0, p.hitFlash - dt);
        e.attackTimer = Math.max(0, e.attackTimer - dt);
        e.attackCooldown = Math.max(0, e.attackCooldown - dt);
        e.hitFlash = Math.max(0, e.hitFlash - dt);

        if (p.attackTimer === 0) p.attackType = 'none';
        if (e.attackTimer === 0) e.attackType = 'none';

        p.guarding = keysRef.current.guard;
        p.facing = e.x >= p.x ? 1 : -1;
        e.facing = p.x >= e.x ? 1 : -1;

        const pMoveSpeed = 190 + pHero.speed * 14;
        if (!p.guarding && p.attackType === 'none') {
          if (keysRef.current.left) p.vx = -pMoveSpeed;
          else if (keysRef.current.right) p.vx = pMoveSpeed;
          else p.vx *= 0.72;
        } else {
          p.vx *= 0.65;
        }

        // AI Fighter logic scaling smoothly from Level 1 to Level 10
        aiTimerRef.current -= dt;
        const dist = Math.abs(e.x - p.x);
        const aiSpeed = 130 + lvl * 12 + eHero.speed * 8;
        if (aiTimerRef.current <= 0) {
          aiTimerRef.current = Math.max(0.14, 0.45 - lvl * 0.028);
          e.guarding = false;
          if (dist > 78) {
            e.vx = p.x < e.x ? -aiSpeed : aiSpeed;
          } else {
            e.vx = 0;
            const roll = Math.random();
            if (roll < 0.2 + lvl * 0.02 && e.attackCooldown <= 0) {
              e.attackType = roll < 0.14 ? 'kick' : 'punch';
              e.attackTimer = 0.22;
              e.attackCooldown = Math.max(0.32, 0.85 - lvl * 0.045);
              e.hitApplied = false;
            } else if (roll < 0.35 + lvl * 0.03) {
              e.guarding = true;
            } else if (roll > 0.92 && e.y >= floorY - 1) {
              e.vy = -420;
            }
          }
        }

        // Physics update for both fighters
        for (const st of [p, e]) {
          st.vy += 1200 * dt;
          st.x += st.vx * dt;
          st.y += st.vy * dt;
          if (st.y >= floorY) {
            st.y = floorY;
            st.vy = 0;
          }
          st.x = Math.max(32, Math.min(W - 32, st.x));
        }

        // Player hit detection on Opponent
        if (p.attackType !== 'none' && !p.hitApplied && p.attackTimer > 0.04) {
          const reach = p.attackType === 'special' ? 92 : p.attackType === 'kick' ? 74 : 62;
          const dx = (e.x - p.x) * p.facing;
          const dy = Math.abs(e.y - p.y);
          if (dx >= -10 && dx <= reach && dy < 58) {
            p.hitApplied = true;
            const baseDmg =
              p.attackType === 'special'
                ? 28 + pHero.power * 2
                : p.attackType === 'kick'
                  ? 12 + pHero.power
                  : 8 + pHero.power;
            const dmg = e.guarding ? Math.max(2, Math.round(baseDmg * 0.3)) : baseDmg;
            e.hp = Math.max(0, e.hp - dmg);
            e.vx = p.facing * (p.attackType === 'special' ? 280 : 150);
            e.hitFlash = 0.15;
            p.superMeter = Math.min(100, p.superMeter + (p.attackType === 'special' ? 0 : 22));
            scoreRef.current += dmg * 10;
            setScore(scoreRef.current);
            spawnHitSparks(
              (p.x + e.x) / 2,
              e.y - 32,
              e.guarding ? '#38BDF8' : '#F2B705',
              e.guarding ? `BLOCK -${dmg}` : `-${dmg}`
            );
            playBeep(soundRef.current, e.guarding ? 200 : 140, 0.08, 'sawtooth');
          }
        }

        // Opponent hit detection on Player
        if (e.attackType !== 'none' && !e.hitApplied && e.attackTimer > 0.04) {
          const reach = e.attackType === 'kick' ? 70 : 58;
          const dx = (p.x - e.x) * e.facing;
          const dy = Math.abs(p.y - e.y);
          if (dx >= -10 && dx <= reach && dy < 58) {
            e.hitApplied = true;
            const baseDmg = (e.attackType === 'kick' ? 9 : 6) + Math.floor(lvl * 1.1);
            const dmg = p.guarding ? Math.max(1, Math.round(baseDmg * 0.25)) : baseDmg;
            p.hp = Math.max(0, p.hp - dmg);
            p.vx = e.facing * 140;
            p.hitFlash = 0.15;
            p.superMeter = Math.min(100, p.superMeter + 12);
            spawnHitSparks(
              (p.x + e.x) / 2,
              p.y - 32,
              p.guarding ? '#38BDF8' : '#FB7185',
              p.guarding ? `GUARD -${dmg}` : `-${dmg}`
            );
            playBeep(soundRef.current, 120, 0.08, 'sawtooth');
          }
        }

        setHud({
          pHp: p.hp,
          pMax: p.maxHp,
          pSuper: p.superMeter,
          eHp: e.hp,
          eMax: e.maxHp,
        });

        // Win / Loss check
        if (e.hp <= 0) {
          const levelBonus = lvl * 350;
          scoreRef.current += levelBonus;
          setScore(scoreRef.current);
          const nextUnlock = Math.min(10, lvl + 1);
          onNewRecord(scoreRef.current, Math.max(maxUnlockedRef.current, nextUnlock));
          playBeep(soundRef.current, 784, 0.2);
          setGameState(lvl >= 10 ? 'TOURNAMENT_WIN' : 'LEVEL_WIN');
        } else if (p.hp <= 0) {
          onNewRecord(scoreRef.current, maxUnlockedRef.current);
          playBeep(soundRef.current, 140, 0.24, 'sawtooth');
          setGameState('DEFEAT');
        }
      }

      // Sparks update
      sparksRef.current = sparksRef.current
        .map((s) => ({ ...s, x: s.x + s.vx * dt, y: s.y + s.vy * dt, life: s.life - dt }))
        .filter((s) => s.life > 0);

      // Draw Arena Background
      const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
      bgGrad.addColorStop(0, '#09090B');
      bgGrad.addColorStop(1, '#18181B');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      // Arena spotlights
      ctx.fillStyle = 'rgba(242,183,5,0.06)';
      ctx.beginPath();
      ctx.arc(180, 70, 120, 0, Math.PI * 2);
      ctx.arc(500, 70, 120, 0, Math.PI * 2);
      ctx.fill();

      // Floor mat
      ctx.fillStyle = '#27272A';
      ctx.fillRect(0, floorY, W, H - floorY);
      ctx.fillStyle = '#F2B705';
      ctx.fillRect(0, floorY, W, 3);

      drawFighter(p, pHero, true);
      drawFighter(e, eHero, false);

      // Draw sparks & damage labels
      for (const s of sparksRef.current) {
        ctx.globalAlpha = Math.max(0, s.life * 2);
        if (s.label) {
          ctx.fillStyle = s.color;
          ctx.font = 'bold 12px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(s.label, s.x, s.y);
        } else {
          ctx.fillStyle = s.color;
          ctx.fillRect(s.x - 2, s.y - 2, 5, 5);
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
            Arena 25: Championship Fighters · 25 Characters &amp; 10 Levels
          </h3>
          <p className="text-xs text-zinc-400">
            Pick any of the 25 fighters, battle challengers, and win to advance from Level 1 to
            Level 10.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs font-mono tabular-nums">
          <span className="text-[#F2B705]">Level: {level}/10</span>
          <span className="text-zinc-200">Score: {score}</span>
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
          {gameState !== 'ROSTER' && (
            <button
              type="button"
              onClick={() => setGameState('ROSTER')}
              className="rounded-lg border border-white/15 bg-[#09090B] px-3 py-1.5 font-sans text-xs font-medium text-zinc-300 hover:text-white"
            >
              Change Fighter
            </button>
          )}
        </div>
      </div>

      {/* 10-Level Tournament Ladder Strip */}
      <div className="mt-4 flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-[11px] font-medium text-zinc-400">Tournament:</span>
        {Array.from({ length: 10 }, (_, i) => i + 1).map((lvlNum) => {
          const unlocked = lvlNum <= maxUnlockedLevel;
          const current = lvlNum === level;
          return (
            <button
              key={lvlNum}
              type="button"
              disabled={!unlocked}
              onClick={() => startTournament(lvlNum)}
              className={`h-7 min-w-[34px] rounded px-2 font-mono text-[11px] font-semibold tabular-nums transition-colors ${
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

      {gameState === 'ROSTER' && (
        <div className="mt-5 space-y-5">
          {/* Selected Fighter Spotlight */}
          <div className="flex flex-col justify-between gap-4 rounded-xl border border-[#F2B705]/40 bg-[#09090B] p-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-4">
              <div
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/15 font-display text-lg font-bold text-[#09090B]"
                style={{ backgroundColor: playerHero.primaryColor }}
              >
                {playerHero.id}
              </div>
              <div>
                <p className="font-mono text-[11px] text-[#F2B705]">
                  Fighter #{playerHero.id} of 25 · {playerHero.style}
                </p>
                <h4 className="font-display text-lg font-bold text-white">{playerHero.name}</h4>
                <p className="mt-0.5 text-xs text-zinc-400 tabular-nums">
                  Power {playerHero.power}/10 · Speed {playerHero.speed}/10 · Defense{' '}
                  {playerHero.defense}/10 · Special: {playerHero.specialName}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => startTournament(1)}
                className="inline-flex items-center gap-2 rounded-xl bg-[#F2B705] px-5 py-2.5 text-xs font-semibold text-[#09090B] hover:bg-[#F5C531] whitespace-nowrap shrink-0"
              >
                <Swords className="h-4 w-4" />
                <span>Fight Level 1</span>
              </button>
              {maxUnlockedLevel > 1 && (
                <button
                  type="button"
                  onClick={() => startTournament(maxUnlockedLevel)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#F2B705]/40 bg-[#F2B705]/10 px-4 py-2.5 text-xs font-semibold text-[#F2B705] hover:bg-[#F2B705]/20 whitespace-nowrap shrink-0"
                >
                  <span>Continue L{maxUnlockedLevel}</span>
                </button>
              )}
            </div>
          </div>

          {/* 25 Character Grid */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
            {FIGHTERS_25.map((f) => {
              const active = f.id === selectedId;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setSelectedId(f.id)}
                  className={`flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition-colors ${
                    active
                      ? 'border-[#F2B705] bg-[#F2B705]/15'
                      : 'border-white/10 bg-[#09090B] hover:border-white/30'
                  }`}
                >
                  <span
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold text-[#09090B]"
                    style={{ backgroundColor: f.primaryColor }}
                  >
                    {f.id}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[#F4F4F5]">{f.name}</p>
                    <p className="truncate text-[10px] text-zinc-400">{f.style}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {gameState !== 'ROSTER' && (
        <>
          {/* Health & Super Bars */}
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-white/10 bg-[#09090B] p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#F2B705]">YOU: {playerHero.name}</span>
                <span className="font-mono text-zinc-300 tabular-nums">
                  {hud.pHp}/{hud.pMax} HP
                </span>
              </div>
              <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-zinc-800">
                <div
                  className="h-full bg-emerald-500 transition-all"
                  style={{ width: `${Math.max(0, (hud.pHp / hud.pMax) * 100)}%` }}
                />
              </div>
              <div className="mt-1.5 flex items-center justify-between text-[10px] text-zinc-400">
                <span>Super: {playerHero.specialName}</span>
                <span className="font-mono text-[#F2B705]">{hud.pSuper}%</span>
              </div>
              <div className="mt-0.5 h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
                <div
                  className="h-full bg-[#F2B705] transition-all"
                  style={{ width: `${hud.pSuper}%` }}
                />
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#09090B] p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-rose-400">
                  L{level} OPPONENT: {opponentHero.name}
                </span>
                <span className="font-mono text-zinc-300 tabular-nums">
                  {hud.eHp}/{hud.eMax} HP
                </span>
              </div>
              <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-zinc-800">
                <div
                  className="h-full bg-rose-500 transition-all"
                  style={{ width: `${Math.max(0, (hud.eHp / hud.eMax) * 100)}%` }}
                />
              </div>
              <p className="mt-2 text-[10px] text-zinc-400">
                Style: {opponentHero.style} · Knockout to advance to Level{' '}
                {Math.min(10, level + 1)}
              </p>
            </div>
          </div>

          <div className="relative mt-4 overflow-hidden rounded-xl border border-white/10 bg-[#09090B]">
            <canvas
              ref={canvasRef}
              width={680}
              height={340}
              className="block h-auto w-full touch-none"
            />

            {gameState !== 'PLAYING' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/82 p-6 text-center backdrop-blur-[2px]">
                {gameState === 'PAUSED' && (
                  <>
                    <h4 className="font-display text-2xl font-bold text-white">
                      Level {level} Paused
                    </h4>
                    <div className="mt-5 flex flex-wrap justify-center gap-3">
                      <button
                        type="button"
                        onClick={() => setGameState('PLAYING')}
                        className="inline-flex items-center gap-2 rounded-xl bg-[#F2B705] px-5 py-2.5 text-xs font-semibold text-[#09090B]"
                      >
                        <Play className="h-3.5 w-3.5 fill-current" />
                        <span>Resume Fight</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => initMatch(level, false)}
                        className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-[#131317] px-5 py-2.5 text-xs font-semibold text-zinc-200"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Restart Match</span>
                      </button>
                    </div>
                  </>
                )}

                {gameState === 'LEVEL_WIN' && (
                  <>
                    <Trophy className="h-9 w-9 text-[#F2B705]" />
                    <h4 className="mt-3 font-display text-2xl font-bold text-white">
                      KO! Level {level} Cleared!
                    </h4>
                    <p className="mt-1 font-mono text-xs text-emerald-400 tabular-nums">
                      Score: {score} · Next Challenger: Level {level + 1} of 10
                    </p>
                    <button
                      type="button"
                      onClick={() => initMatch(level + 1, true)}
                      className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#F2B705] px-6 py-3 text-sm font-semibold text-[#09090B] hover:bg-[#F5C531]"
                    >
                      <Swords className="h-4 w-4" />
                      <span>Fight Level {level + 1}</span>
                    </button>
                  </>
                )}

                {gameState === 'TOURNAMENT_WIN' && (
                  <>
                    <Crown className="h-10 w-10 text-[#F2B705]" />
                    <h4 className="mt-3 font-display text-2xl font-bold text-white">
                      Arena 25 Grand Champion!
                    </h4>
                    <p className="mt-1 max-w-md text-xs text-zinc-300 tabular-nums">
                      {playerHero.name} defeated all 10 tournament levels! Final Score: {score}
                    </p>
                    <button
                      type="button"
                      onClick={() => setGameState('ROSTER')}
                      className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#F2B705] px-6 py-3 text-sm font-semibold text-[#09090B]"
                    >
                      <span>Pick Next Fighter</span>
                    </button>
                  </>
                )}

                {gameState === 'DEFEAT' && (
                  <>
                    <Shield className="h-9 w-9 text-rose-400" />
                    <h4 className="mt-3 font-display text-2xl font-bold text-white">
                      Defeated on Level {level}
                    </h4>
                    <p className="mt-1 font-mono text-xs text-[#F2B705] tabular-nums">
                      Score: {score} · Best Score: {Math.max(score, highScore)}
                    </p>
                    <div className="mt-5 flex flex-wrap justify-center gap-3">
                      <button
                        type="button"
                        onClick={() => initMatch(level, false)}
                        className="inline-flex items-center gap-2 rounded-xl bg-[#F2B705] px-5 py-2.5 text-xs font-semibold text-[#09090B]"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Rematch Level {level}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setGameState('ROSTER')}
                        className="rounded-xl border border-white/15 bg-[#131317] px-5 py-2.5 text-xs font-semibold text-zinc-200"
                      >
                        Change Fighter
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Combat Touch & Keyboard Controls */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="grid flex-1 grid-cols-4 gap-2 sm:max-w-xl sm:grid-cols-7">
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
                className="min-h-[42px] rounded-xl border border-white/15 bg-[#09090B] text-xs font-semibold text-zinc-200 active:bg-[#F2B705] active:text-[#09090B]"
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
                className="min-h-[42px] rounded-xl border border-white/15 bg-[#09090B] text-xs font-semibold text-zinc-200 active:bg-[#F2B705] active:text-[#09090B]"
              >
                Right ▶
              </button>
              <button
                type="button"
                onPointerDown={() => performPlayerJump()}
                className="min-h-[42px] rounded-xl border border-white/15 bg-[#09090B] text-xs font-semibold text-zinc-200 active:bg-[#F2B705] active:text-[#09090B]"
              >
                ▲ Jump
              </button>
              <button
                type="button"
                onPointerDown={() => {
                  keysRef.current.guard = true;
                }}
                onPointerUp={() => {
                  keysRef.current.guard = false;
                }}
                onPointerLeave={() => {
                  keysRef.current.guard = false;
                }}
                className="min-h-[42px] rounded-xl border border-sky-500/30 bg-sky-500/10 text-xs font-semibold text-sky-300 active:bg-sky-500 active:text-white"
              >
                Guard
              </button>
              <button
                type="button"
                onPointerDown={() => performPlayerAttack('punch')}
                className="min-h-[42px] rounded-xl border border-white/15 bg-white/10 text-xs font-semibold text-white active:bg-[#F2B705] active:text-[#09090B]"
              >
                Punch
              </button>
              <button
                type="button"
                onPointerDown={() => performPlayerAttack('kick')}
                className="min-h-[42px] rounded-xl border border-white/15 bg-white/10 text-xs font-semibold text-white active:bg-[#F2B705] active:text-[#09090B]"
              >
                Kick
              </button>
              <button
                type="button"
                disabled={hud.pSuper < 100}
                onPointerDown={() => performPlayerAttack('special')}
                className="col-span-2 inline-flex min-h-[42px] items-center justify-center gap-1 rounded-xl border border-[#F2B705]/40 bg-[#F2B705] text-xs font-semibold text-[#09090B] disabled:opacity-40 sm:col-span-1"
              >
                <Zap className="h-3.5 w-3.5" />
                <span>Super</span>
              </button>
            </div>
            <span className="hidden text-xs text-zinc-500 xl:inline">
              Move: A/D · Jump: W/Space · Guard: S · Punch: J · Kick: K · Super: L
            </span>
          </div>
        </>
      )}
    </div>
  );
}
