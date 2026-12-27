import React, { useState } from 'react';
import { ImagePlus, ShieldAlert, Trash2 } from 'lucide-react';
import { sanitizeExternalUrl, sanitizeSafeImageSrc } from '../lib/formatters';

interface PortfolioGalleryPickerProps {
  images: string[];
  onChange: (next: string[]) => void;
  maxImages?: number;
}

const MAX_IMAGE_DATA_LENGTH = 160_000;

async function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Unable to read selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Unsupported image format.'));
      img.onload = () => {
        const maxWidth = 960;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        let quality = 0.78;
        let dataUrl = canvas.toDataURL('image/jpeg', quality);
        while (dataUrl.length > MAX_IMAGE_DATA_LENGTH && quality > 0.35) {
          quality -= 0.12;
          dataUrl = canvas.toDataURL('image/jpeg', quality);
        }
        if (dataUrl.length > MAX_IMAGE_DATA_LENGTH) {
          reject(new Error(`"${file.name}" is still too large after compression. Try a smaller screenshot.`));
          return;
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export const PortfolioGalleryPicker: React.FC<PortfolioGalleryPickerProps> = ({
  images,
  onChange,
  maxImages = 4,
}) => {
  const [urlInput, setUrlInput] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setError('');
    const remaining = maxImages - images.length;
    if (remaining <= 0) {
      setError(`Maximum of ${maxImages} preview screenshots reached.`);
      return;
    }

    setBusy(true);
    try {
      const selected = Array.from(files).slice(0, remaining);
      const next: string[] = [...images];
      for (const file of selected) {
        if (!/^image\/(png|jpeg|jpg|webp)$/i.test(file.type)) {
          setError('Please upload PNG, JPG, or WebP screenshots only.');
          continue;
        }
        const compressed = await compressImageFile(file);
        next.push(compressed);
      }
      onChange(next.slice(0, maxImages));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process image.');
    } finally {
      setBusy(false);
    }
  };

  const handleAddUrl = () => {
    setError('');
    if (images.length >= maxImages) {
      setError(`Maximum of ${maxImages} preview screenshots reached.`);
      return;
    }
    const safe = sanitizeExternalUrl(urlInput);
    if (!safe) {
      setError('Enter a valid https:// image URL.');
      return;
    }
    onChange([...images, safe]);
    setUrlInput('');
  };

  return (
    <div className="space-y-3 p-4 rounded-xl bg-[#061426] border border-[#1B3A58]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <label className="block text-xs font-semibold text-white">
            Screenshot &amp; Preview Gallery ({images.length}/{maxImages})
          </label>
          <p className="text-[11px] text-[#A8B8C9]">
            Show UI screenshots, architecture diagrams, or demo captures so clients evaluate your
            work without exposing private source code.
          </p>
        </div>

        <label className="px-3.5 py-2 rounded-lg text-xs font-semibold text-[#061426] bg-[#00BFFF] hover:bg-[#19C8FF] inline-flex items-center gap-1.5 cursor-pointer">
          <ImagePlus className="w-3.5 h-3.5" />
          {busy ? 'Processing...' : 'Upload Screenshots'}
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            multiple
            disabled={busy || images.length >= maxImages}
            onChange={(e) => {
              void handleFiles(e.target.files);
              e.target.value = '';
            }}
            className="hidden"
          />
        </label>
      </div>

      <div className="flex flex-col sm:flex-row gap-2">
        <input
          type="url"
          value={urlInput}
          onChange={(e) => setUrlInput(e.target.value)}
          placeholder="Or paste screenshot image URL (https://...)"
          className="flex-1 px-3 py-2 rounded-lg bg-[#0D223A] border border-[#1B3A58] text-xs text-white placeholder-[#A8B8C9]/50"
        />
        <button
          type="button"
          onClick={handleAddUrl}
          disabled={images.length >= maxImages}
          className="px-3.5 py-2 rounded-lg text-xs font-medium text-[#EAF4FF] bg-[#0D223A] border border-[#1B3A58] hover:border-[#00BFFF] disabled:opacity-50 cursor-pointer"
        >
          Add Image URL
        </button>
      </div>

      {error && (
        <div className="text-xs text-[#EF5350] flex items-center gap-1.5">
          <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
          {error}
        </div>
      )}

      {images.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
          {images.map((img, idx) => {
            const safeSrc = sanitizeSafeImageSrc(img);
            if (!safeSrc) return null;
            return (
              <div
                key={`${idx}-${safeSrc.slice(0, 24)}`}
                className="relative group rounded-lg overflow-hidden border border-[#1B3A58] bg-[#0D223A] aspect-[4/3]"
              >
                <img
                  src={safeSrc}
                  alt={`Preview screenshot ${idx + 1}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => onChange(images.filter((_, i) => i !== idx))}
                  aria-label={`Remove preview image ${idx + 1}`}
                  className="absolute top-1.5 right-1.5 p-1 rounded bg-[#061426]/85 text-[#EF5350] hover:bg-[#061426] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
