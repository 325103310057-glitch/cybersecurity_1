import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  db,
  getAuthBearerHeader,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import type {
  BookmarkRecord,
  CertificateRecord,
  EnrollmentRecord,
  ExamScoreResponse,
  NotificationRecord,
  UserProfile,
  VideoProgressRecord,
  YouTubeChannelItem,
  YouTubeVideoItem,
} from '../../shared/types';

export async function fetchUserEnrollments(userId: string): Promise<EnrollmentRecord[]> {
  try {
    const q = query(
      collection(db, 'enrollments'),
      where('userId', '==', userId),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<EnrollmentRecord, 'id'>),
    }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'enrollments');
  }
}

export async function enrollInCourse(
  userId: string,
  courseId: string,
  courseTitle: string,
  totalLessons: number
): Promise<void> {
  const id = `${userId}_${courseId}`;
  try {
    const ref = doc(db, 'enrollments', id);
    const existing = await getDoc(ref);
    if (existing.exists()) return;
    await setDoc(ref, {
      userId,
      courseId,
      courseTitle: courseTitle.slice(0, 180),
      status: 'active',
      progressPercent: 0,
      completedLessons: 0,
      totalLessons,
      lastLessonId: '',
      enrolledAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await createNotification(userId, {
      title: 'Course Enrolled',
      message: `You are now enrolled in ${courseTitle}. Resume anytime from your dashboard.`,
      category: 'course',
      link: `/courses/${courseId}`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `enrollments/${id}`);
  }
}

export async function saveLessonProgress(
  userId: string,
  courseId: string,
  courseTitle: string,
  lessonId: string,
  completed: boolean,
  notes: string,
  totalLessons: number
): Promise<number> {
  const progressId = `${userId}_${lessonId}`;
  try {
    await setDoc(
      doc(db, 'lessonProgress', progressId),
      {
        userId,
        courseId,
        lessonId,
        completed,
        notes: notes.slice(0, 4000),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    const completedQuery = query(
      collection(db, 'lessonProgress'),
      where('userId', '==', userId),
      where('courseId', '==', courseId),
      where('completed', '==', true),
      limit(100)
    );
    const snap = await getDocs(completedQuery);
    const completedCount = snap.size;
    const pct =
      totalLessons > 0 ? Math.min(100, Math.round((completedCount / totalLessons) * 100)) : 0;

    const enrollmentRef = doc(db, 'enrollments', `${userId}_${courseId}`);
    const enrSnap = await getDoc(enrollmentRef);
    if (!enrSnap.exists()) {
      await setDoc(enrollmentRef, {
        userId,
        courseId,
        courseTitle: courseTitle.slice(0, 180),
        status: pct === 100 ? 'completed' : 'active',
        progressPercent: pct,
        completedLessons: completedCount,
        totalLessons,
        lastLessonId: lessonId,
        enrolledAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(enrollmentRef, {
        status: pct === 100 ? 'completed' : 'active',
        progressPercent: pct,
        completedLessons: completedCount,
        totalLessons,
        lastLessonId: lessonId,
        updatedAt: serverTimestamp(),
      });
    }

    return pct;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `lessonProgress/${progressId}`);
  }
}

export async function fetchCourseLessonProgress(
  userId: string,
  courseId: string
): Promise<Record<string, { completed: boolean; notes: string }>> {
  try {
    const q = query(
      collection(db, 'lessonProgress'),
      where('userId', '==', userId),
      where('courseId', '==', courseId),
      limit(100)
    );
    const snap = await getDocs(q);
    const out: Record<string, { completed: boolean; notes: string }> = {};
    snap.docs.forEach((d) => {
      const data = d.data();
      out[data.lessonId] = {
        completed: Boolean(data.completed),
        notes: typeof data.notes === 'string' ? data.notes : '',
      };
    });
    return out;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'lessonProgress');
  }
}

export async function fetchUserBookmarks(userId: string): Promise<BookmarkRecord[]> {
  try {
    const q = query(
      collection(db, 'bookmarks'),
      where('userId', '==', userId),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<BookmarkRecord, 'id'>),
    }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'bookmarks');
  }
}

export async function toggleBookmark(
  userId: string,
  item: Omit<BookmarkRecord, 'id' | 'userId' | 'createdAt'>
): Promise<boolean> {
  const safeItemId = item.itemId.replace(/[^a-zA-Z0-9_-]/g, '_');
  const id = `${userId}_${item.itemType}_${safeItemId}`.slice(0, 128);
  const ref = doc(db, 'bookmarks', id);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await deleteDoc(ref);
      return false;
    }
    await setDoc(ref, {
      userId,
      itemId: item.itemId.slice(0, 128),
      itemType: item.itemType,
      title: item.title.slice(0, 200),
      subtitle: (item.subtitle || '').slice(0, 200),
      url: (item.url || '').slice(0, 512),
      createdAt: serverTimestamp(),
    });
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `bookmarks/${id}`);
  }
}

