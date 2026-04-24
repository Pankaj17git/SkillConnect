// frontend/src/pages/FindWorkers.tsx
import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from 'react-query';
import axiosInstance from '../api/axiosInstance';
import WorkerCard from '../components/WorkerCard';
import { Filter, MapPin, Star, DollarSign, Search } from 'lucide-react';

const FindWorkers = () => {
  const [searchParams] = useSearchParams();
  const [filters, setFilters] = useState({
    skill: searchParams.get('skill') || '',
    location: '',
    radius: 10,
    minRating: 0,
    maxPrice: 1000
  });

  const { data: workers, isLoading, refetch } = useQuery(
    ['workers', filters],
    async () => {
      const params = new URLSearchParams();
      if (filters.skill) params.append('skill', filters.skill);
      if (filters.location) {
        // Get coordinates from location (simplified - use geocoding in production)
        params.append('latitude', '28.6139');
        params.append('longitude', '77.2090');
      }
      params.append('radius', filters.radius.toString());
      params.append('minRating', filters.minRating.toString());
      
      const response = await axiosInstance.get(`/jobs/nearby-workers?${params}`);
      return response.data.workers;
    },
    { enabled: true }
  );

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
              <label className="block text-sm font-medium mb-2">Skill</label>
              <select
                value={filters.skill}
                onChange={(e) => setFilters({ ...filters, skill: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary"
              >
                <option value="">All Skills</option>
                <option value="Mason">Mason</option>
                <option value="Carpenter">Carpenter</option>
                <option value="Plumber">Plumber</option>
                <option value="Electrician">Electrician</option>
                <option value="Painter">Painter</option>
                <option value="Welder">Welder</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Location</label>
              <input
                type="text"
                placeholder="Enter location"
                value={filters.location}
                onChange={(e) => setFilters({ ...filters, location: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Radius (km)</label>
              <input
                type="range"
                min="1"
                max="50"
                value={filters.radius}
                onChange={(e) => setFilters({ ...filters, radius: parseInt(e.target.value) })}
                className="w-full"
              />
              <div className="text-sm text-gray-600 mt-1">{filters.radius} km</div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Min Rating</label>
              <div className="flex gap-2">
                {[0, 1, 2, 3, 4].map((rating) => (
                  <button
                    key={rating}
                    onClick={() => setFilters({ ...filters, minRating: rating })}
                    className={`flex-1 py-2 rounded-lg transition ${
                      filters.minRating === rating
                        ? 'bg-primary text-white'
                        : 'bg-gray-100 hover:bg-gray-200'
                    }`}
                  >
                    {rating}+
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={() => refetch()}
              className="w-full bg-primary text-white py-2 rounded-lg font-semibold hover:bg-secondary transition"
            >
              Apply Filters
            </button>
          </div>
        </div>

        {/* Workers Grid */}
        <div className="flex-1">
          <div className="mb-6">
            <h1 className="text-2xl font-bold">Skilled Workers Near You</h1>
            <p className="text-gray-600">{workers?.length || 0} workers available</p>
          </div>

          {isLoading ? (
            <div className="grid md:grid-cols-2 gap-6">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="bg-white rounded-lg shadow-lg p-6 animate-pulse">
                  <div className="h-32 bg-gray-200 rounded mb-4"></div>
                  <div className="h-4 bg-gray-200 rounded mb-2"></div>
                  <div className="h-4 bg-gray-200 rounded w-2/3"></div>
                </div>
              ))}
            </div>
          ) : workers?.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-500 text-lg">No workers found in your area</p>
              <button className="mt-4 text-primary hover:underline">Adjust your filters</button>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-6">
              {workers?.map((worker: any) => (
                <WorkerCard key={worker._id} worker={worker} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default FindWorkers;