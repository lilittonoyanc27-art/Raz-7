export type Diff = 0 | 1 | 2;
export type MGCtx = {
  g: CanvasRenderingContext2D; w: number; h: number; diff: Diff;
  say: (es: string, hy: string) => void; sfx: (k: any) => void; keys: Set<string>;
};
export type MGInstance = {
  update(dt: number): void; draw(): void;
  pointer?(type: 'down' | 'move' | 'up', x: number, y: number): void;
  key?(k: string, down: boolean): void;
  score: number; over?: boolean; hud?(): string; resize?(w: number, h: number): void;
};
export type ReactGameProps = { diff: Diff; say: (es: string, hy: string) => void; onScore: (s: number) => void; onOver: () => void };
export type MGDef = {
  id: string; es: string; hy: string; icon: string; desc: [string, string]; how: string;
  time: [number, number, number]; target: [number, number, number];
  create?: (c: MGCtx) => MGInstance;
  Comp?: React.FC<ReactGameProps>;
};
