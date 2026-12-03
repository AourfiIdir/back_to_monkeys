/** A single image. Sizes are in WORLD pixels (1 tile = 32), whatever the file's resolution. */
export interface ImageAsset {
  url: string;
  width: number;
  height: number;
  /** Vertical anchor 0..1: where the art touches the floor (1 = bottom edge). Default 1. */
  anchorY?: number;
}

/** A sprite sheet: `frames` columns x `rows` rows, every frame frameWidth x frameHeight world px. */
export interface SheetAsset {
  url: string;
  frameWidth: number;
  frameHeight: number;
  frames: number;
  rows: number;
}
