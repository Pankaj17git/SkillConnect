// frontend/src/components/WorkerCard.tsx
import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Star, DollarSign, Wrench } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import toast from 'react-hot-toast';

interface WorkerCardProps {
  worker: any;
}

const WorkerCard: React.FC<WorkerCardProps> = ({ worker }) => {
  const { isAuthenticated } = useAuthStore();

  const handleHire = () => {
    if (!isAuthenticated) {
      toast.error('Please login to hire workers');
      return;
    }
    // Navigate to hire flow
  };

  return (
    <div className="bg-white rounded-lg shadow-lg overflow-hidden hover:shadow-xl transition">
      <div className="p-6">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <h3 className="text-xl font-semibold">{worker.name}</h3>
              {worker.profile?.isAadhaarVerified && (
                <span className="bg-green-100 text-green-700 text-xs px-2 py-1 rounded-full">
                  Verified
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 text-gray-600 mb-2">
              <Wrench className="w-4 h-4" />
              <span>{worker.profile?.skills?.join(', ')}</span>
            </div>
            <div className="flex items-center gap-2 text-gray-600 mb-2">
              <Star className="w-4 h-4 text-yellow-400 fill-current" />
              <span>{worker.rating?.toFixed(1) || 'New'}</span>
              <span className="text-sm">({worker.totalReviews || 0} reviews)</span>
            </div>
            <div className="flex items-center gap-2 text-gray-600 mb-2">
              <MapPin className="w-4 h-4" />
              <span>{worker.distance ? `${(worker.distance / 1000).toFixed(1)} km away` : 'Location available'}</span>
            </div>
            <div className="flex items-center gap-2 text-gray-600 mb-4">
              <DollarSign className="w-4 h-4" />
              <span>₹{worker.profile?.pricePerDay}/day or ₹{worker.profile?.pricePerHour}/hour</span>
            </div>
            <div className="flex gap-3">
              <Link
                to={`/worker/${worker._id}`}
                className="flex-1 text-center bg-gray-100 text-gray-700 py-2 rounded-lg hover:bg-gray-200 transition"
              >
                View Profile
              </Link>
              <button
                onClick={handleHire}
                className="flex-1 bg-primary text-white py-2 rounded-lg hover:bg-secondary transition"
              >
                Hire Now
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WorkerCard;