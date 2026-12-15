export type GuideJob = "games" | "soft" | "school" | "work" | "grandma" | "zoom" | "think";
export type GuideGame =
  | "shooters"
  | "fortnite"
  | "minecraft"
  | "shaders"
  | "valorant"
  | "league"
  | "roblox"
  | "sims"
  | "cs2"
  | "gta"
  | "elden"
  | "baldur"
  | "cod"
  | "cyberpunk"
  | "vr"
  | "racing"
  | "farming"
  | "flight"
  | "any";
export type GuideSoft = "office" | "photo" | "video" | "resolve" | "effects" | "blender" | "cad" | "code" | "stream" | "music" | "any";

export type GuideItem = { id: string; name: string; price: number; brand?: string };
export type GuideLap = GuideItem & { kind: string; gpu: number; specs: string; open?: boolean; renewed?: boolean };
export type GuideGear = GuideItem & { game: string; slot: string; also?: string[]; open?: boolean };
export type GuideKey = GuideItem & { shelf: string; feel: string; open?: boolean; french?: boolean };

export type GuideLine = GuideItem & { kind: "pc" | "lap" | "monitor" | "key" | "mouse" | "gear"; specs?: string; gpu?: number };

export type GuideResult = {
  why: string;
  over: string | null;
  lines: GuideLine[];
};

type Catalog = {
  towers: GuideItem[];
  laptops: GuideLap[];
  monitors: GuideItem[];
  keys: GuideKey[];
  gear: GuideGear[];
};

const BAD = /barebone|refurbished|renewed|open\s?box|chromebook|no\s+ram|no\s+storage/i;

function money(n: number) {
  return new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD", maximumFractionDigits: 0 }).format(n);
}

function choose<T extends { price: number }>(items: T[], max: number, target: number, score: (item: T) => number): T | null {
  const under = items.filter((item) => item.price > 0 && item.price <= max + 0.001);
  if (!under.length) return null;
  let best = -Infinity;
  for (const item of under) best = Math.max(best, score(item));
  const top = under.filter((item) => score(item) === best);
  top.sort((a, b) => Math.abs(a.price - target) - Math.abs(b.price - target) || b.price - a.price);
  return top[0] ?? null;
}

function cheapest<T extends { price: number }>(items: T[], max = Infinity): T | null {
  return items.filter((item) => item.price > 0 && item.price <= max).sort((a, b) => a.price - b.price)[0] ?? null;
}

export function gpuClass(name: string): number {
  const n = name.toUpperCase();
  if (/5090/.test(n)) return 9;
  if (/5080/.test(n)) return 8;
  if (/5070\s?TI/.test(n)) return 7;
  if (/5070|9070\s?XT/.test(n)) return 6;
  if (/9070|5060\s?TI/.test(n)) return 5;
  if (/5060|9060/.test(n)) return 4;
  if (/4070|4060\s?TI|3070/.test(n)) return 3;
  if (/4060|4050|3060/.test(n)) return 2;
  if (/3050|1660|1650/.test(n)) return 1;
  return 0;
}

function gpuLabel(name: string): string | null {
  const match = name.match(/RTX\s?\d{3,4}\s?TI|RX\s?\d{3,4}\s?XT|GTX\s?\d{3,4}|RTX\s?\d{3,4}|RX\s?\d{3,4}/i);
  return match ? match[0].replace(/\s+/g, " ").replace(/TI/i, "Ti").replace(/XT/i, "XT").toUpperCase().replace("TI", "Ti") : null;
}

function memLabel(name: string): string | null {
  const match = name.match(/(\d+)\s*GB(?!\s*SSD)/i);
  return match ? `${match[1]}GB of memory` : null;
}

function discrete(name: string) {
  return gpuClass(name) > 0;
}

function nvidia(name: string) {
  return /RTX|GTX/i.test(name);
}

function officeBox(name: string) {
  return /NUC|THINKCENTRE|OPTIPLEX|PRODESK|ELITEDESK|BAREBONE/i.test(name);
}

function liveTowers(items: GuideItem[]) {
  return items.filter((item) => item.price > 0 && !BAD.test(item.name));
}

function liveLaps(items: GuideLap[]) {
  return items.filter((item) => item.price > 0 && !item.open && !item.renewed && item.kind !== "tablet" && item.kind !== "chrome" && !BAD.test(item.name));
}


