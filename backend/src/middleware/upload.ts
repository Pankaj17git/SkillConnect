// backend/src/middleware/upload.ts
import multer from 'multer';
import { CloudinaryStorage } from 'multer-storage-cloudinary';
import cloudinary from 'cloudinary';
import path from 'path';

// Configure Cloudinary
cloudinary.v2.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

// Configure storage for different file types
const storage = new CloudinaryStorage({
  cloudinary: cloudinary.v2,
  params: async (req: any, file: any) => {
    const allowedFormats = ['jpg', 'jpeg', 'png', 'webp', 'mp4'];
    const fileExtension = path.extname(file.originalname).toLowerCase().slice(1);
    
    let folder = 'skillconnect';
    let resourceType = 'auto';
    
    // Determine folder based on file purpose
    if (req.baseUrl.includes('portfolio')) {
      folder = 'skillconnect/portfolio';
    } else if (req.baseUrl.includes('profile')) {
      folder = 'skillconnect/profiles';
    } else if (req.baseUrl.includes('job')) {
      folder = 'skillconnect/jobs';
    }
    
    // Check if file is video
    if (file.mimetype.startsWith('video/')) {
      resourceType = 'video';
    }
    
    return {
      folder: folder,
      allowed_formats: allowedFormats,
      resource_type: resourceType,
      public_id: `${Date.now()}_${Math.round(Math.random() * 1e9)}`
    };
  }
});

// File filter function
const fileFilter = (req: any, file: any, cb: any) => {
  const allowedTypes = [
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp',
    'video/mp4',
    'video/mpeg',
    'application/pdf'
  ];
  
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only JPEG, PNG, WEBP, MP4, and PDF are allowed.'), false);
  }
};

// Configure multer for different use cases
export const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: fileFilter
});

// Local storage fallback (if Cloudinary is not configured)
const localStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    let uploadPath = 'uploads/';
    if (req.baseUrl.includes('portfolio')) {
      uploadPath += 'portfolio';
    } else if (req.baseUrl.includes('profile')) {
      uploadPath += 'profiles';
    } else {
      uploadPath += 'general';
    }
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

// Export both configurations
export const uploadLocal = multer({ 
  storage: localStorage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: fileFilter
});

// Single file upload
export const uploadSingle = (fieldName: string) => upload.single(fieldName);

// Multiple files upload
export const uploadMultiple = (fieldName: string, maxCount: number) => upload.array(fieldName, maxCount);

// Different field types upload
export const uploadFields = (fields: Array<{ name: string; maxCount: number }>) => upload.fields(fields);