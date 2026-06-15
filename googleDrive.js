/**
 * Google Drive Service — Think Do Creative Studio
 *
 * Fetches photos from Google Drive folders via a Service Account.
 * Falls back to rich mock data when credentials are not configured.
 *
 * Setup:
 *   1. Enable Google Drive API in Google Cloud Console
 *   2. Create a Service Account & download JSON key
 *   3. Add GOOGLE_SERVICE_ACCOUNT_EMAIL + GOOGLE_PRIVATE_KEY to backend/.env
 *   4. Share your Drive event folders with the service account email (Viewer access)
 */

// ─── Mock Photo Data (used when Drive is not configured) ─────────────────────
const MOCK_PHOTOS = [
  { id: 'mock_1', name: 'Event_Photo_001.jpg', mimeType: 'image/jpeg', size: 2048000, isVideo: false },
  { id: 'mock_2', name: 'Event_Photo_002.jpg', mimeType: 'image/jpeg', size: 1856000, isVideo: false },
  { id: 'mock_3', name: 'Event_Photo_003.jpg', mimeType: 'image/jpeg', size: 2200000, isVideo: false },
  { id: 'mock_4', name: 'Event_Photo_004.jpg', mimeType: 'image/jpeg', size: 1920000, isVideo: false },
  { id: 'mock_5', name: 'Event_Photo_005.jpg', mimeType: 'image/jpeg', size: 2100000, isVideo: false },
  { id: 'mock_6', name: 'Event_Photo_006.jpg', mimeType: 'image/jpeg', size: 1750000, isVideo: false },
  { id: 'mock_7', name: 'Event_Photo_007.jpg', mimeType: 'image/jpeg', size: 2300000, isVideo: false },
  { id: 'mock_8', name: 'Event_Photo_008.jpg', mimeType: 'image/jpeg', size: 1980000, isVideo: false },
  { id: 'mock_9', name: 'Event_Photo_009.jpg', mimeType: 'image/jpeg', size: 2150000, isVideo: false },
  { id: 'mock_10', name: 'Event_Photo_010.jpg', mimeType: 'image/jpeg', size: 1870000, isVideo: false },
  { id: 'mock_11', name: 'Event_Photo_011.jpg', mimeType: 'image/jpeg', size: 2250000, isVideo: false },
  { id: 'mock_12', name: 'Event_Photo_012.jpg', mimeType: 'image/jpeg', size: 2050000, isVideo: false },
];

// Unsplash proxy sources (used to stream mock files for ZIP / single download)
const MOCK_URLS = {
  mock_1:  'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?w=1200&q=90',
  mock_2:  'https://images.unsplash.com/photo-1519741497674-611481863552?w=1200&q=90',
  mock_3:  'https://images.unsplash.com/photo-1550005809-91ad75fb315f?w=1200&q=90',
  mock_4:  'https://images.unsplash.com/photo-1583939003579-730e3918a45a?w=1200&q=90',
  mock_5:  'https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6?w=1200&q=90',
  mock_6:  'https://images.unsplash.com/photo-1606216794074-735e91aa2c92?w=1200&q=90',
  mock_7:  'https://images.unsplash.com/photo-1529634806980-85c3dd6d34ac?w=1200&q=90',
  mock_8:  'https://images.unsplash.com/photo-1438557068880-c5f474830377?w=1200&q=90',
  mock_9:  'https://images.unsplash.com/photo-1591604021695-0c69b7c05981?w=1200&q=90',
  mock_10: 'https://images.unsplash.com/photo-1534278931827-8a259344abe7?w=1200&q=90',
  mock_11: 'https://images.unsplash.com/photo-1520854221256-17451cc331bf?w=1200&q=90',
  mock_12: 'https://images.unsplash.com/photo-1510077143771-1b6a29e14c89?w=1200&q=90',
};

// ─── Drive Client ─────────────────────────────────────────────────────────────

