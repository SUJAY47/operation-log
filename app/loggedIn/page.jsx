"use client";
import Header from "./header/page";
import Footer from "./footer/page";
import ProtectedRoute from "../withAuth/page";
import DepartmentLanding from "../components/DepartmentLanding";
import { useAuth } from "../context/authContext/page";
import { getDepartment } from "../config/departments";

const Home = () => {
  const { department, loading } = useAuth();

  if (loading) {
    return (
      <ProtectedRoute>
        <div className="flex flex-col min-h-screen">
          <Header />
          <main className="flex-grow flex items-center justify-center">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
              <p className="mt-4 text-gray-600">Loading...</p>
            </div>
          </main>
          <Footer />
        </div>
      </ProtectedRoute>
    );
  }

  const dept = getDepartment(department);

  // No department assigned yet (new sign-up, or one an admin hasn't set up)
  if (!dept) {
    return (
      <ProtectedRoute>
        <div className="flex flex-col min-h-screen">
          <Header />

          <main className="flex-grow flex items-center justify-center bg-gradient-to-r from-blue-200 to-purple-200">
            <div className="p-8 bg-white rounded-lg shadow-xl text-center max-w-md">
              <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
              <h2 className="text-2xl font-bold text-gray-800 mb-2">Access Restricted</h2>
              <p className="text-gray-600">Please contact your administrator for access to this portal.</p>
              <p className="mt-4 text-xs text-gray-400">
                Detected department value: <code>{JSON.stringify(department)}</code>
              </p>
            </div>
          </main>

          <Footer />
        </div>
      </ProtectedRoute>
    );
  }

  // Department-specific landing page, built from app/config/departments.js
  return (
    <ProtectedRoute>
      <div className="flex flex-col min-h-screen">
        <Header />
        <main className="flex-grow">
          <DepartmentLanding department={dept} />
        </main>
        <Footer />
      </div>
    </ProtectedRoute>
  );
};

export default Home;
