"use client";

import type { NewsPhoto } from "@/components/news/newsContent";
import { ImageField } from "./ImageField";

/** A photo with its description (alt text) and focus point, as the news tiles use them.
 * With `focus` off the focus point is not shown, and the photo keeps the one it has.
 * Given `alt`, the description is not shown either: the photo keeps its own, or takes `alt`. */
export function PhotoFields({ prefix, label, photo, onSrc, focus = true, alt }: { prefix: string; label: string; photo?: NewsPhoto; onSrc?: (src: string) => void; focus?: boolean; alt?: string }) {
  return (
    <>
      <ImageField name={prefix} label={label} value={photo?.src} required onChange={(image) => onSrc?.(image?.src ?? "")} />
      {alt !== undefined ? (
        <input type="hidden" name={`${prefix}Alt`} value={photo?.alt || alt} />
      ) : (
        <div className="adm-field">
          <label htmlFor={`${prefix}Alt`} className="adm-required">
            Description
          </label>
          <div>
            <input id={`${prefix}Alt`} name={`${prefix}Alt`} className="adm-input" required maxLength={200} defaultValue={photo?.alt} />
            <p className="adm-hint">What the photo shows, for screen readers and search engines.</p>
          </div>
        </div>
      )}
      {focus ? (
        <div className="adm-field">
          <label htmlFor={`${prefix}Position`}>Focus point</label>
          <div>
            <input id={`${prefix}Position`} name={`${prefix}Position`} className="adm-input" defaultValue={photo?.position} placeholder="center" />
            <p className="adm-hint">Which part stays in frame when the photo is cropped, e.g. &quot;center 40%&quot; or &quot;70% 30%&quot;.</p>
          </div>
        </div>
      ) : (
        <input type="hidden" name={`${prefix}Position`} value={photo?.position ?? ""} />
      )}
    </>
  );
}
