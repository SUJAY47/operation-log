'use client'
import { useState } from 'react';
import { auth, createUserWithEmailAndPassword, db } from '../../firebase';
import { doc, setDoc } from 'firebase/firestore';
import { useRouter } from 'next/navigation';

export default function EmailSignup() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSignup = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    // Check if passwords match
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      setLoading(false);
      return;
    }
    
    try {
      const { user } = await createUserWithEmailAndPassword(auth, email, password);

      // No department is assigned yet - an admin sets it in Firestore
      // (users/{uid}.department) before this account gets a landing page.
      await setDoc(doc(db, 'users', user.uid), {
        email,
        department: null,
        role: 'user',
        createdAt: new Date(),
      });

      router.push('../loggedIn'); // Redirect to the portal after successful signup
    } catch (err) {
      setError(
        err.code === 'auth/email-already-in-use'
          ? 'Email is already in use'
          : err.code === 'auth/weak-password'
          ? 'Password should be at least 6 characters'
          : `Error: ${err.message}`
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto p-4 border rounded shadow">
      <h2 className="text-xl font-bold mb-4">Sign Up</h2>
      <form onSubmit={handleSignup}>
        <div className="mb-4">
          <label className="block mb-2">Email</label>
          <input
            type="email"
            className="w-full p-2 border rounded"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div className="mb-4">
          <label className="block mb-2">Password</label>
          <input
            type="password"
            className="w-full p-2 border rounded"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        <div className="mb-4">
          <label className="block mb-2">Confirm Password</label>
          <input
            type="password"
            className="w-full p-2 border rounded"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
          />
        </div>
        <button
          type="submit"
          className="w-full bg-green-500 text-white p-2 rounded hover:bg-green-600 disabled:opacity-50"
          disabled={loading}
        >
          {loading ? 'Creating Account...' : 'Sign Up'}
        </button>
        {error && <p className="text-red-500 mt-4">{error}</p>}
        <p className="mt-4 text-center">
          Already have an account?{' '}
          <a 
            href="#" 
            className="text-blue-500 hover:underline"
            onClick={(e) => {
              e.preventDefault();
              router.push('../signIn');
            }}
          >
            Login
          </a>
        </p>
      </form>
    </div>
  );
}