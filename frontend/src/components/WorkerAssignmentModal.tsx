// frontend/src/components/WorkerAssignmentModal.tsx
import React, { useState } from 'react';
import { X, Search, Star } from 'lucide-react';

interface WorkerAssignmentModalProps {
  job: any;
  workers: any[];
  onClose: () => void;
  onAssign: (jobId: string, workerId: string) => void;
}

const WorkerAssignmentModal: React.FC<WorkerAssignmentModalProps> = ({
  job,
  workers,
  onClose,
  onAssign
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedWorker, setSelectedWorker] = useState<string | null>(null);

  const filteredWorkers = workers?.filter(worker =>
    worker.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    worker.profile?.skills.some((skill: string) => 
      skill.toLowerCase().includes(searchTerm.toLowerCase())
    )
  );

  const handleAssign = () => {
    if (!selectedWorker) {
      alert('Please select a worker');
      return;
    }
    onAssign(job._id, selectedWorker);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full">
        <div className="border-b px-6 py-4 flex justify-between items-center">
          <h2 className="text-xl font-bold">Assign Worker to Job</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6">
          <div className="mb-4 p-4 bg-gray-50 rounded-lg">
            <h3 className="font-semibold mb-2">Job Details</h3>
            <p><strong>Title:</strong> {job?.title}</p>
            <p><strong>Budget:</strong> ₹{job?.budget}</p>
            <p><strong>Skills Required:</strong> {job?.skills?.join(', ')}</p>
          </div>

          <div className="mb-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Search workers by name or skill..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary"
              />
            </div>
          </div>

          <div className="space-y-3 max-h-96 overflow-y-auto">
            {filteredWorkers?.map((worker) => (
              <div
                key={worker._id}
                onClick={() => setSelectedWorker(worker._id)}
                className={`border rounded-lg p-4 cursor-pointer transition ${
                  selectedWorker === worker._id
                    ? 'border-primary bg-primary/5'
                    : 'hover:border-gray-400'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-gradient-to-r from-primary to-secondary rounded-full flex items-center justify-center text-white font-bold">
                      {worker.name[0]}
                    </div>
                    <div>
                      <h3 className="font-semibold">{worker.name}</h3>
                      <div className="flex items-center gap-2 text-sm">
                        <Star className="w-3 h-3 text-yellow-400 fill-current" />
                        <span>{worker.rating?.toFixed(1) || 'New'}</span>
                        <span className="text-gray-400">•</span>
                        <span>{worker.profile?.skills?.slice(0, 3).join(', ')}</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-primary">₹{worker.profile?.pricePerDay}/day</p>
                    <p className="text-sm text-gray-500">{worker.totalJobs || 0} jobs completed</p>
                  </div>
                </div>
              </div>
            ))}

            {filteredWorkers?.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                No workers found matching your criteria
              </div>
            )}
          </div>

          <div className="flex gap-4 mt-6">
            <button
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition"
            >
              Cancel
            </button>
            <button
              onClick={handleAssign}
              disabled={!selectedWorker}
              className="flex-1 bg-primary text-white px-4 py-2 rounded-lg font-semibold hover:bg-secondary transition disabled:opacity-50"
            >
              Assign Worker
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WorkerAssignmentModal;