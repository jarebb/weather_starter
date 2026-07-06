export interface Theme {
  name: string;
  label: string;
}

export const THEMES: Theme[] = [
  { name: 'apple', label: 'Apple' },
  { name: 'midnight-obsidian', label: 'Midnight Obsidian' },
  { name: 'solar-flare', label: 'Solar Flare' },
  { name: 'forest-canopy', label: 'Forest Canopy' },
  { name: 'desert-sand', label: 'Desert Sand' },
];

export const DEFAULT_THEME = 'apple';
