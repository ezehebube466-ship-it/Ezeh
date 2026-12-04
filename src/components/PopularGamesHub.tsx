import { useCallback, useEffect, useRef, useState } from 'react';
import { Crown, Flame, Grid3X3, Hammer, Play, RotateCcw, Shield, Sparkles, Trophy } from 'lucide-react';

type PopularGameKey = 'blockblast' | 'royale' | 'craftobby' | 'impostor';

const POPULAR_GAME_LIST: {
  id: PopularGameKey;
  rank: string;
  title: string;
  genre: string;
  inspiredBy: string;
  desc: string;
}[] = [
  {
    id: 'blockblast',
    rank: '#1 Popular Puzzle',
    title: 'Block Blast! Deluxe',
    genre: 'Puzzle Hit',
    inspiredBy: 'Block Blast / Tetris',
    desc: 'Place 3 block shapes onto the 8x8 board, clear full rows or columns, and chain combo streaks.',
  },
  {
    id: 'royale',
    rank: '#2 Popular Action',
    title: 'Victory Zone Royale',
    genre: 'Battle Royale',
    inspiredBy: 'Fortnite / Brawl Stars',
    desc: 'Stay inside the shrinking storm circle, grab shield potions, defeat rival bots, and win #1 Victory!',
  },
  {
    id: 'craftobby',
    rank: '#3 Popular Sandbox',
    title: 'Block Craft & Obby',
    genre: 'Sandbox & Obby',
    inspiredBy: 'Minecraft / Roblox',
    desc: 'Build bridges with grass, stone, wood & diamond blocks, then parkour across the sky obby!',
  },
  {
    id: 'impostor',
    rank: '#4 Popular Party',
    title: 'Crewmate Task Dash',
    genre: 'Social Stealth',
    inspiredBy: 'Among Us',
    desc: 'Complete all 5 ship terminal tasks while dodging the patrolling Red Impostor.',
  },
];

// ===================== 1. BLOCK BLAST! DELUXE =====================
const SHAPES: number[][][] = [
  [[1]],
  [[1, 1]],
  [[1], [1]],
  [[1, 1, 1]],
  [[1], [1], [1]],
  [
    [1, 1],
    [1, 1],
  ],
  [
    [1, 0],
    [1, 1],
  ],
  [
    [1, 1, 1],
    [0, 1, 0],
  ],
  [[1, 1, 1, 1]],
  [[1], [1], [1], [1]],
  [
    [1, 1, 1],
    [1, 1, 1],
    [1, 1, 1],
  ],
];

const SHAPE_COLORS = ['#F2B705', '#38BDF8', '#22C55E', '#EC4899', '#A855F7', '#FB923C'];

interface PieceTrayItem {
  shape: number[][];
  color: string;
}

function randomPiece(): PieceTrayItem {
  const shape = SHAPES[Math.floor(Math.random() * SHAPES.length)];
  const color = SHAPE_COLORS[Math.floor(Math.random() * SHAPE_COLORS.length)];
  return { shape, color };
}

function canPlaceShape(board: (string | null)[][], shape: number[][], r0: number, c0: number) {
  for (let r = 0; r < shape.length; r++) {
    for (let c = 0; c < shape[0].length; c++) {
      if (!shape[r][c]) continue;
      const nr = r0 + r;
      const nc = c0 + c;
      if (nr < 0 || nr >= 8 || nc < 0 || nc >= 8) return false;
      if (board[nr][nc] !== null) return false;
    }
  }
  return true;
}

function hasAnyValidMove(board: (string | null)[][], tray: (PieceTrayItem | null)[]) {
  for (const item of tray) {
    if (!item) continue;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (canPlaceShape(board, item.shape, r, c)) return true;
      }
    }
  }
  return false;
}

