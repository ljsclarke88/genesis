export interface ElementLore {
  id: string;
  title: string;
  domain: string;
  symbolism: string[];
  myth: string;
  mechanicHook: string;
}

export const ELEMENTS: ElementLore[] = [
  {
    id: 'wind',
    title: 'Aëlith, the Breath of the Wanderer',
    domain: 'wind',
    symbolism: ['change', 'impermanence', 'messages between realms', 'restlessness'],
    myth: 'First to wake, Aëlith never learned to stay; she carries the memory of every place she leaves.',
    mechanicHook: 'When wind rises, fauna grow restless and migrate; seeds scatter farther; fire leans with her.',
  },
  {
    id: 'water',
    title: 'Maren, the Weeping Mother',
    domain: 'water',
    symbolism: ['memory', 'grief', 'origin of life', 'the subconscious'],
    myth: 'Maren wept the first sea, and from her sorrow all things learned to grow.',
    mechanicHook: 'Lakes that persist become sacred — flora clusters densest there and the rarest creatures are born at their shores.',
  },
  {
    id: 'rain',
    title: 'The Thousand Messengers',
    domain: 'rain',
    symbolism: ['renewal', 'judgement', 'cleansing', 'descent'],
    myth: 'They fall to deliver Aëlith’s memories back to Maren, and the land remembers by changing shape.',
    mechanicHook: 'Storms quicken erosion and bloom; lightning may set a fire that clears the old to make way for the new.',
  },
  {
    id: 'erosion',
    title: 'Khora, the Patient Sculptor',
    domain: 'erosion',
    symbolism: ['time', 'inevitability', 'revelation', 'sacrifice'],
    myth: 'Khora carves slowly, believing every valley is a face the mountain hid.',
    mechanicHook: 'Over long time, ridgelines soften and rivers deepen — the silhouette the camera sees today will not be the one tomorrow.',
  },
  {
    id: 'flora',
    title: 'Vesh, the Green Patience',
    domain: 'flora',
    symbolism: ['hope', 'succession', 'rootedness', 'quiet defiance'],
    myth: 'Vesh was last to wake and first to forgive; she grows over every wound the others leave.',
    mechanicHook: 'Flora colonises moist mid-elevations, stabilises soil against erosion, and feeds the fauna that spread her seed.',
  },
  {
    id: 'fauna',
    title: 'The Wandering Kin',
    domain: 'fauna',
    symbolism: ['desire', 'lineage', 'curiosity', 'the moving soul'],
    myth: 'The Kin alone can choose where to stand, and so the other powers court them endlessly.',
    mechanicHook: 'Fauna migrate toward water and dense flora, graze it down, and over generations diverge into new lineages.',
  },
];

export function loreFor(id: string): ElementLore | undefined {
  return ELEMENTS.find((e) => e.id === id);
}

const PREFIX = ['Aer', 'Vael', 'Mor', 'Thal', 'Esh', 'Kor', 'Lyr', 'Umbr', 'Sael', 'Draen', 'Yrr', 'Ovan'];
const MIDDLE = ['a', 'e', 'i', 'o', 'ae', 'ei', 'ou', 'yr', 'al', 'en'];
const SUFFIX = ['dûn', 'reth', 'mire', 'fell', 'wyn', 'thys', 'gard', 'lume', 'vash', 'orn', 'spire', 'hollow'];

const EPITHET: Record<string, string[]> = {
  peak: ['the Sky-Tooth', 'the Watcher', 'the Unbowed', 'who holds the dawn'],
  lake: ['the Still Eye', 'the Mirror of Maren', 'where grief pools', 'the Quiet Mother'],
  forest: ['the Green Patience', 'the Whispering Hold', 'where Vesh sleeps', 'the Many-Voiced'],
  river: ['the Long Memory', 'Khora’s Knife', 'the Wandering Vein', 'that will not rest'],
  lineage: ['the New-Come', 'the Ash-Born', 'children of the changing wind', 'the Untamed'],
  burn: ['the Scoured', 'where the Messengers struck', 'the Black Field', 'the Cleansed'],
};

export function mythicName(
  kind: keyof typeof EPITHET,
  rng: () => number = Math.random
): string {
  const pick = <T,>(a: T[]) => a[Math.floor(rng() * a.length)];
  const useMiddle = rng() > 0.4;
  const base = pick(PREFIX) + (useMiddle ? pick(MIDDLE) : '') + pick(SUFFIX);
  const epithets = EPITHET[kind] ?? [''];
  return `${base}, ${pick(epithets)}`;
}
