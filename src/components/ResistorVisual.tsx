import React from "react";
import { BandColor, type NumBands, type ResistorState } from "../types";
import { COLORS } from "../utils/constants";

interface ResistorVisualProps {
  numBands: NumBands;
  state: ResistorState;
}

const ResistorVisual: React.FC<ResistorVisualProps> = ({ numBands, state }) => {
  // SVG Geometry constants
  const width = 600; // Increased width from 500
  const height = 250;
  const centerY = 100;
  const wireColor = "#9CA3AF";

  const getBandColor = (colorName: BandColor) => COLORS[colorName].hex;
  const getTextColor = (colorName: BandColor) => COLORS[colorName].text;

  const bandsToRender: {
    color: BandColor;
    type: "digit" | "multiplier" | "tolerance" | "tempCoeff";
  }[] = [];

  bandsToRender.push({ color: state.band1, type: "digit" });
  bandsToRender.push({ color: state.band2, type: "digit" });

  if (numBands >= 5) {
    bandsToRender.push({ color: state.band3, type: "digit" });
  }

  bandsToRender.push({ color: state.multiplier, type: "multiplier" });
  bandsToRender.push({ color: state.tolerance, type: "tolerance" });

  if (numBands === 6) {
    bandsToRender.push({ color: state.tempCoeff, type: "tempCoeff" });
  }

  // Calculate spacing dynamically
  const bodyWidth = 400; // Increased body width from 300
  const bodyStart = (width - bodyWidth) / 2;
  const bandWidth = 18;

  // Positions relative to body start
  let positions: number[] = [];

  if (numBands === 4) {
    positions = [60, 120, 220, 320]; // Spread out for 4 bands
  } else if (numBands === 5) {
    positions = [50, 90, 130, 240, 330]; // Spread out for 5 bands
  } else {
    positions = [50, 90, 130, 200, 280, 340]; // Spread out for 6 bands
  }

  const getLabelText = (color: BandColor, type: string) => {
    const c = COLORS[color];
    if (type === "digit") return c.value?.toString() || "0";
    if (type === "multiplier") {
      const m = c.multiplier || 1;
      if (m >= 1000) return `×${m / 1000}k Ω`;
      if (m < 1) return `×${m} Ω`;
      return `×${m} Ω`;
    }
    if (type === "tolerance") return `± ${c.tolerance}%`;
    if (type === "tempCoeff") return `${c.tempCoeff}ppm`;
    return "";
  };

  return (
    <div className="w-full flex justify-center items-center select-none">
      <svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${width} ${height}`}
        className="max-w-3xl"
      >
        <defs>
          {/* Neutral Light Gray Body Gradient (Reverted from Beige) */}
          <linearGradient
            id="resistorBodyGradient"
            x1="0%"
            y1="0%"
            x2="0%"
            y2="100%"
          >
            <stop offset="0%" stopColor="#F8FAFC" />
            <stop offset="50%" stopColor="#E2E8F0" />
            <stop offset="100%" stopColor="#CBD5E1" />
          </linearGradient>
          <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="2" dy="4" stdDeviation="3" floodOpacity="0.2" />
          </filter>
        </defs>

        {/* Wires */}
        <rect
          x="0"
          y={centerY - 6}
          width={bodyStart + 10}
          height="12"
          fill={wireColor}
        />
        <rect
          x={bodyStart + bodyWidth - 10}
          y={centerY - 6}
          width={bodyStart + 10}
          height="12"
          fill={wireColor}
        />

        {/* Resistor Body Shape */}
        <path
          d={`
                M ${bodyStart} ${centerY - 45} 
                L ${bodyStart + 35} ${centerY - 55} 
                L ${bodyStart + bodyWidth - 35} ${centerY - 55} 
                L ${bodyStart + bodyWidth} ${centerY - 45} 
                L ${bodyStart + bodyWidth} ${centerY + 45} 
                L ${bodyStart + bodyWidth - 35} ${centerY + 55} 
                L ${bodyStart + 35} ${centerY + 55} 
                L ${bodyStart} ${centerY + 45} 
                Z
            `}
          fill="url(#resistorBodyGradient)"
          stroke="#94A3B8"
          strokeWidth="2"
        />

        {/* End Caps */}
        <rect
          x={bodyStart - 4}
          y={centerY - 50}
          width="18"
          height="100"
          rx="4"
          fill="#E2E8F0"
          stroke="#94A3B8"
        />
        <rect
          x={bodyStart + bodyWidth - 14}
          y={centerY - 50}
          width="18"
          height="100"
          rx="4"
          fill="#E2E8F0"
          stroke="#94A3B8"
        />

        {/* Bands and Labels */}
        {bandsToRender.map((band, index) => {
          const xPos = bodyStart + positions[index];
          const labelText = getLabelText(band.color, band.type);
          const bandHex = getBandColor(band.color);
          const textHex = getTextColor(band.color);
          const labelY = centerY + 80;

          // Calculate label box width based on text length approx
          const labelWidth = labelText.length * 8 + 20;

          return (
            <g key={`band-${index}`}>
              {/* The Band */}
              <rect
                x={xPos}
                y={centerY - 55}
                width={bandWidth}
                height={110}
                fill={bandHex}
                opacity={0.95}
              />
              {/* Gloss */}
              <rect
                x={xPos}
                y={centerY - 48}
                width={bandWidth}
                height={15}
                fill="rgba(255,255,255,0.3)"
              />

              {/* Connecting Line */}
              <line
                x1={xPos + bandWidth / 2}
                y1={centerY + 55}
                x2={xPos + bandWidth / 2}
                y2={labelY}
                stroke="#E5E7EB"
                strokeWidth="1"
              />

              {/* Label Box */}
              <rect
                x={xPos + bandWidth / 2 - labelWidth / 2}
                y={labelY}
                width={labelWidth}
                height="24"
                rx="4"
                fill={bandHex}
              />

              {/* Label Text */}
              <text
                x={xPos + bandWidth / 2}
                y={labelY + 17}
                textAnchor="middle"
                fill={textHex}
                fontSize="12"
                fontWeight="bold"
                fontFamily="sans-serif"
              >
                {labelText}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

export default ResistorVisual;
