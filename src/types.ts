export const BandColor = {
  Black: "Black",
  Brown: "Brown",
  Red: "Red",
  Orange: "Orange",
  Yellow: "Yellow",
  Green: "Green",
  Blue: "Blue",
  Violet: "Violet",
  Gray: "Gray",
  White: "White",
  Gold: "Gold",
  Silver: "Silver",
  None: "None", // For empty states if needed
} as const;

export type BandColor = (typeof BandColor)[keyof typeof BandColor];

export interface ColorDefinition {
  name: BandColor;
  hex: string;
  text: string; // Text color for contrast
  value?: number; // Digit value (0-9)
  multiplier?: number; // Multiplier value
  tolerance?: number; // Tolerance %
  tempCoeff?: number; // ppm/K
}

export type BandType = "digit" | "multiplier" | "tolerance" | "tempCoeff";

export interface ResistorState {
  band1: BandColor;
  band2: BandColor;
  band3: BandColor; // Used in 5 & 6 band
  multiplier: BandColor;
  tolerance: BandColor;
  tempCoeff: BandColor; // Used in 6 band
}

export type NumBands = 4 | 5 | 6;