const isDriveConfigured = () => {
  const key = process.env.GOOGLE_PRIVATE_KEY;
  return !!(key && key.length > 15 && key !== 'your-private-key');
};

let _driveClient = null;
const getDriveClient = () => {
  if (!isDriveConfigured()) return null;
  if (_driveClient) return _driveClient;
  try {
    const { google } = require('googleapis');
    const key = process.env.GOOGLE_PRIVATE_KEY;
    const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;

    // Check if it is a simple API Key (starts with AIza or doesn't have private key tags)
    if (key.startsWith('AIza') || !key.includes('-----BEGIN PRIVATE KEY-----')) {
      _driveClient = google.drive({ version: 'v3', auth: key });
      return _driveClient;
    }

    // Service Account authentication
    const auth = new google.auth.GoogleAuth({
      credentials: {
        client_email: email,
        private_key: key.replace(/\\n/g, '\n'),
      },
      scopes: ['https://www.googleapis.com/auth/drive.readonly'],
    });
    _driveClient = google.drive({ version: 'v3', auth });
    return _driveClient;
  } catch (err) {
    console.warn('[GoogleDrive] Client init failed:', err.message);
    return null;
  }
};

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * List all image/video files in a Google Drive folder.
 * Returns array of { id, name, mimeType, size, isVideo } — no Drive URLs exposed.
 * Use isMock: true to signal frontend it's in preview/demo mode.
 */
const listFolderFiles = async (folderId) => {
  const drive = getDriveClient();

  if (!drive || !folderId) {
    return { photos: MOCK_PHOTOS, isMock: true };
  }

  try {
    const res = await drive.files.list({
      q: `'${folderId}' in parents and trashed = false and (mimeType contains 'image/' or mimeType contains 'video/')`,
      fields: 'files(id,name,mimeType,size)',
      orderBy: 'name',
      pageSize: 500,
    });

    const photos = (res.data.files || []).map((f) => ({
      id: f.id,
      name: f.name,
      mimeType: f.mimeType,
      size: parseInt(f.size) || 0,
      isVideo: f.mimeType?.startsWith('video/'),
    }));

    return { photos, isMock: false };
  } catch (err) {
    console.error('[GoogleDrive] listFolderFiles error:', err.message);
    return { photos: MOCK_PHOTOS, isMock: true };
  }
};

/**
 * Get a readable stream for a file (for proxied downloads).
 * Returns null if Drive is not configured or file ID is a mock ID.
 */
const getFileStream = async (fileId) => {
  // Mock files — signal to caller to redirect to Unsplash
  if (fileId.startsWith('mock_')) return { isMock: true, url: MOCK_URLS[fileId] || MOCK_URLS.mock_1 };

  const drive = getDriveClient();
  if (!drive) return { isMock: true, url: MOCK_URLS.mock_1 };

  try {
    const res = await drive.files.get(
      { fileId, alt: 'media' },
      { responseType: 'stream' }
    );
    return { isMock: false, stream: res.data };
  } catch (err) {
    console.error('[GoogleDrive] getFileStream error:', err.message);
    return null;
  }
};

/**
 * Get file metadata (name, mimeType, size).
 */
const getFileMeta = async (fileId) => {
  if (fileId.startsWith('mock_')) {
    const photo = MOCK_PHOTOS.find((p) => p.id === fileId);
    return { name: photo?.name || 'photo.jpg', mimeType: 'image/jpeg', size: photo?.size || 0 };
  }

  const drive = getDriveClient();
  if (!drive) return { name: 'photo.jpg', mimeType: 'image/jpeg', size: 0 };

  try {
    const res = await drive.files.get({ fileId, fields: 'id,name,mimeType,size' });
    return res.data;
  } catch (err) {
    console.error('[GoogleDrive] getFileMeta error:', err.message);
    return { name: 'photo.jpg', mimeType: 'image/jpeg', size: 0 };
  }
};

module.exports = { listFolderFiles, getFileStream, getFileMeta, isDriveConfigured, MOCK_PHOTOS, MOCK_URLS };
