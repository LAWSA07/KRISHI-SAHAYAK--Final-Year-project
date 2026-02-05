import { useRef, useState, type DragEvent, type ChangeEvent } from "react";
import { cn } from "../../lib/cn";
import Button from "./Button";

export interface UploadProps {
  accept?: string;
  maxSize?: number;
  onFile: (file: File) => void;
  disabled?: boolean;
  label?: string;
  className?: string;
}

const defaultAccept = "image/*";
const defaultMaxSize = 10 * 1024 * 1024; // 10MB

export function Upload({
  accept = defaultAccept,
  maxSize = defaultMaxSize,
  onFile,
  disabled,
  label = "Choose file",
  className,
}: UploadProps) {
  const [drag, setDrag] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const validate = (file: File): string | null => {
    if (file.size > maxSize) return `File too large (max ${Math.round(maxSize / 1024 / 1024)}MB)`;
    return null;
  };

  const handleFile = (file: File | null) => {
    setError(null);
    if (!file) return;
    const err = validate(file);
    if (err) {
      setError(err);
      return;
    }
    onFile(file);
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDrag(false);
    if (disabled) return;
    const file = e.dataTransfer.files?.[0];
    handleFile(file ?? null);
  };

  const onDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDrag(true);
  };

  const onDragLeave = () => setDrag(false);

  const onChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    handleFile(file ?? null);
    e.target.value = "";
  };

  return (
    <div className={cn("space-y-2", className)}>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        onChange={onChange}
        disabled={disabled}
        className="sr-only"
        id="upload-input"
        aria-describedby={error ? "upload-error" : undefined}
      />
      <div
        onDrop={onDrop}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        className={cn(
          "card-glass border-2 border-dashed p-8 text-center transition-all duration-fast",
          drag && "border-accent bg-accent/10",
          disabled && "opacity-60 pointer-events-none"
        )}
      >
        <p className="text-body text-surface-muted mb-4">
          Drag and drop your file here, or
        </p>
        <Button
          type="button"
          variant="secondary"
          onClick={() => inputRef.current?.click()}
          disabled={disabled}
          aria-label={label}
        >
          {label}
        </Button>
      </div>
      {error && (
        <p id="upload-error" className="text-small text-red-400" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export default Upload;