function BlockBlastMiniGame({
  bestScore,
  onScore,
}: {
  bestScore: number;
  onScore: (score: number) => void;
}) {
  const [board, setBoard] = useState<(string | null)[][]>(() =>
    Array.from({ length: 8 }, () => Array<string | null>(8).fill(null))
  );
  const [tray, setTray] = useState<(PieceTrayItem | null)[]>(() => [
    randomPiece(),
    randomPiece(),
    randomPiece(),
  ]);
  const [selectedIdx, setSelectedIdx] = useState<number>(0);
  const [hoverCell, setHoverCell] = useState<[number, number] | null>(null);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [gameOver, setGameOver] = useState(false);

  const resetGame = () => {
    setBoard(Array.from({ length: 8 }, () => Array<string | null>(8).fill(null)));
    setTray([randomPiece(), randomPiece(), randomPiece()]);
    setSelectedIdx(0);
    setHoverCell(null);
    setScore(0);
    setCombo(0);
    setGameOver(false);
  };

  const placeAt = (r0: number, c0: number) => {
    if (gameOver) return;
    const piece = tray[selectedIdx];
    if (!piece || !canPlaceShape(board, piece.shape, r0, c0)) return;

    const nextBoard = board.map((row) => [...row]);
    let placedBlocks = 0;
    for (let r = 0; r < piece.shape.length; r++) {
      for (let c = 0; c < piece.shape[0].length; c++) {
        if (piece.shape[r][c]) {
          nextBoard[r0 + r][c0 + c] = piece.color;
          placedBlocks += 1;
        }
      }
    }

    // Check full rows and columns
    const fullRows: number[] = [];
    const fullCols: number[] = [];
    for (let r = 0; r < 8; r++) {
      if (nextBoard[r].every((cell) => cell !== null)) fullRows.push(r);
    }
    for (let c = 0; c < 8; c++) {
      if (nextBoard.every((row) => row[c] !== null)) fullCols.push(c);
    }

    for (const r of fullRows) {
      for (let c = 0; c < 8; c++) nextBoard[r][c] = null;
    }
    for (const c of fullCols) {
      for (let r = 0; r < 8; r++) nextBoard[r][c] = null;
    }

    const linesCleared = fullRows.length + fullCols.length;
    const nextCombo = linesCleared > 0 ? combo + 1 : 0;
    const gained = placedBlocks * 10 + linesCleared * 100 * Math.max(1, nextCombo);
    const nextScore = score + gained;

    let nextTray: (PieceTrayItem | null)[] = tray.map((t, idx) =>
      idx === selectedIdx ? null : t
    );
    if (nextTray.every((t) => t === null)) {
      nextTray = [randomPiece(), randomPiece(), randomPiece()];
    }

    const firstAvailable = nextTray.findIndex((t) => t !== null);
    setBoard(nextBoard);
    setTray(nextTray);
    setSelectedIdx(firstAvailable >= 0 ? firstAvailable : 0);
    setScore(nextScore);
    setCombo(nextCombo);
    onScore(nextScore);

    if (!hasAnyValidMove(nextBoard, nextTray)) {
      setGameOver(true);
    }
  };

  const activePiece = tray[selectedIdx];
  const previewValid =
    hoverCell && activePiece
      ? canPlaceShape(board, activePiece.shape, hoverCell[0], hoverCell[1])
      : false;

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="lg:col-span-7 flex flex-col items-center justify-center rounded-xl border border-white/10 bg-[#09090B] p-4">
        <div
          className="grid grid-cols-8 gap-1 rounded-xl border border-white/10 bg-[#131317] p-2"
          onMouseLeave={() => setHoverCell(null)}
        >
          {board.map((row, r) =>
            row.map((cellColor, c) => {
              let isPreview = false;
              if (hoverCell && activePiece) {
                const pr = r - hoverCell[0];
                const pc = c - hoverCell[1];
                if (
                  pr >= 0 &&
                  pr < activePiece.shape.length &&
                  pc >= 0 &&
                  pc < activePiece.shape[0].length &&
                  activePiece.shape[pr][pc] === 1
                ) {
                  isPreview = true;
                }
              }

              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  onMouseEnter={() => setHoverCell([r, c])}
                  onClick={() => placeAt(r, c)}
                  aria-label={`Grid row ${r + 1} column ${c + 1}`}
                  className="h-8 w-8 sm:h-10 sm:w-10 rounded-md border border-white/5 transition-transform active:scale-95"
                  style={{
                    backgroundColor: cellColor
                      ? cellColor
                      : isPreview
                        ? previewValid
                          ? `${activePiece?.color}88`
                          : 'rgba(239, 68, 68, 0.35)'
                        : '#09090B',
                  }}
                />
              );
            })
          )}
        </div>
      </div>

      <div className="lg:col-span-5 flex flex-col justify-between space-y-4">
        <div className="rounded-xl border border-white/10 bg-[#09090B] p-4">
          <div className="flex items-center justify-between text-xs tabular-nums">
            <span className="text-zinc-400">Score</span>
            <span className="font-mono text-lg font-bold text-[#F2B705]">{score}</span>
          </div>
          <div className="mt-1 flex items-center justify-between text-xs tabular-nums">
            <span className="text-zinc-400">Best Score</span>
            <span className="font-mono font-semibold text-white">{Math.max(score, bestScore)}</span>
          </div>
          {combo > 1 && (
            <p className="mt-2 text-xs font-semibold text-emerald-400">
              Combo Streak x{combo}!
            </p>
          )}
        </div>

        <div className="rounded-xl border border-white/10 bg-[#09090B] p-4">
          <p className="text-xs font-medium text-zinc-300">
            1. Pick a shape below · 2. Tap a cell on the 8x8 grid
          </p>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {tray.map((item, idx) => (
              <button
                key={idx}
                type="button"
                disabled={!item}
                onClick={() => setSelectedIdx(idx)}
                className={`flex min-h-[78px] items-center justify-center rounded-xl border p-2 transition-colors ${
                  !item
                    ? 'border-white/5 bg-[#131317]/40 opacity-30'
                    : selectedIdx === idx
                      ? 'border-[#F2B705] bg-[#F2B705]/10'
                      : 'border-white/10 bg-[#131317] hover:border-white/30'
                }`}
              >
                {item && (
                  <div
                    className="grid gap-0.5"
                    style={{
                      gridTemplateColumns: `repeat(${item.shape[0].length}, 12px)`,
                    }}
                  >
                    {item.shape.flatMap((rArr, ri) =>
                      rArr.map((val, ci) => (
                        <span
                          key={`${ri}-${ci}`}
                          className="h-3 w-3 rounded-[2px]"
                          style={{
                            backgroundColor: val ? item.color : 'transparent',
                          }}
                        />
                      ))
                    )}
                  </div>
                )}
              </button>
            ))}
          </div>
        </div>

        {gameOver && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-center">
            <p className="font-display text-base font-semibold text-white">No More Moves!</p>
            <p className="mt-1 font-mono text-xs text-[#F2B705]">Final Score: {score}</p>
          </div>
        )}

        <button
          type="button"
          onClick={resetGame}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#F2B705] px-4 py-2.5 text-xs font-semibold text-[#09090B] hover:bg-[#F5C531]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>New Block Blast Board</span>
        </button>
      </div>
    </div>
  );
}

