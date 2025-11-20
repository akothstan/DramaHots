import { NextRequest, NextResponse } from 'next/server';
import { collection, getDocs, query, orderBy, doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export async function GET(request: NextRequest) {
  try {
    const q = query(
      collection(db, 'feedbacks'),
      orderBy('createdAt', 'desc')
    );

    const querySnapshot = await getDocs(q);
    const feedbacks = [];

    for (const docSnap of querySnapshot.docs) {
      const data = docSnap.data();
      
      // Skip deleted feedbacks
      if (data.isDeleted === true) {
        continue;
      }
      
      // Get user data to display name (not username - username is confidential)
      let userName = 'Unknown';
      if (data.userId) {
        try {
          // Check if admin first
          const adminDoc = await getDoc(doc(db, 'admins', data.userId));
          if (adminDoc.exists()) {
            const adminData = adminDoc.data();
            // Use 'name' field first, fallback to 'displayName'
            userName = adminData.name || adminData.displayName || 'Admin';
          } else {
            // Check regular user
            const userDoc = await getDoc(doc(db, 'users', data.userId));
            if (userDoc.exists()) {
              const userData = userDoc.data();
              // Use 'name' field first, fallback to 'displayName' (username is confidential)
              userName = userData.name || userData.displayName || 'Unknown';
            }
          }
        } catch (error) {
          console.error('Error fetching user data:', error);
        }
      }

      // Process replies
      const replies = [];
      if (data.replies && Array.isArray(data.replies)) {
        for (const replyData of data.replies) {
          // Skip deleted replies
          if (replyData.isDeleted === true) {
            continue;
          }
          
          let replyUserName = 'Unknown';
          if (replyData.userId) {
            try {
              // Check if admin first
              const replyAdminDoc = await getDoc(doc(db, 'admins', replyData.userId));
              if (replyAdminDoc.exists()) {
                const replyAdminData = replyAdminDoc.data();
                // Use 'name' field first, fallback to 'displayName'
                replyUserName = replyAdminData.name || replyAdminData.displayName || 'Admin';
              } else {
                // Check regular user
                const replyUserDoc = await getDoc(doc(db, 'users', replyData.userId));
                if (replyUserDoc.exists()) {
                  const replyUserData = replyUserDoc.data();
                  // Use 'name' field first, fallback to 'displayName' (username is confidential)
                  replyUserName = replyUserData.name || replyUserData.displayName || 'Unknown';
                }
              }
            } catch (error) {
              console.error('Error fetching reply user data:', error);
            }
          }

          replies.push({
            id: replyData.id,
            userId: replyData.userId,
            userName: replyUserName,
            content: replyData.content,
            createdAt: replyData.createdAt?.toDate ? replyData.createdAt.toDate().toISOString() : new Date().toISOString(),
            likes: replyData.likes || [],
            loves: replyData.loves || [],
            isEdited: replyData.isEdited || false,
            isDeleted: replyData.isDeleted || false,
          });
        }
      }

      feedbacks.push({
        id: docSnap.id,
        userId: data.userId,
        userName: userName,
        content: data.content,
        createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : new Date().toISOString(),
        updatedAt: data.updatedAt?.toDate ? data.updatedAt.toDate().toISOString() : undefined,
        likes: data.likes || [],
        loves: data.loves || [],
        replies: replies,
        isEdited: data.isEdited || false,
        isDeleted: data.isDeleted || false,
      });
    }

    return NextResponse.json({
      success: true,
      feedbacks: feedbacks
    });

  } catch (error) {
    console.error('Error fetching feedbacks:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch feedbacks' },
      { status: 500 }
    );
  }
}

