const mongoose = require('mongoose');

const PhotoSchema = new mongoose.Schema({
  url: { type: String, required: true },
  publicId: { type: String, required: true },
  watermarkUrl: { type: String, default: '' },
  favorites: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  faceDescriptor: { type: Array, default: [] },
  createdAt: { type: Date, default: Date.now },
});

const VideoSchema = new mongoose.Schema({
  url: { type: String, required: true },
  publicId: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
});

const EventSchema = new mongoose.Schema({
  eventName: { type: String, required: true, trim: true },
  eventCode: { type: String, required: true, unique: true, trim: true },
  eventCover: { type: String, default: '' },
  eventPassword: { type: String, required: true },
  clientMobile: { type: String, required: true, trim: true },

  // ─── Google Drive Integration ─────────────────────────────────────────────
  // Paste the Folder ID from the Google Drive URL:
  // https://drive.google.com/drive/folders/<FOLDER_ID_HERE>
  googleDriveFolderId: { type: String, default: '' },

  // Legacy Cloudinary storage (kept for backward compatibility)
  cloudinaryFolder: { type: String, default: '' },
  photos: [PhotoSchema],
  videos: [VideoSchema],

  // Stats
  downloadsCount: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Event', EventSchema);
