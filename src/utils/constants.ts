import {
  BandColor,
  type ColorDefinition,
  type ResistorState,
  type NumBands,
} from "../types";

export const COLORS: Record<BandColor, ColorDefinition> = {
  [BandColor.Black]: {
    name: BandColor.Black,
    hex: "#000000",
    text: "#FFFFFF",
    value: 0,
    multiplier: 1,
    tempCoeff: 250,
  },
  [BandColor.Brown]: {
    name: BandColor.Brown,
    hex: "#593212",
    text: "#FFFFFF",
    value: 1,
    multiplier: 10,
    tolerance: 1,
    tempCoeff: 100,
  },
  [BandColor.Red]: {
    name: BandColor.Red,
    hex: "#DC2626",
    text: "#FFFFFF",
    value: 2,
    multiplier: 100,
    tolerance: 2,
    tempCoeff: 50,
  },
  [BandColor.Orange]: {
    name: BandColor.Orange,
    hex: "#F97316",
    text: "#FFFFFF",
    value: 3,
    multiplier: 1000,
    tempCoeff: 15,
  },
  [BandColor.Yellow]: {
    name: BandColor.Yellow,
    hex: "#FACC15",
    text: "#000000",
    value: 4,
    multiplier: 10000,
    tempCoeff: 25,
  },
  [BandColor.Green]: {
    name: BandColor.Green,
    hex: "#16A34A",
    text: "#FFFFFF",
    value: 5,
    multiplier: 100000,
    tolerance: 0.5,
    tempCoeff: 20,
  },
  [BandColor.Blue]: {
    name: BandColor.Blue,
    hex: "#2563EB",
    text: "#FFFFFF",
    value: 6,
    multiplier: 1000000,
    tolerance: 0.25,
    tempCoeff: 10,
  },
  [BandColor.Violet]: {
    name: BandColor.Violet,
    hex: "#7C3AED",
    text: "#FFFFFF",
    value: 7,
    multiplier: 10000000,
    tolerance: 0.1,
    tempCoeff: 5,
  },
  [BandColor.Gray]: {
    name: BandColor.Gray,
    hex: "#6B7280",
    text: "#FFFFFF",
    value: 8,
    multiplier: 100000000,
    tolerance: 0.05,
    tempCoeff: 1,
  },
  [BandColor.White]: {
    name: BandColor.White,
    hex: "#FFFFFF",
    text: "#000000",
    value: 9,
    multiplier: 1000000000,
  },
  [BandColor.Gold]: {
    name: BandColor.Gold,
    hex: "#D4AF37",
    text: "#FFFFFF",
    multiplier: 0.1,
    tolerance: 5,
  },
  [BandColor.Silver]: {
    name: BandColor.Silver,
    hex: "#C0C0C0",
    text: "#000000",
    multiplier: 0.01,
    tolerance: 10,
  },
  [BandColor.None]: {
    name: BandColor.None,
    hex: "transparent",
    text: "#000000",
  },
};

export const calculateResistance = (
  bands: ResistorState,
  numBands: NumBands
): number => {
  const d1 = COLORS[bands.band1].value || 0;
  const d2 = COLORS[bands.band2].value || 0;
  const d3 = COLORS[bands.band3].value || 0;
  const mult = COLORS[bands.multiplier].multiplier || 1;

  if (numBands === 4) {
    return (d1 * 10 + d2) * mult;
  } else {
    // 5 or 6 bands use 3 digits
    return (d1 * 100 + d2 * 10 + d3) * mult;
  }
};

export const formatResistance = (ohms: number): string => {
  if (ohms >= 1e9)
    return `${(ohms / 1e9).toLocaleString("en-US", {
      maximumFractionDigits: 2,
    })} GΩ`;
  if (ohms >= 1e6)
    return `${(ohms / 1e6).toLocaleString("en-US", {
      maximumFractionDigits: 2,
    })} MΩ`;
  if (ohms >= 1e3)
    return `${(ohms / 1e3).toLocaleString("en-US", {
      maximumFractionDigits: 2,
    })} kΩ`;
  return `${ohms.toLocaleString("en-US", { maximumFractionDigits: 2 })} Ω`;
};

// Reverse calculation helper
export const getColorsFromResistance = (
  ohms: number,
  numBands: number
): {
  band1: BandColor;
  band2: BandColor;
  band3: BandColor;
  multiplier: BandColor;
} | null => {
  if (ohms <= 0) return null;

  const numDigits = numBands === 4 ? 2 : 3;

  // Convert to exponential notation to extract significant digits and exponent
  // e.g. 4700 -> 4.7e+3.
  const sciStr = ohms.toExponential(numDigits - 1);
  const [mantissa, exponentStr] = sciStr.split("e");
  const exponent = parseInt(exponentStr);

  // Remove decimal point from mantissa to get digits (e.g. "4.7" -> "47")
  const cleanMantissa = mantissa.replace(".", "");

  const d1 = parseInt(cleanMantissa[0]);
  const d2 = parseInt(cleanMantissa[1]);
  const d3 = numDigits === 3 ? parseInt(cleanMantissa[2]) : 0;

  // Calculate multiplier power
  let multPower = exponent - (numDigits - 1);

  // Map power to Color
  const powerToColor: Record<number, BandColor> = {
    "-2": BandColor.Silver,
    "-1": BandColor.Gold,
    "0": BandColor.Black,
    "1": BandColor.Brown,
    "2": BandColor.Red,
    "3": BandColor.Orange,
    "4": BandColor.Yellow,
    "5": BandColor.Green,
    "6": BandColor.Blue,
    "7": BandColor.Violet,
    "8": BandColor.Gray,
    "9": BandColor.White,
  };

  const multColor = powerToColor[multPower];

  const getDigitColor = (d: number) =>
    Object.values(COLORS).find((c) => c.value === d)?.name || BandColor.Black;

  if (!multColor) return null; // Out of range

  return {
    band1: getDigitColor(d1),
    band2: getDigitColor(d2),
    band3: getDigitColor(d3),
    multiplier: multColor,
  };
};
