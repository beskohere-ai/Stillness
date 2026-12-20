import React, { useRef, useState } from 'react';
import { Image as ImageIcon, RotateCcw, Trash2, Upload, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

interface WallpaperEditorModalProps {
  open: boolean;
  onClose: () => void;
}

export const WallpaperEditorModal: React.FC<WallpaperEditorModalProps> = ({ open, onClose }) => {
  const { wallpaper, updateWallpaper, resetWallpaper } = useApp();
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number; origX: number; origY: number } | null>(null);

  if (!open) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    const isJpeg =
      file.type === 'image/jpeg' ||
      /\.jpe?g$/i.test(file.name);

    if (!isJpeg) {
      setError('Please select a JPG or JPEG image file.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        // Compress/resize cleanly up to 1920px longest side so IndexedDB stores fast offline copies
        const maxDim = 1920;
        let w = img.width;
        let h = img.height;
        if (w > maxDim || h > maxDim) {
          if (w > h) {
            h = Math.round((h * maxDim) / w);
            w = maxDim;
          } else {
            w = Math.round((w * maxDim) / h);
            h = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, w, h);
        const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.88);
        updateWallpaper({
          imageDataUrl: compressedDataUrl,
          offsetX: 0,
          offsetY: 0,
          zoom: 1,
        });
      };
      img.onerror = () => setError('Could not read the selected JPEG file.');
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!wallpaper.imageDataUrl) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      origX: wallpaper.offsetX,
      origY: wallpaper.offsetY,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging || !dragStartRef.current) return;
    const dx = ((e.clientX - dragStartRef.current.x) / 280) * 100;
    const dy = ((e.clientY - dragStartRef.current.y) / 200) * 100;
    updateWallpaper({
      offsetX: Math.max(-50, Math.min(50, Math.round(dragStartRef.current.origX + dx))),
      offsetY: Math.max(-50, Math.min(50, Math.round(dragStartRef.current.origY + dy))),
    });
  };

  const handlePointerUp = () => {
    setDragging(false);
    dragStartRef.current = null;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-4">
          <div>
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">Timer Wallpaper</h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Stored locally on your device. Supports JPG and JPEG images.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close wallpaper editor"
            className="flex h-10 w-10 items-center justify-center rounded-md border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Live Preview Frame (drag to reposition) */}
        <div className="mt-5">
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            className={`relative flex h-64 w-full select-none items-center justify-center overflow-hidden rounded-md border border-[var(--border-hairline)] bg-neutral-900 ${
              wallpaper.imageDataUrl ? 'cursor-grab active:cursor-grabbing' : ''
            }`}
          >
            {wallpaper.imageDataUrl ? (
              <>
                <img
                  src={wallpaper.imageDataUrl}
                  alt="Focus timer wallpaper preview"
                  draggable={false}
                  referrerPolicy="no-referrer"
                  className="pointer-events-none h-full w-full object-cover"
                  style={{
                    transform: `translate(${wallpaper.offsetX}%, ${wallpaper.offsetY}%) scale(${wallpaper.zoom})`,
                    filter: `brightness(${wallpaper.brightness}%)`,
                  }}
                />
                <div
                  className="pointer-events-none absolute inset-0 bg-black"
                  style={{ opacity: wallpaper.overlayOpacity / 100 }}
                />
              </>
            ) : (
              <div className="flex flex-col items-center gap-2 text-neutral-400">
                <ImageIcon className="h-8 w-8" strokeWidth={1.5} />
                <span className="text-xs">Default neutral background</span>
              </div>
            )}

            <div className="pointer-events-none relative z-10 text-center">
              <p className="text-xs tracking-wide text-white/75">Focus</p>
              <p className="font-mono-tabular mt-1 text-5xl font-medium text-white">25:00</p>
            </div>
          </div>

          {wallpaper.imageDataUrl && (
            <p className="mt-2 text-xs text-[var(--text-muted)]">
              Drag the preview above to crop or reposition the image.
            </p>
          )}
        </div>

        {error && <p className="mt-3 text-xs text-red-600 dark:text-red-400">{error}</p>}

        {/* Upload & Remove Actions */}
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-md bg-[var(--accent-color)] px-4 py-2 text-sm font-medium text-[var(--accent-contrast)] hover:opacity-90">
            <Upload className="h-4 w-4" strokeWidth={1.75} />
            <span>Select JPG / JPEG</span>
            <input
              type="file"
              accept=".jpg,.jpeg,image/jpeg"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>

          {wallpaper.imageDataUrl && (
            <>
              <button
                type="button"
                onClick={() => updateWallpaper({ offsetX: 0, offsetY: 0, zoom: 1, brightness: 75, overlayOpacity: 45 })}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-[var(--border-hairline)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
              >
                <RotateCcw className="h-4 w-4" strokeWidth={1.75} />
                <span>Reset Framing</span>
              </button>

              <button
                type="button"
                onClick={resetWallpaper}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-[var(--border-hairline)] px-4 py-2 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                <span>Remove Wallpaper</span>
              </button>
            </>
          )}
        </div>

        {/* Sliders */}
        {wallpaper.imageDataUrl && (
          <div className="mt-6 grid grid-cols-1 gap-5 border-t border-[var(--border-hairline)] pt-5 sm:grid-cols-2">
            <label className="block">
              <div className="flex justify-between text-xs text-[var(--text-secondary)]">
                <span>Zoom / Crop</span>
                <span className="font-mono-tabular">{wallpaper.zoom.toFixed(2)}x</span>
              </div>
              <input
                type="range"
                min="1"
                max="2.5"
                step="0.05"
                value={wallpaper.zoom}
                onChange={(e) => updateWallpaper({ zoom: parseFloat(e.target.value) })}
                className="mt-2 w-full accent-[var(--accent-color)]"
              />
            </label>

            <label className="block">
              <div className="flex justify-between text-xs text-[var(--text-secondary)]">
                <span>Brightness</span>
                <span className="font-mono-tabular">{wallpaper.brightness}%</span>
              </div>
              <input
                type="range"
                min="20"
                max="120"
                step="5"
                value={wallpaper.brightness}
                onChange={(e) => updateWallpaper({ brightness: parseInt(e.target.value, 10) })}
                className="mt-2 w-full accent-[var(--accent-color)]"
              />
            </label>

            <label className="block">
              <div className="flex justify-between text-xs text-[var(--text-secondary)]">
                <span>Horizontal Position</span>
                <span className="font-mono-tabular">{wallpaper.offsetX}%</span>
              </div>
              <input
                type="range"
                min="-50"
                max="50"
                step="1"
                value={wallpaper.offsetX}
                onChange={(e) => updateWallpaper({ offsetX: parseInt(e.target.value, 10) })}
                className="mt-2 w-full accent-[var(--accent-color)]"
              />
            </label>

            <label className="block">
              <div className="flex justify-between text-xs text-[var(--text-secondary)]">
                <span>Dark Overlay (Contrast Scrim)</span>
                <span className="font-mono-tabular">{wallpaper.overlayOpacity}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="85"
                step="5"
                value={wallpaper.overlayOpacity}
                onChange={(e) => updateWallpaper({ overlayOpacity: parseInt(e.target.value, 10) })}
                className="mt-2 w-full accent-[var(--accent-color)]"
              />
            </label>
          </div>
        )}

        <div className="mt-6 flex justify-end border-t border-[var(--border-hairline)] pt-4">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-md bg-[var(--accent-color)] px-6 py-2 text-sm font-medium text-[var(--accent-contrast)]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
