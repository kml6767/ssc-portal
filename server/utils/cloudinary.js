const cloudinary = require('cloudinary').v2;

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key:    process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

/**
 * Upload a buffer to Cloudinary
 * @param {Buffer} buffer - File buffer
 * @param {string} folder - Cloudinary folder name (e.g. 'starparth/uploads')
 * @param {object} options - Extra cloudinary upload options (resource_type, public_id, etc.)
 * @returns {Promise<string>} - Secure URL of uploaded file
 */
const uploadBuffer = (buffer, folder, options = {}) => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      { folder, ...options },
      (error, result) => {
        if (error) return reject(error);
        resolve(result.secure_url);
      }
    );
    uploadStream.end(buffer);
  });
};

/**
 * Delete a file from Cloudinary by its URL or public_id
 * @param {string} urlOrPublicId
 * @param {string} resourceType - 'image' | 'raw' (for PDFs)
 */
const deleteFromCloudinary = async (urlOrPublicId, resourceType = 'image') => {
  try {
    // If a full URL is passed, extract the public_id
    let publicId = urlOrPublicId;
    if (urlOrPublicId && urlOrPublicId.startsWith('http')) {
      // URL format: .../upload/v123456/folder/filename.ext
      const parts = urlOrPublicId.split('/upload/');
      if (parts[1]) {
        // Remove version segment (v123456/) and file extension
        publicId = parts[1].replace(/^v\d+\//, '').replace(/\.[^.]+$/, '');
      }
    }
    await cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
  } catch (err) {
    console.warn('Cloudinary delete warning:', err.message);
  }
};

module.exports = { cloudinary, uploadBuffer, deleteFromCloudinary };
