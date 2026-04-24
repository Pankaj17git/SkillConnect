// frontend/src/pages/Dashboard.tsx
import React, { useState } from 'react';
import { useAuthStore } from '../store/authStore';
import { useQuery } from 'react-query';
import axiosInstance from '../api/axiosInstance';
import { Briefcase, Users, Star, MessageCircle, Calendar, TrendingUp, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';


const Dashboard = () => {
  const { user } = useAuthStore();
  const [ratingModal, setRatingModal] = useState<{ isOpen: boolean; jobId: string | null }>({ isOpen: false, jobId: null });
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const { data: stats } = useQuery('dashboard-stats', async () => {
    const response = await axiosInstance.get('/users/dashboard-stats');
    return response.data.stats;
  });

  const { data: recentJobs, refetch: refetchJobs } = useQuery('recent-jobs', async () => {
    const endpoint = user?.role === 'worker' ? '/jobs' : '/jobs/my-jobs';
    const response = await axiosInstance.get(endpoint);
    return response.data.jobs;
  });

  const handleRateWorker = async () => {
    if (!ratingModal.jobId) return;
    try {
      await axiosInstance.post(`/jobs/${ratingModal.jobId}/complete`, { rating, review: comment });
      toast.success('Rating submitted successfully!');
      setRatingModal({ isOpen: false, jobId: null });
      setRating(5);
      setComment('');
      refetchJobs();
    } catch (error) {
      toast.error('Failed to submit rating');
    }
  };


  if (user?.role === 'worker') {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8 flex justify-between items-end">
          <div>
            <h1 className="text-3xl font-bold">Worker Dashboard</h1>
            <p className="text-gray-600">Manage your work and earnings</p>
          </div>
          <Link to="/profile/edit" className="bg-white border-2 border-primary text-primary px-6 py-2 rounded-lg font-semibold hover:bg-primary hover:text-white transition shadow-sm">
            Edit Profile
          </Link>
        </div>

        {/* Stats Grid */}
        <div className="grid md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <Briefcase className="w-8 h-8 text-primary" />
              <span className="text-2xl font-bold">{stats?.totalJobs || 0}</span>
            </div>
            <h3 className="text-gray-600">Total Jobs</h3>
          </div>
          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <Star className="w-8 h-8 text-yellow-400" />
              <span className="text-2xl font-bold">{stats?.rating?.toFixed(1) || '0.0'}</span>
            </div>
            <h3 className="text-gray-600">Rating</h3>
          </div>
          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <TrendingUp className="w-8 h-8 text-green-500" />
              <span className="text-2xl font-bold">₹{stats?.totalEarnings || 0}</span>
            </div>
            <h3 className="text-gray-600">Total Earnings</h3>
          </div>
          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <MessageCircle className="w-8 h-8 text-blue-500" />
              <span className="text-2xl font-bold">{stats?.pendingRequests || 0}</span>
            </div>
            <h3 className="text-gray-600">Pending Requests</h3>
          </div>
        </div>

        {/* Recent Jobs */}
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h2 className="text-xl font-semibold mb-4">Job Requests & Opportunities</h2>
          <div className="space-y-4">
            {recentJobs?.map((job: any) => (
              <div key={job._id} className="border-b pb-4 last:border-0">
                <div className="flex justify-between items-start">
                  <div>
                    <div className="flex items-center gap-2">
                       <h3 className="font-semibold">{job.title}</h3>
                       {job.workerId ? (
                         <span className="bg-blue-100 text-blue-700 text-xs px-2 py-0.5 rounded-full">Assigned to me</span>
                       ) : (
                         <span className="bg-green-100 text-green-700 text-xs px-2 py-0.5 rounded-full">New Match</span>
                       )}
                    </div>
                    <p className="text-sm text-gray-600 line-clamp-2">{job.description}</p>
                    <div className="flex gap-4 mt-2 text-sm text-gray-500">
                      <span className="flex items-center gap-1"><MapPin className="w-4 h-4" /> {job.location.address}</span>
                      <span className="font-semibold text-gray-800">₹{job.budget}</span>
                      <span>{new Date(job.scheduledDate).toLocaleDateString()}</span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {job.status === 'pending' && (
                      <>
                        <button 
                          onClick={async () => {
                            try {
                              await axiosInstance.post(`/jobs/${job._id}/accept`);
                              toast.success('Job accepted!');
                              refetchJobs();
                            } catch (error) { toast.error('Failed to accept'); }
                          }}
                          className="bg-green-500 text-white px-4 py-1.5 rounded hover:bg-green-600 text-sm font-medium transition"
                        >
                          Accept
                        </button>
                        <button 
                          onClick={async () => {
                            try {
                              await axiosInstance.post(`/jobs/${job._id}/reject`);
                              toast.success('Job rejected');
                              refetchJobs();
                            } catch (error) { toast.error('Failed to reject'); }
                          }}
                          className="bg-red-500 text-white px-4 py-1.5 rounded hover:bg-red-600 text-sm font-medium transition"
                        >
                          Reject
                        </button>
                      </>
                    )}
                    {job.status === 'accepted' && (
                      <button 
                        onClick={async () => {
                          try {
                            await axiosInstance.post(`/jobs/${job._id}/complete`);
                            toast.success('Job completed!');
                            refetchJobs();
                          } catch (error) { toast.error('Failed to complete job'); }
                        }}
                        className="bg-primary text-white px-4 py-1.5 rounded hover:bg-secondary text-sm font-medium transition"
                      >
                        Mark Complete
                      </button>
                    )}
                    <Link
                      to={`/chat/${job._id}`}
                      className="bg-gray-100 text-gray-700 px-4 py-1.5 rounded hover:bg-gray-200 text-sm font-medium transition"
                    >
                      Chat
                    </Link>
                  </div>
                </div>
              </div>
            ))}
            {(!recentJobs || recentJobs.length === 0) && (
              <div className="text-center py-8 text-gray-500">
                <Briefcase className="w-12 h-12 mx-auto mb-2 opacity-20" />
                <p>No job requests or matching opportunities found.</p>
                <Link to="/find-jobs" className="text-primary hover:underline mt-2 inline-block text-sm">Browse available jobs</Link>
              </div>
            )}
          </div>
        </div>

      </div>
    );
  }

  // Customer Dashboard
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8 flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold">Customer Dashboard</h1>
          <p className="text-gray-600">Manage your projects and hired workers</p>
        </div>
        <Link to="/profile/edit" className="bg-white border-2 border-primary text-primary px-6 py-2 rounded-lg font-semibold hover:bg-primary hover:text-white transition shadow-sm">
          Edit Profile
        </Link>
      </div>

      {/* Quick Actions */}
      <div className="grid md:grid-cols-2 gap-6 mb-8">
        <Link
          to="/post-job"
          className="bg-gradient-to-r from-primary to-secondary text-white rounded-lg shadow-lg p-8 text-center hover:shadow-xl transition"
        >
          <Briefcase className="w-12 h-12 mx-auto mb-4" />
          <h3 className="text-xl font-semibold mb-2">Post a New Job</h3>
          <p>Find skilled workers for your project</p>
        </Link>
        <Link
          to="/find-workers"
          className="bg-gradient-to-r from-secondary to-accent text-white rounded-lg shadow-lg p-8 text-center hover:shadow-xl transition"
        >
          <Users className="w-12 h-12 mx-auto mb-4" />
          <h3 className="text-xl font-semibold mb-2">Find Workers</h3>
          <p>Browse and hire from top-rated professionals</p>
        </Link>
      </div>

      {/* Active Jobs */}
      <div className="bg-white rounded-lg shadow-lg p-6">
        <h2 className="text-xl font-semibold mb-4">Your Active Jobs</h2>
        <div className="space-y-4">
          {recentJobs?.map((job: any) => (
            <div key={job._id} className="border-b pb-4">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-semibold">{job.title}</h3>
                  <p className="text-sm text-gray-600">{job.description}</p>
                  <div className="flex gap-4 mt-2 text-sm text-gray-500">
                    <span>Budget: ₹{job.budget}</span>
                    <span>Status: {job.status}</span>
                    {job.workerId && <span>Worker: {job.workerId.name}</span>}
                  </div>
                </div>
                <div className="flex gap-2">
                  {job.status === 'pending' && (
                    <span className="bg-yellow-100 text-yellow-700 px-3 py-1 rounded-full text-sm">
                      Waiting for worker
                    </span>
                  )}
                  {job.status === 'accepted' && (
                    <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-sm">
                      In Progress
                    </span>
                  )}
                  {job.status === 'completed' && job.ratingGiven === undefined && (
                    <button 
                      onClick={() => setRatingModal({ isOpen: true, jobId: job._id })}
                      className="bg-primary text-white px-4 py-1 rounded hover:bg-secondary transition text-sm font-medium"
                    >
                      Rate Worker
                    </button>
                  )}
                  <Link
                    to={`/chat/${job._id}`}
                    className="bg-gray-100 text-gray-700 px-4 py-1 rounded hover:bg-gray-200"
                  >
                    Chat
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
      
      {/* Rating Modal */}
      {ratingModal.isOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full animate-in fade-in zoom-in duration-200">
            <h3 className="text-2xl font-bold mb-2">Rate your worker</h3>
            <p className="text-gray-500 mb-6">How was your experience with the job?</p>
            
            <div className="flex justify-center gap-2 mb-8">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  onClick={() => setRating(star)}
                  className="hover:scale-110 transition-transform"
                >
                  <Star
                    className={`w-10 h-10 ${
                      star <= rating ? 'text-yellow-400 fill-current' : 'text-gray-300'
                    }`}
                  />
                </button>
              ))}
            </div>

            <label className="block text-sm font-medium text-gray-700 mb-2">Your review (optional)</label>
            <textarea
              className="w-full border rounded-xl p-3 mb-8 focus:ring-2 focus:ring-primary outline-none transition h-24 resize-none"
              placeholder="Tell others about their performance..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
            />

            <div className="flex gap-3 font-semibold">
              <button
                onClick={() => setRatingModal({ isOpen: false, jobId: null })}
                className="flex-1 px-4 py-3 text-gray-500 hover:text-gray-700 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleRateWorker}
                className="flex-1 bg-primary text-white px-4 py-3 rounded-xl hover:bg-secondary transition shadow-lg shadow-primary/20"
              >
                Submit Review
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;