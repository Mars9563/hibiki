'use client';

import { useCallback, useEffect, useState } from 'react';
import Cropper, { type Area } from 'react-easy-crop';
import { toast } from 'sonner';
import { Face } from '@/components/face';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { getCroppedImageBlob } from '@/lib/cropImage';

const TYPES = ['image/jpeg', 'image/png', 'image/webp'];
// The picture is cropped to 512 px before it is uploaded, so this only
// guards against files too large to open comfortably.
const MAX_MB = 10;

interface PhotoFieldProps {
  name: string;
  url?: string | null;
  /** Called with the cropped picture. Nothing is uploaded here. */
  onPick: (photo: Blob) => void;
}

// The current picture; click it to choose another one and crop it.
export function PhotoField({ name, url, onPick }: PhotoFieldProps) {
  const [source, setSource] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  useEffect(() => {
    if (!source) return;
    return () => URL.revokeObjectURL(source);
  }, [source]);
  useEffect(() => {
    if (!preview) return;
    return () => URL.revokeObjectURL(preview);
  }, [preview]);

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ''; // the same file can be picked again
    if (!file) return;
    if (!TYPES.includes(file.type)) {
      toast.error('Choose a JPG, PNG or WebP picture.');
      return;
    }
    if (file.size > MAX_MB * 1024 * 1024) {
      toast.error(`Choose a picture under ${MAX_MB} MB.`);
      return;
    }
    setSource(URL.createObjectURL(file));
  }

  return (
    <>
      <label className="flex w-fit cursor-pointer items-center gap-5 rounded-lg has-focus-visible:outline-2 has-focus-visible:outline-offset-8 has-focus-visible:outline-ring">
        <input
          type="file"
          accept={TYPES.join(',')}
          onChange={handleFile}
          className="sr-only"
        />
        <Face name={name} url={preview ?? url} size="5.5rem" className="set" />
        <span className="underline underline-offset-4">Change photo</span>
      </label>

      <Dialog
        open={source !== null}
        onOpenChange={(open) => !open && setSource(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Crop your photo</DialogTitle>
          </DialogHeader>
          {source && (
            <CropForm
              source={source}
              onCancel={() => setSource(null)}
              onDone={(photo) => {
                setPreview(URL.createObjectURL(photo));
                setSource(null);
                onPick(photo);
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

function CropForm({
  source,
  onCancel,
  onDone,
}: {
  source: string;
  onCancel: () => void;
  onDone: (photo: Blob) => void;
}) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [area, setArea] = useState<Area | null>(null);
  const [busy, setBusy] = useState(false);

  const onCropComplete = useCallback(
    (_: Area, pixels: Area) => setArea(pixels),
    []
  );

  async function use() {
    if (!area) return;
    setBusy(true);
    try {
      onDone(await getCroppedImageBlob(source, area));
    } catch {
      toast.error('That picture could not be read. Try another one.');
      setBusy(false);
    }
  }

  return (
    <>
      {/* The round edge shows what will be visible; a square is stored. */}
      <div className="window relative h-72 w-full">
        <Cropper
          image={source}
          crop={crop}
          zoom={zoom}
          aspect={1}
          cropShape="round"
          showGrid={false}
          onCropChange={setCrop}
          onZoomChange={setZoom}
          onCropComplete={onCropComplete}
        />
      </div>
      <label className="flex items-center gap-4">
        Zoom
        <input
          type="range"
          className="slider"
          min={1}
          max={3}
          step={0.05}
          value={zoom}
          onChange={(e) => setZoom(Number(e.target.value))}
        />
      </label>
      <DialogFooter>
        <Button variant="outline" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
        <Button onClick={use} disabled={busy || !area}>
          Use photo
        </Button>
      </DialogFooter>
    </>
  );
}
