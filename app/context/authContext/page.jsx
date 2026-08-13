"use client";
import { createContext, useContext, useState, useEffect } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "../../../firebase";
import { useRouter, usePathname } from "next/navigation";

// Create the context
const AuthContext = createContext();

// Custom hook to use the auth context
export const useAuth = () => {
  return useContext(AuthContext);
};

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [department, setDepartment] = useState(null);
  const [role, setRole] = useState(null);
  const [shippingRole, setShippingRole] = useState(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  // Public routes that don't require authentication
  const publicRoutes = ['./signIn'];

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);

      if (user) {
        // Department/role live in Firestore (users/{uid}) rather than being
        // derived from the email address, so an admin can assign or change
        // a user's department without a code change.
        try {
          const profileSnap = await getDoc(doc(db, "users", user.uid));
          const profile = profileSnap.exists() ? profileSnap.data() : {};
          setDepartment(profile.department || null);
          setRole(profile.role || "user");
          setShippingRole(profile.shippingRole || null);
        } catch (err) {
          console.error("Error loading user profile:", err);
          setDepartment(null);
          setRole("user");
          setShippingRole(null);
        }
      } else {
        setDepartment(null);
        setRole(null);
        setShippingRole(null);
      }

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
    department,
    role,
    shippingRole,
    isAdmin: role === "admin",
    loading
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

export default AuthProvider;
