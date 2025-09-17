# RahaPremium - Premium Entertainment Streaming Platform

A premium entertainment streaming platform designed specifically for the Tanzanian market, featuring movies, TV series, and written stories (simulizi) in both Swahili and English.

## 🚀 Features

### Core Features
- **Mobile-First Design**: Optimized for mobile and tablet devices
- **Dual Language Support**: Full support for Swahili and English
- **Progressive Web App (PWA)**: Can be installed on mobile devices
- **Responsive Design**: Works seamlessly across all device sizes
- **Dark Theme**: Eye-friendly dark theme with custom color scheme

### Content Types
- **Movies**: Premium movie streaming with HD quality
- **TV Series**: Episodic content organized by seasons
- **Stories (Simulizi)**: Text-based stories in local languages

### User Experience
- **Touch-Friendly Interface**: All buttons and interactions optimized for touch
- **Intuitive Navigation**: Bottom navigation bar and hamburger menu
- **Language Switching**: Easy toggle between English and Swahili
- **Profile Management**: User profile with photo and settings

## 🛠 Technology Stack

- **Frontend**: Next.js 15.5.2 with App Router
- **Language**: TypeScript
- **UI Framework**: React 19.1.0
- **Styling**: Tailwind CSS 3.4.17
- **Animations**: Framer Motion 12.23.12
- **Icons**: Lucide React 0.542.0
- **Backend**: Firebase (Firestore, Auth, Hosting)
- **State Management**: React Context API

## 🎨 Design System

### Color Scheme
- **Primary Colors**: Blue gradient (#1e40af to #60a5fa)
- **Dark Theme**: Custom dark color palette
- **Accent Colors**: Purple gradient for highlights
- **Background**: Multi-layered gradient background

### Typography
- **Font**: Inter (Google Fonts)
- **Responsive Text**: Mobile-first responsive typography
- **Languages**: Support for both English and Swahili text

## 📱 Mobile-First Approach

The application is built with a mobile-first approach:

- **Touch Targets**: All interactive elements are at least 44px for easy tapping
- **Safe Areas**: Support for device safe areas (notches, home indicators)
- **Responsive Grid**: Adaptive layouts for different screen sizes
- **Horizontal Scrolling**: Touch-friendly content carousels
- **Bottom Navigation**: Easy thumb-reach navigation

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ 
- npm or yarn
- Firebase project (for deployment)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd rahapremium
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Run development server**
   ```bash
   npm run dev
   ```

4. **Build for production**
   ```bash
   npm run build
   ```

### Firebase Deployment

1. **Install Firebase CLI**
   ```bash
   npm install -g firebase-tools
   ```

2. **Login to Firebase**
   ```bash
   firebase login
   ```

3. **Initialize Firebase Hosting**
   ```bash
   firebase init hosting
   ```

4. **Deploy to Firebase**
   ```bash
   npm run build
   firebase deploy --only hosting
   ```

## 📁 Project Structure

```
src/
├── app/                 # Next.js App Router pages
│   ├── globals.css     # Global styles
│   ├── layout.tsx      # Root layout
│   ├── page.tsx        # Home page
│   ├── profile/        # Profile page
│   ├── search/         # Search page
│   └── settings/       # Settings page
├── components/         # Reusable components
│   ├── Header.tsx      # Main header
│   ├── SideMenu.tsx    # Navigation menu
│   ├── BottomNavigation.tsx  # Bottom nav
│   └── MainLayout.tsx  # Layout wrapper
├── contexts/           # React contexts
│   └── LanguageContext.tsx  # Language management
├── lib/                # Utilities
│   └── firebase.ts     # Firebase configuration
└── types/              # TypeScript definitions
    └── index.ts        # Type definitions
```

## 🌐 Language Support

The application supports both English and Swahili:

- **Dynamic Language Switching**: Users can switch languages instantly
- **Persistent Preference**: Language choice is saved in localStorage
- **Complete Translation**: All UI elements are translated
- **RTL Support**: Ready for future RTL language support

## 📱 PWA Configuration

The app is configured as a Progressive Web App:

- **Installable**: Can be added to home screen
- **Offline Ready**: Service worker for offline functionality
- **App-like Experience**: Full-screen mode on mobile devices
- **Custom Icons**: Multiple icon sizes for different devices

## 🎯 Target Audience

- **Primary**: Tanzanian mobile users
- **Secondary**: East African users
- **Device Focus**: Mobile phones and tablets
- **Languages**: Swahili and English speakers

## 🚀 Deployment Steps

### Step 1: Build the Application
```bash
npm run build
```

### Step 2: Test Locally
```bash
npm run start
```

### Step 3: Deploy to Firebase
```bash
firebase deploy --only hosting
```

### Step 4: Configure Custom Domain (Optional)
- Add custom domain in Firebase Console
- Update DNS records
- SSL certificates are automatically provisioned

## 📊 Performance Considerations

- **Image Optimization**: Next.js Image component for optimized loading
- **Code Splitting**: Automatic code splitting by Next.js
- **Lazy Loading**: Components and images load on demand
- **PWA Caching**: Service worker caches resources for offline use
- **Mobile Optimization**: Optimized for mobile network conditions

## 🔐 Security Features

- **Firebase Authentication**: Secure user authentication
- **Phone Number Verification**: SMS-based verification for users
- **Admin Access Control**: Separate authentication for admin users
- **HTTPS Only**: All connections encrypted
- **Content Security Policy**: Configured security headers

## 📈 Future Enhancements

- **Video Streaming**: Google Drive integration for video content
- **Payment Integration**: ZenoPay for mobile money payments
- **Content Management**: Admin panel for content management
- **Analytics**: User engagement and content analytics
- **Push Notifications**: User engagement notifications
- **Offline Content**: Downloaded content for offline viewing

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly on mobile devices
5. Submit a pull request

## 📄 License

This project is proprietary software. All rights reserved.

## 📞 Support

For support and questions:
- Email: support@rahapremium.com
- Phone: +255 XXX XXX XXX

---

**Built with ❤️ for Tanzania and East Africa**
