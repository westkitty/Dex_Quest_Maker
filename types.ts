
export type TileID = number;
export type FacingDirection = 'up' | 'down' | 'left' | 'right';

export enum EditorMode {
  Map = 'map',
  Event = 'event',
}

export enum LayerType {
  Ground = 0,
  Upper = 1,
  Top = 2,
  Collision = 3,
}

// Directional Passability Bits
export const PASS_DOWN = 1;  // 0001
export const PASS_LEFT = 2;  // 0010
export const PASS_RIGHT = 4; // 0100
export const PASS_UP = 8;    // 1000

export interface MapData {
  id: string;
  name: string;
  width: number;
  height: number;
  layers: TileID[][][]; // [layer][y][x]
  collision: number[][]; // [y][x] bitmask
  events: RPGEvent[];
  parentId?: string;
}

export interface RPGEvent {
  id: string;
  name: string;
  x: number;
  y: number;
  trigger: 'Action' | 'Touch' | 'Autorun' | 'Parallel';
  pages: EventPage[];
}

export interface EventPage {
  graphic: number | null;
  commands: EventCommand[];
  conditions: {
    switchId?: number;
    variableId?: number;
    variableValue?: number;
    variableCompare?: '>=' | '<=' | '==' | '!=';
  };
}

export type EventCommand = 
  | { type: 'ShowText'; text: string; actor?: string; portrait?: string; position?: 'top' | 'middle' | 'bottom'; windowType?: 'window' | 'dim' | 'transparent' }
  | { type: 'ShowChoices'; choices: string[]; results: EventCommand[][] }
  | { type: 'SetSwitch'; id: number; value: boolean }
  | { type: 'SetVariable'; id: number; value: number; operator: '=' | '+' | '-' }
  | { type: 'ConditionalBranch'; switchId?: number; variableId?: number; value?: any; compare?: string; onTrue: EventCommand[]; onFalse: EventCommand[] }
  | { type: 'TransferPlayer'; mapId: string; x: number; y: number; direction?: FacingDirection }
  | { type: 'Wait'; frames: number }
  | { type: 'FlashScreen'; color: string; duration: number }
  | { type: 'SetScreenTone'; tone: string; duration: number };

export interface CommonEvent {
  id: string;
  name: string;
  commands: EventCommand[];
  trigger: 'None' | 'Autorun' | 'Parallel';
  switchId?: number;
}

export interface ProjectData {
  version: string;
  name: string;
  maps: MapData[];
  commonEvents: CommonEvent[];
  database: {
    switches: string[];
    variables: string[];
    startingMapId: string;
    startingX: number;
    startingY: number;
  };
}

export interface GameState {
  currentMapId: string;
  playerX: number;
  playerY: number;
  playerDir: FacingDirection;
  switches: boolean[];
  variables: number[];
  inventory: string[];
}

export interface UndoAction {
  type: 'paint';
  mapId: string;
  layer: number;
  x: number;
  y: number;
  oldTile: TileID;
  newTile: TileID;
}
