import { NextRequest, NextResponse } from 'next/server';
import { doc, getDoc, updateDoc, serverTimestamp, Timestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { content, userId } = body;

    if (!content || !content.trim()) {
      return NextResponse.json(
        { success: false, error: 'Content is required' },
        { status: 400 }
      );
    }

    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'User ID is required' },
        { status: 400 }
      );
    }

    const feedbackRef = doc(db, 'feedbacks', id);
    const feedbackDoc = await getDoc(feedbackRef);

    if (!feedbackDoc.exists()) {
      return NextResponse.json(
        { success: false, error: 'Feedback not found' },
        { status: 404 }
      );
    }

    const feedbackData = feedbackDoc.data();
    const existingReplies = feedbackData.replies || [];

    // Check if user is admin
    const adminDoc = await getDoc(doc(db, 'admins', userId));
    const isAdmin = adminDoc.exists();

    const newReply = {
      id: `reply_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      feedbackId: id,
      userId: userId,
      content: content.trim(),
      likes: [],
      loves: [],
      isEdited: false,
      isDeleted: false,
      isAdmin: isAdmin,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
    };

    await updateDoc(feedbackRef, {
      replies: [...existingReplies, newReply],
      updatedAt: serverTimestamp(),
    });

    return NextResponse.json({
      success: true,
      message: 'Reply posted successfully',
      reply: newReply
    });

  } catch (error) {
    console.error('Error posting reply:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to post reply' },
      { status: 500 }
    );
  }
}

