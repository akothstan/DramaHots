# Gateway Translation System

This document explains how the translation system works for the Gateway PHP pages.

## Overview

The translation system allows the Gateway pages to display content in both English and Swahili. Users can switch between languages using a language toggle button that appears on the page.

## Files

- `translations.js` - Contains all translations and language management functions
- `index.php` - Main gateway page with translation support
- `test-translations.html` - Test page to verify translations work correctly

## How It Works

### 1. Translation Data Structure

The translations are stored in a JavaScript object with two language codes:
- `en` - English translations
- `sw` - Swahili translations

### 2. HTML Markup

To make text translatable, add data attributes to HTML elements:

```html
<!-- For text content -->
<h2 data-translate="paymentTitle">Lipia TSH 2000/= Kuendelea</h2>

<!-- For placeholder text -->
<input placeholder="Jaza namba ya simu" data-translate-placeholder="phoneNumberPlaceholder">
```

### 3. JavaScript Functions

- `t(key)` - Get translation for a specific key
- `setLanguage(lang)` - Change language ('en' or 'sw')
- `updatePageContent()` - Update all translatable elements on the page
- `initializeLanguage()` - Initialize the translation system

### 4. Language Persistence

The selected language is saved in localStorage and restored when the page loads.

## Available Translations

### Payment Modal
- `paymentTitle` - Payment modal title
- `paymentDescription` - Payment description text
- `phoneNumberLabel` - Phone number input label
- `phoneNumberPlaceholder` - Phone number input placeholder
- `payButton` - Pay button text
- `downloadNow` - Download button text

### Payment Process
- `continuePayment` - Continue payment message
- `completePaymentMessage` - Complete payment instruction
- `checkPhonePrompt` - Check phone prompt
- `enterPinPrompt` - Enter PIN prompt
- `waitingConfirmation` - Waiting for confirmation
- `cancel` - Cancel button

### Payment Results
- `paymentSuccessful` - Payment success message
- `redirectingMessage` - Redirecting message
- `orderId` - Order ID label
- `paymentFailed` - Payment failed message
- `paymentFailedMessage` - Payment failed description
- `tryAgain` - Try again button
- `paymentTimeout` - Payment timeout message
- `paymentTimeoutMessage` - Payment timeout description
- `continueWaiting` - Continue waiting button
- `startOver` - Start over button

### Error Messages
- `phoneRequired` - Phone number required error
- `invalidPhone` - Invalid phone number error
- `networkError` - Network error message
- `paymentFailedGeneric` - Generic payment failed message

### Menu Items
- `stories` - Stories (Simulizi)
- `search` - Search (Tafuta)
- `registration` - Registration (Usajili)
- `payments` - Payments (Malipo)
- `settings` - Settings (Mipangilio)

## Usage Example

```javascript
// Initialize the translation system
initializeLanguage();

// Get a translation
const title = t('paymentTitle');

// Change language
setLanguage('en'); // Switch to English
setLanguage('sw'); // Switch to Swahili

// Update page content after language change
updatePageContent();
```

## Language Toggle Button

The system automatically adds a language toggle button to the page. The button:
- Appears in the top-left corner
- Shows the current language
- Allows switching between EN and SW
- Saves the preference in localStorage

## Testing

Use `test-translations.html` to verify that all translations work correctly:

1. Open the test file in a browser
2. Click the language toggle buttons
3. Verify that all text changes appropriately
4. Check that placeholders update correctly

## Adding New Translations

To add new translations:

1. Add the key-value pairs to both `en` and `sw` objects in `translations.js`
2. Use the `data-translate` attribute in HTML elements
3. Call `updatePageContent()` after adding new elements dynamically

Example:
```javascript
// Add to translations.js
en: {
  newKey: 'New English Text'
},
sw: {
  newKey: 'Maandishi Mapya ya Kiswahili'
}

// Use in HTML
<div data-translate="newKey">Default Text</div>
```

## Integration with Main App

The Gateway translation system is separate from the main Next.js app translation system but uses similar translation keys for consistency. The main app translations are stored in `src/lib/translations.ts`.
