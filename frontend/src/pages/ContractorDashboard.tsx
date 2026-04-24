// frontend/src/pages/ContractorDashboard.tsx
import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import axiosInstance from '../api/axiosInstance';
import { useAuthStore } from '../store/authStore';
import {
  Briefcase,
  Users,
  DollarSign,
  TrendingUp,
  Star,
  Calendar,
  Plus,
  Search,
  Filter,
  Download,
  BarChart3,
  UserPlus
} from 'lucide-react';
import toast from 'react-hot-toast';
import BulkJobModal from '../components/BulkJobModal';
import WorkerAssignmentModal from '../components/WorkerAssignmentModal';

const ContractorDashboard = () => {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const [showBulkJobModal, setShowBulkJobModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedJob, setSelectedJob] = useState(null);

  // Fetch contractor data
  const { data: contractorData, isLoading } = useQuery(
    'contractor-dashboard',
    async () => {
      const response = await axiosInstance.get('/contractor/profile');
      return response.data;
    }
  );

  // Fetch analytics
  const { data: analytics } = useQuery(
    'contractor-analytics',
    async () => {
      const response = await axiosInstance.get('/contractor/analytics');
      return response.data;
    }
  );

  // Fetch workers
  const { data: workersData } = useQuery(
    'contractor-workers',
    async () => {
      const response = await axiosInstance.get('/contractor/workers');
      return response.data;
    }
  );

  // Bulk job mutation
  const bulkJobMutation = useMutation(
    async (jobs: any[]) => {
      const response = await axiosInstance.post('/contractor/bulk-jobs', { jobs });
      return response.data;
    },
    {
      onSuccess: () => {
        queryClient.invalidateQueries('contractor-dashboard');
        toast.success('Jobs posted successfully!');
        setShowBulkJobModal(false);
      },
      onError: (error: any) => {
        toast.error(error.response?.data?.message || 'Failed to post jobs');
      }
    }
  );

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="animate-pulse">
          <div className="h-32 bg-gray-200 rounded-lg mb-6"></div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="h-32 bg-gray-200 rounded-lg"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const { contractor, profile, stats, recentJobs } = contractorData || {};
  const { analytics: analyticsData } = analytics || {};
  const { workers } = workersData || {};

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="bg-gradient-to-r from-primary to-secondary rounded-lg shadow-lg p-6 mb-8 text-white">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold mb-2">Contractor Dashboard</h1>
            <p className="text-white/90">Welcome back, {contractor?.name}</p>
            <p className="text-white/80 text-sm mt-1">{profile?.companyName}</p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => setShowBulkJobModal(true)}
              className="bg-white text-primary px-4 py-2 rounded-lg font-semibold hover:bg-gray-100 transition flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Bulk Post Jobs
            </button>
            <button className="bg-white/20 text-white px-4 py-2 rounded-lg font-semibold hover:bg-white/30 transition">
              <Download className="w-4 h-4 inline mr-2" />
              Export Report
            </button>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-blue-100 p-3 rounded-lg">
              <Briefcase className="w-6 h-6 text-blue-600" />
            </div>
            <span className="text-2xl font-bold">{stats?.totalJobs || 0}</span>
          </div>
          <h3 className="text-gray-600">Total Projects</h3>
          <p className="text-sm text-gray-500 mt-1">
            {stats?.activeJobs || 0} active
          </p>
        </div>

        <div className="bg-white rounded-lg shadow-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-green-100 p-3 rounded-lg">
              <Users className="w-6 h-6 text-green-600" />
            </div>
            <span className="text-2xl font-bold">{workers?.length || 0}</span>
          </div>
          <h3 className="text-gray-600">Active Workers</h3>
          <p className="text-sm text-gray-500 mt-1">
            Working on your projects
          </p>
        </div>

        <div className="bg-white rounded-lg shadow-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-purple-100 p-3 rounded-lg">
              <DollarSign className="w-6 h-6 text-purple-600" />
            </div>
            <span className="text-2xl font-bold">₹{stats?.totalSpent?.toLocaleString() || 0}</span>
          </div>
          <h3 className="text-gray-600">Total Spent</h3>
          <p className="text-sm text-gray-500 mt-1">
            On worker payments
          </p>
        </div>

        <div className="bg-white rounded-lg shadow-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-yellow-100 p-3 rounded-lg">
              <Star className="w-6 h-6 text-yellow-600" />
            </div>
            <span className="text-2xl font-bold">{profile?.rating?.toFixed(1) || '0.0'}</span>
          </div>
          <h3 className="text-gray-600">Rating</h3>
          <p className="text-sm text-gray-500 mt-1">
            Based on project reviews
          </p>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h3 className="text-lg font-semibold mb-4">Quick Actions</h3>
          <div className="space-y-3">
            <button
              onClick={() => setShowBulkJobModal(true)}
              className="w-full text-left px-4 py-2 bg-gray-50 rounded-lg hover:bg-gray-100 transition flex items-center gap-3"
            >
              <Plus className="w-5 h-5 text-primary" />
              <span>Post Multiple Jobs</span>
            </button>
            <button
              onClick={() => setShowAssignModal(true)}
              className="w-full text-left px-4 py-2 bg-gray-50 rounded-lg hover:bg-gray-100 transition flex items-center gap-3"
            >
              <UserPlus className="w-5 h-5 text-primary" />
              <span>Assign Worker to Job</span>
            </button>
            <button className="w-full text-left px-4 py-2 bg-gray-50 rounded-lg hover:bg-gray-100 transition flex items-center gap-3">
              <BarChart3 className="w-5 h-5 text-primary" />
              <span>View Detailed Analytics</span>
            </button>
          </div>
        </div>

        {/* Top Skills */}
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h3 className="text-lg font-semibold mb-4">Top Skills Hired</h3>
          <div className="space-y-3">
            {analyticsData?.topSkills?.map((skill: any, index: number) => (
              <div key={index} className="flex justify-between items-center">
                <span className="text-gray-700">{skill.skill}</span>
                <div className="flex items-center gap-2">
                  <div className="w-32 bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-primary rounded-full h-2"
                      style={{ width: `${(skill.count / analyticsData.topSkills[0].count) * 100}%` }}
                    ></div>
                  </div>
                  <span className="text-sm text-gray-500">{skill.count} jobs</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Monthly Spending */}
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h3 className="text-lg font-semibold mb-4">Monthly Spending</h3>
          <div className="space-y-2">
            {Object.entries(analyticsData?.monthlySpending || {})
              .slice(0, 6)
              .map(([month, amount]: [string, any]) => (
                <div key={month} className="flex justify-between items-center text-sm">
                  <span className="text-gray-600">{month}</span>
                  <span className="font-semibold">₹{amount.toLocaleString()}</span>
                </div>
              ))}
          </div>
        </div>
      </div>

      {/* Recent Jobs */}
      <div className="bg-white rounded-lg shadow-lg p-6 mb-8">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-semibold">Recent Projects</h2>
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Search jobs..."
              className="px-3 py-1 border border-gray-300 rounded-lg text-sm"
            />
            <button className="p-1 px-3 border border-gray-300 rounded-lg text-sm hover:bg-gray-50">
              <Filter className="w-4 h-4 inline" />
              Filter
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-600">Job Title</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-600">Worker</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-600">Budget</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-600">Status</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-600">Date</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {recentJobs?.map((job: any) => (
                <tr key={job._id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <div>
                      <p className="font-medium">{job.title}</p>
                      <p className="text-sm text-gray-500">{job.skills?.join(', ')}</p>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    {job.workerId ? (
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center">
                          {job.workerId.name?.[0]}
                        </div>
                        <span>{job.workerId.name}</span>
                      </div>
                    ) : (
                      <button
                        onClick={() => {
                          setSelectedJob(job);
                          setShowAssignModal(true);
                        }}
                        className="text-primary text-sm hover:underline"
                      >
                        Assign Worker
                      </button>
                    )}
                  </td>
                  <td className="px-4 py-3">₹{job.budget.toLocaleString()}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-semibold
                      ${job.status === 'completed' ? 'bg-green-100 text-green-700' :
                        job.status === 'accepted' ? 'bg-blue-100 text-blue-700' :
                        job.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                        'bg-gray-100 text-gray-700'}`}>
                      {job.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm">
                    {new Date(job.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3">
                    <button className="text-primary hover:underline text-sm">
                      View Details
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Workers List */}
      <div className="bg-white rounded-lg shadow-lg p-6">
        <h2 className="text-xl font-semibold mb-6">Your Workers</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {workers?.map((worker: any) => (
            <div key={worker._id} className="border rounded-lg p-4 hover:shadow-md transition">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-gradient-to-r from-primary to-secondary rounded-full flex items-center justify-center text-white font-bold text-lg">
                    {worker.name?.[0]}
                  </div>
                  <div>
                    <h3 className="font-semibold">{worker.name}</h3>
                    <div className="flex items-center gap-1 text-sm">
                      <Star className="w-3 h-3 text-yellow-400 fill-current" />
                      <span>{worker.rating?.toFixed(1) || 'New'}</span>
                    </div>
                  </div>
                </div>
                <span className={`px-2 py-1 rounded-full text-xs font-semibold
                  ${worker.profile?.availability ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                  {worker.profile?.availability ? 'Available' : 'Busy'}
                </span>
              </div>
              <div className="space-y-2 text-sm">
                <p className="text-gray-600">
                  <span className="font-medium">Skills:</span> {worker.profile?.skills?.slice(0, 3).join(', ')}
                </p>
                <p className="text-gray-600">
                  <span className="font-medium">Total Jobs:</span> {worker.totalJobs || 0}
                </p>
                <p className="text-gray-600">
                  <span className="font-medium">Earnings:</span> ₹{worker.totalEarnings?.toLocaleString() || 0}
                </p>
              </div>
              <div className="mt-3 flex gap-2">
                <button className="flex-1 text-sm bg-primary text-white px-3 py-1 rounded hover:bg-secondary transition">
                  Assign Job
                </button>
                <button className="flex-1 text-sm border border-gray-300 px-3 py-1 rounded hover:bg-gray-50 transition">
                  Message
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Modals */}
      {showBulkJobModal && (
        <BulkJobModal
          onClose={() => setShowBulkJobModal(false)}
          onSubmit={(jobs) => bulkJobMutation.mutate(jobs)}
        />
      )}
      
      {showAssignModal && (
        <WorkerAssignmentModal
          job={selectedJob}
          workers={workers}
          onClose={() => {
            setShowAssignModal(false);
            setSelectedJob(null);
          }}
          onAssign={async (jobId, workerId) => {
            await axiosInstance.post('/contractor/assign-worker', { jobId, workerId });
            queryClient.invalidateQueries('contractor-dashboard');
            toast.success('Worker assigned successfully');
            setShowAssignModal(false);
          }}
        />
      )}
    </div>
  );
};

export default ContractorDashboard;