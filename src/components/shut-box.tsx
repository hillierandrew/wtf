import { useEffect, useState } from "react";
import { DOOR_CODES } from "@/lib/door-codes";

type Game = {
  id: number;
  scores: [number, number, number, number];
  when: string;
};

const PLAYERS = ["Mom", "Dad", "D", "G"] as const;
const KEY = "shut-box-3333";
const ICONS = ["🎄", "🎅", "🎁", "❄️"] as const;

function load(): Game[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Game[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function save(games: Game[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(games));
  } catch {
    /* storage full or private mode */
  }
}

export function ShutBox({ onLock }: { onLock: () => void }) {
  const [games, setGames] = useState<Game[]>(load);
  const [inputs, setInputs] = useState(["", "", "", ""]);
  const [error, setError] = useState("");

  useEffect(() => {
    save(games);
  }, [games]);

  const totals = games.reduce(
    (sum, game) => sum.map((n, i) => n + game.scores[i]) as [number, number, number, number],
    [0, 0, 0, 0],
  );

  function addGame() {
    const scores = inputs.map((v) => {
      const n = Number(v);
      return Number.isFinite(n) && n >= 0 ? n : NaN;
    });
    if (scores.some((n) => Number.isNaN(n))) {
      setError("Enter a number for every player 🎄");
      return;
    }
    setError("");
    const next: Game = {
      id: Date.now(),
      scores: scores as [number, number, number, number],
      when: new Date().toLocaleString(),
    };
    setGames((prev) => [...prev, next]);
    setInputs(["", "", "", ""]);
  }

  function remove(id: number) {
    setGames((prev) => prev.filter((g) => g.id !== id));
  }

  function clearAll() {
    if (confirm("Clear every Christmas game?")) setGames([]);
  }

  return (
    <div className="relative min-h-dvh overflow-hidden bg-gradient-to-b from-[#0a1f0a] via-bg to-[#1a0a0a] text-fg">
      {/* festive floating bits */}
      <div className="pointer-events-none absolute inset-0 opacity-40">
        <div className="absolute left-8 top-12 text-4xl animate-bounce" style={{ animationDuration: "3.2s" }}>❄️</div>
        <div className="absolute right-10 top-20 text-5xl animate-bounce" style={{ animationDuration: "4s", animationDelay: "0.6s" }}>🎄</div>
        <div className="absolute left-1/3 bottom-16 text-6xl animate-bounce" style={{ animationDuration: "2.8s", animationDelay: "1s" }}>🎁</div>
        <div className="absolute right-1/4 bottom-24 text-4xl animate-bounce" style={{ animationDuration: "3.6s", animationDelay: "0.3s" }}>🎅</div>
      </div>

      <div className="relative mx-auto flex min-h-dvh w-full max-w-lg flex-col pl-[max(1rem,var(--in-l))] pr-[max(1rem,var(--in-r))] pb-[max(1.5rem,var(--in-b))] pt-[max(1rem,var(--in-t))]">
        <header className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-medium tracking-[0.22em] text-emerald-300">{DOOR_CODES.BOX}</p>
            <h1 className="font-display text-4xl leading-none text-red-400">🎄 Shut the Box 🎄</h1>
          </div>
          <button type="button" onClick={onLock} className="press h-12 rounded-full border border-red-500/40 bg-red-950/40 px-4 text-base text-red-100 hover:bg-red-900/50">
            Lock
          </button>
        </header>
        <p className="mt-3 text-lg leading-snug text-emerald-100/80">Christmas scoreboard for Mom, Dad, D and G. Lower is better. Scores stay on this device ❄️</p>

        <section className="mt-6 rounded-3xl border border-red-500/30 bg-black/30 p-5 backdrop-blur-sm">
          <h2 className="font-display text-2xl text-amber-300">🎁 New game</h2>
          <div className="mt-4 grid grid-cols-2 gap-3">
            {PLAYERS.map((name, i) => (
              <label key={name} className="grid gap-1">
                <span className="text-sm text-emerald-200">{ICONS[i]} {name}</span>
                <input
                  type="number"
                  inputMode="numeric"
                  min="0"
                  value={inputs[i]}
                  onChange={(e) => {
                    const next = [...inputs];
                    next[i] = e.target.value;
                    setInputs(next);
                    setError("");
                  }}
                  className="h-12 rounded-2xl border border-emerald-600/40 bg-black/40 px-3 text-lg text-white placeholder:text-emerald-400/50 focus:border-amber-400 focus:outline-none"
                  placeholder="0"
                />
              </label>
            ))}
          </div>
          {error ? <p className="mt-3 text-sm text-red-400">{error}</p> : null}
          <button type="button" onClick={addGame} className="press mt-4 h-14 w-full rounded-2xl bg-gradient-to-r from-red-600 to-emerald-600 text-lg font-medium text-white shadow-lg shadow-red-900/30 hover:from-red-500 hover:to-emerald-500">
            🎄 Add game
          </button>
        </section>

        <section className="mt-6 rounded-3xl border border-amber-500/30 bg-black/30 p-5 backdrop-blur-sm">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl text-amber-300">🎁 Totals</h2>
            {games.length > 0 && (
              <button type="button" onClick={clearAll} className="text-sm text-red-300 hover:text-red-200">
                Clear all
              </button>
            )}
          </div>
          <div className="mt-4 grid grid-cols-4 gap-2 text-center">
            {PLAYERS.map((name, i) => (
              <div key={name} className="rounded-2xl bg-black/40 p-2">
                <p className="text-sm text-emerald-200">{ICONS[i]} {name}</p>
                <p className="font-display text-3xl leading-none text-amber-300">{totals[i]}</p>
              </div>
            ))}
          </div>
        </section>

        {games.length > 0 && (
          <section className="mt-6">
            <h2 className="font-display text-2xl text-amber-300">🎄 Games</h2>
            <div className="mt-3 grid gap-3">
              {games
                .slice()
                .reverse()
                .map((game) => (
                  <div key={game.id} className="rounded-3xl border border-emerald-600/30 bg-black/30 p-4 backdrop-blur-sm">
                    <div className="flex items-center justify-between">
                      <p className="text-sm text-emerald-200">{game.when}</p>
                      <button type="button" onClick={() => remove(game.id)} className="text-sm text-red-300 hover:text-red-200">
                        Remove
                      </button>
                    </div>
                    <div className="mt-2 grid grid-cols-4 gap-2 text-center">
                      {game.scores.map((score, i) => (
                        <div key={i}>
                          <p className="text-xs text-emerald-200">{ICONS[i]} {PLAYERS[i]}</p>
                          <p className="font-display text-2xl leading-none text-white">{score}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
