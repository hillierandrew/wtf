/**
 * Door keypad codes. Each code opens one store. 2222 stays the PC-building store; every other code was
 * re-rolled (PRI-15) from a real random source, and the old codes no longer open anything.
 * 1111 is the public bot log, chosen on purpose.
 * 2223 is the 3D-themed version of the codes store.
 */
export type DoorStore = "site" | "phone" | "store" | "glass" | "spread" | "zero" | "fit" | "codes" | "codes3d" | "bots" | "box";

export const DOOR_CODES = {
  /** Main PC floor (builder, prices, guides). */
  SITE: "7665",
  /** Second way into the main PC floor. */
  WEB: "6308",
  /** Phone-style shop. */
  PHONE: "7251",
  /** Storefront. */
  STORE: "8063",
  /** Glass store (plays the intro). */
  SHOW: "1560",
  /** Spreadsheet store. */
  MIND: "4520",
  /** Zero store. */
  ZERO: "1928",
  /** Fit store. */
  FIT: "5429",
  /** Easy PC-building store. Unchanged. */
  CODES: "2222",
  /** 3D-themed PC-building store. */
  CODES3D: "2223",
  /** Public log of what the bots did. No names or addresses. */
  BOTS: "1111",
  /** Shut the Box scoreboard. */
  BOX: "3333",
} as const;

const DOORS: Record<string, DoorStore> = {
  [DOOR_CODES.SITE]: "site",
  [DOOR_CODES.WEB]: "site",
  [DOOR_CODES.PHONE]: "phone",
  [DOOR_CODES.STORE]: "store",
  [DOOR_CODES.SHOW]: "glass",
  [DOOR_CODES.MIND]: "spread",
  [DOOR_CODES.ZERO]: "zero",
  [DOOR_CODES.FIT]: "fit",
  [DOOR_CODES.CODES]: "codes",
  [DOOR_CODES.CODES3D]: "codes3d",
  [DOOR_CODES.BOTS]: "bots",
  [DOOR_CODES.BOX]: "box",
};

/** Which store a typed code opens, or null for a wrong code. */
export function doorFor(code: string): DoorStore | null {
  return Object.prototype.hasOwnProperty.call(DOORS, code) ? DOORS[code] : null;
}
