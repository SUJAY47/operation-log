"use client";
import Link from "next/link";
import { useState } from "react";
import { signOut } from "firebase/auth";
import { auth } from "../../../firebase";
import { useAuth } from "../../context/authContext/page";
import { getDepartment } from "../../config/departments";
import { useRouter } from "next/navigation";

const Header = () => {
  const { currentUser, department, isAdmin } = useAuth();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const router = useRouter();

  const dept = getDepartment(department);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      // The redirect will be handled by the AuthContext
    } catch (error) {
      console.error("Error signing out:", error);
    }
  };

  return (
    <header className="bg-gray-800 text-white shadow-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          <div className="flex items-center">
            <Link href="./loggedIn" className="flex items-center">
              <div className="relative h-10 w-10 mr-3">
                {/* Replace with your actual logo */}
                <div className="bg-blue-500 rounded-full h-10 w-10 flex items-center justify-center text-xl font-bold">
                  {dept ? dept.logoInitials : "OP"}
                </div>
              </div>
              <span className="text-xl font-semibold">{dept ? dept.tagline : "Operation Portal"}</span>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center space-x-4">
            {/* Protected Dashboard Link - Only visible to admin */}
            {isAdmin && (
              <Link 
                href="/dashBoard" 
                className="px-3 py-2 rounded-md hover:bg-gray-700 bg-blue-600 hover:bg-blue-700 transition-colors font-medium"
              >
                Dashboard
              </Link>
            )}
            
            {currentUser ? (
              <div className="flex items-center space-x-4">
                <span className="text-gray-300">
                  Hello, {currentUser.displayName || currentUser.email.split('@')[0]}
                  {isAdmin && <span className="ml-1 text-xs bg-yellow-500 text-black px-2 py-1 rounded-full">Admin</span>}
                </span>
                <button
                  onClick={handleLogout}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 rounded-md transition-colors"
                >
                  Logout
                </button>
              </div>
            ) : (
              <Link
                href="/signIn"
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-md transition-colors"
              >
                Login
              </Link>
            )}
          </nav>

          {/* Mobile menu button */}
          <div className="md:hidden flex items-center">
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="p-2 rounded-md hover:bg-gray-700 focus:outline-none"
            >
              <svg
                className="h-6 w-6"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                {isMenuOpen ? (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                ) : (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 6h16M4 12h16M4 18h16"
                  />
                )}
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {isMenuOpen && (
          <div className="md:hidden py-3 space-y-1">
            {/* Protected Dashboard Link for Mobile - Only visible to admin */}
            {isAdmin && (
              <Link
                href="/dashBoard"
                className="block px-3 py-2 rounded-md bg-blue-600 hover:bg-blue-700 transition-colors font-medium"
                onClick={() => setIsMenuOpen(false)}
              >
                Dashboard
              </Link>
            )}
            
            <Link
              href="/"
              className="block px-3 py-2 rounded-md hover:bg-gray-700"
              onClick={() => setIsMenuOpen(false)}
            >
              Home
            </Link>
            <Link
              href="/about"
              className="block px-3 py-2 rounded-md hover:bg-gray-700"
              onClick={() => setIsMenuOpen(false)}
            >
              About
            </Link>
            <Link
              href="/contact"
              className="block px-3 py-2 rounded-md hover:bg-gray-700"
              onClick={() => setIsMenuOpen(false)}
            >
              Contact
            </Link>
            
            {currentUser ? (
              <div className="py-2">
                <p className="px-3 py-1 text-gray-300">
                  Hello, {currentUser.displayName || currentUser.email.split('@')[0]}
                  {isAdmin && <span className="ml-1 text-xs bg-yellow-500 text-black px-2 py-1 rounded-full">Admin</span>}
                </p>
                <button
                  onClick={() => {
                    handleLogout();
                    setIsMenuOpen(false);
                  }}
                  className="mt-1 w-full text-left px-3 py-2 bg-red-600 hover:bg-red-700 rounded-md transition-colors"
                >
                  Logout
                </button>
              </div>
            ) : (
              <Link
                href="/signIn"
                className="block px-3 py-2 bg-blue-600 hover:bg-blue-700 rounded-md transition-colors"
                onClick={() => setIsMenuOpen(false)}
              >
                Login
              </Link>
            )}
          </div>
        )}
      </div>
    </header>
  );
};

export default Header;