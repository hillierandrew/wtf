/** Store 2222 laptop questionnaire. One safe laptop, even if a few answers get loosened. */

export type LapJob = "school" | "work" | "games" | "poker" | "edit" | "web" | "any";
export type LapSize = "small" | "normal" | "big" | "any";
export type LapCarry = "bag" | "desk" | "any";
export type LapAge = "new" | "deal" | "older" | "any";
export type LapYears = "3" | "4" | "life" | "any";
export type LapTouch = "yes" | "no" | "any";

export type LapAnswers = {
  job: LapJob;
  size: LapSize;
  carry: LapCarry;
  age: LapAge;
  years: LapYears;
  touch: LapTouch;
  budget: number;
};

export type ShelfLap = {
  id: string;
  name: string;
  price: number;
  brand?: string;
  kind: string;
  gpu: number;
  specs: string;
  open?: boolean;
  renewed?: boolean;
  itemCode?: string | null;
};

export type LapUpgrade = {
  memory: "yes" | "no" | "maybe";
  drive: "yes" | "no";
  say: string;
};

export type LapPick = {
  item: ShelfLap;
  why: string;
  years: string;
  weight: string;
  size: string;
  upgrade: LapUpgrade;
  loosened: string | null;
  over: string | null;
};

const JUNK = /chromebook|tablet/i;

