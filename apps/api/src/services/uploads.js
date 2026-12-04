import { v2 as cloudinary } from 'cloudinary';
import { httpError } from '../middleware/errors.js';

export async function uploadEvidence(file) {
  if (!file) return '';
  if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
    throw httpError(503, 'Image uploads are not configured yet. Add the Cloudinary credentials in apps/api/.env or submit without an image.');
  }
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream({ folder: 'smart-campus/evidence', resource_type: 'image' }, (error, result) => {
      if (error) return reject(httpError(502, 'The evidence image could not be uploaded. Please try again.'));
      return resolve(result.secure_url);
    });
    stream.end(file.buffer);
  });
}
