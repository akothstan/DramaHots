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
    
    // Extract Google Drive file ID
    const fileIdMatch = decodedUrl.match(/\/file\/d\/([a-zA-Z0-9-_]+)/);
    if (!fileIdMatch) {
      return NextResponse.json({ error: 'Invalid Google Drive URL' }, { status: 400 });
    }
    
    const fileId = fileIdMatch[1];
    
    // Get the direct download URL
    const directUrl = await getGoogleDriveDirectUrl(fileId);
    if (!directUrl) {
      return NextResponse.json({ 
        error: 'Unable to get direct download URL',
        fallbackUrl: `https://drive.google.com/uc?export=download&id=${fileId}&confirm=t`
      }, { status: 400 });
    }

    console.log(`Attempting download with URL: ${directUrl}`);
    
    // Try to download the file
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

    // Check if we got a real video file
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
    
    // Create response headers for download
    const headers = new Headers();
    headers.set('Content-Type', response.headers.get('content-type') || 'video/mp4');
    headers.set('Content-Disposition', `attachment; filename="${filename}"`);
    headers.set('Access-Control-Allow-Origin', '*');
    headers.set('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
    headers.set('Access-Control-Allow-Headers', 'Range');
    
    // Copy relevant headers from the original response
    if (response.headers.get('content-length')) {
      headers.set('Content-Length', response.headers.get('content-length')!);
    }
    
    // Return the video stream for download
    return new NextResponse(response.body, {
      status: response.status,
      headers
    });
    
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
