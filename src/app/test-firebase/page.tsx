'use client';

import React, { useState } from 'react';
import { auth, db } from '@/lib/firebase';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { collection, addDoc, getDocs, doc, setDoc, getDoc, Timestamp } from 'firebase/firestore';

export default function TestFirebasePage() {
  const [email, setEmail] = useState('mosesstanslaus@gmail.com');
  const [password, setPassword] = useState('');
  const [result, setResult] = useState('');
  const [loading, setLoading] = useState(false);

  const testFirebaseAuth = async () => {
    setLoading(true);
    setResult('Testing Firebase Auth...');
    
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      setResult(`✅ Firebase Auth Success! UID: ${userCredential.user.uid}`);
      
      // Test Firestore
      setResult(prev => prev + '\n\nTesting Firestore...');
      
      // Try to create a test document
      const testDoc = await addDoc(collection(db, 'test'), {
        message: 'Firebase test successful',
        timestamp: Timestamp.now()
      });
      
      setResult(prev => prev + `\n✅ Firestore Success! Document ID: ${testDoc.id}`);
      
      // Test admin collection
      setResult(prev => prev + '\n\nTesting Admin Collection...');
      
      const adminDoc = await getDoc(doc(db, 'admins', userCredential.user.uid));
      if (adminDoc.exists()) {
        setResult(prev => prev + '\n✅ Admin document exists');
      } else {
        setResult(prev => prev + '\n⚠️ Admin document does not exist, creating...');
        
        const newAdminData = {
          uid: userCredential.user.uid,
          email: userCredential.user.email || email,
          displayName: userCredential.user.displayName || email.split('@')[0],
          role: 'admin',
          permissions: ['manage_content', 'manage_users', 'view_analytics', 'manage_subscriptions'],
          createdAt: Timestamp.now(),
          lastLoginAt: Timestamp.now(),
          isActive: true
        };
        
        await setDoc(doc(db, 'admins', userCredential.user.uid), newAdminData);
        setResult(prev => prev + '\n✅ Admin document created successfully!');
      }
      
    } catch (error: any) {
      setResult(`❌ Error: ${error.message}\nCode: ${error.code}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-main-gradient p-8">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold text-white mb-8">Firebase Test Page</h1>
        
        <div className="bg-white/10 backdrop-blur-lg rounded-lg p-6 mb-6">
          <h2 className="text-xl font-semibold text-white mb-4">Test Firebase Connection</h2>
          
          <div className="space-y-4">
            <div>
              <label className="block text-white mb-2">Email:</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full p-3 rounded-lg bg-white/20 text-white placeholder-white/70"
                placeholder="Enter email"
              />
            </div>
            
            <div>
              <label className="block text-white mb-2">Password:</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full p-3 rounded-lg bg-white/20 text-white placeholder-white/70"
                placeholder="Enter password"
              />
            </div>
            
            <button
              onClick={testFirebaseAuth}
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 text-white font-semibold py-3 px-6 rounded-lg transition-colors"
            >
              {loading ? 'Testing...' : 'Test Firebase'}
            </button>
          </div>
        </div>
        
        {result && (
          <div className="bg-black/20 backdrop-blur-lg rounded-lg p-6">
            <h3 className="text-lg font-semibold text-white mb-4">Test Results:</h3>
            <pre className="text-green-400 text-sm whitespace-pre-wrap font-mono">
              {result}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
