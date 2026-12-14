"use client";

import { useId, useRef, useState } from "react";
import { uploadImage, type UploadedImage } from "./uploadImage";

/**
 * An image picker: shows the current image, and uploads a new one (resized in
 * the browser) on choose or drop. The image's path goes in a hidden input
 * named `name`, with its size in `<name>Width` and `<name>Height`.
 */
export function ImageField({
  name,
  label,
  value: initial,
  fallback,
  portrait = false,
  required = false,
  compact = false,
  onChange,
}: {
  name: string;
  label: string;
  /** The current image's path, if one is set. */
  value?: string;
  /** Shown (and used) when no image is set, e.g. the event's built-in poster. */
  fallback?: string;
  portrait?: boolean;
  required?: boolean;
  /** A single row, the file's name and a Browse button, with no large preview. */
  compact?: boolean;
  onChange?: (image: UploadedImage | null) => void;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState(initial ?? "");
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const shown = value || fallback;

  async function take(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const image = await uploadImage(file);
      setValue(image.src);
      setSize({ width: image.width, height: image.height });
      onChange?.(image);
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "The upload failed.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  function clear() {
    setValue("");
    setSize(null);
    onChange?.(null);
  }

  const drop = {
    onDragOver(event: React.DragEvent) {
      event.preventDefault();
      setOver(true);
    },
    onDragLeave() {
      setOver(false);
    },
    onDrop(event: React.DragEvent) {
      event.preventDefault();
      setOver(false);
      take(event.dataTransfer.files[0]);
    },
  };

  const fields = (
    <>
      <input type="hidden" name={name} value={value} />
      <input type="hidden" name={`${name}Width`} value={size?.width ?? ""} />
      <input type="hidden" name={`${name}Height`} value={size?.height ?? ""} />
      <input
        ref={input}
        id={id}
        type="file"
        accept="image/*"
        className="adm-sr"
        aria-labelledby={`${id}-label`}
        onChange={(event) => take(event.target.files?.[0])}
      />
    </>
  );

  if (compact) {
    return (
      <div className="adm-field">
        <span className={`adm-label${required ? " adm-required" : ""}`} id={`${id}-label`}>
          {label}
        </span>
        <div>
          {fields}
          <div className="adm-image-row" data-over={over || undefined} {...drop}>
            <span className="adm-input adm-image-name" title={shown}>
              {shown && (
                // eslint-disable-next-line @next/next/no-img-element -- a live preview of any upload
                <img src={shown} alt="" />
              )}
              <span>{busy ? "Uploading…" : shown ? shown.split("/").pop() : "No image yet"}</span>
            </span>
            {value && (
              <button type="button" className="adm-icon-btn" aria-label={`Remove ${label.toLowerCase()}`} title={fallback ? "Use the built-in image" : "Remove"} onClick={clear}>
                ×
              </button>
            )}
            <button type="button" className="adm-btn adm-btn-ghost adm-image-browse" onClick={() => input.current?.click()} disabled={busy}>
              Browse
            </button>
          </div>
          {error && <p className="adm-hint" style={{ color: "var(--adm-red)" }}>{error}</p>}
        </div>
      </div>
    );
  }

  return (
    <div className="adm-field">
      <span className={`adm-label${required ? " adm-required" : ""}`} id={`${id}-label`}>
        {label}
      </span>
      <div>
        {fields}
        {shown ? (
          <div className={`adm-image${portrait ? " adm-image-portrait" : ""}`}>
            {/* eslint-disable-next-line @next/next/no-img-element -- a live preview of any upload */}
            <img src={shown} alt="" />
            <div className="adm-image-tools">
              <button type="button" className="adm-icon-btn" onClick={() => input.current?.click()} aria-label={`Replace ${label.toLowerCase()}`} title="Replace" disabled={busy}>
                ✎
              </button>
              {value && (
                <button
                  type="button"
                  className="adm-icon-btn"
                  aria-label={`Remove ${label.toLowerCase()}`}
                  title={fallback ? "Use the built-in image" : "Remove"}
                  onClick={clear}
                >
                  🗑
                </button>
              )}
            </div>
          </div>
        ) : (
          <button
            type="button"
            className="adm-dropzone"
            data-over={over || undefined}
            onClick={() => input.current?.click()}
            {...drop}
          >
            {busy ? "Uploading…" : "Drop an image here, or choose one"}
          </button>
        )}
        {busy && shown && <p className="adm-hint">Uploading…</p>}
        {error && <p className="adm-hint" style={{ color: "var(--adm-red)" }}>{error}</p>}
      </div>
    </div>
  );
}
