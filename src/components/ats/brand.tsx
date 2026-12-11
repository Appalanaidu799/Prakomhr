import { useState } from "react";
import type { ReactElement } from "react";
import logo from "@/assets/prakom-logo.webp.asset.json";

export function Brand({ compact = false }: { readonly compact?: boolean }): ReactElement {
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <div className={compact ? "brand brand-compact" : "brand"}>
      {imageFailed ? (
        <svg
          viewBox="0 0 240 52"
          width="600"
          height="130"
          role="img"
          aria-label="PRAKOM"
          className="block h-auto w-full"
        >
          <rect x="0" y="6" width="6" height="40" rx="2" fill="oklch(0.629 0.217 28)" />
          <text
            x="16"
            y="38"
            fill="currentColor"
            fontFamily="Manrope, sans-serif"
            fontSize="34"
            fontWeight="800"
            letterSpacing="2"
          >
            PRAKOM
          </text>
        </svg>
      ) : (
        <img
          src={logo.url}
          alt="PRAKOM"
          width="600"
          height="184"
          onError={() => {
            setImageFailed(true);
          }}
        />
      )}
      {!compact && (
        <div className="brand-descriptor">
          uPVC WINDOWS & DOORS<span>FOR QUALITY HOMES</span>
        </div>
      )}
    </div>
  );
}
