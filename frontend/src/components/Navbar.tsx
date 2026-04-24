// frontend/src/components/Navbar.tsx
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { Menu, X, User, LogOut, Briefcase, Home, Search } from 'lucide-react';

const Navbar = () => {
  const { isAuthenticated, user, logout } = useAuthStore();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="bg-white shadow-lg sticky top-0 z-50">
      <div className="container mx-auto px-4">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-2">
            <Briefcase className="w-8 h-8 text-primary" />
            <span className="text-xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
              SkillConnect
            </span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-6">
            <Link to="/" className="text-gray-700 hover:text-primary transition">Home</Link>
            <Link to="/find-workers" className="text-gray-700 hover:text-primary transition">Find Workers</Link>
            
           
            {isAuthenticated && (
              <>
                {user?.role === 'customer' && (
                  <Link to="/dashboard" className="text-gray-700 hover:text-primary transition">Dashboard</Link>
                )}
                {user?.role === 'contractor' && (
                  <Link to="/contractor/dashboard" className="text-gray-700 hover:text-primary transition">Dashboard</Link>
                )}
                {user?.role === 'worker' && (
                  <>
                    <Link to="/find-jobs" className="text-gray-700 hover:text-primary transition">Find Jobs</Link>
                    <Link to="/dashboard" className="text-gray-700 hover:text-primary transition">Dashboard</Link>
                  </>
                )}

                {user?.role === 'customer' && (
                  <Link to="/post-job" className="bg-primary text-white px-4 py-2 rounded-lg hover:bg-secondary transition">
                    Post Job
                  </Link>
                )}
              </>
            )}
          </div>

          {/* Auth Buttons */}
          <div className="hidden md:flex items-center space-x-4">
            {isAuthenticated ? (
              <div className="flex items-center space-x-4">
                <Link to="/profile" className="flex items-center space-x-2 text-gray-700 hover:text-primary">
                  <User className="w-5 h-5" />
                  <span>{user?.name?.split(' ')[0]}</span>
                </Link>
                <button
                  onClick={handleLogout}
                  className="flex items-center space-x-2 text-gray-700 hover:text-red-600"
                >
                  <LogOut className="w-5 h-5" />
                  <span>Logout</span>
                </button>
              </div>
            ) : (
              <>
                <Link to="/login" className="text-gray-700 hover:text-primary">Login</Link>
                <Link to="/register" className="bg-primary text-white px-4 py-2 rounded-lg hover:bg-secondary transition">
                  Sign Up
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="md:hidden text-gray-700"
          >
            {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Menu */}
        {isMenuOpen && (
          <div className="md:hidden py-4 border-t">
            <div className="flex flex-col space-y-3">
              <Link to="/" className="text-gray-700 hover:text-primary py-2">Home</Link>
              <Link to="/find-workers" className="text-gray-700 hover:text-primary py-2">Find Workers</Link>
              
              {isAuthenticated ? (
                <>
                  {user?.role === 'worker' && (
                    <Link to="/find-jobs" className="text-gray-700 hover:text-primary py-2">Find Jobs</Link>
                  )}
                  <Link to="/dashboard" className="text-gray-700 hover:text-primary py-2">Dashboard</Link>

                  {user?.role === 'customer' && (
                    <Link to="/post-job" className="bg-primary text-white px-4 py-2 rounded-lg text-center">
                      Post Job
                    </Link>
                  )}
                  <button
                    onClick={handleLogout}
                    className="text-left text-red-600 hover:text-red-700 py-2"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link to="/login" className="text-gray-700 hover:text-primary py-2">Login</Link>
                  <Link to="/register" className="bg-primary text-white px-4 py-2 rounded-lg text-center">
                    Sign Up
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;