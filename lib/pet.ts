/**
 * Epoch, the shared pocket pet. Pure logic, shared by the API and the page,
 * so the browser can keep the bars ticking between server checks.
 */

export type PetState = {
  lastFed: number; // ms
  lastPet: number; // ms
  feeds: number;
  pets: number;
  born: number; // ms
  visitors: number;
};

export const HUNGRY_AFTER_H = 12; // hunger goes 0 -> 100 over a day
export const LONELY_AFTER_H = 8;

export type Mood = "asleep" | "starving" | "hungry" | "lonely" | "happy" | "ecstatic";

export function derive(s: PetState, now = Date.now()) {
  const hours = (ms: number) => (now - ms) / 3_600_000;
  const hunger = Math.max(0, Math.min(100, Math.round((hours(s.lastFed) / (HUNGRY_AFTER_H * 2)) * 100)));
  const happiness = Math.max(0, Math.min(100, Math.round(100 - (hours(s.lastPet) / (LONELY_AFTER_H * 1.5)) * 100)));
  const istHour = new Date(now + 5.5 * 3_600_000).getUTCHours();
  const justTouched = now - Math.max(s.lastFed, s.lastPet) < 90_000;

  let mood: Mood;
  if (istHour >= 1 && istHour < 6 && !justTouched) mood = "asleep";
  else if (hunger >= 80) mood = "starving";
  else if (hunger >= 50) mood = "hungry";
  else if (happiness <= 30) mood = "lonely";
  else if (happiness >= 85 && hunger <= 20) mood = "ecstatic";
  else mood = "happy";

  const stage = s.feeds < 25 ? "baby" : s.feeds < 150 ? "kid" : "grown";
  const ageDays = Math.max(0, Math.floor((now - s.born) / 86_400_000));
  return { hunger, happiness, mood, stage, ageDays } as const;
}

export const MOOD_LINE: Record<Mood, string> = {
  asleep: "Epoch is asleep (it's the middle of the night in India). Shh.",
  starving: "Epoch is STARVING. It hasn't seen a batch of data in ages.",
  hungry: "Epoch is getting hungry. A little data would help.",
  lonely: "Epoch is fed but lonely. It could use a pat.",
  happy: "Epoch is doing fine. Training is going well.",
  ecstatic: "Epoch is thriving. Loss is low, vibes are high.",
};

export const FEED_COOLDOWN_S = 10 * 60; // one feed per visitor every 10 minutes

export function freshPet(now = Date.now()): PetState {
  return { lastFed: now, lastPet: now, feeds: 0, pets: 0, born: now, visitors: 0 };
}
