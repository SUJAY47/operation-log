import { getAdminAuth, getAdminFirestore } from '@/lib/firebaseAdmin';

export async function POST(request) {
  try {
    const authHeader = request.headers.get('authorization') || '';
    const idToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';

    if (!idToken) {
      return Response.json({ error: 'Missing authorization token' }, { status: 401 });
    }

    const adminAuth = getAdminAuth();
    const decoded = await adminAuth.verifyIdToken(idToken);

    const adminDb = getAdminFirestore();
    const callerProfile = await adminDb.collection('users').doc(decoded.uid).get();
    const callerRole = callerProfile.exists ? callerProfile.data().role : null;

    if (callerRole !== 'admin') {
      return Response.json({ error: 'Forbidden - admin only' }, { status: 403 });
    }

    const { email, newPassword } = await request.json();

    if (!email || !newPassword) {
      return Response.json({ error: 'Email and new password are required' }, { status: 400 });
    }
    if (newPassword.length < 6) {
      return Response.json({ error: 'Password must be at least 6 characters' }, { status: 400 });
    }

    const targetUser = await adminAuth.getUserByEmail(email);
    await adminAuth.updateUser(targetUser.uid, { password: newPassword });

    return Response.json({ success: true });
  } catch (err) {
    console.error('Reset password error:', err.message);

    if (err.code === 'auth/user-not-found') {
      return Response.json({ error: 'No user found with that email' }, { status: 404 });
    }
    if (err.code === 'auth/id-token-expired' || err.code === 'auth/argument-error') {
      return Response.json({ error: 'Session expired - please log in again' }, { status: 401 });
    }

    return Response.json({ error: err.message || 'Failed to reset password' }, { status: 500 });
  }
}
