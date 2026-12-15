import { useMemo, useState } from "react";
import { CodeLabel } from "@/components/item-code";
import { OntarioStock, PriceInfo } from "@/components/price-info";
import { gpuKnown, type Part } from "@/lib/catalog";
import { money } from "@/lib/pc-build";
import {
  LOOKS,
  compareLook,
  lookGap,
  lookMeasure,
  lookSorts,
  lookSpecs,
  matchesLook,
  type LookFacts,
  type LookRow,
  type LookSort,
} from "@/lib/part-look";
import { SHELF_BY_ID, type ShelfItem } from "@/lib/pc-parts";
import { STOCK, stockFacts, type StockItem } from "@/lib/stock";

const PAGE = 24;

function asGpu(name: string): Part {
  return { id: "", name, price: 0, was: null, cat: "gpu", brand: "", socket: null, ram: null, watt: null, form: null };
}

/** Speed points for a graphics card, from the same table as the rest of the site. Null when the card is not in it. */
export function gpuSpeedOf(item: { cat: string; name: string }): number | null {
  if (item.cat !== "gpu") return null;
  const speed = gpuKnown(asGpu(item.name));
  return speed > 0 ? speed : null;
}

export function measureFor(item: Pick<LookRow, "cat" | "name" | "price" | "missingPrice" | "gb" | "watts" | "power">) {
  return lookMeasure(item, gpuSpeedOf(item));
}

function factsOf(item: ShelfItem | undefined): LookFacts | null {
  if (!item) return null;
  return {
    socket: item.socket,
    ram: item.ram,
    boardForm: item.boardForm,
    caseForms: item.caseForms,
    coolerSockets: item.coolerSockets,
    sodimm: item.sodimm,
    psuMin: item.psuMin,
    psuComfortable: item.psuComfortable,
  };
}

export function PartLook({ onAdd }: { onAdd: (item: ShelfItem) => void }) {
  const [id, setId] = useState("memory");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<LookSort>("unit-asc");
  const [limit, setLimit] = useState(PAGE);
  const [openId, setOpenId] = useState<string | null>(null);
  const look = LOOKS.find((item) => item.id === id) ?? LOOKS[0];
  const sorts = lookSorts(id);

  function choose(next: string) {
    setId(next);
    setSort(lookSorts(next)[0]?.id ?? "price-asc");
    setLimit(PAGE);
    setOpenId(null);
  }

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return STOCK.filter((item) => {
      if (!matchesLook(item, id)) return false;
      if (!q) return true;
      return item.blob.includes(q) || (item.itemCode ?? "").toLowerCase().includes(q) || (item.ccId ?? "").toLowerCase().includes(q);
    }).sort((a, b) => compareLook(a, b, sort, gpuSpeedOf));
  }, [id, query, sort]);

  const shown = matches.slice(0, limit);

  return (
    <div className="flex h-full min-h-0 flex-col" data-testid="part-look">
      <div className="shrink-0 border-b border-line px-4 py-3">
        <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Part kind">
          {LOOKS.map((item) => {
            const on = item.id === id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={on}
                data-look={item.id}
                onClick={() => choose(item.id)}
                className={"h-11 shrink-0 rounded-full border px-4 text-sm font-medium " + (on ? "border-accent bg-accent text-accent-fg" : "border-line bg-elevated")}
              >
                {item.label}
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-sm leading-snug text-muted">{look.hint}</p>
        <input
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setLimit(PAGE);
          }}
          placeholder="Search this kind by name, item code, or product ID"
          className="mt-3 h-12 w-full rounded-2xl border border-line bg-elevated px-3 text-base outline-none"
          data-testid="look-search"
          aria-label="Search this kind"
        />
        <label className="mt-2 flex h-12 items-center gap-2 rounded-2xl border border-line bg-elevated px-3">
          <span className="shrink-0 text-sm text-muted">Sort</span>
          <select
            value={sorts.some((item) => item.id === sort) ? sort : sorts[0].id}
            onChange={(event) => setSort(event.target.value as LookSort)}
            className="h-full min-w-0 flex-1 bg-transparent text-base outline-none"
            data-testid="look-sort"
          >
            {sorts.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <p className="mt-2 text-sm text-muted" data-testid="look-count">
          {matches.length} {matches.length === 1 ? "part" : "parts"}
        </p>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
        <ul className="space-y-2">
          {shown.map((item) => (
            <LookCard key={item.id} item={item} open={openId === item.id} onToggle={() => setOpenId(openId === item.id ? null : item.id)} onAdd={onAdd} />
          ))}
        </ul>
        {!matches.length ? <p className="mt-6 text-base text-muted">Nothing in this kind matches. Clear the search.</p> : null}
        {limit < matches.length ? (
          <button type="button" onClick={() => setLimit((value) => value + PAGE)} className="mt-3 h-12 w-full rounded-2xl border border-line text-base">
            Show more ({matches.length - limit} left)
          </button>
        ) : null}
      </div>
    </div>
  );
}

function LookCard({ item, open, onToggle, onAdd }: { item: StockItem; open: boolean; onToggle: () => void; onAdd: (item: ShelfItem) => void }) {
  const shelf = SHELF_BY_ID.get(item.id);
  const specs = lookSpecs(item, factsOf(shelf));
  const speed = gpuSpeedOf(item);
  const measure = lookMeasure(item, speed);
  return (
    <li className="rounded-2xl border border-line bg-elevated p-3" data-item={item.id}>
      <p className="text-base font-medium leading-snug">{item.name}</p>
      <CodeLabel code={item.itemCode} className="mt-1 block text-sm text-muted" />
      {specs.length ? (
        <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
          {specs.map((spec) => (
            <div key={spec.label} className="contents">
              <dt className="text-muted">{spec.label}</dt>
              <dd>{spec.value}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="mt-2 text-sm text-muted">No extra specs on this listing.</p>
      )}
      <div className="mt-3 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-lg font-semibold tabular-nums">
            <PriceInfo ccId={item.ccId} name={item.name} price={item.price} was={item.was}>
              {item.missingPrice ? "No price" : money(item.price)}
            </PriceInfo>
          </p>
          <OntarioStock ccId={item.ccId} name={item.name} price={item.price} className="mt-1" />
          {measure ? (
            <>
              <p className="mt-1 text-sm font-semibold tabular-nums text-ok" data-testid="unit-price">
                {measure.headline}
              </p>
              <p className="text-xs leading-snug text-muted">{measure.math}</p>
            </>
          ) : (
            <p className="mt-1 text-xs leading-snug text-muted">{lookGap(item, speed)}</p>
          )}
        </div>
        {shelf ? (
          <button type="button" onClick={() => onAdd(shelf)} className="h-11 shrink-0 rounded-full bg-accent px-4 text-sm font-medium text-accent-fg" data-testid="look-add">
            Add
          </button>
        ) : null}
      </div>
      <button type="button" onClick={onToggle} className="mt-2 h-10 text-sm text-muted">
        {open ? "Hide recorded specs" : "All recorded specs"}
      </button>
      {open ? (
        <dl className="mt-1 space-y-1 text-sm">
          {stockFacts(item).map((fact) => (
            <div key={fact.label} className="flex justify-between gap-3">
              <dt className="text-muted">{fact.label}</dt>
              <dd className="text-right">{fact.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
    </li>
  );
}
