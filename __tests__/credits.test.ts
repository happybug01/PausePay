import {
  CREDITS_PER_BLOCKED_MINUTE,
  STARTING_CREDITS,
  UNLOCK_COST_CREDITS,
  canAfford,
  earn,
  spend,
  unlockCost,
} from "../src/lib/credits";

describe("credits fictifs", () => {
  it("démarre avec le solde initial", () => {
    expect(STARTING_CREDITS).toBeGreaterThan(0);
  });

  it("canAfford accepte un solde suffisant et refuse sinon", () => {
    expect(canAfford(10, 10)).toBe(true);
    expect(canAfford(9, 10)).toBe(false);
    expect(canAfford(0, 1)).toBe(false);
    expect(canAfford(NaN, 1)).toBe(false);
  });

  it("earn ajoute 1 crédit par minute entière de blocage", () => {
    expect(earn(50, 5)).toBe(50 + 5 * CREDITS_PER_BLOCKED_MINUTE);
    expect(earn(50, 2.9)).toBe(50 + 2 * CREDITS_PER_BLOCKED_MINUTE);
    expect(earn(50, 0)).toBe(50);
    expect(earn(50, -3)).toBe(50);
  });

  it("spend déduit quand c'est possible, sinon retourne null", () => {
    expect(spend(50, UNLOCK_COST_CREDITS)).toBe(50 - UNLOCK_COST_CREDITS);
    expect(spend(UNLOCK_COST_CREDITS - 1, UNLOCK_COST_CREDITS)).toBeNull();
  });

  it("unlockCost expose le coût de déblocage", () => {
    expect(unlockCost()).toBe(UNLOCK_COST_CREDITS);
  });
});
