// Screenshots sent to the AI: same limits as the backend (docs/API.md), checked here first for a quicker message.
export const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

/** Returns an error message for an image the backend would refuse, or "" when it is fine. */
export function checkImage(file) {
  if (!IMAGE_TYPES.includes(file.type)) return "Use a PNG, JPEG or WebP image.";
  if (file.size > MAX_IMAGE_BYTES) return "The image must be at most 4 MB.";
  return "";
}

// File -> plain Base64 (without the "data:image/png;base64," prefix that readAsDataURL adds).
export function readAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.slice(reader.result.indexOf(",") + 1));
    reader.onerror = () => reject(new Error("Could not read the image."));
    reader.readAsDataURL(file);
  });
}
