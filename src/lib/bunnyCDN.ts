/**
 * BunnyCDN Video Streaming Utilities
 * 
 * Handles BunnyCDN video URLs and quality switching
 * Format: https://vz-{libraryId}.b-cdn.net/{videoId}/{quality}
 * 
 * Example: https://vz-1bb50f2e-8ea.b-cdn.net/2156e078-d881-4483-90f8-337416be58ab/original
 */

export interface BunnyCDNQuality {
  label: string;
  value: string;
  resolution?: string;
}

export interface BunnyCDNVideoInfo {
  baseUrl: string;
  libraryId: string;
  videoId: string;
  currentQuality: string;
  availableQualities: BunnyCDNQuality[];
}

/**
 * Available quality options for BunnyCDN videos
 */
export const BUNNY_CDN_QUALITIES: BunnyCDNQuality[] = [
  { label: 'Original', value: 'original', resolution: 'Original' },
  { label: '4K', value: 'play_2160p', resolution: '3840x2160' },
  { label: '1080p', value: 'play_1080p', resolution: '1920x1080' },
  { label: '720p', value: 'play_720p', resolution: '1280x720' },
  { label: '480p', value: 'play_480p', resolution: '854x480' },
  { label: '360p', value: 'play_360p', resolution: '640x360' },
  { label: '240p', value: 'play_240p', resolution: '426x240' },
];

/**
 * Check if a URL is a BunnyCDN URL
 */
export function isBunnyCDNUrl(url: string): boolean {
  if (!url) return false;
  return url.includes('b-cdn.net') || url.includes('bunnycdn.com');
}

/**
 * Parse BunnyCDN URL to extract components
 */
export function parseBunnyCDNUrl(url: string): BunnyCDNVideoInfo | null {
  if (!isBunnyCDNUrl(url)) return null;

  try {
    // Match pattern: https://vz-{libraryId}.b-cdn.net/{videoId}/{quality}
    const match = url.match(/https?:\/\/vz-([a-zA-Z0-9-]+)\.b-cdn\.net\/([a-zA-Z0-9-]+)\/([a-zA-Z0-9_-]+)/);
    
    if (match) {
      const libraryId = match[1];
      const videoId = match[2];
      const currentQuality = match[3];
      
      // Extract base URL (without quality)
      const baseUrl = `https://vz-${libraryId}.b-cdn.net/${videoId}`;
      
      return {
        baseUrl,
        libraryId,
        videoId,
        currentQuality,
        availableQualities: BUNNY_CDN_QUALITIES
      };
    }
    
    // Try alternative pattern: https://{libraryId}.bunnycdn.com/{videoId}/{quality}
    const altMatch = url.match(/https?:\/\/([a-zA-Z0-9-]+)\.bunnycdn\.com\/([a-zA-Z0-9-]+)\/([a-zA-Z0-9_-]+)/);
    if (altMatch) {
      const libraryId = altMatch[1];
      const videoId = altMatch[2];
      const currentQuality = altMatch[3];
      const baseUrl = `https://${libraryId}.bunnycdn.com/${videoId}`;
      
      return {
        baseUrl,
        libraryId,
        videoId,
        currentQuality,
        availableQualities: BUNNY_CDN_QUALITIES
      };
    }
    
    return null;
  } catch (error) {
    console.error('Error parsing BunnyCDN URL:', error);
    return null;
  }
}

/**
 * Generate BunnyCDN URL for a specific quality
 */
export function getBunnyCDNQualityUrl(baseUrl: string, quality: string): string {
  if (!baseUrl || !quality) return baseUrl;
  
  // Remove trailing slash if present
  const cleanBaseUrl = baseUrl.replace(/\/$/, '');
  
  // If baseUrl already contains a quality, replace it
  const urlParts = cleanBaseUrl.split('/');
  if (urlParts.length >= 2) {
    // Check if last part is a quality
    const lastPart = urlParts[urlParts.length - 1];
    const isQuality = BUNNY_CDN_QUALITIES.some(q => q.value === lastPart);
    
    if (isQuality) {
      // Replace quality
      urlParts[urlParts.length - 1] = quality;
      return urlParts.join('/');
    }
  }
  
  // Append quality
  return `${cleanBaseUrl}/${quality}`;
}

/**
 * Get all quality URLs for a BunnyCDN video
 */
export function getBunnyCDNQualityUrls(baseUrl: string): Record<string, string> {
  const urls: Record<string, string> = {};
  
  BUNNY_CDN_QUALITIES.forEach(quality => {
    urls[quality.value] = getBunnyCDNQualityUrl(baseUrl, quality.value);
  });
  
  return urls;
}

/**
 * Get the best quality URL based on current quality preference
 */
export function getBestBunnyCDNQualityUrl(
  url: string, 
  preferredQuality: string = 'original'
): string {
  const info = parseBunnyCDNUrl(url);
  if (!info) return url;
  
  // Check if preferred quality exists
  const qualityExists = BUNNY_CDN_QUALITIES.some(q => q.value === preferredQuality);
  if (qualityExists) {
    return getBunnyCDNQualityUrl(info.baseUrl, preferredQuality);
  }
  
  // Fallback to original
  return getBunnyCDNQualityUrl(info.baseUrl, 'original');
}

/**
 * Detect available qualities by checking which URLs are accessible
 * This is an async function that can be used to verify quality availability
 */
export async function detectAvailableQualities(
  baseUrl: string,
  timeout: number = 2000
): Promise<string[]> {
  const availableQualities: string[] = [];
  
  const checkQuality = async (quality: string): Promise<boolean> => {
    try {
      const qualityUrl = getBunnyCDNQualityUrl(baseUrl, quality);
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeout);
      
      const response = await fetch(qualityUrl, {
        method: 'HEAD',
        signal: controller.signal
      });
      
      clearTimeout(timeoutId);
      return response.ok;
    } catch {
      return false;
    }
  };
  
  // Check all qualities in parallel
  const qualityChecks = await Promise.all(
    BUNNY_CDN_QUALITIES.map(async (quality) => {
      const isAvailable = await checkQuality(quality.value);
      return isAvailable ? quality.value : null;
    })
  );
  
  return qualityChecks.filter((q): q is string => q !== null);
}

