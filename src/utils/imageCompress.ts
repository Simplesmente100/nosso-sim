export const ALLOWED_GUEST_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const MAX_GUEST_RAW_FILE_BYTES = 10 * 1024 * 1024; // 10 MB antes de comprimir
export const MAX_GUEST_COMPRESSED_BYTES = 1500 * 1024; // 1,5 MB após comprimir (limite do bucket)

export function validateGuestImageFile(file: { type: string; size: number }): string | null {
  if (!ALLOWED_GUEST_IMAGE_TYPES.includes(file.type as (typeof ALLOWED_GUEST_IMAGE_TYPES)[number])) {
    return "Formato inválido. Envie uma imagem JPG, PNG ou WebP.";
  }
  if (file.size <= 0) {
    return "O arquivo selecionado está vazio.";
  }
  if (file.size > MAX_GUEST_RAW_FILE_BYTES) {
    return "A imagem original é muito grande (máximo 10 MB).";
  }
  return null;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function computeScaledDimensions(
  width: number,
  height: number,
  maxDimension: number
): { width: number; height: number } {
  if (width <= 0 || height <= 0) return { width: maxDimension, height: maxDimension };
  if (width <= maxDimension && height <= maxDimension) {
    return { width: Math.round(width), height: Math.round(height) };
  }
  const ratio = Math.min(maxDimension / width, maxDimension / height);
  return {
    width: Math.max(1, Math.round(width * ratio)),
    height: Math.max(1, Math.round(height * ratio)),
  };
}

export interface CompressedImageResult {
  blob: Blob;
  dataUrl: string;
  sizeBytes: number;
  width: number;
  height: number;
}

export async function compressImageInBrowser(
  file: File,
  options?: { maxDimension?: number; quality?: number }
): Promise<CompressedImageResult> {
  const validationError = validateGuestImageFile(file);
  if (validationError) throw new Error(validationError);

  const maxDimension = options?.maxDimension ?? 1280;
  const quality = options?.quality ?? 0.78;

  const dataUrlInput = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Não foi possível ler a imagem."));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Não foi possível decodificar a imagem."));
    image.src = dataUrlInput;
  });

  const scaled = computeScaledDimensions(img.naturalWidth || img.width, img.naturalHeight || img.height, maxDimension);
  const canvas = document.createElement("canvas");
  canvas.width = scaled.width;
  canvas.height = scaled.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas não disponível neste navegador.");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, scaled.width, scaled.height);
  ctx.drawImage(img, 0, 0, scaled.width, scaled.height);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => {
        if (!result) reject(new Error("Falha ao comprimir a imagem."));
        else resolve(result);
      },
      "image/jpeg",
      quality
    );
  });

  if (blob.size > MAX_GUEST_COMPRESSED_BYTES) {
    throw new Error("A imagem ainda ficou acima de 1,5 MB após a compressão. Tente outra foto.");
  }

  const dataUrl = canvas.toDataURL("image/jpeg", quality);
  return {
    blob,
    dataUrl,
    sizeBytes: blob.size,
    width: scaled.width,
    height: scaled.height,
  };
}
