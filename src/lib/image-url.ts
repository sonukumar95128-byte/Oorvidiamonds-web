/**
 * A photo scaled down to `width` pixels. The originals are up to 1.7 MB each,
 * far too heavy for cards and thumbnails.
 * Uploaded photos go through the Next image optimizer, which accepts only its
 * configured widths, so use one of these.
 */
export function sizedImage(url: string, width: 256 | 640 | 1200 | 1920): string {
  if (url.startsWith("https://res.cloudinary.com/")) {
    return url.replace("/image/upload/", `/image/upload/c_limit,f_auto,q_auto,w_${width}/`);
  }
  if (/^https:\/\/[^/]+\.public\.blob\.vercel-storage\.com\//.test(url)) {
    return `/_next/image?url=${encodeURIComponent(url)}&w=${width}&q=75`;
  }
  return url;
}
