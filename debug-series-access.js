const { initializeApp } = require('firebase/app');
const { getFirestore, collection, query, where, getDocs, doc, getDoc } = require('firebase/firestore');

const firebaseConfig = {
  apiKey: "AIzaSyAC8DOazWtrPisjIyHNw668G6bPNFwFShA",
  authDomain: "hotstreami.firebaseapp.com",
  projectId: "hotstreami",
  storageBucket: "hotstreami.firebasestorage.app",
  messagingSenderId: "744927468540",
  appId: "1:744927468540:web:a95decaa8907d70328b079",
  measurementId: "G-RBMRDD4GCX"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function debugSeriesAccess() {
  try {
    console.log('🔍 INVESTIGATING SERIES ACCESS ISSUE\n');
    console.log('='.repeat(60));
    
    // 1. Check user "mama" with phone 0788672140
    console.log('\n1️⃣ CHECKING USER: mama (0788672140)');
    console.log('-'.repeat(60));
    const usersRef = collection(db, 'users');
    const userQuery = query(usersRef, where('phoneNumber', '==', '+255788672140'));
    const userSnapshot = await getDocs(userQuery);
    
    if (userSnapshot.empty) {
      console.log('❌ User not found with phone +255788672140');
      return;
    }
    
    const userDoc = userSnapshot.docs[0];
    const userData = userDoc.data();
    
    console.log('✅ User found:', {
      uid: userData.uid,
      displayName: userData.displayName || 'N/A',
      username: userData.username || 'N/A',
      phoneNumber: userData.phoneNumber
    });
    
    // Check current subscription
    if (userData.subscription) {
      const sub = userData.subscription;
      const endDate = sub.endDate?.toDate ? sub.endDate.toDate() : new Date(sub.endDate);
      const now = new Date();
      const isExpired = endDate <= now;
      
      console.log('\n📦 Current Subscription:', {
        packageType: sub.packageType,
        normalizedPackageType: (sub.packageType || '').toUpperCase().trim(),
        isActive: sub.isActive,
        startDate: sub.startDate?.toDate ? sub.startDate.toDate().toISOString() : sub.startDate,
        endDate: endDate.toISOString(),
        isExpired: isExpired,
        daysRemaining: Math.max(0, Math.ceil((endDate - now) / (1000 * 60 * 60 * 24)))
      });
    } else {
      console.log('❌ No current subscription found');
    }
    
    // Check subscription history
    if (userData.subscriptionHistory && userData.subscriptionHistory.length > 0) {
      console.log('\n📋 Subscription History:');
      userData.subscriptionHistory.forEach((sub, index) => {
        const endDate = sub.endDate?.toDate ? sub.endDate.toDate() : new Date(sub.endDate);
        const now = new Date();
        const isExpired = endDate <= now;
        console.log(`  ${index + 1}. ${sub.packageType} (${(sub.packageType || '').toUpperCase().trim()}) - Active: ${sub.isActive}, Expired: ${isExpired}, End: ${endDate.toISOString()}`);
      });
    } else {
      console.log('❌ No subscription history found');
    }
    
    // 2. Check all series and their required packages
    console.log('\n\n2️⃣ CHECKING SERIES CONTENT');
    console.log('-'.repeat(60));
    const seriesRef = collection(db, 'series');
    const seriesSnapshot = await getDocs(seriesRef);
    
    if (seriesSnapshot.empty) {
      console.log('❌ No series found');
      return;
    }
    
    console.log(`✅ Found ${seriesSnapshot.size} series\n`);
    
    for (const seriesDoc of seriesSnapshot.docs) {
      const seriesData = seriesDoc.data();
      const requiredPackages = seriesData.requiredPackages || [];
      const normalizedRequired = requiredPackages.map(p => (p || '').toUpperCase().trim());
      
      console.log(`📺 Series: ${seriesData.title}`);
      console.log(`   ID: ${seriesDoc.id}`);
      console.log(`   Required Packages (raw): ${JSON.stringify(requiredPackages)}`);
      console.log(`   Required Packages (normalized): ${JSON.stringify(normalizedRequired)}`);
      console.log(`   Is Active: ${seriesData.isActive !== false}`);
      
      // Check if user has access
      const userPackage = userData.subscription?.packageType 
        ? (userData.subscription.packageType.toUpperCase().trim())
        : null;
      
      if (userPackage && normalizedRequired.length > 0) {
        const hasExactMatch = normalizedRequired.includes(userPackage);
        console.log(`   User Package: ${userPackage}`);
        console.log(`   Has Exact Match: ${hasExactMatch ? '✅ YES' : '❌ NO'}`);
      } else if (normalizedRequired.length === 0) {
        console.log(`   ⚠️  Series has NO required packages (should be free)`);
      } else {
        console.log(`   ⚠️  User has NO package`);
      }
      
      // Check seasons and episodes
      const seasonsQuery = query(collection(db, 'seasons'), where('seriesId', '==', seriesDoc.id));
      const seasonsSnapshot = await getDocs(seasonsQuery);
      console.log(`   Seasons: ${seasonsSnapshot.size}`);
      
      for (const seasonDoc of seasonsSnapshot.docs) {
        const episodesQuery = query(collection(db, 'episodes'), where('seasonId', '==', seasonDoc.id));
        const episodesSnapshot = await getDocs(episodesQuery);
        console.log(`     - Season ${seasonDoc.data().seasonNumber}: ${episodesSnapshot.size} episodes`);
        
        // Check first episode's requiredPackages
        if (episodesSnapshot.size > 0) {
          const firstEpisode = episodesSnapshot.docs[0].data();
          const episodeRequired = firstEpisode.requiredPackages || [];
          console.log(`       First Episode Required Packages: ${JSON.stringify(episodeRequired)}`);
        }
      }
      
      console.log('');
    }
    
    // 3. Check available packages
    console.log('\n\n3️⃣ CHECKING AVAILABLE PACKAGES');
    console.log('-'.repeat(60));
    const packagesRef = collection(db, 'subscriptionPackages');
    const packagesSnapshot = await getDocs(packagesRef);
    
    if (packagesSnapshot.empty) {
      console.log('❌ No packages found');
    } else {
      console.log(`✅ Found ${packagesSnapshot.size} packages\n`);
      packagesSnapshot.docs.forEach(doc => {
        const pkg = doc.data();
        console.log(`📦 ${doc.id} (${pkg.name}) - Days: ${pkg.days}, Price: ${pkg.price}, Active: ${pkg.isActive !== false}, Order: ${pkg.order || 0}`);
      });
    }
    
    console.log('\n' + '='.repeat(60));
    console.log('✅ Investigation complete!');
    
  } catch (error) {
    console.error('❌ Error:', error);
  }
}

debugSeriesAccess();

