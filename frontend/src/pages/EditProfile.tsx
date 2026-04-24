// frontend/src/pages/EditProfile.tsx
import React, { useState, useEffect } from 'react';
import { useAuthStore } from '../store/authStore';
import axiosInstance from '../api/axiosInstance';
import { Camera, Save, Plus, X, Image as ImageIcon, Briefcase, User as UserIcon } from 'lucide-react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';

const EditProfile = () => {
  const { user, updateProfile } = useAuthStore();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  
  const [formData, setFormData] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    bio: '',
    skills: [] as string[],
    experience: 0,
    pricePerDay: 0,
    pricePerHour: 0,
    languages: [] as string[],
    profileImage: user?.profileImage || ''
  });

  const [newSkill, setNewSkill] = useState('');
  const [portfolioData, setPortfolioData] = useState({
    title: '',
    description: ''
  });
  const [portfolioFiles, setPortfolioFiles] = useState<FileList | null>(null);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await axiosInstance.get('/users/profile');
        if (response.data.success) {
          const { user: userData, profile } = response.data;
          setFormData({
            name: userData.name,
            phone: userData.phone,
            profileImage: userData.profileImage || '',
            bio: profile?.bio || '',
            skills: profile?.skills || [],
            experience: profile?.experience || 0,
            pricePerDay: profile?.pricePerDay || 0,
            pricePerHour: profile?.pricePerHour || 0,
            languages: profile?.languages || []
          });
        }
      } catch (error) {
        console.error('Error fetching profile:', error);
      }
    };
    fetchProfile();
  }, []);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const uploadFormData = new FormData();
    uploadFormData.append('image', file);

    setUploading(true);
    try {
      const response = await axiosInstance.post('/users/profile/image', uploadFormData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      if (response.data.success) {
        setFormData(prev => ({ ...prev, profileImage: response.data.url }));
        toast.success('Image uploaded successfully');
      }
    } catch (error) {
      toast.error('Failed to upload image');
    } finally {
      setUploading(false);
    }
  };

  const handlePortfolioUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!portfolioFiles || portfolioFiles.length === 0) {
      toast.error('Please select images');
      return;
    }

    const uploadFormData = new FormData();
    for (let i = 0; i < portfolioFiles.length; i++) {
      uploadFormData.append('images', portfolioFiles[i]);
    }
    uploadFormData.append('title', portfolioData.title);
    uploadFormData.append('description', portfolioData.description);

    setUploading(true);
    try {
      const response = await axiosInstance.post('/users/worker/portfolio', uploadFormData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      if (response.data.success) {
        toast.success('Portfolio updated');
        setPortfolioData({ title: '', description: '' });
        setPortfolioFiles(null);
        // Reset file input
        const fileInput = document.getElementById('portfolio-files') as HTMLInputElement;
        if (fileInput) fileInput.value = '';
      }
    } catch (error) {
      toast.error('Failed to upload portfolio');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      // Update basic user info
      await axiosInstance.put('/users/profile', {
        name: formData.name,
        phone: formData.phone,
        profileImage: formData.profileImage
      });

      // Update worker profile if applicable
      if (user?.role === 'worker') {
        await axiosInstance.put('/users/worker/profile', {
          skills: formData.skills,
          experience: formData.experience,
          pricePerDay: formData.pricePerDay,
          pricePerHour: formData.pricePerHour,
          bio: formData.bio,
          languages: formData.languages
        });
      }

      toast.success('Profile updated successfully');
      navigate('/dashboard');
    } catch (error) {
      toast.error('Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  const addSkill = () => {
    if (newSkill.trim() && !formData.skills.includes(newSkill.trim())) {
      setFormData(prev => ({ ...prev, skills: [...prev.skills, newSkill.trim()] }));
      setNewSkill('');
    }
  };

  const removeSkill = (skillToRemove: string) => {
    setFormData(prev => ({ ...prev, skills: prev.skills.filter(s => s !== skillToRemove) }));
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
        <div className="bg-gradient-to-r from-primary to-secondary p-8 text-white text-center">
          <div className="relative inline-block">
            <div className="w-32 h-32 bg-white/20 rounded-full flex items-center justify-center text-4xl font-bold border-4 border-white mb-4 overflow-hidden shadow-lg">
              {formData.profileImage ? (
                <img src={formData.profileImage} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                formData.name[0]
              )}
            </div>
            <label className="absolute bottom-4 right-0 bg-white text-primary p-2 rounded-full cursor-pointer shadow-md hover:scale-110 transition-transform">
              <Camera className="w-5 h-5" />
              <input type="file" className="hidden" accept="image/*" onChange={handleImageUpload} />
            </label>
          </div>
          <h1 className="text-3xl font-bold">{formData.name || 'Your Profile'}</h1>
          <p className="opacity-80">{user?.role === 'worker' ? 'Professional Worker' : 'Client Profile'}</p>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-8">
          <div className="grid md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-primary font-semibold border-b pb-2">
                <UserIcon className="w-5 h-5" />
                <h2>Personal Information</h2>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={e => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary outline-none transition"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={e => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary outline-none transition"
                  required
                />
              </div>
            </div>

            {user?.role === 'worker' && (
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-primary font-semibold border-b pb-2">
                  <Briefcase className="w-5 h-5" />
                  <h2>Professional Details</h2>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Price/Day (₹)</label>
                    <input
                      type="number"
                      value={formData.pricePerDay}
                      onChange={e => setFormData(prev => ({ ...prev, pricePerDay: parseInt(e.target.value) }))}
                      className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary outline-none transition"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Experience (Yrs)</label>
                    <input
                      type="number"
                      value={formData.experience}
                      onChange={e => setFormData(prev => ({ ...prev, experience: parseInt(e.target.value) }))}
                      className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary outline-none transition"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Bio</label>
                  <textarea
                    value={formData.bio}
                    onChange={e => setFormData(prev => ({ ...prev, bio: e.target.value }))}
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary outline-none transition h-20 resize-none"
                    placeholder="Tell us about yourself..."
                  />
                </div>
              </div>
            )}
          </div>

          {user?.role === 'worker' && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-primary font-semibold border-b pb-2">
                <Plus className="w-5 h-5" />
                <h2>Skills</h2>
              </div>
              <div className="flex flex-wrap gap-2 mb-4">
                {formData.skills.map(skill => (
                  <span key={skill} className="bg-primary/10 text-primary px-3 py-1 rounded-full text-sm flex items-center gap-2 group">
                    {skill}
                    <X className="w-3 h-3 cursor-pointer group-hover:scale-125 transition" onClick={() => removeSkill(skill)} />
                  </span>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newSkill}
                  onChange={e => setNewSkill(e.target.value)}
                  onKeyPress={e => e.key === 'Enter' && (e.preventDefault(), addSkill())}
                  placeholder="Add a skill (e.g. Plumbing)"
                  className="flex-1 px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary outline-none transition"
                />
                <button
                  type="button"
                  onClick={addSkill}
                  className="bg-primary text-white px-4 py-2 rounded-lg hover:bg-secondary transition"
                >
                  Add
                </button>
              </div>
            </div>
          )}

          {user?.role === 'worker' && (
            <div className="space-y-4 p-6 bg-gray-50 rounded-xl border-2 border-dashed border-gray-200">
              <div className="flex items-center gap-2 text-primary font-semibold border-b pb-2">
                <ImageIcon className="w-5 h-5" />
                <h2>Portfolio Upload</h2>
              </div>
              <p className="text-sm text-gray-500">Add photos of your previous work (Max 5 at once)</p>
              <div className="grid gap-4">
                <input
                  type="text"
                  placeholder="Work Title"
                  value={portfolioData.title}
                  onChange={e => setPortfolioData(prev => ({ ...prev, title: e.target.value }))}
                  className="w-full px-4 py-2 border rounded-lg bg-white"
                />
                <input
                  id="portfolio-files"
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={e => setPortfolioFiles(e.target.files)}
                  className="w-full"
                />
                <button
                  type="button"
                  onClick={handlePortfolioUpload}
                  disabled={uploading}
                  className="bg-secondary text-white py-2 rounded-lg hover:opacity-90 transition disabled:opacity-50"
                >
                  {uploading ? 'Uploading...' : 'Upload Work Image'}
                </button>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-4 pt-6 border-t font-semibold">
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="px-6 py-2 text-gray-500 hover:text-gray-700 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="bg-primary text-white px-8 py-2 rounded-lg hover:bg-secondary shadow-lg hover:shadow-primary/20 transition disabled:opacity-50 flex items-center gap-2"
            >
              <Save className="w-5 h-5" />
              {loading ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditProfile;
