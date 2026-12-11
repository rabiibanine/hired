import { cn } from "@/lib/utils";

// The only place the logo is drawn (BRAND.md section 2). Path data is copied from the master files
// in branding/. Colors are hardcoded on purpose: the logo must never pick up theme or text colors.
const CHARCOAL = "#1E293B";
const LIGHT = "#F8FAFC";
const CORAL = "#FF5A5F";

// branding/hired-logo-full.svg and hired-logo-full_reversed.svg share these paths and this viewBox.
const WORDMARK_VIEWBOX = "0 0 1061.28 349.67";
const WORDMARK_H =
  "M0,344.21V0h51.38v146.42l-8.19-6.37c6.06-15.46,15.76-27.2,29.1-35.24,13.34-8.03,28.8-12.05,46.38-12.05s34.25,3.94,48.2,11.82c13.94,7.89,24.85,18.8,32.74,32.74,7.88,13.95,11.82,29.86,11.82,47.74v159.15h-51.38v-145.05c0-12.12-2.27-22.51-6.82-31.15-4.55-8.64-10.91-15.38-19.1-20.23-8.19-4.85-17.58-7.28-28.19-7.28s-19.63,2.43-27.96,7.28c-8.34,4.85-14.86,11.6-19.55,20.23-4.7,8.64-7.05,19.03-7.05,31.15v145.05H0Z";
const WORDMARK_EXCLAMATION =
  "M211.44,344.21l9.09-63.66h60.02l-8.64,63.66h-60.48ZM230.08,241.45L258.73,5.46h60.48l-36.83,235.99h-52.29Z";
const WORDMARK_R =
  "M373.31,344.21V98.22h49.11v50.02l-4.55-7.28c5.46-16.37,14.25-28.11,26.37-35.24,12.12-7.12,26.67-10.69,43.65-10.69h15.01v46.83h-21.37c-16.98,0-30.69,5.31-41.15,15.91-10.46,10.61-15.69,25.46-15.69,44.56v141.87h-51.38Z";
const WORDMARK_E =
  "M652.96,349.67c-24.55,0-46.23-5.68-65.02-17.05-18.8-11.37-33.5-26.83-44.11-46.38-10.61-19.55-15.91-41.45-15.91-65.71s5.3-46.83,15.91-65.93c10.61-19.1,25.08-34.17,43.42-45.24,18.34-11.06,38.88-16.6,61.61-16.6,18.79,0,35.47,3.18,50.02,9.55,14.55,6.37,26.83,15.08,36.83,26.15,10,11.07,17.66,23.72,22.96,37.97,5.3,14.25,7.96,29.41,7.96,45.47,0,3.94-.16,8.04-.45,12.28-.31,4.25-.91,8.18-1.82,11.82h-195.98v-40.92h166.42l-24.1,18.64c2.73-14.85,1.66-28.11-3.18-39.79-4.85-11.67-12.43-20.92-22.74-27.74-10.31-6.82-22.28-10.23-35.92-10.23s-25.31,3.41-35.92,10.23c-10.61,6.82-18.8,16.6-24.55,29.33-5.76,12.73-8.04,27.89-6.82,45.47-1.52,16.67.83,31.23,7.05,43.65,6.21,12.43,15.01,22.13,26.37,29.1,11.37,6.98,24.17,10.46,38.42,10.46,15.15,0,27.89-3.33,38.2-10,10.3-6.67,18.64-15.3,25.01-25.92l41.83,20.92c-4.85,11.52-12.36,21.83-22.51,30.92-10.16,9.09-22.28,16.3-36.38,21.6s-29.63,7.96-46.61,7.96Z";
const WORDMARK_D =
  "M929.87,349.67c-23.35,0-44.33-5.68-62.98-17.05-18.64-11.37-33.35-26.75-44.11-46.15-10.76-19.4-16.14-41.22-16.14-65.48s5.38-46.08,16.14-65.48c10.76-19.4,25.46-34.71,44.11-45.93,18.64-11.21,39.63-16.82,62.98-16.82,19.4,0,36.75,3.94,52.06,11.82,15.3,7.89,27.35,18.8,36.15,32.74l-8.18,11.82V0h51.38v344.21h-49.11v-50.02l5.91,9.55c-8.49,14.86-20.54,26.22-36.15,34.1-15.62,7.88-32.97,11.82-52.06,11.82ZM935.33,301.93c14.25,0,26.98-3.48,38.2-10.46,11.21-6.97,20.08-16.6,26.6-28.87,6.52-12.28,9.78-26.15,9.78-41.61s-3.26-28.87-9.78-41.15c-6.52-12.28-15.39-21.9-26.6-28.87-11.22-6.97-23.95-10.46-38.2-10.46s-27.13,3.57-38.65,10.69c-11.52,7.13-20.46,16.68-26.83,28.65-6.37,11.98-9.55,25.69-9.55,41.15s3.18,29.33,9.55,41.61c6.37,12.28,15.23,21.9,26.6,28.87,11.37,6.98,24.33,10.46,38.88,10.46Z";