function inches(name: string) {
  const match = name.match(/(\d{2}(?:\.\d)?)\s*"/);
  return match ? Number(match[1]) : 15.6;
}

function memGb(item: ShelfLap) {
  const match = item.specs.match(/(\d+)\s*GB\s*memory/i) ?? item.name.match(/(\d+)\s*GB/i);
  return match ? Number(match[1]) : 0;
}

function fresh(name: string) {
  const n = name.toUpperCase();
  if (/ULTRA|RYZEN AI|9955|8945|275HX|285H|260H|255H|HX3D/.test(n)) return 6;
  if (/RYZEN 7 8|RYZEN 9 8|CORE ULTRA|I[79]-14/.test(n)) return 5;
  if (/RYZEN [57] 7|I[79]-13|CORE 7|CORE 5/.test(n)) return 4;
  if (/I[357]-1[012]|RYZEN [357] [56]/.test(n)) return 3;
  if (/CELERON|PENTIUM|N100|N200|N150|ATHLON/.test(n)) return 1;
  return 3;
}

function isTouch(item: ShelfLap) {
  return /touch|flip|yoga|2-in-1|convertible|\bduo\b/i.test(item.name);
}

function sealed(item: ShelfLap) {
  return /SNAPDRAGON|CHROMEBOOK|SURFACE|TABLET|YOGA|MACBOOK/i.test(`${item.name} ${item.kind}`);
}

export function laptopUpgrade(item: ShelfLap): LapUpgrade {
  if (item.kind === "chrome" || item.kind === "tablet" || sealed(item)) {
    return {
      memory: "no",
      drive: "no",
      say: "Almost nothing opens later. The memory and the drive stay as they are. This one already has enough for the years you picked.",
    };
  }
  if (item.kind === "game") {
    return {
      memory: "yes",
      drive: "yes",
      say: "You can change the memory and the drive later. The screen, battery, and keyboard stay.",
    };
  }
  return {
    memory: "maybe",
    drive: "yes",
    say: "The drive can be changed. The memory is often stuck. Buy the memory you need today.",
  };
}

function weightLine(item: ShelfLap) {
  const inch = inches(item.name);
  if (item.kind === "game" && inch >= 16) return "Heavy. Leave it on a desk.";
  if (inch >= 17) return "Very heavy. It stays on a desk.";
  if (inch <= 14) return "Light. It fits in a bag.";
  return "A normal weight.";
}

function sizeLine(item: ShelfLap) {
  const inch = inches(item.name);
  if (!item.name.includes('"')) return "A normal screen.";
  if (inch <= 14) return `${inch} inch. Small.`;
  if (inch < 16) return `${inch} inch. The usual size.`;
  return `${inch} inch. A big screen.`;
}

function yearsLine(years: LapYears, item: ShelfLap) {
  const mem = memGb(item);
  if (years === "3") return mem >= 16 ? "Fine for about 3 years." : "About 3 years. It has a small amount of memory.";
  if (years === "life") return "Nothing lasts forever. This is the one to keep as long as it still turns on.";
  return mem >= 16 ? "Plan on about 4 years." : "About 4 years is a stretch. The memory is the part that gets tight.";
}

function usable(item: ShelfLap) {
  return item.price > 0 && item.kind !== "tablet" && item.kind !== "chrome" && !JUNK.test(item.name);
}

function score(item: ShelfLap, answers: LapAnswers) {
  let points = 0;
  const inch = inches(item.name);
  const mem = memGb(item);
  const gen = fresh(item.name);
  const heavy = answers.job === "games" || answers.job === "edit";

  if (heavy) {
    if (item.kind === "game") points += 24;
    points += Math.min(30, item.gpu / 4);
    if (answers.job === "edit" && mem >= 32) points += 14;
    else if (answers.job === "edit" && mem >= 16) points += 6;
    else if (answers.job === "edit") points -= 8;
  } else {
    if (item.kind === "game") points -= answers.job === "poker" || answers.job === "web" ? 16 : 6;
    if (item.kind === "work" || item.kind === "home") points += 10;
    if (mem >= 16) points += 8;
    if (mem < 8) points -= 18;
  }
  if ((answers.years === "4" || answers.years === "life" || answers.years === "any") && mem >= 16) points += 6;
  if (answers.years === "life" && mem >= 32) points += 8;
  if ((answers.years === "4" || answers.years === "life") && mem < 16 && !heavy) points -= 10;

  if (answers.size === "small") points += inch <= 14.1 ? 16 : inch >= 16 ? -14 : 0;
  if (answers.size === "normal") points += inch >= 15 && inch < 16 ? 14 : inch >= 17 ? -8 : 0;
  if (answers.size === "big") points += inch >= 16 ? 14 : inch <= 14 ? -8 : 0;
  if (answers.size === "any") {
    if (inch >= 14 && inch < 16.2) points += 8;
    if (inch >= 17) points -= 12;
  }

  if (answers.carry === "bag") {
    if (inch <= 14.1 && item.kind !== "game") points += 14;
    if (item.kind === "game") points -= 12;
    if (inch >= 17) points -= 16;
  }
  if (answers.carry === "any" && !heavy) {
    if (inch <= 15.6 && item.kind !== "game") points += 6;
    if (inch >= 17 || item.kind === "game") points -= 8;
  }

  const touch = isTouch(item);
  if (answers.touch === "yes") points += touch ? 18 : -10;
  if (answers.touch === "no" && touch) points -= 14;

  if (answers.age === "new" && (item.renewed || item.open)) points -= 40;
  if (answers.age === "deal" && (item.renewed || item.open)) points += 18;
  if (answers.age === "older") {
    if (item.renewed || item.open) points += 8;
    if (gen >= 3 && gen <= 4) points += 8;
    if (gen >= 6) points -= 6;
    if (gen <= 1) points -= 16;
    const room = Math.max(400, answers.budget);
    points += Math.round((1 - Math.min(item.price, room) / room) * 12);
  } else points += gen;

  if (/CELERON|PENTIUM|ATHLON|N100|N150|N200|N305/.test(item.name.toUpperCase())) points -= heavy ? 40 : 24;
  return points;
}

function jobLine(job: LapJob) {
  if (job === "school") return "High school. Class, notes, and a browser.";
  if (job === "work") return "Work. Mail, sheets, and calls.";
  if (job === "games") return "Games. A laptop that can play.";
  if (job === "poker") return "Poker and casino in a browser. Not a gaming brick.";
  if (job === "edit") return "3D and big files. Memory, and a real graphics chip.";
  if (job === "web") return "The internet. Video and mail.";
  return "A normal laptop. Nothing fancy.";
}

function money(n: number) {
  return new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD", maximumFractionDigits: 0 }).format(n);
}

function best(pool: ShelfLap[], answers: LapAnswers, max: number) {
  const under = pool.filter((item) => item.price <= max + 0.001);
  if (!under.length) return null;
  under.sort((a, b) => score(b, answers) - score(a, answers) || a.price - b.price);
  return under[0] ?? null;
}

export function pickLaptop(answers: LapAnswers, laptops: ShelfLap[]): LapPick | null {
  const years = answers.years === "any" ? "4" : answers.years;
  const age = answers.age === "any" ? "new" : answers.age;
  const asked = { ...answers, years, age };
  const all = laptops.filter(usable);
  if (!all.length) return null;
  const notes: string[] = [];
  let pool = all.slice();

  if (asked.age === "new") pool = pool.filter((item) => !item.renewed && !item.open);
  else if (asked.age === "deal") {
    const deals = pool.filter((item) => item.renewed || item.open);
    if (deals.length) pool = deals;
    else notes.push("No refurbished one fit, so this is a new one.");
  }

  let pick = best(pool, asked, asked.budget);
  if (!pick && pool.length !== all.length) {
    notes.push("The age rule was too tight.");
    pick = best(all, asked, asked.budget);
  }
  if (!pick) {
    const cheap = all.slice().sort((a, b) => a.price - b.price)[0];
    if (!cheap) return null;
    pick = cheap;
    notes.push("Nothing was inside the budget. This is the cheapest one that still works.");
  }

  const inch = inches(pick.name);
  if (asked.carry === "bag" && (pick.kind === "game" || inch >= 16.5)) {
    notes.push("You wanted it light. A laptop for this job is heavier. This is as close as the shelf gets.");
  }
  if (asked.size === "small" && inch > 14.2) notes.push("No small one fit, so this screen is bigger.");
  if (asked.size === "big" && inch < 15.5) notes.push("No big one fit the money, so this screen is smaller.");
  if ((asked.job === "games" || asked.job === "edit") && pick.kind !== "game") {
    notes.push("This money cannot buy a real graphics laptop. This is the closest one that still works.");
  }
  if (asked.touch === "yes" && !isTouch(pick)) notes.push("No touch screen fit the other answers, so this one is not a touch screen.");
  if (asked.touch === "no" && isTouch(pick)) notes.push("This one has a touch screen. It was still the closest fit.");

  const upgrade = laptopUpgrade(pick);
  const over = pick.price > asked.budget + 0.5 ? `This is ${money(pick.price)}. You said ${money(asked.budget)}.` : null;
  return {
    item: pick,
    why: jobLine(asked.job),
    years: yearsLine(asked.years, pick),
    weight: weightLine(pick),
    size: sizeLine(pick),
    upgrade,
    loosened: notes.length ? notes.join(" ") : null,
    over,
  };
}
