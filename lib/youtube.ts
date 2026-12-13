/**
 * Extracts the YouTube video ID from various YouTube URL formats
 */
export function extractYouTubeVideoId(url: string): string | null {
  if (!url) return null;

  const regExp = /^.*((youtu.be\/)|(v\/)|(\/u\/\w\/)|(embed\/)|(watch\?))\??v?=?([^#&?]*).*/;
  const match = url.match(regExp);
  
  return (match && match[7].length === 11) ? match[7] : null;
}

/**
 * Validates if a URL is a valid YouTube URL
 */
export function isValidYouTubeUrl(url: string): boolean {
  if (!url) return false;
  
  const youtubeRegex = /^(https?:\/\/)?(www\.)?(youtube\.com\/(watch\?v=|embed\/)|youtu\.be\/).+/;
  return youtubeRegex.test(url);
}

/**
 * Converts a YouTube URL to an embed URL
 */
export function getYouTubeEmbedUrl(url: string): string | null {
  const videoId = extractYouTubeVideoId(url);
  if (!videoId) return null;
  
  return `https://www.youtube.com/embed/${videoId}`;
}

/**
 * Gets the thumbnail URL for a YouTube video
 */
export function getYouTubeThumbnail(url: string, quality: "default" | "medium" | "high" | "standard" | "maxres" = "medium"): string | null {
  const videoId = extractYouTubeVideoId(url);
  if (!videoId) return null;
  
  const qualityMap = {
    default: "default",
    medium: "mqdefault",
    high: "hqdefault",
    standard: "sddefault",
    maxres: "maxresdefault"
  };
  
  return `https://img.youtube.com/vi/${videoId}/${qualityMap[quality]}.jpg`;
}

/**
 * Validates YouTube URL and provides user-friendly error messages
 */
export function validateYouTubeUrl(url: string): { isValid: boolean; error?: string } {
  if (!url) {
    return { isValid: false, error: "URL is required" };
  }
  
  if (!isValidYouTubeUrl(url)) {
    return { isValid: false, error: "Please enter a valid YouTube URL" };
  }
  
  const videoId = extractYouTubeVideoId(url);
  if (!videoId) {
    return { isValid: false, error: "Could not extract video ID from URL" };
  }
  
  return { isValid: true };
}