// ===================== 2. VICTORY ZONE ROYALE =====================
function VictoryZoneRoyale({
  bestScore,
  onScore,
}: {
  bestScore: number;
  onScore: (score: number) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [status, setStatus] = useState<'IDLE' | 'PLAYING' | 'VICTORY' | 'KO'>('IDLE');
  const [hp, setHp] = useState(100);
  const [shield, setShield] = useState(50);
  const [aliveCount, setAliveCount] = useState(16);
  const [elims, setElims] = useState(0);

  const keysRef = useRef({ up: false, down: false, left: false, right: false });
  const playerRef = useRef({ x: 380, y: 190, hp: 100, shield: 50, aimX: 1, aimY: 0, fireCd: 0 });
  const stormRadiusRef = useRef(440);
  const botsRef = useRef<{ x: number; y: number; vx: number; vy: number; hp: number; cd: number }[]>([]);
  const lootRef = useRef<{ x: number; y: number; kind: 'shield' | 'med' }[]>([]);
  const shotsRef = useRef<{ x: number; y: number; vx: number; vy: number; fromPlayer: boolean; life: number }[]>([]);
  const elimsRef = useRef(0);

  const startRoyale = useCallback(() => {
    playerRef.current = { x: 380, y: 190, hp: 100, shield: 50, aimX: 1, aimY: 0, fireCd: 0 };
    stormRadiusRef.current = 430;
    elimsRef.current = 0;
    const bots = Array.from({ length: 15 }, (_, i) => {
      const ang = (Math.PI * 2 * i) / 15;
      return {
        x: 380 + Math.cos(ang) * (150 + (i % 3) * 60),
        y: 190 + Math.sin(ang) * (100 + (i % 2) * 45),
        vx: (Math.random() - 0.5) * 90,
        vy: (Math.random() - 0.5) * 90,
        hp: 45,
        cd: 1 + Math.random() * 1.5,
      };
    });
    botsRef.current = bots;
    lootRef.current = [
      { x: 190, y: 110, kind: 'shield' },
      { x: 570, y: 110, kind: 'shield' },
      { x: 190, y: 270, kind: 'med' },
      { x: 570, y: 270, kind: 'med' },
    ];
    shotsRef.current = [];
    setHp(100);
    setShield(50);
    setAliveCount(16);
    setElims(0);
    setStatus('PLAYING');
  }, []);

  const fireBlaster = useCallback(() => {
    if (status !== 'PLAYING') return;
    const p = playerRef.current;
    if (p.fireCd > 0) return;
    p.fireCd = 0.22;
    // Auto-aim toward nearest bot if close, else current aim
    let dx = p.aimX;
    let dy = p.aimY;
    let bestD = 300;
    for (const b of botsRef.current) {
      const d = Math.hypot(b.x - p.x, b.y - p.y);
      if (d < bestD) {
        bestD = d;
        dx = (b.x - p.x) / Math.max(1, d);
        dy = (b.y - p.y) / Math.max(1, d);
      }
    }
    shotsRef.current.push({
      x: p.x + dx * 16,
      y: p.y + dy * 16,
      vx: dx * 430,
      vy: dy * 430,
      fromPlayer: true,
      life: 1.3,
    });
  }, [status]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      }
      if (e.code === 'KeyW' || e.code === 'ArrowUp') keysRef.current.up = true;
      if (e.code === 'KeyS' || e.code === 'ArrowDown') keysRef.current.down = true;
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') keysRef.current.left = true;
      if (e.code === 'KeyD' || e.code === 'ArrowRight') keysRef.current.right = true;
      if (e.code === 'Space' && status === 'PLAYING') {
        e.preventDefault();
        fireBlaster();
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === 'KeyW' || e.code === 'ArrowUp') keysRef.current.up = false;
      if (e.code === 'KeyS' || e.code === 'ArrowDown') keysRef.current.down = false;
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') keysRef.current.left = false;
      if (e.code === 'KeyD' || e.code === 'ArrowRight') keysRef.current.right = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [fireBlaster, status]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.035, (now - last) / 1000);
      last = now;
      const W = 760;
      const H = 380;

      if (status === 'PLAYING') {
        const p = playerRef.current;
        if (p.fireCd > 0) p.fireCd = Math.max(0, p.fireCd - dt);
        let mx = (keysRef.current.right ? 1 : 0) - (keysRef.current.left ? 1 : 0);
        let my = (keysRef.current.down ? 1 : 0) - (keysRef.current.up ? 1 : 0);
        if (mx !== 0 || my !== 0) {
          const mag = Math.hypot(mx, my);
          mx /= mag;
          my /= mag;
          p.aimX = mx;
          p.aimY = my;
          p.x = Math.max(20, Math.min(W - 20, p.x + mx * 210 * dt));
          p.y = Math.max(20, Math.min(H - 20, p.y + my * 210 * dt));
        }

        // Shrinking storm
        stormRadiusRef.current = Math.max(95, stormRadiusRef.current - 9.5 * dt);
        const distCenter = Math.hypot(p.x - W / 2, p.y - H / 2);
        if (distCenter > stormRadiusRef.current) {
          p.hp -= 12 * dt;
          setHp(Math.max(0, Math.ceil(p.hp)));
        }

        // Collect loot
        for (let i = lootRef.current.length - 1; i >= 0; i--) {
          const l = lootRef.current[i];
          if (Math.hypot(p.x - l.x, p.y - l.y) < 24) {
            if (l.kind === 'shield') p.shield = Math.min(100, p.shield + 35);
            else p.hp = Math.min(100, p.hp + 35);
            setHp(Math.ceil(p.hp));
            setShield(Math.ceil(p.shield));
            lootRef.current.splice(i, 1);
          }
        }

        // Bots update
        for (const b of botsRef.current) {
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          // Pull bots gently inside storm
          const bd = Math.hypot(b.x - W / 2, b.y - H / 2);
          if (bd > stormRadiusRef.current - 18) {
            b.vx = ((W / 2 - b.x) / Math.max(1, bd)) * 85;
            b.vy = ((H / 2 - b.y) / Math.max(1, bd)) * 85;
          }
          if (b.x < 24 || b.x > W - 24) b.vx *= -1;
          if (b.y < 24 || b.y > H - 24) b.vy *= -1;

          b.cd -= dt;
          const distP = Math.hypot(p.x - b.x, p.y - b.y);
          if (b.cd <= 0 && distP < 250) {
            b.cd = 1.4 + Math.random() * 0.9;
            shotsRef.current.push({
              x: b.x,
              y: b.y,
              vx: ((p.x - b.x) / Math.max(1, distP)) * 240,
              vy: ((p.y - b.y) / Math.max(1, distP)) * 240,
              fromPlayer: false,
              life: 1.4,
            });
          }
        }

        // Projectiles
        for (const s of shotsRef.current) {
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          s.life -= dt;
          if (s.fromPlayer) {
            for (const b of botsRef.current) {
              if (b.hp > 0 && Math.hypot(s.x - b.x, s.y - b.y) < 18) {
                b.hp -= 24;
                s.life = 0;
                if (b.hp <= 0) {
                  elimsRef.current += 1;
                  setElims(elimsRef.current);
                  onScore(elimsRef.current * 150);
                  if (Math.random() > 0.45) {
                    lootRef.current.push({
                      x: b.x,
                      y: b.y,
                      kind: Math.random() > 0.5 ? 'shield' : 'med',
                    });
                  }
                }
              }
            }
          } else if (Math.hypot(s.x - p.x, s.y - p.y) < 17) {
            s.life = 0;
            if (p.shield > 0) {
              p.shield = Math.max(0, p.shield - 14);
            } else {
              p.hp = Math.max(0, p.hp - 14);
            }
            setHp(Math.ceil(p.hp));
            setShield(Math.ceil(p.shield));
          }
        }
        shotsRef.current = shotsRef.current.filter((s) => s.life > 0);
        botsRef.current = botsRef.current.filter((b) => b.hp > 0);
        setAliveCount(botsRef.current.length + 1);

        if (p.hp <= 0) {
          onScore(elimsRef.current * 150);
          setStatus('KO');
        } else if (botsRef.current.length === 0) {
          onScore(elimsRef.current * 150 + 600);
          setStatus('VICTORY');
        }
      }

      // Draw Island
      ctx.fillStyle = '#0B1E17';
      ctx.fillRect(0, 0, W, H);

      // Map grid & landmarks
      ctx.strokeStyle = 'rgba(255,255,255,0.05)';
      ctx.lineWidth = 1;
      for (let x = 0; x < W; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, H);
        ctx.stroke();
      }
      for (let y = 0; y < H; y += 40) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }

      // Storm Overlay outside circle
      ctx.save();
      ctx.strokeStyle = '#A855F7';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(W / 2, H / 2, stormRadiusRef.current, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Loot
      for (const l of lootRef.current) {
        ctx.fillStyle = l.kind === 'shield' ? '#38BDF8' : '#22C55E';
        ctx.fillRect(l.x - 8, l.y - 8, 16, 16);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(l.kind === 'shield' ? 'S' : '+', l.x, l.y + 4);
      }

      // Bots
      for (const b of botsRef.current) {
        ctx.fillStyle = '#EF4444';
        ctx.beginPath();
        ctx.arc(b.x, b.y, 12, 0, Math.PI * 2);
        ctx.fill();
      }

      // Shots
      for (const s of shotsRef.current) {
        ctx.fillStyle = s.fromPlayer ? '#F2B705' : '#FB7185';
        ctx.beginPath();
        ctx.arc(s.x, s.y, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Player
      const p = playerRef.current;
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#F2B705';
      ctx.lineWidth = 3;
      ctx.stroke();

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [onScore, status]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
        <div className="flex flex-wrap gap-2">
          <span className="rounded-lg border border-white/10 bg-[#09090B] px-3 py-1.5 text-emerald-400">
            HP: {hp}
          </span>
          <span className="rounded-lg border border-white/10 bg-[#09090B] px-3 py-1.5 text-sky-400">
            Shield: {shield}
          </span>
          <span className="rounded-lg border border-white/10 bg-[#09090B] px-3 py-1.5 text-white">
            Alive: {aliveCount}/16
          </span>
          <span className="rounded-lg border border-white/10 bg-[#09090B] px-3 py-1.5 text-[#F2B705]">
            Elims: {elims} · Best: {bestScore}
          </span>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={fireBlaster}
            className="rounded-lg border border-[#F2B705]/40 bg-[#F2B705]/15 px-3 py-1.5 font-semibold text-[#F2B705]"
          >
            Fire (Space)
          </button>
          <button
            type="button"
            onClick={startRoyale}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#F2B705] px-3.5 py-1.5 font-semibold text-[#09090B]"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            <span>{status === 'PLAYING' ? 'Restart' : 'Drop In'}</span>
          </button>
        </div>
      </div>

      <div className="relative overflow-hidden rounded-xl border border-white/10 bg-[#09090B]">
        <canvas ref={canvasRef} width={760} height={380} className="block h-auto w-full" />
        {status !== 'PLAYING' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#09090B]/85 p-6 text-center backdrop-blur-sm">
            <Crown className="h-9 w-9 text-[#F2B705]" />
            <h4 className="mt-2 font-display text-xl font-bold text-white">
              {status === 'VICTORY'
                ? '#1 VICTORY ROYALE!'
                : status === 'KO'
                  ? `Finished #${aliveCount} of 16`
                  : 'Victory Zone Royale'}
            </h4>
            <p className="mt-1 text-xs text-zinc-400">
              Move with WASD or Arrow Keys · Space to auto-target &amp; fire!
            </p>
            <button
              type="button"
              onClick={startRoyale}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#F2B705] px-5 py-2.5 text-xs font-semibold text-[#09090B]"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              <span>{status === 'IDLE' ? 'Drop Onto Island' : 'Play Next Match'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Touch D-Pad */}
      <div className="grid grid-cols-5 gap-2 sm:max-w-md">
        <button
          type="button"
          onPointerDown={() => { keysRef.current.left = true; }}
          onPointerUp={() => { keysRef.current.left = false; }}
          onPointerLeave={() => { keysRef.current.left = false; }}
          className="min-h-[40px] rounded-lg border border-white/10 bg-[#09090B] text-xs font-semibold text-white"
        >
          ◀
        </button>
        <button
          type="button"
          onPointerDown={() => { keysRef.current.up = true; }}
          onPointerUp={() => { keysRef.current.up = false; }}
          onPointerLeave={() => { keysRef.current.up = false; }}
          className="min-h-[40px] rounded-lg border border-white/10 bg-[#09090B] text-xs font-semibold text-white"
        >
          ▲
        </button>
        <button
          type="button"
          onPointerDown={() => { keysRef.current.down = true; }}
          onPointerUp={() => { keysRef.current.down = false; }}
          onPointerLeave={() => { keysRef.current.down = false; }}
          className="min-h-[40px] rounded-lg border border-white/10 bg-[#09090B] text-xs font-semibold text-white"
        >
          ▼
        </button>
        <button
          type="button"
          onPointerDown={() => { keysRef.current.right = true; }}
          onPointerUp={() => { keysRef.current.right = false; }}
          onPointerLeave={() => { keysRef.current.right = false; }}
          className="min-h-[40px] rounded-lg border border-white/10 bg-[#09090B] text-xs font-semibold text-white"
        >
          ▶
        </button>
        <button
          type="button"
          onPointerDown={fireBlaster}
          className="min-h-[40px] rounded-lg bg-[#F2B705] text-xs font-semibold text-[#09090B]"
        >
          FIRE
        </button>
      </div>
    </div>
  );
}

// ===================== 3. BLOCK CRAFT & OBBY =====================
type BlockType = 'empty' | 'grass' | 'stone' | 'wood' | 'diamond' | 'goal';
const BLOCK_COLORS: Record<BlockType, string> = {
  empty: 'transparent',
  grass: '#22C55E',
  stone: '#71717A',
  wood: '#B45309',
  diamond: '#38BDF8',
  goal: '#F2B705',
};

function BlockCraftObby({ onScore }: { onScore: (score: number) => void }) {
  const ROWS = 10;
  const COLS = 18;
  const [selectedMaterial, setSelectedMaterial] = useState<'grass' | 'stone' | 'wood' | 'diamond' | 'empty'>('wood');
  const [grid, setGrid] = useState<BlockType[][]>(() => {
    const g: BlockType[][] = Array.from({ length: ROWS }, () =>
      Array<BlockType>(COLS).fill('empty')
    );
    for (let c = 0; c < COLS; c++) {
      if (c < 4 || c > 13 || c === 8) {
        g[8][c] = 'grass';
        g[9][c] = 'stone';
      }
    }
    g[5][11] = 'diamond';
    g[6][16] = 'goal';
    return g;
  });
  const [player, setPlayer] = useState({ r: 7, c: 1 });
  const [won, setWon] = useState(false);

  const resetWorld = () => {
    const g: BlockType[][] = Array.from({ length: ROWS }, () =>
      Array<BlockType>(COLS).fill('empty')
    );
    for (let c = 0; c < COLS; c++) {
      if (c < 4 || c > 13 || c === 8) {
        g[8][c] = 'grass';
        g[9][c] = 'stone';
      }
    }
    g[5][11] = 'diamond';
    g[6][16] = 'goal';
    setGrid(g);
    setPlayer({ r: 7, c: 1 });
    setWon(false);
  };

  const toggleCell = (r: number, c: number) => {
    if ((r === player.r && c === player.c) || grid[r][c] === 'goal') return;
    setGrid((prev) =>
      prev.map((row, ri) =>
        ri === r ? row.map((cell, ci) => (ci === c ? selectedMaterial : cell)) : row
      )
    );
  };

  const movePlayer = (dr: number, dc: number) => {
    const nr = Math.max(0, Math.min(ROWS - 1, player.r + dr));
    const nc = Math.max(0, Math.min(COLS - 1, player.c + dc));
    const target = grid[nr][nc];
    if (target === 'goal') {
      setPlayer({ r: nr, c: nc });
      setWon(true);
      onScore(500);
      return;
    }
    if (target === 'empty' || target === 'diamond') {
      // Gravity drop if empty below
      let finalR = nr;
      while (finalR + 1 < ROWS && grid[finalR + 1][nc] === 'empty') {
        finalR += 1;
      }
      if (grid[finalR][nc] === 'diamond') {
        setGrid((prev) =>
          prev.map((row, ri) => (ri === finalR ? row.map((c, ci) => (ci === nc ? 'empty' : c)) : row))
        );
        onScore(200);
      }
      setPlayer({ r: finalR, c: nc });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap gap-1.5">
          {(['wood', 'grass', 'stone', 'diamond', 'empty'] as const).map((mat) => (
            <button
              key={mat}
              type="button"
              onClick={() => setSelectedMaterial(mat)}
              className={`rounded-lg border px-3 py-1.5 font-semibold capitalize ${
                selectedMaterial === mat
                  ? 'border-[#F2B705] bg-[#F2B705] text-[#09090B]'
                  : 'border-white/10 bg-[#09090B] text-zinc-300'
              }`}
            >
              {mat === 'empty' ? 'Mine / Erase' : mat}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={resetWorld}
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#09090B] px-3 py-1.5 font-semibold text-zinc-200"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset Obby</span>
        </button>
      </div>

      <p className="text-xs text-zinc-400">
        Click/tap sky cells to build blocks across the gap, then move your blocky hero to the Gold
        Obby Goal!
      </p>

      <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#09182C] p-3">
        <div
          className="mx-auto grid gap-0.5"
          style={{ gridTemplateColumns: `repeat(${COLS}, minmax(22px, 1fr))`, maxWidth: 680 }}
        >
          {grid.map((row, r) =>
            row.map((cell, c) => {
              const isHero = player.r === r && player.c === c;
              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  onClick={() => toggleCell(r, c)}
                  aria-label={`Block ${r},${c}`}
                  className="aspect-square rounded-[3px] border border-white/5 flex items-center justify-center text-[11px] font-bold"
                  style={{
                    backgroundColor: isHero ? '#F2B705' : BLOCK_COLORS[cell],
                  }}
                >
                  {isHero ? '☺' : cell === 'goal' ? '★' : ''}
                </button>
              );
            })
          )}
        </div>
      </div>

      {won && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-center text-xs font-semibold text-emerald-300">
          Obby Completed! You reached the Gold Star Block (+500 pts)!
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => movePlayer(0, -1)}
          className="min-h-[40px] rounded-lg border border-white/15 bg-[#09090B] px-4 text-xs font-semibold text-white"
        >
          ◀ Left
        </button>
        <button
          type="button"
          onClick={() => movePlayer(-1, 0)}
          className="min-h-[40px] rounded-lg border border-[#F2B705]/40 bg-[#F2B705]/15 px-4 text-xs font-semibold text-[#F2B705]"
        >
          ▲ Jump Up
        </button>
        <button
          type="button"
          onClick={() => movePlayer(-1, 1)}
          className="min-h-[40px] rounded-lg border border-sky-500/40 bg-sky-500/15 px-4 text-xs font-semibold text-sky-300"
        >
          ↗ Hop Right
        </button>
        <button
          type="button"
          onClick={() => movePlayer(0, 1)}
          className="min-h-[40px] rounded-lg border border-white/15 bg-[#09090B] px-4 text-xs font-semibold text-white"
        >
          Right ▶
        </button>
      </div>
    </div>
  );
}

// ===================== 4. CREWMATE TASK DASH =====================
function CrewmateTaskDash({ onScore }: { onScore: (score: number) => void }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [state, setState] = useState<'IDLE' | 'PLAYING' | 'WIN' | 'CAUGHT'>('IDLE');
  const [tasksDone, setTasksDone] = useState(0);

  const keysRef = useRef({ up: false, down: false, left: false, right: false });
  const crewRef = useRef({ x: 70, y: 180 });
  const impostorRef = useRef({ x: 560, y: 180, vx: 120, vy: 105 });
  const tasksRef = useRef<{ x: number; y: number; name: string; done: boolean }[]>([]);

  const startMatch = useCallback(() => {
    crewRef.current = { x: 70, y: 180 };
    impostorRef.current = { x: 540, y: 180, vx: 125, vy: 110 };
    tasksRef.current = [
      { x: 160, y: 70, name: 'Wiring', done: false },
      { x: 380, y: 65, name: 'Nav', done: false },
      { x: 640, y: 80, name: 'Shields', done: false },
      { x: 240, y: 295, name: 'Reactor', done: false },
      { x: 610, y: 295, name: 'Engine', done: false },
    ];
    setTasksDone(0);
    setState('PLAYING');
  }, []);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code === 'KeyW' || e.code === 'ArrowUp') keysRef.current.up = true;
      if (e.code === 'KeyS' || e.code === 'ArrowDown') keysRef.current.down = true;
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') keysRef.current.left = true;
      if (e.code === 'KeyD' || e.code === 'ArrowRight') keysRef.current.right = true;
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === 'KeyW' || e.code === 'ArrowUp') keysRef.current.up = false;
      if (e.code === 'KeyS' || e.code === 'ArrowDown') keysRef.current.down = false;
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') keysRef.current.left = false;
      if (e.code === 'KeyD' || e.code === 'ArrowRight') keysRef.current.right = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let last = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.035, (now - last) / 1000);
      last = now;
      const W = 720;
      const H = 350;

      if (state === 'PLAYING') {
        const c = crewRef.current;
        const mx = (keysRef.current.right ? 1 : 0) - (keysRef.current.left ? 1 : 0);
        const my = (keysRef.current.down ? 1 : 0) - (keysRef.current.up ? 1 : 0);
        c.x = Math.max(24, Math.min(W - 24, c.x + mx * 215 * dt));
        c.y = Math.max(24, Math.min(H - 24, c.y + my * 215 * dt));

        // Tasks
        let completed = 0;
        for (const t of tasksRef.current) {
          if (!t.done && Math.hypot(c.x - t.x, c.y - t.y) < 28) {
            t.done = true;
          }
          if (t.done) completed += 1;
        }
        setTasksDone(completed);
        if (completed === tasksRef.current.length) {
          onScore(500);
          setState('WIN');
        }

        // Impostor chase/patrol
        const imp = impostorRef.current;
        const dx = c.x - imp.x;
        const dy = c.y - imp.y;
        const dist = Math.max(1, Math.hypot(dx, dy));
        if (dist < 220) {
          imp.vx = (dx / dist) * 145;
          imp.vy = (dy / dist) * 145;
        }
        imp.x += imp.vx * dt;
        imp.y += imp.vy * dt;
        if (imp.x < 24 || imp.x > W - 24) imp.vx *= -1;
        if (imp.y < 24 || imp.y > H - 24) imp.vy *= -1;

        if (Math.hypot(c.x - imp.x, c.y - imp.y) < 26) {
          setState('CAUGHT');
        }
      }

      // Draw Spaceship Floor
      ctx.fillStyle = '#0D1117';
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.strokeRect(12, 12, W - 24, H - 24);

      // Tasks
      for (const t of tasksRef.current) {
        ctx.fillStyle = t.done ? '#10B981' : '#F2B705';
        ctx.fillRect(t.x - 14, t.y - 14, 28, 28);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 11px system-ui';
        ctx.textAlign = 'center';
        ctx.fillText(t.done ? 'DONE' : t.name, t.x, t.y - 20);
      }

      // Crewmate (Cyan)
      const c = crewRef.current;
      ctx.fillStyle = '#06B6D4';
      ctx.beginPath();
      ctx.roundRect(c.x - 13, c.y - 16, 26, 32, 10);
      ctx.fill();
      ctx.fillStyle = '#BAE6FD';
      ctx.fillRect(c.x - 6, c.y - 11, 16, 9);

      // Impostor (Red)
      const imp = impostorRef.current;
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.roundRect(imp.x - 14, imp.y - 17, 28, 34, 10);
      ctx.fill();
      ctx.fillStyle = '#FCA5A5';
      ctx.fillRect(imp.x - 10, imp.y - 12, 16, 9);

      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [onScore, state]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs">
        <span className="font-mono text-[#F2B705]">Ship Tasks Completed: {tasksDone}/5</span>
        <button
          type="button"
          onClick={startMatch}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#F2B705] px-3.5 py-1.5 font-semibold text-[#09090B]"
        >
          <Play className="h-3.5 w-3.5 fill-current" />
          <span>{state === 'PLAYING' ? 'Restart' : 'Start Mission'}</span>
        </button>
      </div>

      <div className="relative overflow-hidden rounded-xl border border-white/10 bg-[#09090B]">
        <canvas ref={canvasRef} width={720} height={350} className="block h-auto w-full" />
        {state !== 'PLAYING' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#09090B]/85 p-6 text-center backdrop-blur-sm">
            <Trophy className="h-9 w-9 text-[#F2B705]" />
            <h4 className="mt-2 font-display text-xl font-bold text-white">
              {state === 'WIN'
                ? 'Crewmates Win! All Tasks Complete!'
                : state === 'CAUGHT'
                  ? 'Caught by the Red Impostor!'
                  : 'Crewmate Task Dash'}
            </h4>
            <p className="mt-1 text-xs text-zinc-400">
              Touch all 5 gold station boxes with WASD/Arrows before the Red Impostor tags you!
            </p>
            <button
              type="button"
              onClick={startMatch}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#F2B705] px-5 py-2.5 text-xs font-semibold text-[#09090B]"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              <span>Play Mission</span>
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-4 gap-2 sm:max-w-xs">
        <button
          type="button"
          onPointerDown={() => { keysRef.current.left = true; }}
          onPointerUp={() => { keysRef.current.left = false; }}
          onPointerLeave={() => { keysRef.current.left = false; }}
          className="min-h-[40px] rounded-lg border border-white/10 bg-[#09090B] text-xs font-semibold text-white"
        >
          ◀
        </button>
        <button
          type="button"
          onPointerDown={() => { keysRef.current.up = true; }}
          onPointerUp={() => { keysRef.current.up = false; }}
          onPointerLeave={() => { keysRef.current.up = false; }}
          className="min-h-[40px] rounded-lg border border-white/10 bg-[#09090B] text-xs font-semibold text-white"
        >
          ▲
        </button>
        <button
          type="button"
          onPointerDown={() => { keysRef.current.down = true; }}
          onPointerUp={() => { keysRef.current.down = false; }}
          onPointerLeave={() => { keysRef.current.down = false; }}
          className="min-h-[40px] rounded-lg border border-white/10 bg-[#09090B] text-xs font-semibold text-white"
        >
          ▼
        </button>
        <button
          type="button"
          onPointerDown={() => { keysRef.current.right = true; }}
          onPointerUp={() => { keysRef.current.right = false; }}
          onPointerLeave={() => { keysRef.current.right = false; }}
          className="min-h-[40px] rounded-lg border border-white/10 bg-[#09090B] text-xs font-semibold text-white"
        >
          ▶
        </button>
      </div>
    </div>
  );
}

// ===================== MAIN POPULAR GAMES HUB =====================
export function PopularGamesHub({
  bestScore,
  onNewScore,
  onOpenOtherGame,
}: {
  bestScore: number;
  onNewScore: (score: number) => void;
  onOpenOtherGame: (id: 'sonic' | 'strongman' | 'fighter25' | 'runner') => void;
}) {
  const [activeKey, setActiveKey] = useState<PopularGameKey>('blockblast');

  const handleScore = (val: number) => {
    onNewScore(val);
  };

  return (
    <div className="space-y-6">
      {/* Popular Current Games Selection Grid */}
      <div className="rounded-2xl border border-white/10 bg-[#131317] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div>
            <p className="text-xs font-medium tracking-wide text-[#F2B705]">
              Trending Now · Playable Directly Inside MyReel
            </p>
            <h3 className="mt-1 font-display text-xl font-semibold text-[#F4F4F5]">
              All Popular Current Games Collection
            </h3>
          </div>
          <span className="font-mono text-xs text-zinc-400 tabular-nums">
            Popular Hub Best: <strong className="text-[#F2B705]">{bestScore}</strong>
          </span>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {POPULAR_GAME_LIST.map((g) => {
            const active = activeKey === g.id;
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => setActiveKey(g.id)}
                className={`flex flex-col justify-between rounded-xl border p-4 text-left transition-colors ${
                  active
                    ? 'border-[#F2B705] bg-[#F2B705]/10'
                    : 'border-white/10 bg-[#09090B] hover:border-white/25'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[#F2B705]">
                    <span>{g.rank}</span>
                    {g.id === 'blockblast' ? (
                      <Grid3X3 className="h-3.5 w-3.5" />
                    ) : g.id === 'royale' ? (
                      <Shield className="h-3.5 w-3.5" />
                    ) : g.id === 'craftobby' ? (
                      <Hammer className="h-3.5 w-3.5" />
                    ) : (
                      <Flame className="h-3.5 w-3.5" />
                    )}
                  </div>
                  <h4 className="mt-1.5 font-display text-base font-semibold text-white">
                    {g.title}
                  </h4>
                  <p className="mt-0.5 text-[11px] text-zinc-500">
                    {g.genre} · Like {g.inspiredBy}
                  </p>
                  <p className="mt-1.5 text-xs text-zinc-400 line-clamp-2">{g.desc}</p>
                </div>
                <span className="mt-3 text-xs font-semibold text-[#F2B705]">
                  {active ? 'Playing Below' : 'Launch Game'}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-5 border-t border-white/10 pt-5">
          {activeKey === 'blockblast' && (
            <BlockBlastMiniGame bestScore={bestScore} onScore={handleScore} />
          )}
          {activeKey === 'royale' && (
            <VictoryZoneRoyale bestScore={bestScore} onScore={handleScore} />
          )}
          {activeKey === 'craftobby' && <BlockCraftObby onScore={handleScore} />}
          {activeKey === 'impostor' && <CrewmateTaskDash onScore={handleScore} />}
        </div>
      </div>

      {/* Quick Shortcuts to MyReel Flagship Hits */}
      <div className="rounded-2xl border border-white/10 bg-[#131317] p-5">
        <div className="flex items-center gap-2 text-xs font-medium text-[#F2B705]">
          <Sparkles className="h-3.5 w-3.5" />
          <span>More Hit Modes Built Into MyReel</span>
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <button
            type="button"
            onClick={() => onOpenOtherGame('sonic')}
            className="rounded-xl border border-white/10 bg-[#09090B] p-3.5 text-left transition-colors hover:border-[#F2B705]/50"
          >
            <p className="font-display text-sm font-semibold text-white">
              Sonic &amp; Friends vs. Shadow
            </p>
            <p className="mt-0.5 text-xs text-zinc-400">Rescue 7 friends &amp; beat Shadow</p>
          </button>
          <button
            type="button"
            onClick={() => onOpenOtherGame('fighter25')}
            className="rounded-xl border border-white/10 bg-[#09090B] p-3.5 text-left transition-colors hover:border-[#F2B705]/50"
          >
            <p className="font-display text-sm font-semibold text-white">25-Fighter Arena</p>
            <p className="mt-0.5 text-xs text-zinc-400">25 characters · 10 tournament levels</p>
          </button>
          <button
            type="button"
            onClick={() => onOpenOtherGame('runner')}
            className="rounded-xl border border-white/10 bg-[#09090B] p-3.5 text-left transition-colors hover:border-[#F2B705]/50"
          >
            <p className="font-display text-sm font-semibold text-white">Sprint Runner</p>
            <p className="mt-0.5 text-xs text-zinc-400">5 worlds · 10 chapters per level</p>
          </button>
          <button
            type="button"
            onClick={() => onOpenOtherGame('strongman')}
            className="rounded-xl border border-white/10 bg-[#09090B] p-3.5 text-left transition-colors hover:border-[#F2B705]/50"
          >
            <p className="font-display text-sm font-semibold text-white">Strongman Rescue</p>
            <p className="mt-0.5 text-xs text-zinc-400">20 levels · Save 10 people each</p>
          </button>
        </div>
      </div>
    </div>
  );
}
