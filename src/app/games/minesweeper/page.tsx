'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Bomb,
  Flag,
  ChevronLeft,
  ChevronRight,
  Sun,
  Moon,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';

type Difficulty = 'easy' | 'medium' | 'hard';

const CONFIG: Record<Difficulty, { size: number; mines: number; label: string }> = {
  easy: { size: 9, mines: 10, label: 'Beginner (9×9)' },
  medium: { size: 12, mines: 22, label: 'Intermediate (12×12)' },
  hard: { size: 16, mines: 40, label: 'Expert (16×16)' },
};

interface Cell {
  mine: boolean;
  revealed: boolean;
  flagged: boolean;
  adj: number;
}

function buildBoard(size: number, mines: number): Cell[][] {
  const grid: Cell[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => ({ mine: false, revealed: false, flagged: false, adj: 0 }))
  );
  let placed = 0;
  while (placed < mines) {
    const r = Math.floor(Math.random() * size);
    const c = Math.floor(Math.random() * size);
    if (!grid[r][c].mine) {
      grid[r][c].mine = true;
      placed++;
    }
  }
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (grid[r][c].mine) continue;
      let count = 0;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < size && nc >= 0 && nc < size && grid[nr][nc].mine) count++;
        }
      }
      grid[r][c].adj = count;
    }
  }
  return grid;
}

