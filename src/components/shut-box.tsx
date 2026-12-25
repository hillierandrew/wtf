import { useEffect, useState } from "react";
import { DOOR_CODES } from "@/lib/door-codes";

type Game = {
  id: number;
  scores: [number, number, number, number];
  when: string;
};

const PLAYERS = ["Mom", "Dad", "D", "G"] as const;
const KEY = "shut-box-3333";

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
      setError("Enter a number for every player.");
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
    if (confirm("Clear every game?")) setGames([]);
  }

  return (
    <div className="min-h-dvh bg-bg text-fg">
      <div className="mx-auto flex min-h-dvh w-full max-w-lg flex-col pl-[max(1rem,var(--in-l))] pr-[max(1rem,var(--in-r))] pb-[max(1.5rem,var(--in-b))] pt-[max(1rem,var(--in-t))]">
        <header className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-medium tracking-[0.22em] text-faint">{DOOR_CODES.BOX}</p>
            <h1 className="font-display text-4xl leading-none">Shut the Box</h1>
          </div>
          <button type="button" onClick={onLock} className="press h-12 rounded-full border border-line bg-elevated px-4 text-base">
            Lock
          </button>
        </header>
        <p className="mt-3 text-lg leading-snug text-muted">Scoreboard for Mom, Dad, D and G. Lower is better. Scores stay on this device.</p>

        <section className="mt-6 rounded-3xl border border-line bg-elevated p-5">
          <h2 className="font-display text-2xl">New game</h2>
          <div className="mt-4 grid grid-cols-2 gap-3">
            {PLAYERS.map((name, i) => (
              <label key={name} className="grid gap-1">
                <span className="text-sm text-faint">{name}</span>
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
                  className="h-12 rounded-2xl border border-line bg-bg px-3 text-lg"
                  placeholder="0"
                />
              </label>
            ))}
          </div>
          {error ? <p className="mt-3 text-sm text-rose-400">{error}</p> : null}
          <button type="button" onClick={addGame} className="press mt-4 h-14 w-full rounded-2xl bg-accent text-lg font-medium text-accent-fg">
            Add game
          </button>
        </section>

        <section className="mt-6 rounded-3xl border border-line bg-elevated p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl">Totals</h2>
            {games.length > 0 && (
              <button type="button" onClick={clearAll} className="text-sm text-muted">
                Clear all
              </button>
            )}
          </div>
          <div className="mt-4 grid grid-cols-4 gap-2 text-center">
            {PLAYERS.map((name, i) => (
              <div key={name}>
                <p className="text-sm text-faint">{name}</p>
                <p className="font-display text-3xl leading-none">{totals[i]}</p>
              </div>
            ))}
          </div>
        </section>

        {games.length > 0 && (
          <section className="mt-6">
            <h2 className="font-display text-2xl">Games</h2>
            <div className="mt-3 grid gap-3">
              {games
                .slice()
                .reverse()
                .map((game) => (
                  <div key={game.id} className="rounded-3xl border border-line bg-elevated p-4">
                    <div className="flex items-center justify-between">
                      <p className="text-sm text-faint">{game.when}</p>
                      <button type="button" onClick={() => remove(game.id)} className="text-sm text-muted">
                        Remove
                      </button>
                    </div>
                    <div className="mt-2 grid grid-cols-4 gap-2 text-center">
                      {game.scores.map((score, i) => (
                        <div key={i}>
                          <p className="text-xs text-faint">{PLAYERS[i]}</p>
                          <p className="font-display text-2xl leading-none">{score}</p>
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
