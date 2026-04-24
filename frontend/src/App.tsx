import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from 'react-query';
import { Toaster } from 'react-hot-toast';
import { useAuthStore } from './store/authStore';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import FindWorkers from './pages/FindWorkers';
import WorkerProfile from './pages/WorkerProfile';
import Dashboard from './pages/Dashboard';
import ContractorDashboard from './pages/ContractorDashboard';
import Chat from './pages/Chat';
import PostJob from './pages/PostJob';

const queryClient = new QueryClient();

import FindJobs from './pages/FindJobs';
import EditProfile from './pages/EditProfile';

function App() {
  const { isAuthenticated, user } = useAuthStore();

  // Role-based dashboard redirect
  const getDashboardRedirect = () => {
    if (!isAuthenticated) return '/login';
    if (user?.role === 'contractor') return '/contractor/dashboard';
    return '/dashboard';
  };

  return (
    <QueryClientProvider client={queryClient}>
      <Router>
        <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
          <Navbar />
          <Routes>
            {/* <Route path="/dashboard" element={<Dashboard />} /> */}

            <Route path="/" element={<Home />} />
            <Route path="/login" element={!isAuthenticated ? <Login /> : <Navigate to={getDashboardRedirect()} />} />
            <Route path="/register" element={!isAuthenticated ? <Register /> : <Navigate to={getDashboardRedirect()} />} />
            <Route path="/find-workers" element={<FindWorkers />} />
            <Route path="/find-jobs" element={isAuthenticated && user?.role === 'worker' ? <FindJobs /> : <Navigate to="/" />} />
            <Route path="/worker/:id" element={<WorkerProfile />} />
            <Route path="/dashboard" element={isAuthenticated && (user?.role === 'customer' || user?.role === 'worker') ? <Dashboard /> : <Navigate to="/" />} />
            <Route path="/contractor/dashboard" element={isAuthenticated && user?.role === 'contractor' ? <ContractorDashboard /> : <Navigate to="/" />} />
            <Route path="/chat/:jobId?" element={isAuthenticated ? <Chat /> : <Navigate to="/login" />} />
            <Route path="/post-job" element={isAuthenticated && user?.role === 'customer' ? <PostJob /> : <Navigate to="/" />} />
            <Route path="/profile/edit" element={isAuthenticated ? <EditProfile /> : <Navigate to="/login" />} />
          </Routes>
          <Toaster position="top-right" />
        </div>
      </Router>
    </QueryClientProvider>
  );
}


export default App;