export async function saveExamResult(
  userId: string,
  scoreRes: ExamScoreResponse
): Promise<string> {
  const attemptId = `att_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  try {
    await setDoc(doc(db, 'examResults', attemptId), {
      userId,
      examId: scoreRes.examId,
      examTitle: scoreRes.examTitle.slice(0, 180),
      attemptId,
      score: scoreRes.score,
      totalMarks: scoreRes.totalMarks,
      percentage: scoreRes.percentage,
      passed: scoreRes.passed,
      correctCount: scoreRes.correctCount,
      incorrectCount: scoreRes.incorrectCount,
      unansweredCount: scoreRes.unansweredCount,
      submittedAt: serverTimestamp(),
    });
    await createNotification(userId, {
      title: scoreRes.passed ? 'Assessment Passed' : 'Assessment Recorded',
      message: `${scoreRes.examTitle}: ${scoreRes.percentage}% (${scoreRes.score}/${scoreRes.totalMarks}).`,
      category: 'exam',
      link: '/dashboard/exams',
    });
    return attemptId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `examResults/${attemptId}`);
  }
}

export async function fetchUserExamResults(userId: string) {
  try {
    const q = query(
      collection(db, 'examResults'),
      where('userId', '==', userId),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() })) as Array<{
      id: string;
      examId: string;
      examTitle: string;
      score: number;
      totalMarks: number;
      percentage: number;
      passed: boolean;
      correctCount: number;
      incorrectCount: number;
      unansweredCount: number;
      submittedAt?: { toDate?: () => Date };
    }>;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'examResults');
  }
}

export async function saveLabProgress(
  userId: string,
  labId: string,
  completedTasks: number,
  totalTasks: number
): Promise<void> {
  const id = `${userId}_${labId}`;
  try {
    await setDoc(
      doc(db, 'labProgress', id),
      {
        userId,
        labId,
        completed: completedTasks >= totalTasks,
        completedTasks,
        totalTasks,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `labProgress/${id}`);
  }
}

export async function fetchUserLabProgress(userId: string) {
  try {
    const q = query(
      collection(db, 'labProgress'),
      where('userId', '==', userId),
      limit(50)
    );
    const snap = await getDocs(q);
    const out: Record<string, { completedTasks: number; totalTasks: number; completed: boolean }> = {};
    snap.docs.forEach((d) => {
      const data = d.data();
      out[data.labId] = {
        completedTasks: data.completedTasks || 0,
        totalTasks: data.totalTasks || 1,
        completed: Boolean(data.completed),
      };
    });
    return out;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'labProgress');
  }
}

export async function saveChallengeSubmission(
  userId: string,
  challengeId: string,
  challengeTitle: string,
  solved: boolean,
  points: number
): Promise<void> {
  const id = `sub_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  try {
    await setDoc(doc(db, 'challengeSubmissions', id), {
      userId,
      challengeId,
      challengeTitle: challengeTitle.slice(0, 180),
      solved,
      points,
      submittedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `challengeSubmissions/${id}`);
  }
}

export async function fetchUserChallengeSubmissions(userId: string) {
  try {
    const q = query(
      collection(db, 'challengeSubmissions'),
      where('userId', '==', userId),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() })) as Array<{
      id: string;
      challengeId: string;
      challengeTitle: string;
      solved: boolean;
      points: number;
    }>;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'challengeSubmissions');
  }
}

