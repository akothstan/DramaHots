# PWA Setup Guide

This guide explains how to set up the Progressive Web App (PWA) for RahaPremium.

## Required Files

The PWA requires the following files in the `public` folder:

1. **manifest.json** - Web app manifest (already created)
2. **sw.js** - Service worker (already created)
3. **Icons** - Multiple sizes for different devices

## Icon Requirements

For full PWA support, you need to create icons in the following sizes:

- `icon-72x72.png` - Android small
- `icon-96x96.png` - Android medium
- `icon-128x128.png` - Chrome
- `icon-144x144.png` - Android
- `icon-152x152.png` - iOS
- `icon-192x192.png` - Android (required)
- `icon-384x384.png` - Android splash
- `icon-512x512.png` - Android splash (required)

## Generating Icons

### Option 1: Using Online Tools

1. Use [PWA Asset Generator](https://github.com/elegantapp/pwa-asset-generator) or [RealFaviconGenerator](https://realfavicongenerator.net/)
2. Upload your logo (use `GATEWAY/logo.png` or `RAHA_PREM-removebg-preview.png`)
3. Generate all required sizes
4. Download and place them in the `public` folder

### Option 2: Using ImageMagick (Command Line)

If you have ImageMagick installed:

```bash
# Copy your logo to public folder first
cp GATEWAY/logo.png public/logo.png

# Generate all icon sizes
magick public/logo.png -resize 72x72 public/icon-72x72.png
magick public/logo.png -resize 96x96 public/icon-96x96.png
magick public/logo.png -resize 128x128 public/icon-128x128.png
magick public/logo.png -resize 144x144 public/icon-144x144.png
magick public/logo.png -resize 152x152 public/icon-152x152.png
magick public/logo.png -resize 192x192 public/icon-192x192.png
magick public/logo.png -resize 384x384 public/icon-384x384.png
magick public/logo.png -resize 512x512 public/icon-512x512.png
```

### Option 3: Using Node.js Script

Create a script to generate icons programmatically using Sharp or similar library.

## Testing PWA Installation

1. **Chrome/Edge Desktop:**
   - Open the app in Chrome
   - Look for the install icon in the address bar
   - Click to install

2. **Chrome Android:**
   - Open the app in Chrome
   - Tap the menu (three dots)
   - Select "Add to Home screen" or "Install app"
   - The app will appear as an installed app

3. **Safari iOS:**
   - Open the app in Safari
   - Tap the Share button
   - Select "Add to Home Screen"
   - The app will appear on the home screen

## PWA Features

- ✅ Offline support via service worker
- ✅ Installable on mobile and desktop
- ✅ Standalone display mode (no browser UI)
- ✅ App shortcuts (Movies, Series, Stories)
- ✅ Theme color and branding

## Troubleshooting

### App Not Installing

1. Ensure you're using HTTPS (or localhost for development)
2. Check that `manifest.json` is accessible at `/manifest.json`
3. Verify service worker is registered (check browser DevTools > Application > Service Workers)
4. Ensure icons exist and are accessible
5. Check browser console for errors

### Service Worker Not Registering

1. Check browser console for errors
2. Ensure `sw.js` is accessible at `/sw.js`
3. Clear browser cache and reload
4. Check that you're not in incognito/private mode (some browsers disable service workers)

### Icons Not Showing

1. Verify all icon files exist in the `public` folder
2. Check that icon paths in `manifest.json` are correct (should start with `/`)
3. Clear browser cache
4. Test icon URLs directly in browser (e.g., `http://localhost:3000/icon-192x192.png`)

## Next Steps

1. Generate all required icon sizes
2. Test installation on different devices/browsers
3. Customize manifest.json if needed (colors, shortcuts, etc.)
4. Test offline functionality
5. Deploy and test on production

