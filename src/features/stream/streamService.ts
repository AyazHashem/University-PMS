import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import { db } from '../../firebase/config';
import type { Attachment, ClassroomPost, Comment, PostTypeValue, RoleType } from '../../shared/types';
import { storageSvc } from '../../shared/services/storage';

export const streamService = {
  subscribePosts(
    classroomId: string,
    callback: (posts: ClassroomPost[]) => void,
    onError?: (err: Error) => void
  ) {
    const col = collection(db, 'classrooms', classroomId, 'posts');
    const q = query(col, orderBy('createdAt', 'desc'));
    return onSnapshot(
      q,
      (snap) => {
        callback(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ClassroomPost, 'id'>) })));
      },
      (err) => onError?.(err)
    );
  },

  async getPosts(classroomId: string): Promise<ClassroomPost[]> {
    const col = collection(db, 'classrooms', classroomId, 'posts');
    const q = query(col, orderBy('createdAt', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ClassroomPost, 'id'>) }));
  },

  async createPost(
    classroomId: string,
    data: {
      type: PostTypeValue;
      title: string;
      description: string;
      authorId: string;
      authorName: string;
      authorRole: RoleType;
      files?: File[];
    }
  ) {
    if (data.authorRole === 'student' && data.type !== 'query') {
      throw new Error('Students can only post queries to the classroom stream.');
    }
    if (data.authorRole === 'teacher' && data.type === 'query') {
      throw new Error('Instructors create announcements or materials.');
    }

    const col = collection(db, 'classrooms', classroomId, 'posts');
    const postRef = await addDoc(col, {
      classroomId,
      type: data.type,
      title: data.title.trim(),
      description: data.description.trim(),
      authorId: data.authorId,
      authorName: data.authorName,
      authorRole: data.authorRole,
      attachments: [],
      ...(data.type === 'query' ? { isResolved: false } : {}),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (data.files && data.files.length > 0) {
      const uploaded: Attachment[] = [];
      for (const file of data.files) {
        const attachment = await storageSvc.uploadAttachment(
          `classrooms/${classroomId}/posts/${postRef.id}`,
          file,
          data.authorId
        );
        uploaded.push(attachment);
      }
      await updateDoc(postRef, {
        attachments: uploaded,
        updatedAt: serverTimestamp(),
      });
    }

    return postRef;
  },

  async updatePost(classroomId: string, postId: string, data: Partial<ClassroomPost>) {
    const ref = doc(db, 'classrooms', classroomId, 'posts', postId);
    const clean = Object.fromEntries(Object.entries(data).filter(([, v]) => v !== undefined));
    return updateDoc(ref, {
      ...clean,
      updatedAt: serverTimestamp(),
    });
  },

  async deletePost(classroomId: string, postId: string) {
    const ref = doc(db, 'classrooms', classroomId, 'posts', postId);
    return deleteDoc(ref);
  },

  async getComments(classroomId: string, postId: string): Promise<Comment[]> {
    const col = collection(db, 'classrooms', classroomId, 'posts', postId, 'comments');
    const q = query(col, orderBy('createdAt', 'asc'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Comment, 'id'>) }));
  },

  subscribeComments(classroomId: string, postId: string, callback: (comments: Comment[]) => void) {
    const col = collection(db, 'classrooms', classroomId, 'posts', postId, 'comments');
    const q = query(col, orderBy('createdAt', 'asc'));
    return onSnapshot(q, (snap) => {
      callback(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Comment, 'id'>) })));
    });
  },

  async addComment(
    classroomId: string,
    postId: string,
    data: {
      content: string;
      authorId: string;
      authorName: string;
      authorRole: RoleType;
    }
  ) {
    const col = collection(db, 'classrooms', classroomId, 'posts', postId, 'comments');
    return addDoc(col, {
      postId,
      classroomId,
      content: data.content.trim(),
      authorId: data.authorId,
      authorName: data.authorName,
      authorRole: data.authorRole,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  },

  async updateComment(classroomId: string, postId: string, commentId: string, content: string) {
    const ref = doc(db, 'classrooms', classroomId, 'posts', postId, 'comments', commentId);
    return updateDoc(ref, {
      content: content.trim(),
      updatedAt: serverTimestamp(),
    });
  },

  async deleteComment(classroomId: string, postId: string, commentId: string) {
    const ref = doc(db, 'classrooms', classroomId, 'posts', postId, 'comments', commentId);
    return deleteDoc(ref);
  },
};
