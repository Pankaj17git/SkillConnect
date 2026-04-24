// frontend/src/pages/WorkerProfile.tsx
import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from 'react-query';
import axiosInstance from '../api/axiosInstance';
import { useAuthStore } from '../store/authStore';
import { Star, MapPin, DollarSign, Wrench, Calendar, Award, MessageCircle, Phone, Mail, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';

const WorkerProfile = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuthStore();
  const [selectedDate, setSelectedDate] = useState('');

  const { data: workerData, isLoading, refetch } = useQuery(
    ['worker', id],
    async () => {
      const response = await axiosInstance.get(`/users/worker/${id}`);
      return response.data;
    }
  );

  const handleHire = async () => {
    if (!isAuthenticated) {
      toast.error('Please login to hire');
      navigate('/login');
      return;
    }

    if (user?.role !== 'customer') {
      toast.error('Only customers can hire workers');
      return;
    }

    if (!selectedDate) {
      toast.error('Please select a date');
      return;
    }

    try {
      const response = await axiosInstance.post('/jobs', {
        title: `Hiring ${workerData?.worker.name} for work`,
        description: 'Job from worker profile',
        location: workerData?.worker.location,
        skills: workerData?.profile.skills,
        budget: workerData?.profile.pricePerDay,
        duration: '1 day',
        scheduledDate: selectedDate,
        workerId: id
      });


      toast.success('Job posted successfully!');
      navigate('/dashboard');
    } catch (error) {
      toast.error('Failed to create job');
    }
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="animate-pulse">
          <div className="h-64 bg-gray-200 rounded-lg mb-6"></div>
          <div className="h-8 bg-gray-200 rounded w-1/3 mb-4"></div>
          <div className="h-4 bg-gray-200 rounded w-1/2"></div>
        </div>
      </div>
    );
  }

  if (!workerData) {
    return (
      <div className="container mx-auto px-4 py-8 text-center">
        <h2 className="text-2xl font-bold text-gray-600">Worker not found</h2>
      </div>
    );
  }

  const { worker, profile, reviews, stats } = workerData;

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="grid lg:grid-cols-3 gap-8">
        {/* Main Profile Section */}
        <div className="lg:col-span-2">
          {/* Profile Header */}
          <div className="bg-white rounded-lg shadow-lg overflow-hidden mb-6">
            <div className="bg-gradient-to-r from-primary to-secondary h-32"></div>
            <div className="px-6 pb-6">
              <div className="flex justify-between items-start -mt-12 mb-4">
                <div className="flex items-end space-x-4">
                  <div className="w-24 h-24 bg-white rounded-full p-1">
                    <div className="w-full h-full bg-gray-200 rounded-full flex items-center justify-center text-3xl">
                      {worker.name[0]}
                    </div>
                  </div>
                  <div>
                    <h1 className="text-2xl font-bold">{worker.name}</h1>
                    <div className="flex items-center space-x-2 mt-1">
                      <Star className="w-4 h-4 text-yellow-400 fill-current" />
                      <span className="font-semibold">{worker.rating.toFixed(1)}</span>
                      <span className="text-gray-500">({worker.totalReviews} reviews)</span>
                      {worker.isVerified && (
                        <span className="flex items-center text-green-600 text-sm">
                          <CheckCircle className="w-4 h-4 mr-1" />
                          Verified
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="hidden md:block">
                  <button
                    onClick={handleHire}
                    className="bg-primary text-white px-6 py-2 rounded-lg hover:bg-secondary transition"
                  >
                    Hire Now
                  </button>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4 mt-4">
                <div className="flex items-center text-gray-600">
                  <MapPin className="w-5 h-5 mr-2" />
                  <span>{worker.location?.address || 'Location not specified'}</span>
                </div>
                <div className="flex items-center text-gray-600">
                  <Phone className="w-5 h-5 mr-2" />
                  <span>{worker.phone}</span>
                </div>
                <div className="flex items-center text-gray-600">
                  <Mail className="w-5 h-5 mr-2" />
                  <span>{worker.email}</span>
                </div>
                <div className="flex items-center text-gray-600">
                  <Calendar className="w-5 h-5 mr-2" />
                  <span>{profile.experience} years experience</span>
                </div>
              </div>
            </div>
          </div>

          {/* About Section */}
          <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
            <h2 className="text-xl font-semibold mb-4">About</h2>
            <p className="text-gray-700">{profile.bio || 'No bio provided'}</p>
          </div>

          {/* Skills */}
          <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
            <h2 className="text-xl font-semibold mb-4">Skills</h2>
            <div className="flex flex-wrap gap-2">
              {profile.skills.map((skill: string, index: number) => (
                <span
                  key={index}
                  className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-sm"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>

          {/* Portfolio */}
          {profile.portfolio && profile.portfolio.length > 0 && (
            <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
              <h2 className="text-xl font-semibold mb-4">Portfolio</h2>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {profile.portfolio.map((item: any, index: number) => (
                  <div key={index} className="relative group">
                    <img
                      src={item.url}
                      alt={item.title}
                      className="w-full h-48 object-cover rounded-lg"
                    />
                    <div className="absolute inset-0 bg-black bg-opacity-50 opacity-0 group-hover:opacity-100 transition rounded-lg flex items-center justify-center">
                      <p className="text-white text-center px-2">{item.title}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Reviews */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-xl font-semibold mb-4">Reviews</h2>
            {reviews.length === 0 ? (
              <p className="text-gray-500">No reviews yet</p>
            ) : (
              <div className="space-y-4">
                {reviews.map((review: any) => (
                  <div key={review._id} className="border-b pb-4">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center space-x-2">
                        <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center">
                          {review.reviewerId.name[0]}
                        </div>
                        <div>
                          <p className="font-semibold">{review.reviewerId.name}</p>
                          <div className="flex items-center">
                            {[...Array(5)].map((_, i) => (
                              <Star
                                key={i}
                                className={`w-4 h-4 ${
                                  i < review.rating
                                    ? 'text-yellow-400 fill-current'
                                    : 'text-gray-300'
                                }`}
                              />
                            ))}
                          </div>
                        </div>
                      </div>
                      <span className="text-sm text-gray-500">
                        {new Date(review.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-gray-700">{review.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="lg:col-span-1">
          {/* Pricing Card */}
          <div className="bg-white rounded-lg shadow-lg p-6 mb-6 sticky top-20">
            <h3 className="text-lg font-semibold mb-4">Pricing</h3>
            <div className="space-y-3 mb-6">
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Per Day</span>
                <span className="text-2xl font-bold text-primary">₹{profile.pricePerDay}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Per Hour</span>
                <span className="text-xl font-semibold">₹{profile.pricePerHour}</span>
              </div>
            </div>

            <div className="mb-6">
              <label className="block text-sm font-medium mb-2">Select Date</label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                min={new Date().toISOString().split('T')[0]}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary"
              />
            </div>

            <button
              onClick={handleHire}
              className="w-full bg-primary text-white py-3 rounded-lg font-semibold hover:bg-secondary transition mb-3"
            >
              Hire Now
            </button>

            <button className="w-full border border-primary text-primary py-3 rounded-lg font-semibold hover:bg-primary hover:text-white transition">
              <MessageCircle className="w-4 h-4 inline mr-2" />
              Send Message
            </button>
          </div>

          {/* Stats Card */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h3 className="text-lg font-semibold mb-4">Statistics</h3>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-600">Total Jobs</span>
                <span className="font-semibold">{stats.totalJobs}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Total Earnings</span>
                <span className="font-semibold">₹{stats.earnings}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Rating</span>
                <span className="font-semibold">{stats.rating.toFixed(1)} ★</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Availability</span>
                <span className={`font-semibold ${profile.availability ? 'text-green-600' : 'text-red-600'}`}>
                  {profile.availability ? 'Available' : 'Not Available'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WorkerProfile;