export async function issueCourseCertificate(
  userId: string,
  studentName: string,
  courseId: string,
  courseTitle: string
): Promise<CertificateRecord> {
  const certId = `OBS-${courseId.replace('course-', '').slice(0, 6).toUpperCase()}-${userId.slice(0, 6).toUpperCase()}`;
  const ref = doc(db, 'certificates', certId);
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      return existing.data() as CertificateRecord;
    }
    const payload: CertificateRecord = {
      id: certId,
      certificateCode: certId,
      userId,
      studentName: studentName.slice(0, 120),
      courseId,
      courseTitle: courseTitle.slice(0, 180),
      status: 'valid',
      issuedAt: serverTimestamp(),
    };
    await setDoc(ref, payload);
    await createNotification(userId, {
      title: 'Certificate Issued',
      message: `Your verified completion certificate for ${courseTitle} (${certId}) is ready to download.`,
      category: 'certificate',
      link: '/dashboard/certificates',
    });
    return payload;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `certificates/${certId}`);
  }
}

export async function fetchUserCertificates(userId: string): Promise<CertificateRecord[]> {
  try {
    const q = query(
      collection(db, 'certificates'),
      where('userId', '==', userId),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as CertificateRecord);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'certificates');
  }
}

export async function verifyCertificateByCode(code: string): Promise<CertificateRecord | null> {
  const clean = code.trim().toUpperCase();
  if (!/^[a-zA-Z0-9_-]{4,64}$/.test(clean)) return null;
  try {
    const snap = await getDoc(doc(db, 'certificates', clean));
    if (!snap.exists()) return null;
    return snap.data() as CertificateRecord;
  } catch {
    return null;
  }
}

