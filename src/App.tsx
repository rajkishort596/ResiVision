import React, { useState, useEffect } from "react";
import { BandColor, type NumBands, type ResistorState } from "./types";
import {
  COLORS,
  formatResistance,
  getColorsFromResistance,
  calculateResistance,
} from "./utils/constants";
import BandSelector from "./components/BandSelector";
import ResistorVisual from "./components/ResistorVisual";
import { explainResistor } from "./services/geminiService";
import { Sparkles, AlertCircle, Loader } from "lucide-react";

const App: React.FC = () => {
  const [numBands, setNumBands] = useState<NumBands>(4);

  // Default States -> 1k Ohm
  const [bands, setBands] = useState<ResistorState>({
    band1: BandColor.Brown,
    band2: BandColor.Black,
    band3: BandColor.Black,
    multiplier: BandColor.Red,
    tolerance: BandColor.Gold,
    tempCoeff: BandColor.Brown,
  });

  // Inputs for manual entry
  const [resistanceInput, setResistanceInput] = useState<string>("1");
  const [unitMultiplier, setUnitMultiplier] = useState<number>(1000); // Default to kΩ for 1k starting value
  const [inputError, setInputError] = useState<string | null>(null);

  // Flag to track source of change to prevent "jumping" inputs while typing
  const [isUserTyping, setIsUserTyping] = useState(false);

  const [calculatedValue, setCalculatedValue] = useState<{
    resistance: number;
    display: string;
    tolerance: string;
    ppm?: string;
  }>({
    resistance: 0,
    display: "",
    tolerance: "",
  });

  // AI State
  const [aiExplanation, setAiExplanation] = useState<string | null>(null);
  const [isAiLoading, setIsAiLoading] = useState(false);

  const handleBandChange = (key: keyof ResistorState, color: BandColor) => {
    setIsUserTyping(false);
    setInputError(null);
    setBands((prev) => ({ ...prev, [key]: color }));
    setAiExplanation(null); // Reset AI on change
  };

  const handleNumBandsChange = (num: NumBands) => {
    setIsUserTyping(false);
    setNumBands(num);
    setAiExplanation(null);
    // Recalculate bands based on current total resistance to fit new band count
    const newColors = getColorsFromResistance(calculatedValue.resistance, num);
    if (newColors) {
      setBands((prev) => ({
        ...prev,
        ...newColors,
      }));
      setInputError(null);
    }
  };

  // Forward Calculation: Bands -> Resistance
  useEffect(() => {
    const resistance = calculateResistance(bands, numBands);
    const tol = COLORS[bands.tolerance].tolerance || 20;
    const ppm = COLORS[bands.tempCoeff].tempCoeff;

    setCalculatedValue({
      resistance,
      display: formatResistance(resistance),
      tolerance: `± ${tol}%`,
      ppm: numBands === 6 ? `${ppm} ppm/K` : undefined,
    });

    // Sync Manual Inputs with Calculated Value ONLY if the user is not currently typing/editing them AND there is no error
    if (!isUserTyping && !inputError) {
      const formatted = formatResistance(resistance);
      const parts = formatted.split(" ");
      if (parts.length === 2) {
        const valStr = parts[0].replace(/,/g, "");
        const unitStr = parts[1];

        let newUnitMult = 1;
        if (unitStr.includes("GΩ")) newUnitMult = 1e9;
        else if (unitStr.includes("MΩ")) newUnitMult = 1e6;
        else if (unitStr.includes("kΩ")) newUnitMult = 1e3;
        else newUnitMult = 1;

        setResistanceInput(valStr);
        setUnitMultiplier(newUnitMult);
      }
    }
  }, [bands, numBands, isUserTyping, inputError]);

  // Reverse Calculation: Input -> Bands & Validation
  const handleManualInputChange = (val: string, unit: number) => {
    setIsUserTyping(true);
    setResistanceInput(val);
    setUnitMultiplier(unit);

    const numVal = parseFloat(val);
    if (!isNaN(numVal) && numVal > 0) {
      const totalOhms = numVal * unit;

      // 1. Attempt to get colors
      const newColors = getColorsFromResistance(totalOhms, numBands);

      if (newColors) {
        // 2. Validation: Calculate what resistance these colors actually produce
        const tempState = { ...bands, ...newColors };
        const calculatedBack = calculateResistance(tempState, numBands);

        // Allow a very small epsilon for floating point differences
        const epsilon = 1e-9;
        const diff = Math.abs(calculatedBack - totalOhms);
        const isValid = diff < epsilon || diff / totalOhms < 0.0001; // Check absolute or relative error

        if (isValid) {
          setBands((prev) => ({ ...prev, ...newColors }));
          setInputError(null);
        } else {
          setInputError(
            `The entered value (${totalOhms}Ω) does not exist in ${numBands} band resistors.`
          );
          // Reset visuals to 'Zero' state on error
          setBands((prev) => ({
            ...prev,
            band1: BandColor.Black,
            band2: BandColor.Black,
            band3: BandColor.Black,
            multiplier: BandColor.Black,
          }));
        }
      } else {
        // Out of range or invalid
        setInputError("Value out of valid resistor range.");
      }
    } else {
      setInputError(null); // Empty or invalid number syntax, just wait
    }
  };

  const handleAskAI = async () => {
    if (isAiLoading) return;

    setIsAiLoading(true);
    setAiExplanation(null);

    try {
      const explanation = await explainResistor(
        calculatedValue.display,
        calculatedValue.tolerance,
        calculatedValue.ppm
      );

      setAiExplanation(explanation ?? "No explanation available.");
    } catch (err) {
      setAiExplanation("Something went wrong. Try again.");
    }

    setIsAiLoading(false);
  };

  // Helper for the large display output (e.g. "1k Ohms 5%")
  const getLargeDisplayString = () => {
    if (inputError) return "Invalid Value";

    const r = calculatedValue.resistance;
    let val = r;
    let suffix = "Ohms";

    if (r >= 1e9) {
      val = r / 1e9;
      suffix = "G Ohms";
    } else if (r >= 1e6) {
      val = r / 1e6;
      suffix = "M Ohms";
    } else if (r >= 1e3) {
      val = r / 1e3;
      suffix = "k Ohms";
    }

    // Format max decimals
    const valStr = val.toLocaleString("en-US", { maximumFractionDigits: 2 });

    // Tolerance formatting
    const tolStr = calculatedValue.tolerance.replace("±", "").trim();

    return `${valStr} ${suffix} ${tolStr}`;
  };

  return (
    <div className="min-h-screen bg-white py-8 px-4 sm:px-6 lg:px-12 font-sans">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="pb-6 border-b border-gray-200 flex justify-between items-center mb-8">
          <h2 className="text-lg font-bold text-gray-900">Number of Bands</h2>
        </div>

        {/* Tabs */}
        <div className="flex space-x-8 border-b border-gray-200 mb-8 -mt-8">
          {[4, 5, 6].map((num) => (
            <button
              key={num}
              onClick={() => handleNumBandsChange(num as NumBands)}
              className={`pb-4 pt-2 text-sm font-semibold transition-all border-b-2 cursor-pointer ${
                numBands === num
                  ? "text-red-600 border-red-600"
                  : "text-gray-600 border-transparent hover:text-gray-800"
              }`}
            >
              {num} Band
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16">
          {/* Left Column: Parameters */}
          <div>
            <h3 className="text-lg font-bold text-gray-900 mb-6">
              Resistor Parameters
            </h3>

            <BandSelector
              label="1st Band of Color"
              type="digit"
              value={bands.band1}
              onChange={(c) => handleBandChange("band1", c)}
            />

            <BandSelector
              label="2nd Band of Color"
              type="digit"
              value={bands.band2}
              onChange={(c) => handleBandChange("band2", c)}
            />

            {(numBands === 5 || numBands === 6) && (
              <BandSelector
                label="3rd Band of Color"
                type="digit"
                value={bands.band3}
                onChange={(c) => handleBandChange("band3", c)}
              />
            )}

            <BandSelector
              label="Multiplier"
              type="multiplier"
              value={bands.multiplier}
              onChange={(c) => handleBandChange("multiplier", c)}
            />

            <BandSelector
              label="Tolerance"
              type="tolerance"
              value={bands.tolerance}
              onChange={(c) => handleBandChange("tolerance", c)}
            />

            {numBands === 6 && (
              <BandSelector
                label="Temperature Coefficient"
                type="tempCoeff"
                value={bands.tempCoeff}
                onChange={(c) => handleBandChange("tempCoeff", c)}
              />
            )}

            {/* Interactive Value Input */}
            <div className="mt-8">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Resistance value
              </label>
              <div className="flex shadow-sm">
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={resistanceInput}
                  onChange={(e) =>
                    handleManualInputChange(e.target.value, unitMultiplier)
                  }
                  className={`flex-1 block w-full min-w-0 rounded-l border py-2 px-3 text-gray-900 bg-white 
                        [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none
                        focus:outline-none focus:ring-0
                        ${
                          inputError
                            ? "border-red-300 focus:border-red-300"
                            : "border-gray-300 focus:border-gray-300"
                        }`}
                  placeholder="Enter Value..."
                />
                <select
                  value={unitMultiplier}
                  onChange={(e) =>
                    handleManualInputChange(
                      resistanceInput,
                      Number(e.target.value)
                    )
                  }
                  className="inline-flex items-center px-3 rounded-r border border-l-0 border-gray-300 bg-white text-gray-700 sm:text-sm focus:ring-indigo-500 focus:border-indigo-500"
                >
                  <option value={1}>Ω</option>
                  <option value={1000}>kΩ</option>
                  <option value={1000000}>MΩ</option>
                  <option value={1000000000}>GΩ</option>
                </select>
              </div>
              {inputError && (
                <div className="mt-2 text-sm text-red-600 flex items-start gap-2">
                  <AlertCircle className="h-5 w-5 shrink-0" />
                  <span>{inputError}</span>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Output */}
          <div>
            <h3 className="text-lg font-bold text-gray-900 mb-4">Output</h3>

            <div className="flex flex-col items-center">
              <ResistorVisual numBands={numBands} state={bands} />

              <div className="mt-12 text-center">
                <p className="text-3xl font-semibold text-gray-800 mb-1">
                  Resistor value:
                </p>
                <p className="text-4xl font-bold text-gray-900 tracking-tight">
                  {getLargeDisplayString()}
                </p>
              </div>
            </div>
            {/* AI Assistant */}
            <div className="mt-8 border-t pt-4">
              {isAiLoading ? (
                <div className="bg-indigo-50 p-3 rounded text-sm text-indigo-800 mt-2 shadow-sm border border-indigo-100">
                  <div className="flex items-center gap-2">
                    <Loader className="animate-spin h-4 w-4" />
                    Analyzing...
                  </div>
                </div>
              ) : aiExplanation ? (
                <div className="bg-indigo-50 p-3 rounded text-sm text-indigo-800 mt-2 shadow-sm border border-indigo-100">
                  {aiExplanation}
                </div>
              ) : (
                <button
                  onClick={handleAskAI}
                  className="text-sm text-indigo-600 flex items-center gap-1 font-medium hover:underline cursor-pointer"
                >
                  <Sparkles size={14} /> Ask AI about this resistor
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;
