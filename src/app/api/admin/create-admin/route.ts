import { NextRequest, NextResponse } from 'next/server';
import admin from 'firebase-admin';

// Initialize Firebase Admin SDK if not already initialized
if (!admin.apps.length) {
  try {
    // Try to initialize with service account from environment variables
    const serviceAccount = process.env.FIREBASE_ADMIN_PRIVATE_KEY
      ? {
          projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'rahapremiums',
          clientEmail: process.env.FIREBASE_ADMIN_CLIENT_EMAIL,
          privateKey: process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, '\n'),
        }
      : undefined;

    if (serviceAccount && serviceAccount.privateKey && serviceAccount.clientEmail) {
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount as admin.ServiceAccount),
      });
    } else {
      // Fallback: Initialize with default credentials (for Vercel/serverless)
      // This requires FIREBASE_ADMIN_PRIVATE_KEY, FIREBASE_ADMIN_CLIENT_EMAIL to be set
      admin.initializeApp({
        credential: admin.credential.applicationDefault(),
      });
    }
  } catch (error) {
    console.error('Firebase Admin initialization error:', error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const { email, password, displayName, role = 'admin' } = await request.json();

    // Validate input
    if (!email || !password || !displayName) {
      return NextResponse.json(
        { success: false, error: 'Email, password, and display name are required' },
        { status: 400 }
      );
    }

    // Validate password strength
    if (password.length < 6) {
      return NextResponse.json(
        { success: false, error: 'Password must be at least 6 characters long' },
        { status: 400 }
      );
    }

    // Check if Firebase Admin is initialized
    if (!admin.apps.length) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Firebase Admin SDK not initialized. Please set FIREBASE_ADMIN_PRIVATE_KEY and FIREBASE_ADMIN_CLIENT_EMAIL environment variables.' 
        },
        { status: 500 }
      );
    }

    const db = admin.firestore();
    const auth = admin.auth();

    // Check if user already exists in Firebase Authentication
    let userRecord;
    try {
      userRecord = await auth.getUserByEmail(email);
      // User exists, use existing UID
    } catch (error: any) {
      if (error.code === 'auth/user-not-found') {
        // User doesn't exist, create new user
        try {
          userRecord = await auth.createUser({
            email,
            password,
            displayName,
            emailVerified: false,
          });
        } catch (createError: any) {
          console.error('Error creating Firebase Auth user:', createError);
          return NextResponse.json(
            { 
              success: false, 
              error: createError.message || 'Failed to create user in Firebase Authentication' 
            },
            { status: 400 }
          );
        }
      } else {
        console.error('Error checking user:', error);
        return NextResponse.json(
          { success: false, error: 'Error checking user existence' },
          { status: 500 }
        );
      }
    }

    // Check if admin document already exists in Firestore
    const adminDocRef = db.collection('admins').doc(userRecord.uid);
    const adminDoc = await adminDocRef.get();

    if (adminDoc.exists) {
      // Update existing admin document
      await adminDocRef.update({
        displayName,
        email,
        role,
        lastLoginAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    } else {
      // Create new admin document in Firestore
      await adminDocRef.set({
        uid: userRecord.uid,
        email,
        displayName,
        role,
        permissions: ['manage_content', 'manage_users', 'view_analytics', 'manage_subscriptions'],
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        lastLoginAt: admin.firestore.FieldValue.serverTimestamp(),
        isActive: true,
      });
    }

    return NextResponse.json({
      success: true,
      message: 'Admin created successfully',
      uid: userRecord.uid,
      email: userRecord.email,
    });

  } catch (error: any) {
    console.error('Error creating admin:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: error.message || 'Failed to create admin' 
      },
      { status: 500 }
    );
  }
}

