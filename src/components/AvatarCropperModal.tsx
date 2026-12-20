import React, { useRef, useState } from 'react';
import { RotateCcw, Trash2, Upload, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

interface AvatarCropperModalProps {
  open: boolean;
  onClose: () => void;
}

export const AvatarCropperModal: React.FC<AvatarCropperModalProps> = ({ open, onClose }) => {
  const { companion, updateCompanion, resetCompanionAvatar } = useApp();
  const [sourceImg, setSourceImg] = useState<HTMLImageElement | null>(null);
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1.1);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dragStartRef = useRef<{ x: number; y: number; origX: number; origY: number } | null>(null);

  if (!open) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file (JPG, PNG, WebP, etc.).');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataStr = String(reader.result);
      const img = new Image();
      img.onload = () => {
        setSourceImg(img);
        setSourceUrl(dataStr);
        setZoom(1.1);
        setOffsetX(0);
        setOffsetY(0);
      };
      img.onerror = () => setError('Could not load the selected image.');
      img.src = dataStr;
    };
    reader.readAsDataURL(file);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!sourceUrl) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      origX: offsetX,
      origY: offsetY,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setOffsetX(Math.max(-120, Math.min(120, Math.round(dragStartRef.current.origX + dx))));
    setOffsetY(Math.max(-120, Math.min(120, Math.round(dragStartRef.current.origY + dy))));
  };

  const handlePointerUp = () => {
    setDragging(false);
    dragStartRef.current = null;
  };

  const handleApplyCutout = () => {
    if (!sourceImg) {
      onClose();
      return;
    }
    // Render crisp 256x256 circular cutout PNG
    const size = 256;
    const previewSize = 224;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, size, size);
    ctx.save();
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();

    const imgRatio = sourceImg.width / sourceImg.height;
    let baseW = size;
    let baseH = size;
    if (imgRatio > 1) {
      baseH = size;
      baseW = size * imgRatio;
    } else {
      baseW = size;
      baseH = size / imgRatio;
    }

    const drawW = baseW * zoom;
    const drawH = baseH * zoom;
    const scaleToCanvas = size / previewSize;
    const drawX = (size - drawW) / 2 + offsetX * scaleToCanvas;
    const drawY = (size - drawH) / 2 + offsetY * scaleToCanvas;

    ctx.drawImage(sourceImg, drawX, drawY, drawW, drawH);
    ctx.restore();

    const circularPng = canvas.toDataURL('image/png');
    updateCompanion({ avatarDataUrl: circularPng });
    setSourceImg(null);
    setSourceUrl(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-4">
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Motivation Figure Photo
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Insert any photo and adjust the circular cutout.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close avatar cropper"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Circular Cutout Stage */}
        <div className="mt-5 flex flex-col items-center">
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            className={`relative flex h-56 w-56 select-none items-center justify-center overflow-hidden rounded-full border-4 border-[var(--accent-color)] bg-[var(--bg-subtle)] shadow-inner ${
              sourceUrl ? 'cursor-grab touch-none active:cursor-grabbing' : ''
            }`}
          >
            {sourceUrl ? (
              <img
                src={sourceUrl}
                alt="Circular crop preview"
                draggable={false}
                className="pointer-events-none max-w-none select-none"
                style={{
                  width: sourceImg && sourceImg.width > sourceImg.height ? `${224 * (sourceImg.width / sourceImg.height) * zoom}px` : `${224 * zoom}px`,
                  height: sourceImg && sourceImg.height >= sourceImg.width ? `${224 * (sourceImg.height / sourceImg.width) * zoom}px` : `${224 * zoom}px`,
                  transform: `translate(${offsetX}px, ${offsetY}px)`,
                }}
              />
            ) : companion.avatarDataUrl ? (
              <img
                src={companion.avatarDataUrl}
                alt="Current figure avatar"
                className="h-full w-full rounded-full object-cover"
              />
            ) : (
              <span className="px-6 text-center text-xs text-[var(--text-muted)]">
                Choose a photo below to cut into a round figure
              </span>
            )}
          </div>

          {sourceUrl && (
            <p className="mt-2.5 text-xs text-[var(--text-muted)]">
              Drag inside the circle to position your photo.
            </p>
          )}
        </div>

        {error && <p className="mt-3 text-center text-xs text-red-600 dark:text-red-400">{error}</p>}

        {/* Upload / Reset Row */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          <label className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-lg bg-[var(--accent-color)] px-4 py-2 text-xs font-medium text-[var(--accent-contrast)] hover:opacity-90">
            <Upload className="h-3.5 w-3.5" />
            <span>{sourceUrl ? 'Choose Another Photo' : 'Insert Photo'}</span>
            <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
          </label>

          {sourceUrl && (
            <button
              type="button"
              onClick={() => {
                setZoom(1.1);
                setOffsetX(0);
                setOffsetY(0);
              }}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] px-3.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Center</span>
            </button>
          )}

          {companion.avatarDataUrl && (
            <button
              type="button"
              onClick={() => {
                resetCompanionAvatar();
                setSourceImg(null);
                setSourceUrl(null);
              }}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] px-3.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Use Default Figure</span>
            </button>
          )}
        </div>

        {/* Zoom Slider */}
        {sourceUrl && (
          <div className="mt-5 border-t border-[var(--border-hairline)] pt-4">
            <label className="block">
              <div className="flex justify-between text-xs text-[var(--text-secondary)]">
                <span>Zoom</span>
                <span className="font-mono-tabular">{zoom.toFixed(2)}x</span>
              </div>
              <input
                type="range"
                min="1"
                max="3"
                step="0.05"
                value={zoom}
                onChange={(e) => setZoom(parseFloat(e.target.value))}
                className="mt-2 w-full accent-[var(--accent-color)]"
              />
            </label>
          </div>
        )}

        <div className="mt-6 flex justify-end gap-2.5 border-t border-[var(--border-hairline)] pt-4">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] rounded-lg border border-[var(--border-hairline)] px-4 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleApplyCutout}
            className="min-h-[42px] rounded-lg bg-[var(--accent-color)] px-5 text-xs font-medium text-[var(--accent-contrast)] hover:opacity-90"
          >
            {sourceUrl ? 'Save Round Cutout' : 'Done'}
          </button>
        </div>
      </div>
    </div>
  );
};
