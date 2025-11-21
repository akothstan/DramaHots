import { NextRequest, NextResponse } from 'next/server';

// Function to extract direct download URL from Google Drive
async function getGoogleDriveDirectUrl(fileId: string): Promise<string | null> {
  try {
    // First, try to get the file info to check if it's publicly accessible
    const infoUrl = `https://drive.google.com/file/d/${fileId}/view`;
    const infoResponse = await fetch(infoUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      }
    });

    if (!infoResponse.ok) {
      return null;
    }

    const html = await infoResponse.text();
    
    // Look for the direct download URL in the HTML
    const directUrlMatch = html.match(/https:\/\/drive\.google\.com\/uc\?id=[^"'\s]+/);
    if (directUrlMatch) {
      return directUrlMatch[0];
    }

    // Try alternative patterns
    const altUrlMatch = html.match(/https:\/\/[^"'\s]*drive\.google\.com[^"'\s]*uc[^"'\s]*id=[^"'\s]+/);
    if (altUrlMatch) {
      return altUrlMatch[0];
    }

    // If no direct URL found, construct the standard download URL
    return `https://drive.google.com/uc?export=download&id=${fileId}&confirm=t`;
  } catch (error) {
    console.error('Error getting Google Drive direct URL:', error);
    return null;
  }
}

// Function to check if response is actually a video file
function isVideoResponse(response: Response): boolean {
  const contentType = response.headers.get('content-type') || '';
  const contentLength = response.headers.get('content-length');
  
  // Check if it's a video content type
  if (contentType.includes('video/')) {
    return true;
  }
  
  // Check if it's HTML (which means it's not a direct video)
  if (contentType.includes('text/html')) {
    return false;
  }
  
  // Check content length - if it's very small, it's probably not a video
  if (contentLength && parseInt(contentLength) < 10000) {
    return false;
  }
  
  return true;
}

// Check if URL is a direct video file URL
function isDirectVideoUrl(url: string): boolean {
  const videoExtensions = ['.mp4', '.webm', '.ogg', '.avi', '.mov', '.wmv', '.flv', '.mkv', '.m3u8'];
  const lowerUrl = url.toLowerCase();
  return videoExtensions.some(ext => lowerUrl.includes(ext));
}

// Extract Google Drive file ID from URL
function extractGoogleDriveFileId(url: string): string | null {
  const patterns = [
    /\/file\/d\/([a-zA-Z0-9-_]+)/,
    /[?&]id=([a-zA-Z0-9-_]+)/,
    /\/d\/([a-zA-Z0-9-_]+)/,
  ];
  
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) {
      return match[1];
    }
  }
  
  return null;
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const videoUrl = searchParams.get('url');
    const filename = searchParams.get('filename') || 'video.mp4';
    
    if (!videoUrl) {
      return NextResponse.json({ error: 'Video URL is required' }, { status: 400 });
    }

    // Decode the URL
    const decodedUrl = decodeURIComponent(videoUrl);
    
    // Handle different types of URLs
    
    // 1. Direct video file URLs (.mp4, .webm, etc.) - download directly
    if (isDirectVideoUrl(decodedUrl)) {
      console.log(`Attempting direct download from: ${decodedUrl}`);
      
      const response = await fetch(decodedUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Accept': '*/*',
          'Referer': new URL(decodedUrl).origin,
        },
        redirect: 'follow'
      });

      if (!response.ok) {
        return NextResponse.json({ 
          error: `Download failed: HTTP ${response.status}`,
          fallbackUrl: decodedUrl
        }, { status: response.status });
      }

      // Check if response is HTML (CDN page, error page, etc.)
      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('text/html')) {
        // Clone the response to check content without consuming the body
        const clonedResponse = response.clone();
        const text = await clonedResponse.text();
        if (text.includes('bunny.net') || text.includes('CDN') || text.includes('metrics service') || text.length < 1000) {
          return NextResponse.json({ 
            error: 'URL returned HTML instead of video file. The file may be behind a CDN or require authentication.',
            fallbackUrl: decodedUrl
          }, { status: 400 });
        }
        // If it's HTML but not an error page, it's still not a video
        return NextResponse.json({ 
          error: 'URL does not point to a video file',
          fallbackUrl: decodedUrl
        }, { status: 400 });
      }
      
      // Check if it's a valid video response
      if (!isVideoResponse(response)) {
        return NextResponse.json({ 
          error: 'URL does not point to a video file',
          fallbackUrl: decodedUrl
        }, { status: 400 });
      }

      console.log(`Direct download successful! Content-Type: ${response.headers.get('content-type')}`);
      
      const headers = new Headers();
      headers.set('Content-Type', response.headers.get('content-type') || 'video/mp4');
      headers.set('Content-Disposition', `attachment; filename="${filename}"`);
      headers.set('Access-Control-Allow-Origin', '*');
      headers.set('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
      headers.set('Access-Control-Allow-Headers', 'Range');
      
      if (response.headers.get('content-length')) {
        headers.set('Content-Length', response.headers.get('content-length')!);
      }
      
      return new NextResponse(response.body, {
        status: response.status,
        headers
      });
    }
    
    // 2. Google Drive URLs - use existing logic
    const fileId = extractGoogleDriveFileId(decodedUrl);
    if (fileId) {
      console.log(`Attempting Google Drive download for file ID: ${fileId}`);
      
      const directUrl = await getGoogleDriveDirectUrl(fileId);
      if (!directUrl) {
        return NextResponse.json({ 
          error: 'Unable to get direct download URL',
          fallbackUrl: `https://drive.google.com/uc?export=download&id=${fileId}&confirm=t`
        }, { status: 400 });
      }

      console.log(`Attempting download with URL: ${directUrl}`);
      
      const response = await fetch(directUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Accept': '*/*',
          'Accept-Language': 'en-US,en;q=0.9',
          'Accept-Encoding': 'identity',
          'Referer': 'https://drive.google.com/',
        },
        redirect: 'follow'
      });

      if (!response.ok) {
        return NextResponse.json({ 
          error: `Download failed: HTTP ${response.status}`,
          fallbackUrl: `https://drive.google.com/uc?export=download&id=${fileId}&confirm=t`
        }, { status: response.status });
      }

      if (!isVideoResponse(response)) {
        return NextResponse.json({ 
          error: 'Download returned non-video content. The file may not be publicly accessible.',
          fallbackUrl: `https://drive.google.com/uc?export=download&id=${fileId}&confirm=t`,
          suggestions: [
            'Make sure the Google Drive file is set to "Anyone with the link can view"',
            'Try downloading directly from Google Drive',
            'The file might be too large for direct download'
          ]
        }, { status: 400 });
      }

      console.log(`Download successful! Content-Type: ${response.headers.get('content-type')}`);
      
      const headers = new Headers();
      headers.set('Content-Type', response.headers.get('content-type') || 'video/mp4');
      headers.set('Content-Disposition', `attachment; filename="${filename}"`);
      headers.set('Access-Control-Allow-Origin', '*');
      headers.set('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
      headers.set('Access-Control-Allow-Headers', 'Range');
      
      if (response.headers.get('content-length')) {
        headers.set('Content-Length', response.headers.get('content-length')!);
      }
      
      return new NextResponse(response.body, {
        status: response.status,
        headers
      });
    }
    
    // 3. Other URLs (iframe URLs like mediadelivery.net, YouTube, Vimeo, etc.)
    // For these, we can't directly download, so return the URL for the client to handle
    console.log(`URL type not directly downloadable: ${decodedUrl}`);
    return NextResponse.json({ 
      error: 'This video URL cannot be downloaded directly. Please use the video player or open the link in a new tab.',
      fallbackUrl: decodedUrl,
      message: 'For iframe-embeddable videos (like mediadelivery.net), direct download is not supported. The video URL will be opened in a new tab instead.'
    }, { status: 400 });
    
  } catch (error) {
    console.error('Download error:', error);
    return NextResponse.json({ 
      error: 'Internal server error',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}

// Handle OPTIONS requests for CORS
export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
      'Access-Control-Allow-Headers': 'Range, Content-Type',
    },
  });
}
