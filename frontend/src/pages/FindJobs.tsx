// frontend/src/pages/FindJobs.tsx
import React, { useState } from 'react';
import { useQuery } from 'react-query';
import axiosInstance from '../api/axiosInstance';
import { Filter, MapPin, Star, DollarSign, Briefcase, Calendar, Search } from 'lucide-react';
import toast from 'react-hot-toast';

const FindJobs = () => {
  const [filters, setFilters] = useState({
    skills: '',
    minBudget: 0,
    maxBudget: 10000,
    radius: 20,
    location: ''
  });

  const { data: jobs, isLoading, refetch } = useQuery(
    ['available-jobs', filters],
    async () => {
      const params = new URLSearchParams();
      if (filters.skills) params.append('skills', filters.skills);
      if (filters.minBudget) params.append('minBudget', filters.minBudget.toString());
      if (filters.maxBudget) params.append('maxBudget', filters.maxBudget.toString());
      if (filters.radius) params.append('radius', filters.radius.toString());
      
      // Default coordinates for demo
      params.append('latitude', '28.6139');
      params.append('longitude', '77.2090');

      const response = await axiosInstance.get(`/jobs/available?${params}`);
      return response.data.jobs;
    }
  );

  const handleApply = async (jobId: string) => {
    try {
      await axiosInstance.post(`/jobs/${jobId}/accept`);
      toast.success('Job accepted successfully!');
      refetch();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to accept job');
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex flex-col lg:flex-row gap-8">
        {/* Filters Sidebar */}
        <div className="lg:w-80 bg-white rounded-lg shadow-lg p-6 h-fit sticky top-20">
          <div className="flex items-center gap-2 mb-6">
            <Filter className="w-5 h-5" />
            <h2 className="text-xl font-semibold">Filters</h2>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">Skill Needed</label>
              <select
                value={filters.skills}
                onChange={(e) => setFilters({ ...filters, skills: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary"
              >
                <option value="">All Skills</option>
                <option value="Mason">Mason</option>
                <option value="Carpenter">Carpenter</option>
                <option value="Plumber">Plumber</option>
                <option value="Electrician">Electrician</option>
                <option value="Painter">Painter</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Max Budget (₹)</label>
              <input
                type="number"
                value={filters.maxBudget}
                onChange={(e) => setFilters({ ...filters, maxBudget: parseInt(e.target.value) })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Radius (km)</label>
              <input
                type="range"
                min="1"
                max="100"
                value={filters.radius}
                onChange={(e) => setFilters({ ...filters, radius: parseInt(e.target.value) })}
                className="w-full"
              />
              <div className="text-sm text-gray-600 mt-1">{filters.radius} km</div>
            </div>

            <button
              onClick={() => refetch()}
              className="w-full bg-primary text-white py-2 rounded-lg font-semibold hover:bg-secondary transition"
            >
              Apply Filters
            </button>
          </div>
        </div>

        {/* Jobs Grid */}
        <div className="flex-1">
          <div className="mb-6">
            <h1 className="text-2xl font-bold">Available Jobs Near You</h1>
            <p className="text-gray-600">{jobs?.length || 0} jobs found matching your criteria</p>
          </div>

          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="bg-white rounded-lg shadow p-6 animate-pulse">
                  <div className="h-6 bg-gray-200 rounded w-1/4 mb-4"></div>
                  <div className="h-4 bg-gray-200 rounded w-full mb-2"></div>
                  <div className="h-4 bg-gray-200 rounded w-2/3"></div>
                </div>
              ))}
            </div>
          ) : jobs?.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-lg shadow">
              <Briefcase className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500 text-lg">No jobs found in your area</p>
              <button onClick={() => setFilters({...filters, skills: ''})} className="mt-4 text-primary hover:underline">Clear all filters</button>
            </div>
          ) : (
            <div className="space-y-4">
              {jobs?.map((job: any) => (
                <div key={job._id} className="bg-white rounded-lg shadow-lg overflow-hidden hover:shadow-xl transition p-6">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="text-xl font-bold">{job.title}</h3>
                        <span className="bg-green-100 text-green-700 text-xs px-2 py-1 rounded-full">
                          Featured
                        </span>
                      </div>
                      <p className="text-gray-600 mb-4">{job.description}</p>
                      <div className="grid md:grid-cols-3 gap-4 text-sm text-gray-500">
                        <div className="flex items-center gap-1">
                          <MapPin className="w-4 h-4" />
                          <span>{job.location.address}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <DollarSign className="w-4 h-4" />
                          <span className="font-semibold text-gray-900">₹{job.budget}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Calendar className="w-4 h-4" />
                          <span>{new Date(job.scheduledDate).toLocaleDateString()}</span>
                        </div>
                      </div>
                      <div className="mt-4 flex flex-wrap gap-2">
                        {job.skills.map((skill: string) => (
                          <span key={skill} className="bg-primary/10 text-primary text-xs px-2 py-1 rounded">
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="mb-4">
                        <p className="text-xs text-gray-500">Posted by</p>
                        <p className="font-semibold">{job.customerId.name}</p>
                        <div className="flex items-center justify-end text-yellow-400">
                          <Star className="w-3 h-3 fill-current" />
                          <span className="text-xs ml-1 text-gray-600">{job.customerId.rating.toFixed(1)}</span>
                        </div>
                      </div>
                      <button
                        onClick={() => handleApply(job._id)}
                        className="bg-primary text-white px-6 py-2 rounded-lg hover:bg-secondary transition font-semibold"
                      >
                        Accept Job
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default FindJobs;
