export type SpawnType = 'vehicle' | 'boat' | 'glider' | 'secret-room';
export type SpawnInput = Pick<Spawn, 'type' | 'x' | 'y' | 'note'>;

export interface GameMap {
    id: string;
    name: string;
    sizeMeters: number;
    image: string;
    imageSizePx: number;
}

export interface Spawn {
    id: number;
    mapId: string;
    type: SpawnType;
    x: number;
    y: number;
    note: string;
    createdAt: string;
}

export interface SpawnFile {
    nextId: number;
    spawns: Spawn[];
}

export interface ListQuery {
  type?: SpawnType;
  limit: number;
  offset: number;
}

export interface SpawnStore {
    getData: () => Promise<SpawnFile>;
    setData: (data: SpawnFile) => void;
    dataFile: string;
}