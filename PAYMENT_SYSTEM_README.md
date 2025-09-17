# RAHA Premium Payment System

## Overview
This document describes the integrated payment system using ZenoPay for mobile money payments in Tanzania.

## System Architecture

### Components
1. **Next.js Frontend** (Port 3000) - User interface and payment initiation
2. **PHP Gateway** (Port 8000) - ZenoPay API integration
3. **Firebase Firestore** - Database for users, payments, and subscriptions
4. **ZenoPay API** - Mobile money payment processing

### Payment Flow
1. User selects subscription package
2. Frontend calls `/api/payment/initiate`
3. API calls PHP gateway to initiate ZenoPay payment
4. ZenoPay sends USSD push to user's phone
5. User completes payment on phone
6. ZenoPay sends webhook to `/api/webhook/zenopay`
7. System updates payment status and activates subscription

## Configuration

### ZenoPay Credentials
- **API Key**: `D52N2EYmbYKwYxZedRZBiAoWC1JwjTzJ4NIGMILPY14l_3itgqoVRIMLb6lC8eN2yRijjFjdnddFTclRLeLm4A`
- **Account ID**: `zp72205349`

### Supported Mobile Money Operators
- M-Pesa
- Airtel Money
- HaloPesa
- Mixx by Yas

## API Endpoints

### Payment Initiation
```
POST /api/payment/initiate
Body: { packageType: string, phoneNumber: string }
Response: { success: boolean, orderId: string, message: string }
```

### Payment Status Check
```
GET /api/payment/status?order_id={orderId}
Response: { status: string, payment_status: string, message: string }
```

### ZenoPay Webhook
```
POST /api/webhook/zenopay
Body: { order_id: string, payment_status: string, amount: number, phone_number: string }
```

## Database Schema

### Payments Collection
```typescript
{
  id: string;
  userId: string;
  packageType: 'FEDHA' | 'CHUMA' | 'DHAHABU' | 'ALMASI' | 'MALKIA';
  amount: number;
  phoneNumber: string;
  status: 'pending' | 'completed' | 'failed' | 'cancelled';
  orderId?: string;
  ussdCode?: string;
  createdAt: Date;
  completedAt?: Date;
  isManuallyCompleted: boolean;
  completedBy?: string;
}
```

### User Subscriptions
```typescript
{
  id: string;
  packageType: SubscriptionPackage;
  startDate: Date;
  endDate: Date;
  isActive: boolean;
  transactionId: string;
  amount: number;
  isRenewal: boolean;
  isUpgrade: boolean;
  createdAt: Date;
}
```

## Subscription Packages

| Package | Duration | Price (TSH) | Features |
|---------|----------|-------------|----------|
| FEDHA   | 3 days   | 2,000       | Basic Content, Mobile Access |
| CHUMA   | 7 days   | 4,000       | All Content, Mobile & Tablet, HD Quality |
| DHAHABU | 14 days  | 5,000       | All Content, All Devices, Priority Support |
| ALMASI  | 30 days  | 10,000      | All Content, All Devices, FHD Quality, Offline Downloads |
| MALKIA  | 180 days | 15,000      | All Content, All Devices, 4K Quality, Early Access |

## Development Setup

### Prerequisites
- Node.js 18+
- PHP 7.4+
- Firebase project configured
- ZenoPay account

### Installation
1. Install dependencies:
   ```bash
   npm install
   ```

2. Start development servers:
   ```bash
   # Option 1: Use the batch file
   start-dev.bat
   
   # Option 2: Use PowerShell
   start-dev.ps1
   
   # Option 3: Manual start
   # Terminal 1: PHP Gateway
   cd GATEWAY
   php -S localhost:8000
   
   # Terminal 2: Next.js App
   npm run dev
   ```

### Environment Variables
Create `.env.local`:
```
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your-secret-key
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
```

## Testing Payment Flow

1. Navigate to `http://localhost:3000/subscriptions`
2. Select a subscription package
3. Enter phone number (format: 06XXXXXXXX or 07XXXXXXXX)
4. Click "Subscribe"
5. Complete payment on your phone via USSD
6. Click "Check Status" to verify payment

## Admin Features

### Real-time Payment Monitoring
- View all payments in real-time
- Manual payment completion
- Payment failure handling
- User subscription management

### Analytics
- Total revenue tracking
- Active subscriptions count
- Payment success rates
- User engagement metrics

## Troubleshooting

### Common Issues

1. **USSD Push Not Received**
   - Verify phone number format (06XXXXXXXX or 07XXXXXXXX)
   - Check ZenoPay account balance
   - Ensure phone has sufficient mobile money balance

2. **Payment Status Not Updating**
   - Check webhook URL configuration
   - Verify Firebase connection
   - Check PHP gateway logs

3. **Subscription Not Activating**
   - Verify payment completion in database
   - Check user subscription status
   - Ensure proper webhook processing

### Debug Mode
Enable debug logging by adding to PHP gateway:
```php
error_reporting(E_ALL);
ini_set('display_errors', 1);
```

## Security Considerations

1. **API Key Protection**
   - Store ZenoPay credentials securely
   - Use environment variables in production
   - Rotate keys regularly

2. **Webhook Verification**
   - Implement signature verification
   - Validate webhook source
   - Rate limit webhook endpoints

3. **User Data Protection**
   - Encrypt sensitive user data
   - Implement proper access controls
   - Regular security audits

## Production Deployment

1. **Environment Setup**
   - Use production Firebase project
   - Configure production ZenoPay credentials
   - Set up proper domain names

2. **Server Configuration**
   - Use HTTPS for all endpoints
   - Configure proper CORS settings
   - Set up monitoring and logging

3. **Database Security**
   - Configure Firestore security rules
   - Implement proper indexing
   - Set up backup procedures

## Support

For technical support or questions:
- Check Firebase console for database issues
- Review ZenoPay dashboard for payment status
- Check server logs for API errors
- Contact development team for complex issues
