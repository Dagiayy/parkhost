"use client";

import { useState } from 'react';
import { UploadCloud, AlertCircle, X, ImageIcon } from 'lucide-react';

export const MAX_PHOTOS = 8;
const ALLOWED_PHOTO_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_PHOTO_BYTES = 8 * 1024 * 1024;

export interface StagedPhoto {
  file: File;
  previewUrl: string;
}

/** Shared by entrance-photo and spot-photo sections on both the provider add-spot form and the admin quick-create modal - same constraints, different storage category. */
export function PhotoPickerSection({
  title,
  description,
  photos,
  onPhotosChange,
}: {
  title: string;
  description: string;
  photos: StagedPhoto[];
  onPhotosChange: (updater: (prev: StagedPhoto[]) => StagedPhoto[]) => void;
}) {
  const [warning, setWarning] = useState<string | null>(null);

  function handleSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(e.target.files ?? []);
    e.target.value = ''; // allow re-selecting the same file after removing it
    if (selected.length === 0) return;

    const accepted: StagedPhoto[] = [];
    const rejected: string[] = [];
    for (const file of selected) {
      if (!ALLOWED_PHOTO_TYPES.has(file.type)) {
        rejected.push(`${file.name} (only JPEG, PNG, or WEBP allowed)`);
        continue;
      }
      if (file.size > MAX_PHOTO_BYTES) {
        rejected.push(`${file.name} (larger than 8MB)`);
        continue;
      }
      accepted.push({ file, previewUrl: URL.createObjectURL(file) });
    }

    onPhotosChange((prev) => {
      const combined = [...prev, ...accepted];
      if (combined.length > MAX_PHOTOS) {
        rejected.push(`${combined.length - MAX_PHOTOS} photo(s) over the ${MAX_PHOTOS}-photo limit`);
        return combined.slice(0, MAX_PHOTOS);
      }
      return combined;
    });
    setWarning(rejected.length > 0 ? `Skipped: ${rejected.join(', ')}` : null);
  }

  function removePhoto(index: number) {
    onPhotosChange((prev) => {
      const next = [...prev];
      const [removed] = next.splice(index, 1);
      if (removed) URL.revokeObjectURL(removed.previewUrl);
      return next;
    });
  }

  return (
    <div>
      <h3 className="text-sm font-bold text-slate-900 mb-1">{title}</h3>
      <p className="text-xs text-slate-500 mb-3">{description}</p>

      {warning && (
        <div className="mb-3 flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-100 text-amber-700 text-xs px-3 py-2">
          <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
          <span>{warning}</span>
        </div>
      )}

      {photos.length > 0 && (
        <div className="grid grid-cols-4 gap-2 mb-3">
          {photos.map((photo, i) => (
            <div key={photo.previewUrl} className="relative group aspect-square rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo.previewUrl} alt={photo.file.name} className="w-full h-full object-cover" />
              <button
                type="button"
                onClick={() => removePhoto(i)}
                className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black/80 transition-colors"
                aria-label={`Remove ${photo.file.name}`}
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {photos.length < MAX_PHOTOS && (
        <label className="border-2 border-dashed border-slate-200 rounded-xl p-5 flex flex-col items-center justify-center bg-slate-50 hover:bg-slate-100 hover:border-emerald-300 cursor-pointer transition-colors">
          <div className="w-9 h-9 bg-slate-200 text-slate-400 rounded-full flex items-center justify-center mb-2">
            {photos.length > 0 ? <ImageIcon className="w-4 h-4" /> : <UploadCloud className="w-4 h-4" />}
          </div>
          <p className="text-xs font-medium text-slate-600">{photos.length > 0 ? 'Add more photos' : 'Click to upload photos'}</p>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            onChange={handleSelect}
            className="hidden"
          />
        </label>
      )}
    </div>
  );
}
