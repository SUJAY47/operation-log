"use client";
import { createContext, useContext, useState, useEffect } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../../../firebase";
import { useRouter, usePathname } from "next/navigation";

// Create the context
const AuthContext = createContext();

// Custom hook to use the auth context
export const useAuth = () => {
  return useContext(AuthContext);
};

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  // Public routes that don't require authentication
  const publicRoutes = ['./signIn'];

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setLoading(false);
      
      // Check if the current route requires authentication
      const requiresAuth = !publicRoutes.includes(pathname);
      
      if (!user && requiresAuth) {
        // Redirect to login if user is not authenticated and route requires auth
        router.push('./signIn');
      } else if (user && publicRoutes.includes(pathname)) {
        // Redirect to home if user is authenticated and trying to access login/signup pages
        router.push('/');
      }
    });

    return unsubscribe;
  }, [pathname, router]);

  const value = {
    currentUser,
    loading
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

export default AuthProvider;