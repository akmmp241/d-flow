/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { useEffect, useRef, useState } from "react";
import { Button } from "@makeplane/propel/components/button";
import { MAX_FILE_SIZE } from "@plane/constants";
import { cn, getFileURL } from "@plane/utils";

const ALLOWED_IMAGE_MIME_TYPES = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif"]);
const ACCEPTED_IMAGE_ATTR = "image/jpeg,image/jpg,image/png,image/webp,image/gif";

type Props = {
  defaultImageUrl?: string;
  onUpload: (file: File) => Promise<string>;
  onChange: (url: string) => void;
};

export function ImageUploadRoot(props: Props) {
  const { defaultImageUrl, onUpload, onChange } = props;
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!selectedFile) {
      setPreviewUrl(null);
      return;
    }
    const objectUrl = URL.createObjectURL(selectedFile);
    setPreviewUrl(objectUrl);
    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [selectedFile]);

  const validateAndSelectFile = (file: File | undefined) => {
    if (!file) return;
    if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type)) {
      setError("Please upload a JPEG, PNG, WebP, or GIF file.");
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setError("File size cannot exceed 5 MB.");
      return;
    }
    setError(null);
    setSelectedFile(file);
  };

  const handleUpload = async () => {
    if (!selectedFile) return;
    setIsUploading(true);
    setError(null);
    try {
      const uploadedUrl = await onUpload(selectedFile);
      onChange(uploadedUrl);
      setSelectedFile(null);
    } catch (err) {
      const message =
        typeof err === "object" && err !== null && "error" in err && typeof err.error === "string"
          ? err.error
          : err instanceof Error
            ? err.message
            : "Failed to upload icon.";
      setError(message);
    } finally {
      setIsUploading(false);
    }
  };

  const displayPreview = previewUrl ?? (defaultImageUrl ? (getFileURL(defaultImageUrl) ?? defaultImageUrl) : null);

  return (
    <div className="flex h-full w-72 flex-col justify-between gap-3 p-2">
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          validateAndSelectFile(e.dataTransfer.files?.[0]);
        }}
        className={cn(
          "flex flex-1 cursor-pointer flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed border-subtle p-4 text-center transition-colors hover:bg-layer-1",
          {
            "border-accent-strong bg-layer-1": isDragging,
          }
        )}
      >
        {displayPreview ? (
          <img src={displayPreview} alt="Icon preview" className="size-20 rounded-md object-cover" />
        ) : null}
        <div className="space-y-1">
          <p className="text-body-xs-medium text-primary">
            {isDragging
              ? "Drop icon here"
              : displayPreview
                ? "Click or drag to replace"
                : "Click or drag & drop an icon"}
          </p>
          <p className="text-caption-sm-regular text-tertiary">JPEG, PNG, WebP, or GIF (max 5 MB)</p>
        </div>
      </button>

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_IMAGE_ATTR}
        aria-label="Upload icon file"
        className="hidden"
        onChange={(e) => {
          validateAndSelectFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      {error && <p className="text-caption-sm-regular text-danger-primary">{error}</p>}

      <Button
        type="button"
        variant="primary"
        size="md"
        stretch="full"
        label={isUploading ? "Uploading..." : "Upload & Save"}
        onClick={handleUpload}
        disabled={!selectedFile}
        loading={isUploading}
      />
    </div>
  );
}
