import { useRef, useState, type PointerEvent } from "react";
import type { FrameQuality, Region } from "../../data/types";
import { t, type I18nKey, type Lang } from "../../i18n/t";
import "./ImageViewer.css";

export type OverlayMode = "off" | "lesions" | "attention" | "both";

interface ImageViewerProps {
  frames: { src: string; width: number; height: number }[];
  quality: FrameQuality[];
  regions: Region[];
  attention: { frame: number; grid: number[][] }[];
  imageNote: string;
  lang: Lang;
  dimmed?: boolean;
  activeRegionIds?: string[];
  onRegionHover?: (regionId: string | null) => void;
}

export function ImageViewer({
  frames,
  quality,
  regions,
  attention,
  imageNote,
  lang,
  dimmed = false,
  activeRegionIds = [],
  onRegionHover,
}: ImageViewerProps) {
  const [frameIdx, setFrameIdx] = useState(0);
  const [overlay, setOverlay] = useState<OverlayMode>("both");
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [brightness, setBrightness] = useState(1);
  const [contrast, setContrast] = useState(1);
  const [invert, setInvert] = useState(false);

  const dragStart = useRef<{ x: number; y: number; px: number; py: number } | null>(null);

  const currentFrame = frames[frameIdx] ?? frames[0];
  const frameRegions = regions.filter((r) => r.frame === frameIdx);
  const frameAttention = attention.find((a) => a.frame === frameIdx)?.grid;

  const showLesions = overlay === "lesions" || overlay === "both";
  const showAttention = overlay === "attention" || overlay === "both";
  const hasActiveFilter = activeRegionIds.length > 0;

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setBrightness(1);
    setContrast(1);
    setInvert(false);
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    dragStart.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragStart.current) return;
    setPan({
      x: dragStart.current.px + (e.clientX - dragStart.current.x),
      y: dragStart.current.py + (e.clientY - dragStart.current.y),
    });
  };

  const handlePointerUp = () => {
    dragStart.current = null;
  };

  const altDesc =
    frameRegions.length > 0
      ? frameRegions.map((r) => `${r.label}: ${r.description}`).join(" ")
      : imageNote;

  return (
    <div
      className={`viewer-shell${dimmed ? " is-dimmed" : ""}`}
      data-surface="viewer"
    >
      <div className="viewer-toolbar">
        <div className="viewer-tools-group">
          <button
            type="button"
            className="viewer-tool-btn"
            title={t("viewer.zoomIn", lang)}
            aria-label={t("viewer.zoomIn", lang)}
            onClick={() => setZoom((z) => Math.min(3, +(z + 0.25).toFixed(2)))}
          >
            +
          </button>
          <button
            type="button"
            className="viewer-tool-btn"
            title={t("viewer.zoomOut", lang)}
            aria-label={t("viewer.zoomOut", lang)}
            onClick={() => setZoom((z) => Math.max(1, +(z - 0.25).toFixed(2)))}
          >
            -
          </button>
          <button
            type="button"
            className="viewer-tool-btn"
            title={t("viewer.brightnessUp", lang)}
            aria-label={t("viewer.brightnessUp", lang)}
            onClick={() => setBrightness((b) => Math.min(1.6, +(b + 0.1).toFixed(1)))}
          >
            B+
          </button>
          <button
            type="button"
            className="viewer-tool-btn"
            title={t("viewer.brightnessDown", lang)}
            aria-label={t("viewer.brightnessDown", lang)}
            onClick={() => setBrightness((b) => Math.max(0.6, +(b - 0.1).toFixed(1)))}
          >
            B-
          </button>
          <button
            type="button"
            className="viewer-tool-btn"
            title={t("viewer.contrastUp", lang)}
            aria-label={t("viewer.contrastUp", lang)}
            onClick={() => setContrast((c) => Math.min(1.8, +(c + 0.15).toFixed(2)))}
          >
            C+
          </button>
          <button
            type="button"
            className="viewer-tool-btn"
            title={t("viewer.contrastDown", lang)}
            aria-label={t("viewer.contrastDown", lang)}
            onClick={() => setContrast((c) => Math.max(0.6, +(c - 0.15).toFixed(2)))}
          >
            C-
          </button>
          <button
            type="button"
            className="viewer-tool-btn"
            title={t("viewer.invert", lang)}
            aria-label={t("viewer.invert", lang)}
            aria-pressed={invert}
            onClick={() => setInvert((v) => !v)}
          >
            Inv
          </button>
          <button
            type="button"
            className="viewer-tool-btn"
            title={t("viewer.reset", lang)}
            aria-label={t("viewer.reset", lang)}
            onClick={resetView}
          >
            1:1
          </button>
        </div>

        <div className="viewer-overlay-group" role="group" aria-label="Overlay mode">
          {(["off", "lesions", "attention", "both"] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              className={`viewer-overlay-btn${overlay === mode ? " is-active" : ""}`}
              aria-pressed={overlay === mode}
              onClick={() => setOverlay(mode)}
            >
              {t(`viewer.overlay.${mode}`, lang)}
            </button>
          ))}
        </div>
      </div>

      <div
        className="viewer-canvas-wrap"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
      >
        <div
          className="viewer-transform-layer"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          }}
        >
          {currentFrame && (
            <img
              src={currentFrame.src}
              alt={altDesc}
              className="viewer-img"
              style={{
                filter: `brightness(${brightness}) contrast(${contrast}) invert(${invert ? 1 : 0})`,
              }}
            />
          )}

          <svg className="viewer-svg-overlay" viewBox="0 0 640 480">
            {/* Attention 16x16 heatmap in amber (0..0.55 alpha) */}
            {showAttention &&
              frameAttention &&
              frameAttention.map((row, rIdx) =>
                row.map((val, cIdx) => {
                  const baseAlpha = Math.min(0.55, Math.max(0, val * 0.55));
                  if (baseAlpha < 0.04) return null;
                  const finalAlpha = hasActiveFilter ? baseAlpha * 0.25 : baseAlpha;
                  return (
                    <rect
                      key={`${rIdx}-${cIdx}`}
                      x={cIdx * 40}
                      y={rIdx * 30}
                      width={40}
                      height={30}
                      fill="var(--amber)"
                      opacity={finalAlpha}
                    />
                  );
                })
              )}

            {/* Depth ruler ticks */}
            {[90, 170, 250, 330, 410].map((y, idx) => (
              <g key={y} opacity="0.6">
                <line
                  x1="12"
                  y1={y}
                  x2="24"
                  y2={y}
                  stroke="var(--ink-on-viewer)"
                  strokeWidth="1.5"
                />
                <text x="28" y={y + 4} fill="var(--ink-on-viewer)" fontSize="12">
                  {idx * 2} cm
                </text>
              </g>
            ))}

            {/* Lesion polygons */}
            {showLesions &&
              frameRegions.map((reg) => {
                const isActive = activeRegionIds.includes(reg.id);
                const pts = reg.polygon
                  .map(([nx, ny]) => `${nx * 640},${ny * 480}`)
                  .join(" ");
                const firstPt = reg.polygon[0] ?? [0.3, 0.3];
                const lx = Math.min(430, Math.max(40, firstPt[0] * 640));
                const ly = Math.max(24, firstPt[1] * 480 - 8);

                return (
                  <g
                    key={reg.id}
                    className="viewer-region-hit"
                    opacity={hasActiveFilter && !isActive ? 0.25 : 1}
                    onMouseEnter={() => onRegionHover?.(reg.id)}
                    onMouseLeave={() => onRegionHover?.(null)}
                  >
                    <polygon
                      points={pts}
                      fill={isActive ? "var(--amber)" : "none"}
                      fillOpacity={isActive ? 0.22 : 0}
                      stroke={isActive ? "var(--amber)" : "var(--ink-on-viewer)"}
                      strokeWidth={isActive ? 2 : 1.5}
                    />
                    <rect
                      x={lx - 4}
                      y={ly - 14}
                      width={Math.min(240, reg.label.length * 7.2 + 10)}
                      height={18}
                      fill="var(--viewer-raise)"
                    />
                    <text x={lx} y={ly} fill="var(--ink-on-viewer)" fontSize="12">
                      {reg.label}
                    </text>
                  </g>
                );
              })}
          </svg>
        </div>
      </div>

      <div className="viewer-strip" role="list">
        {frames.map((f, idx) => {
          const q = quality[idx];
          const issue = q?.issues[0];
          const label = q?.adequate
            ? t("quality.adequate", lang)
            : t(`quality.issue.${issue ?? "low_contrast"}` as I18nKey, lang);
          return (
            <button
              key={f.src + idx}
              type="button"
              className={`viewer-thumb${idx === frameIdx ? " is-selected" : ""}`}
              aria-pressed={idx === frameIdx}
              onClick={() => setFrameIdx(idx)}
            >
              <img src={f.src} alt="" />
              <span className="viewer-thumb-label">{label}</span>
            </button>
          );
        })}
      </div>

      <p className="viewer-image-note">{imageNote}</p>
    </div>
  );
}