export async function createNotification(
  userId: string,
  payload: Omit<NotificationRecord, 'id' | 'userId' | 'read' | 'createdAt'>
): Promise<void> {
  const id = `ntf_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  try {
    await setDoc(doc(db, 'notifications', id), {
      userId,
      title: payload.title.slice(0, 160),
      message: payload.message.slice(0, 600),
      category: payload.category,
      read: false,
      link: (payload.link || '').slice(0, 200),
      createdAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking notification failure
  }
}

export async function fetchUserNotifications(userId: string): Promise<NotificationRecord[]> {
  try {
    const q = query(
      collection(db, 'notifications'),
      where('userId', '==', userId),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<NotificationRecord, 'id'>),
    }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'notifications');
  }
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'notifications', notificationId), { read: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `notifications/${notificationId}`);
  }
}

export async function fetchFirestoreYouTubeChannels(): Promise<YouTubeChannelItem[]> {
  try {
    const snap = await getDocs(query(collection(db, 'youtubeChannels'), limit(100)));
    return snap.docs.map((d) => d.data() as YouTubeChannelItem);
  } catch {
    return [];
  }
}

export async function upsertYouTubeChannel(
  channel: YouTubeChannelItem,
  actorUid: string,
  actorEmail: string
): Promise<void> {
  const safeId = channel.id.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
  try {
    await setDoc(doc(db, 'youtubeChannels', safeId), {
      id: safeId,
      name: channel.name.slice(0, 140),
      handle: (channel.handle || '').slice(0, 100),
      category: channel.category,
      level: channel.level,
      description: (channel.description || '').slice(0, 800),
      officialUrl: channel.officialUrl.slice(0, 300),
      verified: Boolean(channel.verified),
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog(actorUid, actorEmail, 'youtube_channel_upsert', safeId, channel.name);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `youtubeChannels/${safeId}`);
  }
}

export async function deleteYouTubeChannel(
  channelId: string,
  actorUid: string,
  actorEmail: string
): Promise<void> {
  try {
    await deleteDoc(doc(db, 'youtubeChannels', channelId));
    await writeAuditLog(actorUid, actorEmail, 'youtube_channel_delete', channelId, 'Removed from hub');
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `youtubeChannels/${channelId}`);
  }
}

export async function fetchFirestoreYouTubeVideos(): Promise<YouTubeVideoItem[]> {
  try {
    const snap = await getDocs(query(collection(db, 'youtubeVideos'), limit(150)));
    return snap.docs.map((d) => ({
      ...(d.data() as YouTubeVideoItem),
      id: d.id,
    }));
  } catch {
    return [];
  }
}

export async function upsertYouTubeVideo(
  video: YouTubeVideoItem,
  actorUid: string,
  actorEmail: string
): Promise<void> {
  const safeId = video.id.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
  try {
    await setDoc(doc(db, 'youtubeVideos', safeId), {
      id: safeId,
      youtubeId: video.youtubeId,
      title: video.title.slice(0, 220),
      channelName: video.channelName.slice(0, 140),
      category: video.category,
      level: video.level,
      description: (video.description || '').slice(0, 1000),
      courseId: (video.courseId || '').slice(0, 128),
      moduleId: (video.moduleId || '').slice(0, 128),
      lessonId: (video.lessonId || '').slice(0, 128),
      embedAllowed: Boolean(video.embedAllowed),
      verified: Boolean(video.verified),
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog(actorUid, actorEmail, 'youtube_video_upsert', safeId, video.title);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `youtubeVideos/${safeId}`);
  }
}

export async function deleteYouTubeVideo(
  videoId: string,
  actorUid: string,
  actorEmail: string
): Promise<void> {
  try {
    await deleteDoc(doc(db, 'youtubeVideos', videoId));
    await writeAuditLog(actorUid, actorEmail, 'youtube_video_delete', videoId, 'Removed from video library');
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `youtubeVideos/${videoId}`);
  }
}

export async function saveVideoProgress(
  userId: string,
  video: YouTubeVideoItem,
  watched: boolean
): Promise<void> {
  const safeVideoId = video.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64);
  const progressId = `${userId}_${safeVideoId}`.slice(0, 128);
  try {
    await setDoc(
      doc(db, 'videoProgress', progressId),
      {
        userId,
        videoId: video.id.slice(0, 128),
        youtubeId: video.youtubeId,
        videoTitle: video.title.slice(0, 220),
        channelName: video.channelName.slice(0, 140),
        category: video.category.slice(0, 80),
        courseId: (video.courseId || '').slice(0, 128),
        watched,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `videoProgress/${progressId}`);
  }
}

export async function fetchUserVideoProgress(userId: string): Promise<VideoProgressRecord[]> {
  try {
    const q = query(
      collection(db, 'videoProgress'),
      where('userId', '==', userId),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<VideoProgressRecord, 'id'>),
    }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'videoProgress');
  }
}

export async function writeAuditLog(
  actorUid: string,
  actorEmail: string,
  action: string,
  target: string,
  details = ''
): Promise<void> {
  const id = `aud_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  try {
    await setDoc(doc(db, 'auditLogs', id), {
      actorUid,
      actorEmail: actorEmail.slice(0, 254),
      action: action.slice(0, 120),
      target: target.slice(0, 200),
      details: details.slice(0, 600),
      createdAt: serverTimestamp(),
    });
  } catch {
    // Audit logging never blocks UI recovery
  }
}

export async function fetchAnnouncements() {
  try {
    const snap = await getDocs(query(collection(db, 'announcements'), limit(20)));
    return snap.docs.map((d) => ({ id: d.id, ...d.data() })) as Array<{
      id: string;
      title: string;
      body: string;
      audience: string;
      createdAt?: { toDate?: () => Date };
    }>;
  } catch {
    return [];
  }
}