// branding/hired-icon_nobox.svg and _noboxreversed.svg share these paths. The master files are 512x512
// with padding; this viewBox is cropped to the artwork so the icon lines up with text and buttons.
const ICON_VIEWBOX = "58.63 43.16 394.75 425.68";
const ICON_H =
  "M58.63,468.84V43.16h63.54v181.06l-10.12-7.87c7.49-19.12,19.49-33.64,35.99-43.58,16.49-9.93,35.61-14.9,57.36-14.9s42.36,4.88,59.61,14.62c17.24,9.75,30.73,23.25,40.49,40.49,9.74,17.25,14.62,36.93,14.62,59.04v196.81h-63.54v-179.38c0-14.99-2.81-27.83-8.43-38.52-5.62-10.68-13.5-19.02-23.62-25.02-10.12-5.99-21.75-9-34.86-9s-24.28,3-34.58,9c-10.31,6-18.37,14.34-24.18,25.02-5.82,10.68-8.72,23.53-8.72,38.52v179.38h-63.54Z";
const ICON_EXCLAMATION =
  "M320.1,468.84l11.25-78.72h74.23l-10.68,78.72h-74.79ZM343.16,341.75l35.43-291.84h74.79l-45.55,291.84h-64.67Z";

// branding/hired-icon_box.svg: a full 512x512 rounded square with its own, smaller letter paths.
const BOXED_VIEWBOX = "0 0 512 512";
const BOXED_H =
  "M99.98,424.24V87.76h50.23v143.13l-8-6.22c5.92-15.11,15.4-26.59,28.45-34.45,13.04-7.85,28.15-11.78,45.34-11.78s33.48,3.85,47.12,11.56c13.63,7.71,24.29,18.38,32,32,7.7,13.63,11.56,29.19,11.56,46.67v155.57h-50.23v-141.79c0-11.85-2.22-22-6.67-30.45-4.44-8.45-10.67-15.04-18.67-19.78-8-4.74-17.19-7.11-27.56-7.11s-19.19,2.38-27.34,7.11c-8.15,4.74-14.52,11.33-19.11,19.78-4.6,8.45-6.89,18.6-6.89,30.45v141.79h-50.23Z";
const BOXED_EXCLAMATION =
  "M306.67,424.24l8.89-62.23h58.67l-8.45,62.23h-59.12ZM324.9,323.79l28-230.69h59.12l-36,230.69h-51.12Z";

/**
 * The Hired logo as inline SVG. Size it with a height class, for example className="h-8";
 * the width follows from the artwork.
 *
 * - variant "full" (default) is the h!red wordmark, "icon" is h!.
 * - reversed: light letters for charcoal backgrounds.
 * - boxed (icon only): h! in the charcoal rounded square, for app icon and avatar-like spots.
 */
export default function Logo({ variant = "full", boxed = false, reversed = false, className }) {
  const letters = reversed ? LIGHT : CHARCOAL;
  const svgProps = {
    xmlns: "http://www.w3.org/2000/svg",
    role: "img",
    "aria-label": "Hired",
    className: cn("w-auto shrink-0", className),
  };

  if (variant === "icon" && boxed) {
    return (
      <svg viewBox={BOXED_VIEWBOX} {...svgProps}>
        <rect width="512" height="512" rx="102.9" fill={CHARCOAL} />
        <path d={BOXED_H} fill={LIGHT} />
        <path d={BOXED_EXCLAMATION} fill={CORAL} />
      </svg>
    );
  }

  if (variant === "icon") {
    return (
      <svg viewBox={ICON_VIEWBOX} {...svgProps}>
        <path d={ICON_H} fill={letters} />
        <path d={ICON_EXCLAMATION} fill={CORAL} />
      </svg>
    );
  }

  return (
    <svg viewBox={WORDMARK_VIEWBOX} {...svgProps}>
      <path d={WORDMARK_H} fill={letters} />
      <path d={WORDMARK_EXCLAMATION} fill={CORAL} />
      <path d={WORDMARK_R} fill={letters} />
      <path d={WORDMARK_E} fill={letters} />
      <path d={WORDMARK_D} fill={letters} />
    </svg>
  );
}
