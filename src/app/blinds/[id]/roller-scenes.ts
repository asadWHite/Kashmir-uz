// Each quad follows the fabric below its cassette, clockwise in a 390 × 520 reference photo.
export type Point = readonly [number, number];
export type Pane = {
  corners: readonly [Point, Point, Point, Point];
  // Relative heights of transparent bands used to approximate daylight behind the blind.
  light: readonly number[];
  // Areas in front of the fabric, such as a handle or chair.
  foreground?: readonly Point[];
  opaque?: boolean;
};

export const scenes: Record<string, readonly Pane[]> = {
  "5735c5d9-a3dd-4fcf-9042-af6deb04deaa": [
    {
      corners: [
        [87, 139],
        [184.5, 139],
        [183.8, 430],
        [86.2, 429],
      ],
      light: [0.18, 0.41, 0.65, 0.83],
      opaque: true,
    },
    {
      corners: [
        [208.8, 139],
        [306.2, 139],
        [308.6, 422],
        [209.5, 421.5],
      ],
      light: [0.145, 0.27, 0.388, 0.512, 0.631, 0.755, 0.88],
      foreground: [
        [204, 273],
        [209, 274],
        [218, 298],
        [214.4, 300],
        [206, 285],
      ],
    },
  ],
  "adfd06d6-4f31-4cdc-8df9-440a4ca83596": [
    {
      corners: [
        [75.6, 95.5],
        [319.8, 92],
        [321, 420],
        [71.8, 417],
      ],
      light: [0.18, 0.39, 0.59, 0.78],
      opaque: true,
      foreground: [
        [253.4, 420],
        [253.7, 402],
        [255.2, 396.3],
        [258.2, 392.8],
        [263.5, 390.5],
        [269.5, 390],
        [390, 390],
        [390, 520],
        [251, 520],
      ],
    },
  ],
  "fcba8763-d9b9-47ba-b3ee-2a181dfde2c2": [
    {
      corners: [
        [56.7, 46.7],
        [170, 45],
        [175.8, 485],
        [72.8, 486.2],
      ],
      light: [
        0.05, 0.125, 0.2, 0.275, 0.345, 0.415, 0.485, 0.556, 0.62, 0.69, 0.755,
        0.82, 0.89, 0.94,
      ],
      foreground: [
        [65, 329],
        [69, 328],
        [71.5, 334],
        [69.3, 338.5],
        [65, 337],
      ],
    },
    {
      corners: [
        [239.2, 43.7],
        [352.8, 41.5],
        [342.2, 485.5],
        [238.2, 485.5],
      ],
      light: [
        0.055, 0.13, 0.204, 0.276, 0.348, 0.42, 0.49, 0.56, 0.626, 0.693, 0.76,
        0.825, 0.892, 0.95,
      ],
      foreground: [
        [344, 329],
        [350, 328],
        [350.5, 337],
        [345, 338],
      ],
    },
  ],
};