export async function publishAnnouncement(
  title: string,
  body: string,
  audience: 'all' | 'students' | 'instructors',
  actorUid: string,
  actorEmail: string
): Promise<void> {
  const id = `ann_${Date.now().toString(36)}`;
  try {
    await setDoc(doc(db, 'announcements', id), {
      title: title.slice(0, 160),
      body: body.slice(0, 1200),
      audience,
      createdBy: actorUid,
      createdAt: serverTimestamp(),
    });
    await writeAuditLog(actorUid, actorEmail, 'announcement_publish', id, title);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `announcements/${id}`);
  }
}

export async function fetchAdminOverview(): Promise<{
  users: UserProfile[];
  enrollmentsCount: number;
  examResultsCount: number;
  certificatesCount: number;
  auditLogs: Array<{ id: string; actorEmail: string; action: string; target: string; details: string; createdAt?: { toDate?: () => Date } }>;
}> {
  try {
    const [usersSnap, enrSnap, exSnap, certSnap, audSnap] = await Promise.all([
      getDocs(query(collection(db, 'users'), limit(100))),
      getDocs(query(collection(db, 'enrollments'), limit(200))),
      getDocs(query(collection(db, 'examResults'), limit(200))),
      getDocs(query(collection(db, 'certificates'), limit(200))),
      getDocs(query(collection(db, 'auditLogs'), limit(50))),
    ]);
    return {
      users: usersSnap.docs.map((d) => d.data() as UserProfile),
      enrollmentsCount: enrSnap.size,
      examResultsCount: exSnap.size,
      certificatesCount: certSnap.size,
      auditLogs: audSnap.docs.map((d) => ({ id: d.id, ...d.data() })) as Array<{
        id: string;
        actorEmail: string;
        action: string;
        target: string;
        details: string;
        createdAt?: { toDate?: () => Date };
      }>,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'admin_overview');
  }
}

export async function adminRevokeNonAdminRole(
  targetUid: string,
  actorUid: string,
  actorEmail: string
): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', targetUid), {
      role: 'student',
      updatedAt: serverTimestamp(),
    });
    await deleteDoc(doc(db, 'admins', targetUid)).catch(() => {});
    await writeAuditLog(
      actorUid,
      actorEmail,
      'user_role_revoked',
      targetUid,
      'Reconciled non-allowlisted account to student'
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${targetUid}`);
  }
}

export async function adminReconcileUsers(
  users: UserProfile[],
  actorUid: string,
  actorEmail: string
): Promise<{ checked: number; revokedCount: number; authorizedCount: number }> {
  const headers = await getAuthBearerHeader();
  const res = await fetch('/api/admin/users/reconcile', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify({ emails: users.map((u) => u.email || '') }),
  });
  if (!res.ok) {
    throw new Error('Administrator authorization failed during role reconciliation.');
  }
  const data = (await res.json()) as {
    decisions?: Array<{ email: string; expectedRole: 'super_admin' | 'student' }>;
  };
  const expectedByEmail = new Map<string, 'super_admin' | 'student'>();
  (data.decisions || []).forEach((d) => {
    expectedByEmail.set(d.email.trim().toLowerCase(), d.expectedRole);
  });

  let revokedCount = 0;
  let authorizedCount = 0;

  for (const u of users) {
    const emailKey = (u.email || '').trim().toLowerCase();
    const expected = expectedByEmail.get(emailKey) || 'student';
    if (expected === 'super_admin') {
      authorizedCount += 1;
      if (u.role !== 'super_admin') {
        await updateDoc(doc(db, 'users', u.uid), {
          role: 'super_admin',
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
    } else if (u.role !== 'student') {
      await adminRevokeNonAdminRole(u.uid, actorUid, actorEmail);
      revokedCount += 1;
    }
  }

  return {
    checked: users.length,
    revokedCount,
    authorizedCount,
  };
}

export async function adminToggleUserSuspend(
  targetUid: string,
  suspended: boolean,
  actorUid: string,
  actorEmail: string
): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', targetUid), {
      suspended,
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog(
      actorUid,
      actorEmail,
      suspended ? 'user_suspend' : 'user_reactivate',
      targetUid
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${targetUid}`);
  }
}
