import { QUAY_ANGLES, YARD_ANGLES, type Angle } from './angles';

export type MapId = 'yard' | 'quay';

export interface GameMap {
  id: MapId;
  name: string;
  angles: Angle[];
}

export const MAPS: Record<MapId, GameMap> = {
  yard: { id: 'yard', name: 'Halcyon Yard', angles: YARD_ANGLES },
  quay: { id: 'quay', name: 'Night Quay', angles: QUAY_ANGLES },
};

export function selectMap(seed: number, pin: MapId | null = null): GameMap {
  return MAPS[pin ?? ((seed & 1) === 0 ? 'yard' : 'quay')];
}