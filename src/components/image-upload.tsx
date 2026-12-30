'use client';

import { useState } from 'react';
import { ImagePlus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { cloudinaryConfig, uploadImage, type ImageKind } from '@/lib/upload-image';

export function ImageUpload({
  id,
  value,
  onChange,
  kind,
  disabled,
  onBusy,
}: {
  id: string;
  value: string;
  onChange: (url: string) => void;
  kind: ImageKind;
  disabled?: boolean;
  onBusy?: (busy: boolean) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const ready = cloudinaryConfig() !== null;

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    onBusy?.(true);
    setError('');
    try {
      onChange(await uploadImage(file, kind));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'No se pudo subir la foto.');
    } finally {
      setBusy(false);
      onBusy?.(false);
    }
  };

  const blocked = disabled || busy || !ready;

  return (
    <div className="flex min-w-0 items-center gap-3">
      {value ? <img src={value} alt="Vista previa de la foto" className="h-16 w-16 shrink-0 rounded-lg border object-cover" /> : null}
      <div className="min-w-0 space-y-1.5">
        <input
          id={id}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="peer sr-only"
          disabled={blocked}
          onChange={(event) => {
            void pick(event.target.files?.[0]);
            event.target.value = '';
          }}
        />
        <label
          htmlFor={id}
          aria-hidden="true"
          className={cn(
            'inline-flex h-10 cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg border border-input bg-background px-3 text-sm font-medium ring-offset-background transition-colors hover:bg-accent hover:text-accent-foreground peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2',
            blocked && 'cursor-not-allowed opacity-50 hover:bg-background hover:text-foreground',
          )}
        >
          <ImagePlus className="h-4 w-4 shrink-0" />
          {busy ? 'Subiendo foto…' : value ? 'Elegir otra foto' : 'Elegir foto'}
        </label>
        <p className="text-xs text-muted-foreground" aria-live="polite">
          {!ready ? 'Falta el nombre de la nube y el preset de Cloudinary en el entorno.' : 'JPG, PNG o WebP.'}
        </p>
        {error ? <p className="text-xs text-destructive">{error}</p> : null}
      </div>
    </div>
  );
}
