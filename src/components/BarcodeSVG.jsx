import React, { useMemo } from "react";

// ISO/IEC 15417 Code 128 bar/space module patterns (0..106)
const CODE128_PATTERNS = [
  "212222", "222122", "222221", "121223", "121322", "131222", "122213", "122312", "132212", "221213",
  "221312", "231212", "112232", "122132", "122231", "113222", "123122", "123221", "223211", "221132",
  "221231", "213212", "223112", "312131", "311222", "321122", "321221", "312212", "322112", "322211",
  "212123", "212321", "232121", "111323", "131123", "131321", "112313", "132113", "132311", "211313",
  "231113", "231311", "112133", "112331", "132131", "113123", "113321", "133121", "313121", "211331",
  "231131", "213113", "213311", "213131", "311123", "311321", "331121", "312113", "312311", "332111",
  "314111", "221411", "431111", "111224", "111422", "121124", "121421", "141122", "141221", "112214",
  "112412", "122114", "122411", "142112", "142211", "241211", "221114", "413111", "241112", "134111",
  "111242", "121142", "121241", "114212", "124112", "124211", "411212", "421112", "421211", "212141",
  "214121", "412121", "111143", "111341", "131141", "114113", "114311", "411113", "411311", "113141",
  "114131", "311141", "411131", "211412", "211214", "211232", "2331112"
];

/**
 * Encodes a string into Code 128B bars (with quiet zones) for crisp vector SVG rendering.
 */
function encodeCode128B(rawValue) {
  const sanitized = String(rawValue || "0000000")
    .split("")
    .filter((ch) => {
      const code = ch.charCodeAt(0);
      return code >= 32 && code <= 126;
    })
    .join("");

  const text = sanitized.length > 0 ? sanitized : "0000000";

  // Start Code B = 104
  const codes = [104];
  let checksum = 104;

  for (let i = 0; i < text.length; i++) {
    const val = text.charCodeAt(i) - 32;
    codes.push(val);
    checksum += val * (i + 1);
  }

  codes.push(checksum % 103);
  codes.push(106); // Stop pattern

  const bars = [];
  let cursor = 10; // 10-module left quiet zone

  for (const code of codes) {
    const pattern = CODE128_PATTERNS[code];
    for (let j = 0; j < pattern.length; j++) {
      const width = Number(pattern[j]);
      // Even indices in pattern are bars, odd indices are spaces
      if (j % 2 === 0) {
        bars.push({ x: cursor, width });
      }
      cursor += width;
    }
  }

  const totalWidth = cursor + 10; // 10-module right quiet zone
  return { bars, totalWidth, text };
}

export default function BarcodeSVG({
  value,
  height = 48,
  showText = true,
  className = "",
  barColor = "#0f172a"
}) {
  const { bars, totalWidth, text } = useMemo(() => encodeCode128B(value), [value]);
  const spacedText = text.split("").join(" ");

  return (
    <div className={`flex flex-col items-center justify-center select-none ${className}`}>
      <svg
        viewBox={`0 0 ${totalWidth} ${height}`}
        preserveAspectRatio="none"
        className="w-full"
        style={{ height: `${height}px`, shapeRendering: "crispEdges" }}
        aria-label={`Barcode ${text}`}
        role="img"
      >
        <rect x="0" y="0" width={totalWidth} height={height} fill="#ffffff" />
        {bars.map((bar, idx) => (
          <rect
            key={idx}
            x={bar.x}
            y={0}
            width={bar.width}
            height={height}
            fill={barColor}
          />
        ))}
      </svg>
      {showText && (
        <div
          className="font-mono font-extrabold tracking-[0.2em] text-slate-900 text-center mt-1 leading-none"
          style={{ fontSize: "19px" }}
        >
          {spacedText}
        </div>
      )}
    </div>
  );
}