export default function MinesweeperPage() {
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const [grid, setGrid] = useState<Cell[][]>(() => buildBoard(9, 10));
  const [flagMode, setFlagMode] = useState(false);
  const [status, setStatus] = useState<'playing' | 'won' | 'lost'>('playing');
  const [seconds, setSeconds] = useState(0);
  const [railCollapsed, setRailCollapsed] = useState(false);
  const [isDark, setIsDark] = useState(false);

  const cfg = CONFIG[difficulty];

  useEffect(() => {
    setIsDark(document.documentElement.classList.contains('dark'));
  }, []);

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle('dark', next);
    try {
      localStorage.setItem('theme', next ? 'dark' : 'light');
    } catch {}
  };

  const resetGame = useCallback((diff = difficulty) => {
    const c = CONFIG[diff];
    setGrid(buildBoard(c.size, c.mines));
    setStatus('playing');
    setSeconds(0);
  }, [difficulty]);

  useEffect(() => {
    if (status !== 'playing') return;
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [status]);

  const revealCell = (r: number, c: number) => {
    if (status !== 'playing') return;
    const copy = grid.map((row) => row.map((cell) => ({ ...cell })));
    const target = copy[r][c];
    if (target.revealed) return;

    if (flagMode) {
      target.flagged = !target.flagged;
      setGrid(copy);
      return;
    }

    if (target.flagged) return;
    if (target.mine) {
      copy.forEach((row) => row.forEach((cell) => { if (cell.mine) cell.revealed = true; }));
      setGrid(copy);
      setStatus('lost');
      return;
    }

    const queue: Array<[number, number]> = [[r, c]];
    while (queue.length > 0) {
      const [cr, cc] = queue.shift()!;
      const cur = copy[cr][cc];
      if (cur.revealed || cur.flagged) continue;
      cur.revealed = true;
      if (cur.adj === 0) {
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const nr = cr + dr;
            const nc = cc + dc;
            if (nr >= 0 && nr < cfg.size && nc >= 0 && nc < cfg.size && !copy[nr][nc].revealed) {
              queue.push([nr, nc]);
            }
          }
        }
      }
    }

    const unrevealedSafe = copy.flat().filter((cell) => !cell.mine && !cell.revealed).length;
    setGrid(copy);
    if (unrevealedSafe === 0) setStatus('won');
  };

  const toggleFlag = (e: React.MouseEvent, r: number, c: number) => {
    e.preventDefault();
    if (status !== 'playing' || grid[r][c].revealed) return;
    const copy = grid.map((row) => row.map((cell) => ({ ...cell })));
    copy[r][c].flagged = !copy[r][c].flagged;
    setGrid(copy);
  };

  const flagsUsed = grid.flat().filter((c) => c.flagged).length;

  return (
    <div className="fixed inset-0 z-[90] w-full h-[100dvh] overflow-hidden flex flex-col bg-[#F3F5F8] dark:bg-[#0B0F17] text-[#0F172A] dark:text-slate-100 transition-colors">
      <header className="h-[52px] shrink-0 bg-white dark:bg-[#111827] border-b border-[#E5E7EB] dark:border-slate-800 px-3 sm:px-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <Link
            href="/games"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#F8FAFC] dark:bg-slate-800 border border-[#CBD5E1] dark:border-slate-700 hover:bg-[#EFF6FF] dark:hover:bg-slate-700 text-[12px] font-semibold shrink-0"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Back to Arcade</span>
            <span className="sm:hidden">Arcade</span>
          </Link>
          <div className="min-w-0">
            <div className="text-[14px] font-bold truncate flex items-center gap-1.5">
              <Bomb className="w-4 h-4 text-rose-500 shrink-0" />
              Minesweeper Classic Studio
            </div>
            <div className="text-[11px] text-[#94A3B8] truncate">
              {cfg.label} • Left-click reveal, Right-click flag • 100% Offline
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <div className="hidden sm:flex items-center gap-2 px-2.5 py-1 rounded-lg bg-[#F8FAFC] dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700 text-xs font-mono font-bold">
            <span>💣 {cfg.mines - flagsUsed}</span>
            <span className="text-slate-400">•</span>
            <span>⏱ {seconds}s</span>
          </div>
          <button
            type="button"
            onClick={() => setFlagMode((f) => !f)}
            className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1 cursor-pointer ${flagMode ? 'bg-amber-500 text-white border-amber-500' : 'bg-[#F8FAFC] dark:bg-slate-800 border-[#CBD5E1] dark:border-slate-700'}`}
          >
            <Flag className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{flagMode ? 'Flag Mode' : 'Dig Mode'}</span>
          </button>
          <button
            type="button"
            onClick={() => resetGame()}
            className="px-2.5 py-1.5 rounded-lg bg-[#2563EB] text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            className="p-2 rounded-lg bg-[#F8FAFC] dark:bg-slate-800 border border-[#CBD5E1] dark:border-slate-700 cursor-pointer"
          >
            {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
          </button>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        <aside className={`hidden md:flex flex-col shrink-0 bg-white dark:bg-[#111827] border-r border-[#E5E7EB] dark:border-slate-800 transition-all duration-200 ${railCollapsed ? 'w-[52px]' : 'w-[252px]'}`}>
          <div className="p-2.5 border-b border-[#E5E7EB] dark:border-slate-800 flex items-center justify-between">
            {!railCollapsed && (
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-1.5 flex items-center gap-1.5">
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#2563EB]" /> Difficulty
              </span>
            )}
            <button type="button" onClick={() => setRailCollapsed((v) => !v)} className="p-1.5 rounded-lg hover:bg-[#F8FAFC] dark:hover:bg-slate-800 text-slate-500 ml-auto cursor-pointer">
              {railCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
          </div>
          {!railCollapsed && (
            <div className="flex-1 overflow-y-auto p-3 space-y-2 text-xs">
              {(['easy', 'medium', 'hard'] as Difficulty[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => {
                    setDifficulty(d);
                    resetGame(d);
                  }}
                  className={`w-full px-3 py-2 rounded-lg font-bold text-left cursor-pointer ${difficulty === d ? 'bg-[#EFF6FF] dark:bg-blue-600/20 text-[#2563EB] dark:text-blue-400' : 'bg-[#F8FAFC] dark:bg-slate-800/60 text-slate-600 dark:text-slate-300'}`}
                >
                  {CONFIG[d].label} • {CONFIG[d].mines} mines
                </button>
              ))}
            </div>
          )}
        </aside>

        <main className="flex-1 flex flex-col items-center justify-center p-4 overflow-auto select-none">
          {status !== 'playing' && (
            <div className={`mb-4 px-5 py-2.5 rounded-2xl border font-bold text-sm flex items-center gap-3 ${status === 'won' ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 text-emerald-700 dark:text-emerald-300' : 'bg-rose-50 dark:bg-rose-950/30 border-rose-300 text-rose-700 dark:text-rose-300'}`}>
              <span>{status === 'won' ? `🎉 Cleared in ${seconds}s!` : '💥 Boom! You hit a mine.'}</span>
              <button type="button" onClick={() => resetGame()} className="px-3 py-1 rounded-lg bg-[#2563EB] text-white text-xs cursor-pointer">Play Again</button>
            </div>
          )}

          <div className="max-w-full overflow-x-auto p-3 sm:p-4 rounded-2xl bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-slate-800 shadow-xl">
            <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${cfg.size}, minmax(0, 1fr))` }}>
              {grid.map((row, r) =>
                row.map((cell, c) => (
                  <button
                    key={`${r}-${c}`}
                    type="button"
                    onClick={() => revealCell(r, c)}
                    onContextMenu={(e) => toggleFlag(e, r, c)}
                    className={`w-6 h-6 sm:w-8 sm:h-8 rounded-md text-xs font-black font-mono flex items-center justify-center transition-all cursor-pointer ${
                      cell.revealed
                        ? cell.mine
                          ? 'bg-rose-500 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-[#2563EB] dark:text-blue-400'
                        : 'bg-slate-300 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600'
                    }`}
                  >
                    {cell.revealed ? (cell.mine ? '💣' : cell.adj > 0 ? cell.adj : '') : cell.flagged ? '🚩' : ''}
                  </button>
                ))
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

// Copyright (c) 2026 Isuru Sameera (https://adins.lk)
