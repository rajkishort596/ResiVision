import React, { useState, useRef, useEffect } from "react";
import { BandColor, type BandType, type ColorDefinition } from "../types";
import { COLORS } from "../utils/constants";
import { ChevronDown } from "lucide-react";

interface BandSelectorProps {
  label: string;
  type: BandType;
  value: BandColor;
  onChange: (color: BandColor) => void;
}

const BandSelector: React.FC<BandSelectorProps> = ({
  label,
  type,
  value,
  onChange,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const availableColors = Object.values(COLORS).filter((c) => {
    if (c.name === BandColor.None) return false;
    if (type === "digit") return c.value !== undefined;
    if (type === "multiplier") return c.multiplier !== undefined;
    if (type === "tolerance") return c.tolerance !== undefined;
    if (type === "tempCoeff") return c.tempCoeff !== undefined;
    return true;
  });

  const selectedColorDef = COLORS[value];

  const getValueText = (colorDef: ColorDefinition) => {
    if (type === "digit" && colorDef.value !== undefined)
      return colorDef.value.toString();
    if (type === "multiplier" && colorDef.multiplier !== undefined) {
      const m = colorDef.multiplier;
      if (m >= 1000000000) return m / 1000000000 + "G";
      if (m >= 1000000) return m / 1000000 + "M";
      if (m >= 1000) return m / 1000 + "k";
      return m.toString();
    }
    if (type === "tolerance" && colorDef.tolerance !== undefined)
      return `±${colorDef.tolerance}%`;
    if (type === "tempCoeff" && colorDef.tempCoeff !== undefined)
      return `${colorDef.tempCoeff} ppm`;
    return "";
  };

  const getDisplayLabel = (colorDef: ColorDefinition) => {
    // For the button (collapsed state), we show a summarized version or just the name + value
    return (
      <div className="flex items-center justify-between w-full">
        <span>{colorDef.name}</span>
        <span className="opacity-80">{getValueText(colorDef)}</span>
      </div>
    );
  };

  return (
    <div className="mb-5 relative" ref={dropdownRef}>
      <label className="block text-sm font-medium text-gray-700 mb-1.5">
        {label}
      </label>

      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="relative w-full pl-4 pr-10 py-3 text-base font-medium border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-indigo-500 sm:text-sm transition-all flex items-center cursor-pointer"
        style={{
          backgroundColor: selectedColorDef?.hex || "#fff",
          color: selectedColorDef?.text || "#000",
          borderColor:
            selectedColorDef?.name === "White"
              ? "#e5e7eb"
              : selectedColorDef?.hex,
        }}
      >
        {selectedColorDef && getDisplayLabel(selectedColorDef)}
        <div className="absolute inset-y-0 right-0 flex items-center px-3 pointer-events-none">
          <ChevronDown size={20} color={selectedColorDef?.text || "#6b7280"} />
        </div>
      </button>

      {isOpen && (
        <div className="absolute z-50 mt-1 w-full bg-white shadow-lg rounded-md py-1 text-base ring-1 ring-black ring-opacity-5 overflow-auto focus:outline-none sm:text-sm">
          {availableColors.map((color) => (
            <div
              key={color.name}
              className="cursor-pointer select-none relative py-3 pl-4 pr-4 m-1 flex justify-between items-center hover:brightness-95 transition-filter"
              style={{
                backgroundColor: color.hex,
                color: color.text,
                borderBottom: "1px solid rgba(0,0,0,0.05)",
              }}
              onClick={() => {
                onChange(color.name);
                setIsOpen(false);
              }}
            >
              <span className="font-medium block truncate">{color.name}</span>
              <span className="font-medium opacity-90">
                {getValueText(color)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default BandSelector;
