import { NextRequest, NextResponse } from 'next/server';
import { doc, getDoc, updateDoc, serverTimestamp, Timestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; replyId: string }> }
) {
  try {
    const { id, replyId } = await params;
    const body = await request.json();
    const { content } = body;

    if (!content || !content.trim()) {
      return NextResponse.json(
        { success: false, error: 'Content is required' },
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
    const replies = feedbackData.replies || [];
    const replyIndex = replies.findIndex((r: any) => r.id === replyId);

    if (replyIndex === -1) {
      return NextResponse.json(
        { success: false, error: 'Reply not found' },
        { status: 404 }
      );
    }

    replies[replyIndex] = {
      ...replies[replyIndex],
      content: content.trim(),
      isEdited: true,
      updatedAt: Timestamp.now(),
    };

    await updateDoc(feedbackRef, {
      replies: replies,
      updatedAt: serverTimestamp(),
    });

    return NextResponse.json({
      success: true,
      message: 'Reply updated successfully'
    });

  } catch (error) {
    console.error('Error updating reply:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update reply' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; replyId: string }> }
) {
  try {
    const { id, replyId } = await params;

    const feedbackRef = doc(db, 'feedbacks', id);
    const feedbackDoc = await getDoc(feedbackRef);

    if (!feedbackDoc.exists()) {
      return NextResponse.json(
        { success: false, error: 'Feedback not found' },
        { status: 404 }
      );
    }

    const feedbackData = feedbackDoc.data();
    const replies = feedbackData.replies || [];
    const replyIndex = replies.findIndex((r: any) => r.id === replyId);

    if (replyIndex === -1) {
      return NextResponse.json(
        { success: false, error: 'Reply not found' },
        { status: 404 }
      );
    }

    // Soft delete
    replies[replyIndex] = {
      ...replies[replyIndex],
      isDeleted: true,
      updatedAt: Timestamp.now(),
    };

    // Or remove completely:
    // replies.splice(replyIndex, 1);

    await updateDoc(feedbackRef, {
      replies: replies,
      updatedAt: serverTimestamp(),
    });

    return NextResponse.json({
      success: true,
      message: 'Reply deleted successfully'
    });

  } catch (error) {
    console.error('Error deleting reply:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to delete reply' },
      { status: 500 }
    );
  }
}