function screenInches(item: GuideLap): number {
  const m = item.name.match(/(\d+(?:\.\d+)?)\s*"/);
  return m ? parseFloat(m[1]) : 15;
}
function isTouch(item: GuideLap): boolean {
  return /touch|flip|yoga|2-in-1|convertible|duo/i.test(item.name);
}
function isLight(item: GuideLap): boolean {
  const inches = screenInches(item);
  return inches <= 14.5 || /carbon|zenbook|x1|ultra\s*thin|light/i.test(item.name);
}
function memGb(item: GuideLap) {
  const match = item.specs.match(/(\d+)\s*GB\s*memory/i) ?? item.name.match(/(\d+)\s*GB/i);
  return match ? Number(match[1]) : 0;
}

function lapFit(item: GuideLap) {
  const n = item.name.toUpperCase();
  const mem = memGb(item);
  let score = 0;
  if (mem >= 32) score += 6;
  else if (mem >= 16) score += 4;
  else if (mem >= 8) score += 1;
  else score -= 4;
  if (/1TB|2TB/.test(`${item.specs} ${n}`)) score += 1;
  if (/CELERON|N100|N150|N200|N250|N350|N50\b|PENTIUM|ATHLON/.test(n)) score -= 6;
  if (/RYZEN 3|CORE 3|I3-|SNAPDRAGON/.test(n)) score -= 2;
  if (/I[357]-1[0-2]\d{3}|I[357]-[6-9]\d{3}|RYZEN\s?[357]\s?[1-5]\d{3}[^0-9]/.test(n)) score -= 4;
  if (/RYZEN 5|CORE 5|I5-/.test(n)) score += 2;
  if (/RYZEN 7|CORE 7|I7-|ULTRA [57]/.test(n)) score += 4;
  if (/RYZEN AI|ULTRA 9/.test(n)) score += 5;
  if (item.kind === "work") score += 2;
  if (item.kind === "game") score -= 8;
  return score;
}

function cardLine(item: GuideItem) {
  const card = gpuLabel(item.name);
  const mem = memLabel(item.name);
  return [card, mem].filter(Boolean).join(" and ") || "a finished computer";
}

function lineOf(item: GuideItem, kind: GuideLine["kind"], extra?: { specs?: string; gpu?: number }): GuideLine {
  return { id: item.id, name: item.name, price: item.price, brand: item.brand, kind, ...extra };
}

function towersFor(catalog: Catalog, test: (item: GuideItem) => boolean) {
  return liveTowers(catalog.towers).filter((item) => discrete(item.name) && !officeBox(item.name) && test(item));
}

function bestTower(catalog: Catalog, max: number, target: number, cap: number, minClass = 1, onlyNvidia = false, wantRam = false) {
  let pool = towersFor(catalog, (item) => gpuClass(item.name) >= minClass && gpuClass(item.name) <= cap && (!onlyNvidia || nvidia(item.name)));
  if (wantRam) {
    const roomy = pool.filter((item) => /32\s*GB\s*RAM|64\s*GB\s*RAM/i.test(item.name));
    if (roomy.some((item) => item.price <= max + 0.001)) pool = roomy;
  }
  return choose(pool, max, target, (item) => gpuClass(item.name) * 10);
}

function bestLap(catalog: Catalog, max: number, target: number, allow: (item: GuideLap) => boolean, prefs?: { size?: string; touch?: string }) {
  let pool = liveLaps(catalog.laptops).filter(allow);
  if (prefs?.size && prefs.size !== "any") {
    pool = pool.filter((item) => {
      const inches = screenInches(item);
      if (prefs.size === "small") return inches <= 14.5;
      if (prefs.size === "med") return inches > 14.5 && inches <= 16.5;
      if (prefs.size === "large") return inches > 16.5;
      return true;
    });
  }
  if (prefs?.touch && prefs.touch !== "any") {
    pool = pool.filter((item) => prefs.touch === "yes" ? isTouch(item) : !isTouch(item));
  }
  const roomy = pool.filter((item) => memGb(item) >= 16);
  return choose(roomy.length ? roomy : pool, max, target, lapFit);
}

function pickMonitor(catalog: Catalog, max: number, games: boolean) {
  const ok = catalog.monitors.filter((item) => item.price >= 90 && item.price <= max && !BAD.test(item.name));
  if (games) {
    const qhd = ok.filter((item) => /27/.test(item.name) && /QHD|1440|2560/.test(item.name) && /IPS/i.test(item.name));
    const fast = ok.filter((item) => /27|24\.?5|23\.8|24/.test(item.name) && /144|165|180|240/.test(item.name));
    return choose(qhd.length ? qhd : fast.length ? fast : ok, Math.min(max, 320), 180, () => 1);
  }
  const ips = ok.filter((item) => /IPS/i.test(item.name) && /24|27/.test(item.name));
  return choose(ips.length ? ips : ok, Math.min(max, 180), 120, (item) => (/24/.test(item.name) ? 1 : 0));
}

function pickBoard(catalog: Catalog, max: number, games: boolean) {
  const boards = catalog.keys.filter((item) => !item.open && !item.french && item.shelf === "board" && !/tester|azerty|french/i.test(item.name));
  if (games) return choose(boards.filter((item) => item.price >= 40), Math.min(max, 90), 55, () => 1);
  const quiet = boards.filter((item) => item.feel === "membrane" || item.feel === "silent" || item.feel === "low");
  return choose(quiet.length ? quiet : boards, Math.min(max, 50), 30, () => 1);
}

function pickMouse(catalog: Catalog, max: number) {
  const mice = catalog.keys.filter((item) => !item.open && item.shelf === "mouse" && item.price >= 15 && item.name.length > 14 && !/\(\s*\)/.test(item.name));
  const branded = mice.filter((item) => /logitech|lenovo|\bhp\b|asus|razer|corsair|steelseries/i.test(item.name));
  return choose(branded.length ? branded : mice, Math.min(max, 40), 25, () => 1);
}

function addExtras(catalog: Catalog, lines: GuideLine[], budget: number, games: boolean, wantMonitor: boolean) {
  let left = budget - lines.reduce((sum, line) => sum + line.price, 0);
  const added: string[] = [];
  if (wantMonitor && left >= 100) {
    const screen = pickMonitor(catalog, left, games);
    if (screen && screen.price <= left) {
      lines.push(lineOf(screen, "monitor"));
      left -= screen.price;
      added.push("screen");
    }
  }
  if (left >= 20) {
    const board = pickBoard(catalog, left, games);
    if (board && board.price <= left) {
      lines.push(lineOf(board, "key"));
      left -= board.price;
      added.push("keyboard");
    }
  }
  if (left >= 15) {
    const mouse = pickMouse(catalog, left);
    if (mouse && mouse.price <= left) {
      lines.push(lineOf(mouse, "mouse"));
      added.push("mouse");
    }
  }
  return added;
}

function overText(total: number, budget: number) {
  if (total <= budget + 0.5) return null;
  return `This is ${money(total)}. They said ${money(budget)}. Nothing cheaper does this job.`;
}

function laptopAnswer(catalog: Catalog, budget: number, desk: boolean, pickCap: number, target: number, allow: (item: GuideLap) => boolean, why: (item: GuideLap) => string, wantMonitor: boolean, prefs?: { size?: string; touch?: string }): GuideResult {
  const cap = Math.min(budget, pickCap);
  const pick = bestLap(catalog, cap, Math.min(budget, target), allow, prefs)
    ?? cheapest(liveLaps(catalog.laptops).filter(allow).filter((item) => memGb(item) >= 16))
    ?? cheapest(liveLaps(catalog.laptops).filter(allow));
  if (!pick) return { why: "Nothing in the list fits.", over: null, lines: [] };
  const lines = [lineOf(pick, "lap", { specs: pick.specs, gpu: pick.gpu })];
  const extras = desk ? addExtras(catalog, lines, budget, false, wantMonitor) : [];
  const total = lines.reduce((sum, line) => sum + line.price, 0);
  const screen = desk && !extras.includes("screen") ? " The laptop is the screen." : "";
  const tail = extras.length ? ` With the ${extras.join(" and ")}.` : screen;
  return { why: `${why(pick)}${tail} ${money(pick.price)}.`, over: overText(total, budget), lines };
}

function computerAnswer(catalog: Catalog, budget: number, desk: boolean, cap: number, target: number, onlyNvidia: boolean, why: (item: GuideItem, skipped: boolean) => string, floor: GuideItem | null, minClass = 1, wantRam = false): GuideResult {
  const bare = bestTower(catalog, budget, Math.min(budget, target), cap, minClass, onlyNvidia, wantRam);
  const held = desk ? bestTower(catalog, Math.max(0, budget - 230), Math.min(budget - 230, target), cap, minClass, onlyNvidia, wantRam) : bare;
  const drop = bare && held ? gpuClass(bare.name) - gpuClass(held.name) : 0;
  const keepCard = Boolean(desk && bare && drop >= 2);
  const pick = keepCard ? bare : held ?? bare ?? floor;
  if (!pick) return { why: "Nothing in the list plays this.", over: null, lines: [] };
  const lines = [lineOf(pick, "pc")];
  const room = budget - pick.price;
  const extras = desk && !keepCard ? addExtras(catalog, lines, budget, true, true) : room >= 100 && desk ? addExtras(catalog, lines, budget, true, false) : [];
  const total = lines.reduce((sum, line) => sum + line.price, 0);
  const skipped = Boolean(desk && !lines.some((line) => line.kind === "monitor"));
  const extraNote = extras.length && !skipped ? ` The desk adds a ${extras.join(", ")}.` : skipped && desk ? " The screen is the next thing. A weaker card just to add a screen today is the wrong sale." : "";
  return { why: `${why(pick, skipped)}${extraNote}`, over: overText(total, budget), lines };
}

function wheelOf(catalog: Catalog, max = Infinity) {
  return cheapest(
    catalog.gear.filter((item) => !item.open && item.game === "racing" && item.slot === "wheel" && item.also?.includes("pedals") && /pc/i.test(item.name)),
    max,
  );
}

function standOf(catalog: Catalog, max: number) {
  const stands = catalog.gear.filter((item) => !item.open && item.slot === "seat" && /stand/i.test(item.name));
  if (max >= 350) {
    const better = stands.find((item) => /wheel stand 2/i.test(item.name) && item.price <= max);
    if (better) return better;
  }
  return cheapest(stands, max);
}

function simAnswer(catalog: Catalog, budget: number, desk: boolean, game: "racing" | "farming" | "flight"): GuideResult {
  const lines: GuideLine[] = [];
  const wheel = wheelOf(catalog);
  const farm = cheapest(catalog.gear.filter((item) => !item.open && item.game === "farm" && item.slot === "farm"));
  const flight = cheapest(catalog.gear.filter((item) => !item.open && item.game === "flight" && item.slot === "controls" && /hotas/i.test(item.name) && /pc/i.test(item.name)))
    ?? cheapest(catalog.gear.filter((item) => !item.open && item.game === "flight" && item.slot === "controls" && /pc/i.test(item.name)));
  const gear = game === "racing" ? wheel : game === "farming" ? farm : flight;
  const gearCost = gear?.price ?? 0;
  const pc = bestTower(catalog, Math.max(0, budget - gearCost), budget - gearCost, 9, 1, false)
    ?? towersFor(catalog, (item) => gpuClass(item.name) >= 1).sort((a, b) => a.price - b.price)[0];
  if (pc) lines.push(lineOf(pc, "pc"));
  if (gear) lines.push(lineOf(gear, "gear"));
  if (desk) addExtras(catalog, lines, budget, true, true);
  const spent = lines.reduce((sum, line) => sum + line.price, 0);
  if (game === "farming" && wheel && spent + wheel.price <= budget + 0.5) lines.push(lineOf(wheel, "gear"));
  if (game === "racing") {
    const now = lines.reduce((sum, line) => sum + line.price, 0);
    const stand = standOf(catalog, budget - now);
    if (stand && now + stand.price <= budget + 0.5) lines.push(lineOf(stand, "gear"));
  }
  const total = lines.reduce((sum, line) => sum + line.price, 0);
  const card = pc ? cardLine(pc) : "a computer";
  const gearName = game === "racing" ? "a wheel and pedals" : game === "farming" ? "a farm stick" : "a stick and throttle";
  const stand = lines.some((line) => /stand/i.test(line.name));
  const wheeled = lines.filter((line) => line.kind === "gear").length > 1;
  const screen = desk && !lines.some((line) => line.kind === "monitor") ? " The screen did not fit. It is the next thing." : "";
  const why = game === "racing"
    ? `Racing. ${card}, plus ${gearName}.${stand ? " A stand is on the list." : " A stand is the next thing if it did not fit."}${screen}`
    : game === "farming"
      ? `Farming. ${card}, plus ${gearName}.${wheeled ? " A wheel is on the list too." : " A wheel is the next thing."}${screen}`
      : `Flight. ${card}, plus ${gearName}.${screen}`;
  return { why, over: overText(total, budget), lines };
}

type PlayRule = {
  cap: number;
  min: number;
  /** Spend toward this, or the whole budget when null. */
  target: number | null;
  nvidia?: boolean;
  ram?: boolean;
  /** Under this budget, sell a normal laptop instead of a tower. */
  laptopUnder?: number;
  title: string;
  laptop: string;
  tower: (card: string, price: string) => string;
};

const PLAY: Record<Exclude<GuideGame, "racing" | "farming" | "flight">, PlayRule> = {
  valorant: { cap: 4, min: 1, target: 1400, laptopUnder: 999, title: "Valorant", laptop: "Valorant. A normal Windows laptop does this. A gaming card is not the sale.", tower: (c, p) => `Valorant. ${c} is enough. A bigger card does not raise the frame rate here. ${p}.` },
  league: { cap: 3, min: 1, target: 1200, laptopUnder: 999, title: "League", laptop: "League. A normal Windows laptop does this. A gaming card is not the sale.", tower: (c, p) => `League. ${c} is enough. Do not sell a bigger card for this. ${p}.` },
  roblox: { cap: 3, min: 1, target: 1200, laptopUnder: 1099, title: "Roblox", laptop: "Roblox. A normal Windows laptop does this. A gaming tower is not the sale.", tower: (c, p) => `Roblox. ${c} is enough. A bigger card does not change this. ${p}.` },
  sims: { cap: 3, min: 1, target: 1300, laptopUnder: 1099, title: "The Sims", laptop: "The Sims. A normal Windows laptop does this. A gaming card is not the sale.", tower: (c, p) => `The Sims. ${c} is enough. ${p}.` },
  minecraft: { cap: 4, min: 1, target: 1700, laptopUnder: 1199, title: "Minecraft", laptop: "Minecraft. A normal Windows laptop does this. A gaming card is not the sale.", tower: (c, p) => `Minecraft. ${c} is enough. A bigger card does not change this game. ${p}.` },
  shaders: { cap: 7, min: 3, target: 2400, title: "Modded Minecraft", laptop: "Modded Minecraft. Shaders want a real card.", tower: (c, p) => `Modded Minecraft. Shaders want a real card. ${c}. ${p}.` },
  fortnite: { cap: 6, min: 1, target: null, title: "Fortnite", laptop: "Fortnite.", tower: (c, p) => `Fortnite. A desktop with ${c}. ${p}.` },
  cs2: { cap: 5, min: 2, target: 1800, title: "Counter-Strike", laptop: "Counter-Strike.", tower: (c, p) => `Counter-Strike. High frames at 1080p. ${c} is the right card. ${p}.` },
  shooters: { cap: 9, min: 1, target: null, title: "Shooters", laptop: "Shooters.", tower: (c, p) => `Shooters. A desktop with ${c}. ${p}.` },
  gta: { cap: 6, min: 2, target: 2200, title: "GTA", laptop: "GTA.", tower: (c, p) => `GTA. A desktop with ${c}. ${p}.` },
  elden: { cap: 6, min: 2, target: 2200, title: "Elden Ring", laptop: "Elden Ring.", tower: (c, p) => `Elden Ring. A desktop with ${c}. ${p}.` },
  baldur: { cap: 5, min: 2, target: 2000, ram: true, title: "Baldur's Gate", laptop: "Baldur's Gate.", tower: (c, p) => `Baldur's Gate. ${c} is enough. Memory matters more than a bigger card. ${p}.` },
  cod: { cap: 9, min: 4, target: null, nvidia: true, ram: true, title: "Call of Duty", laptop: "Call of Duty.", tower: (c, p) => `Call of Duty. Heavy. NVIDIA, and 32GB if it fits. ${c}. ${p}.` },
  cyberpunk: { cap: 9, min: 4, target: null, title: "Cyberpunk", laptop: "Cyberpunk.", tower: (c, p) => `Cyberpunk. 1440p. ${c}. ${p}.` },
  vr: { cap: 9, min: 5, target: null, nvidia: true, title: "VR", laptop: "VR.", tower: (c, p) => `VR. A headset needs a strong card. ${c}. ${p}.` },
  any: { cap: 9, min: 1, target: null, title: "Games", laptop: "Games.", tower: (c, p) => `Games. A desktop with ${c}. ${p}.` },
};

function playAnswer(catalog: Catalog, budget: number, desk: boolean, game: Exclude<GuideGame, "racing" | "farming" | "flight">): GuideResult {
  const rule = PLAY[game];
  const light = rule.laptopUnder != null && budget < rule.laptopUnder;
  if (light) {
    return laptopAnswer(catalog, budget, desk, budget, budget, (item) => item.kind === "home" || item.kind === "work", () => rule.laptop, false);
  }
  const target = rule.target ?? budget;
  const floorTower = towersFor(catalog, (item) => gpuClass(item.name) >= rule.min && gpuClass(item.name) <= rule.cap && (!rule.nvidia || nvidia(item.name))).sort((a, b) => a.price - b.price)[0];
  const floorLap = liveLaps(catalog.laptops).filter((item) => item.kind === "game" && gpuClass(item.name) >= 1 && gpuClass(item.name) <= rule.cap).sort((a, b) => a.price - b.price)[0];
  const holdLaptop = rule.laptopUnder != null;
  const floor = holdLaptop ? floorTower ?? null : floorTower && floorLap ? (floorLap.price < floorTower.price ? null : floorTower) : floorTower ?? null;
  const bare = bestTower(catalog, budget, Math.min(budget, target), rule.cap, rule.min, Boolean(rule.nvidia), Boolean(rule.ram));
  if (!bare && !holdLaptop) {
    const laps = liveLaps(catalog.laptops).filter((item) => item.kind === "game" && gpuClass(item.name) >= rule.min && gpuClass(item.name) <= rule.cap && (!rule.nvidia || nvidia(item.name)));
    const lap = choose(laps, budget, budget, (item) => gpuClass(item.name) * 10 + (memGb(item) >= 32 ? 1 : 0)) ?? laps.sort((a, b) => a.price - b.price)[0];
    if (!lap) return { why: `Nothing in the list does ${rule.title}.`, over: null, lines: [] };
    const lines = [lineOf(lap, "lap", { specs: lap.specs, gpu: lap.gpu })];
    if (desk) addExtras(catalog, lines, budget, true, false);
    const total = lines.reduce((sum, line) => sum + line.price, 0);
    const card = gpuLabel(lap.name) ?? "a gaming chip";
    return {
      why: `${rule.title}. No desktop fits ${money(budget)}. This laptop has a ${card}. ${money(lap.price)}.`,
      over: overText(total, budget),
      lines,
    };
  }
  return computerAnswer(
    catalog,
    budget,
    desk,
    rule.cap,
    target,
    Boolean(rule.nvidia),
    (item) => rule.tower(cardLine(item), money(item.price)),
    floor,
    rule.min,
    Boolean(rule.ram),
  );
}

function softAnswer(catalog: Catalog, budget: number, desk: boolean, soft: GuideSoft): GuideResult {
  if (soft === "office" || soft === "any") {
    const office = soft === "office";
    return laptopAnswer(
      catalog,
      budget,
      desk,
      office ? 1400 : 1600,
      office ? 1100 : 1300,
      (item) => item.kind === "home" || item.kind === "work",
      (item) => office
        ? `Office. Word, Excel, and Outlook. Windows, ${memGb(item) >= 16 ? "16GB or more" : "the memory it has"}. Not a gaming laptop and not a Chromebook.`
        : `Software. A normal Windows laptop for mail, a browser, and the usual apps. Not a gaming laptop.`,
      true,
    );
  }
  if (soft === "music") {
    return laptopAnswer(catalog, budget, desk, 1400, 1100, (item) => item.kind === "home" || item.kind === "work", () => `Music. A quiet Windows laptop. The interface is USB. A graphics card does not help.`, false);
  }
  if (soft === "code") {
    return laptopAnswer(catalog, budget, desk, 2000, 1600, (item) => (item.kind === "home" || item.kind === "work") && memGb(item) >= 16, (item) => `Code. Windows, ${memGb(item) >= 32 ? "32GB" : "16GB or more"}. A gaming card is not the sale.`, true);
  }
  if (soft === "photo" && budget < 1700) {
    return laptopAnswer(catalog, budget, desk, budget, budget, (item) => (item.kind === "home" || item.kind === "work") && memGb(item) >= 16, (item) => `Photoshop. A Windows laptop with ${memGb(item) >= 32 ? "32GB" : "16GB or more"}. A tower is the next step if the files get heavy.`, true);
  }
  const tower: Record<"photo" | "video" | "resolve" | "effects" | "blender" | "cad" | "stream", { cap: number; min: number; target: number; ram: boolean; line: (card: string, price: string) => string }> = {
    photo: { cap: 5, min: 2, target: 2000, ram: true, line: (c, p) => `Photoshop. A real card and 32GB if it fits. Not a halo card. ${c}. ${p}.` },
    video: { cap: 7, min: 4, target: 2800, ram: true, line: (c, p) => `Premiere. NVIDIA for the timeline, and 32GB if it fits. ${c}. ${p}.` },
    resolve: { cap: 8, min: 5, target: budget, ram: false, line: (c, p) => `DaVinci. Color and video want a strong NVIDIA card. ${c}. ${p}.` },
    effects: { cap: 6, min: 3, target: 2400, ram: true, line: (c, p) => `After Effects. Memory first, then the card. 32GB if it fits. ${c}. ${p}.` },
    blender: { cap: 9, min: 5, target: budget, ram: false, line: (c, p) => `Blender. The card does the render. NVIDIA. ${c}. ${p}.` },
    cad: { cap: 6, min: 3, target: 2400, ram: true, line: (c, p) => `AutoCAD. A solid NVIDIA card, not the halo card. ${c}. ${p}.` },
    stream: { cap: 6, min: 4, target: 2000, ram: false, line: (c, p) => `OBS. NVIDIA for the encoder. ${c}. ${p}.` },
  };
  const rule = tower[soft];
  const floor = towersFor(catalog, (item) => nvidia(item.name) && gpuClass(item.name) >= rule.min && gpuClass(item.name) <= rule.cap).sort((a, b) => a.price - b.price)[0] ?? null;
  return computerAnswer(catalog, budget, desk, rule.cap, rule.target, true, (item) => rule.line(cardLine(item), money(item.price)), floor, rule.min, rule.ram);
}

export function guide(job: GuideJob, game: GuideGame | null, budget: number, desk: boolean, catalog: Catalog, soft: GuideSoft | null = null, prefs?: { size?: string; touch?: string; form?: string }): GuideResult {
  if (game === "racing" || game === "farming" || game === "flight") return simAnswer(catalog, budget, desk, game);
  if (job === "soft") return softAnswer(catalog, budget, desk, soft ?? "any");
  if (job === "games") return playAnswer(catalog, budget, desk, game ?? "any");

  if (job === "school") {
    return laptopAnswer(catalog, budget, desk, 1600, 1200, (item) => item.kind === "home" || item.kind === "work", (item) => `School. A normal Windows laptop with ${memGb(item) >= 16 ? "16GB or more" : "the memory it has"}. Not a gaming laptop and not a Chromebook.`, true, prefs);
  }
  if (job === "work") {
    return laptopAnswer(catalog, budget, desk, 1800, 1600, (item) => item.kind === "home" || item.kind === "work", (item) => `Work. Windows, ${memGb(item) >= 16 ? "16GB or more" : "the memory on the sticker"}, for mail, sheets, and calls.`, true, prefs);
  }
  if (job === "grandma") {
    return laptopAnswer(catalog, budget, desk, 1100, 950, (item) => item.kind === "home" && !/SNAPDRAGON/i.test(item.name), (item) => `Grandma. Email, photos, and a video call. Windows, ${memGb(item) >= 16 ? "16GB" : "light memory"}, a screen she can read. Not a Chromebook.`, false, prefs);
  }
  if (job === "zoom") {
    return laptopAnswer(catalog, budget, desk, 1600, 1200, (item) => (item.kind === "home" || item.kind === "work") && !/17\.3|\b17\b|SNAPDRAGON/i.test(item.name), () => `Zoom. A Windows laptop for the meeting, with enough memory to leave the camera on. Not a Chromebook.`, false, prefs);
  }
  if (job === "think") {
    const floor = towersFor(catalog, (item) => nvidia(item.name) && gpuClass(item.name) >= 4).sort((a, b) => a.price - b.price)[0] ?? null;
    return computerAnswer(catalog, budget, desk, 9, budget, true, (item) => {
      const card = gpuLabel(item.name) ?? "an NVIDIA card";
      return `A model at home. It needs NVIDIA. This is a ${card}. ${money(item.price)}.`;
    }, floor);
  }

  return { why: "Nothing in the list fits.", over: null, lines: [] };
}
