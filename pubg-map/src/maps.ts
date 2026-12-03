
import type { GameMap } from './types.ts';

export const MAPS: GameMap[] = [
  { id: 'erangel', name: 'Erangel', sizeMeters: 8000, image: '/maps/erangel.jpg', imageSizePx: 4096 },
  { id: 'miramar', name: 'Miramar', sizeMeters: 8000, image: '/maps/miramar.jpg', imageSizePx: 4096 },
  { id: 'sanhok',  name: 'Sanhok',  sizeMeters: 4000, image: '/maps/sanhok.jpg',  imageSizePx: 4096 },
  { id: 'karakin', name: 'Karakin', sizeMeters: 2000, image: '/maps/karakin.jpg', imageSizePx: 4096 },
];

export function findMap(id: string): GameMap | undefined {
  return MAPS.find(m => m.id === id);
}
