// frontend/src/components/BulkJobModal.tsx
import React, { useState } from 'react';
import { X, Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';

interface JobForm {
  title: string;
  description: string;
  skills: string[];
  budget: number;
  duration: string;
  scheduledDate: string;
  location: {
    address: string;
    coordinates: [number, number];
  };
}

interface BulkJobModalProps {
  onClose: () => void;
  onSubmit: (jobs: JobForm[]) => void;
}

const BulkJobModal: React.FC<BulkJobModalProps> = ({ onClose, onSubmit }) => {
  const [jobs, setJobs] = useState<JobForm[]>([
    {
      title: '',
      description: '',
      skills: [],
      budget: 0,
      duration: '',
      scheduledDate: '',
      location: { address: '', coordinates: [77.2090, 28.6139] }
    }
  ]);

  const availableSkills = [
    'Mason', 'Carpenter', 'Plumber', 'Electrician', 'Painter', 
    'Welder', 'Labor', 'Roofing', 'Tiling', 'Flooring'
  ];

  const addJob = () => {
    setJobs([...jobs, {
      title: '',
      description: '',
      skills: [],
      budget: 0,
      duration: '',
      scheduledDate: '',
      location: { address: '', coordinates: [77.2090, 28.6139] }
    }]);
  };

  const removeJob = (index: number) => {
    if (jobs.length === 1) {
      toast.error('At least one job is required');
      return;
    }
    setJobs(jobs.filter((_, i) => i !== index));
  };

  const updateJob = (index: number, field: keyof JobForm, value: any) => {
    const updatedJobs = [...jobs];
    updatedJobs[index] = { ...updatedJobs[index], [field]: value };
    setJobs(updatedJobs);
  };

  const toggleSkill = (index: number, skill: string) => {
    const updatedJobs = [...jobs];
    const skills = updatedJobs[index].skills;
    if (skills.includes(skill)) {
      updatedJobs[index].skills = skills.filter(s => s !== skill);
    } else {
      updatedJobs[index].skills = [...skills, skill];
    }
    setJobs(updatedJobs);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate all jobs
    for (const job of jobs) {
      if (!job.title || !job.description || job.skills.length === 0 || !job.budget || !job.scheduledDate) {
        toast.error('Please fill all required fields for all jobs');
        return;
      }
    }
    
    onSubmit(jobs);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b px-6 py-4 flex justify-between items-center">
          <h2 className="text-xl font-bold">Bulk Post Jobs</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
          {jobs.map((job, index) => (
            <div key={index} className="mb-8 p-4 border rounded-lg relative">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold">Job #{index + 1}</h3>
                {jobs.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeJob(index)}
                    className="text-red-500 hover:text-red-700"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Job Title *</label>
                  <input
                    type="text"
                    value={job.title}
                    onChange={(e) => updateJob(index, 'title', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">Budget (₹) *</label>
                  <input
                    type="number"
                    value={job.budget}
                    onChange={(e) => updateJob(index, 'budget', parseFloat(e.target.value))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary"
                    required
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium mb-1">Description *</label>
                  <textarea
                    value={job.description}
                    onChange={(e) => updateJob(index, 'description', e.target.value)}
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">Duration *</label>
                  <select
                    value={job.duration}
                    onChange={(e) => updateJob(index, 'duration', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary"
                    required
                  >
                    <option value="">Select duration</option>
                    <option value="1 day">1 day</option>
                    <option value="2-3 days">2-3 days</option>
                    <option value="1 week">1 week</option>
                    <option value="2 weeks">2 weeks</option>
                    <option value="1 month">1 month</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">Schedule Date *</label>
                  <input
                    type="date"
                    value={job.scheduledDate}
                    onChange={(e) => updateJob(index, 'scheduledDate', e.target.value)}
                    min={new Date().toISOString().split('T')[0]}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary"
                    required
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium mb-1">Skills Required *</label>
                  <div className="flex flex-wrap gap-2">
                    {availableSkills.map((skill) => (
                      <button
                        key={skill}
                        type="button"
                        onClick={() => toggleSkill(index, skill)}
                        className={`px-3 py-1 rounded-full text-sm transition ${
                          job.skills.includes(skill)
                            ? 'bg-primary text-white'
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                        }`}
                      >
                        {skill}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ))}

          <div className="flex gap-4">
            <button
              type="button"
              onClick={addJob}
              className="flex items-center gap-2 px-4 py-2 border border-primary text-primary rounded-lg hover:bg-primary hover:text-white transition"
            >
              <Plus className="w-4 h-4" />
              Add Another Job
            </button>
            <button
              type="submit"
              className="flex-1 bg-primary text-white px-6 py-2 rounded-lg font-semibold hover:bg-secondary transition"
            >
              Post All Jobs ({jobs.length})
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default BulkJobModal;