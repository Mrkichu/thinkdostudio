const express = require('express');
const router = express.Router();
const qr = require('qrcode');
const https = require('https');
const http = require('http');
const Event = require('../models/Event');
const { protect, admin } = require('../middleware/auth');
const { listFolderFiles, getFileStream, getFileMeta, isDriveConfigured, MOCK_PHOTOS, MOCK_URLS } = require('../services/googleDrive');

// ─── Helper: fetch a remote URL as a stream ───────────────────────────────────
const fetchRemoteStream = (url) =>
  new Promise((resolve, reject) => {
    const mod = url.startsWith('https') ? https : http;
    mod.get(url, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        return fetchRemoteStream(res.headers.location).then(resolve).catch(reject);
      }
      resolve(res);
    }).on('error', reject);
  });

const extractFolderId = (input) => {
  if (!input) return '';
  const trimmed = input.trim();
  const match = trimmed.match(/\/folders\/([a-zA-Z0-9-_]+)/);
  if (match && match[1]) return match[1];
  const openIdMatch = trimmed.match(/[?&]id=([a-zA-Z0-9-_]+)/);
  if (openIdMatch && openIdMatch[1]) return openIdMatch[1];
  return trimmed;
};

// ─── Access Logging Helper ────────────────────────────────────────────────────
let MOCK_ACCESS_LOGS = [
  {
    _id: 'log_mock_1',
    eventCode: 'WED26',
    clientMobile: '6383282028',
    action: 'login',
    details: 'Logged into Wedding Showcase portal',
    createdAt: new Date(Date.now() - 3600000).toISOString()
  },
  {
    _id: 'log_mock_2',
    eventCode: 'WED26',
    clientMobile: '6383282028',
    action: 'view_photos',
    details: 'Loaded Google Drive gallery photos',
    createdAt: new Date(Date.now() - 1800000).toISOString()
  }
];

const logAccess = async (eventCode, clientMobile, action, details) => {
  try {
    const mongoose = require('mongoose');
    if (mongoose.connection.readyState !== 1) {
      MOCK_ACCESS_LOGS.unshift({
        _id: 'log_mock_' + Date.now(),
        eventCode,
        clientMobile,
        action,
        details,
        createdAt: new Date().toISOString()
      });
      if (MOCK_ACCESS_LOGS.length > 100) MOCK_ACCESS_LOGS.pop();
      return;
    }
    const AccessLog = require('../models/AccessLog');
    await AccessLog.create({
      eventCode,
      clientMobile,
      action,
      details
    });
  } catch (err) {
    console.error('Error logging gallery access:', err.message);
  }
};

// ─── Helpers: Mock Events Array (In-Memory Database Offline Fallback) ─────────
let MOCK_EVENTS = [
  {
    id: 'event_mock_1',
    _id: 'event_mock_1',
    eventName: 'Cinematic Wedding Showcase',
    eventCode: 'WEDD2026',
    eventCover: 'https://images.unsplash.com/photo-1519741497674-611481863552?w=1200',
    eventPassword: 'pass',
    clientMobile: '1234567890',
    googleDriveFolderId: '12ef3oFFypB_pqAkT42mMYQM19x9Ntpuv',
    downloadsCount: 0,
    createdAt: new Date().toISOString()
  },
  {
    id: 'event_mock_2',
    _id: 'event_mock_2',
    eventName: 'Cinematic Wedding Showcase',
    eventCode: 'WED26',
    eventCover: 'https://images.unsplash.com/photo-1519741497674-611481863552?w=1200',
    eventPassword: 'pass',
    clientMobile: '6383282028',
    googleDriveFolderId: '12ef3oFFypB_pqAkT42mMYQM19x9Ntpuv',
    downloadsCount: 0,
    createdAt: new Date().toISOString()
  }
];

// ─────────────────────────────────────────────────────────────────────────────
//  ADMIN ROUTES
// ─────────────────────────────────────────────────────────────────────────────

// @desc    Create a client event (with optional Google Drive folder ID)
// @route   POST /api/gallery/events
// @access  Private/Admin
router.post('/events', protect, admin, async (req, res) => {
  const { eventName, eventCode, eventPassword, clientMobile, eventCover, googleDriveFolderId } = req.body;

  if (!eventName || !eventCode || !eventPassword || !clientMobile) {
    return res.status(400).json({ success: false, message: 'Please provide all required fields.' });
  }

  const cleanFolderId = extractFolderId(googleDriveFolderId);

  try {
    const mongoose = require('mongoose');
    if (mongoose.connection.readyState !== 1) {
      const newEvent = {
        id: 'event_mock_' + (MOCK_EVENTS.length + 1),
        _id: 'event_mock_' + (MOCK_EVENTS.length + 1),
        eventName,
        eventCode: eventCode.toUpperCase(),
        eventPassword,
        clientMobile,
        eventCover: eventCover || '',
        googleDriveFolderId: cleanFolderId,
        downloadsCount: 0,
        createdAt: new Date().toISOString()
      };
      MOCK_EVENTS.push(newEvent);
      return res.status(201).json({
        success: true,
        message: 'Event created (Mock mode — DB offline)',
        event: newEvent,
      });
    }

    const exists = await Event.findOne({ eventCode });
    if (exists) return res.status(400).json({ success: false, message: 'Event code already in use.' });

    const event = await Event.create({
      eventName,
      eventCode,
      eventPassword,
      clientMobile,
      eventCover: eventCover || '',
      googleDriveFolderId: cleanFolderId,
      photos: [],
      videos: [],
    });

    res.status(201).json({ success: true, message: 'Event created successfully.', event });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @desc    Get all events (Admin)
// @route   GET /api/gallery/events
// @access  Private/Admin
router.get('/events', protect, admin, async (req, res) => {
  try {
    const mongoose = require('mongoose');
    if (mongoose.connection.readyState !== 1) {
      return res.json({ success: true, events: MOCK_EVENTS });
    }
    const events = await Event.find({}).sort({ createdAt: -1 });
    res.json({ success: true, events });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @desc    Get all gallery access logs (Admin)
// @route   GET /api/gallery/logs
// @access  Private/Admin
router.get('/logs', protect, admin, async (req, res) => {
  try {
    const mongoose = require('mongoose');
    if (mongoose.connection.readyState !== 1) {
      return res.json({ success: true, logs: MOCK_ACCESS_LOGS });
    }
    const AccessLog = require('../models/AccessLog');
    const logs = await AccessLog.find({}).sort({ createdAt: -1 }).limit(100);
    res.json({ success: true, logs });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @desc    Update event (add/change Drive folder ID)
// @route   PUT /api/gallery/events/:code
// @access  Private/Admin
router.put('/events/:code', protect, admin, async (req, res) => {
  try {
    const mongoose = require('mongoose');
    if (mongoose.connection.readyState !== 1) {
      const event = MOCK_EVENTS.find(e => e.eventCode === req.params.code.toUpperCase());
      if (event) {
        const { googleDriveFolderId, eventCover, eventName, eventPassword } = req.body;
        if (googleDriveFolderId !== undefined) event.googleDriveFolderId = extractFolderId(googleDriveFolderId);
        if (eventCover !== undefined) event.eventCover = eventCover;
        if (eventName !== undefined) event.eventName = eventName;
        if (eventPassword !== undefined) event.eventPassword = eventPassword;
        return res.json({ success: true, message: 'Event updated (Mock)', event });
      }
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    const event = await Event.findOne({ eventCode: req.params.code });
    if (!event) return res.status(404).json({ success: false, message: 'Event not found.' });

    const { googleDriveFolderId, eventCover, eventName, eventPassword } = req.body;
    if (googleDriveFolderId !== undefined) event.googleDriveFolderId = extractFolderId(googleDriveFolderId);
    if (eventCover !== undefined) event.eventCover = eventCover;
    if (eventName !== undefined) event.eventName = eventName;
    if (eventPassword !== undefined) event.eventPassword = eventPassword;

    await event.save();
    res.json({ success: true, event });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @desc    Delete an event
// @route   DELETE /api/gallery/events/:code
// @access  Private/Admin
router.delete('/events/:code', protect, admin, async (req, res) => {
  try {
    const mongoose = require('mongoose');
    if (mongoose.connection.readyState !== 1) {
      MOCK_EVENTS = MOCK_EVENTS.filter(e => e.eventCode !== req.params.code.toUpperCase());
      return res.json({ success: true, message: 'Event deleted (Mock)' });
    }
    await Event.findOneAndDelete({ eventCode: req.params.code });
    res.json({ success: true, message: 'Event deleted.' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @desc    Generate QR Code for event gallery URL
// @route   GET /api/gallery/events/:code/qr
// @access  Public
router.get('/events/:code/qr', async (req, res) => {
  try {
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    const galleryUrl = `${frontendUrl}/gallery/${req.params.code}`;
    const qrCodeUrl = await qr.toDataURL(galleryUrl, { width: 300, margin: 2 });
    res.json({ success: true, qrCodeUrl, galleryUrl });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
//  CLIENT ACCESS ROUTES
// ─────────────────────────────────────────────────────────────────────────────

// @desc    Authenticate and get event metadata (no photos — separate call)
// @route   POST /api/gallery/events/:code
// @access  Public
router.post('/events/:code', async (req, res) => {
  const { eventPassword } = req.body;
  const code = req.params.code.toUpperCase();

  try {
    const mongoose = require('mongoose');
    if (mongoose.connection.readyState !== 1) {
      const event = MOCK_EVENTS.find(e => e.eventCode === code && e.eventPassword === eventPassword);
      if (event) {
        await logAccess(event.eventCode, event.clientMobile, 'login', 'Logged in and accessed gallery metadata');
        return res.json({ success: true, event });
      }
      return res.status(401).json({ success: false, message: 'Access denied. Invalid code or password.' });
    }

    const event = await Event.findOne({ eventCode: code });
    if (!event) return res.status(404).json({ success: false, message: 'Event not found.' });
    if (event.eventPassword !== eventPassword) {
      return res.status(401).json({ success: false, message: 'Access denied. Invalid password.' });
    }

    await logAccess(event.eventCode, event.clientMobile, 'login', 'Logged in and accessed gallery metadata');

    res.json({
      success: true,
      event: {
        id: event._id,
        eventName: event.eventName,
        eventCode: event.eventCode,
        eventCover: event.eventCover,
        clientMobile: event.clientMobile,
        downloadsCount: event.downloadsCount,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @desc    Get photos for an event (password-verified, Drive-backed)
// @route   POST /api/gallery/events/:code/photos
// @access  Public
router.post('/events/:code/photos', async (req, res) => {
  const { eventPassword } = req.body;
  const code = req.params.code.toUpperCase();

  try {
    const mongoose = require('mongoose');

    // ── Mock mode ──
    if (mongoose.connection.readyState !== 1) {
      const event = MOCK_EVENTS.find(e => e.eventCode === code && e.eventPassword === eventPassword);
      if (event) {
        await logAccess(event.eventCode, event.clientMobile, 'view_photos', `Loaded ${event.googleDriveFolderId ? 'Google Drive' : 'mock'} gallery photos`);
        if (event.googleDriveFolderId) {
          const { photos, isMock } = await listFolderFiles(event.googleDriveFolderId);
          return res.json({
            success: true,
            photos,
            isMockMode: isMock,
            totalCount: photos.length,
            hasDriveFolder: true
          });
        }
        return res.json({ success: true, photos: MOCK_PHOTOS, isMockMode: true, totalCount: MOCK_PHOTOS.length });
      }
      return res.status(401).json({ success: false, message: 'Access denied.' });
    }

    // ── Live mode ──
    const event = await Event.findOne({ eventCode: code });
    if (!event) return res.status(404).json({ success: false, message: 'Event not found.' });
    if (event.eventPassword !== eventPassword) {
      return res.status(401).json({ success: false, message: 'Access denied. Invalid password.' });
    }

    await logAccess(event.eventCode, event.clientMobile, 'view_photos', 'Loaded Google Drive gallery photos');

    const { photos, isMock } = await listFolderFiles(event.googleDriveFolderId);

    res.json({
      success: true,
      photos,
      isMockMode: isMock,
      totalCount: photos.length,
      hasDriveFolder: !!event.googleDriveFolderId,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @desc    Gallery login (legacy — kept for backward compat with /gallery page)
// @route   POST /api/gallery/login
// @access  Public
router.post('/login', async (req, res) => {
  const { eventCode, clientMobile } = req.body;

  try {
    const mongoose = require('mongoose');
    if (mongoose.connection.readyState !== 1) {
      const event = MOCK_EVENTS.find(e => e.eventCode === eventCode.toUpperCase());
      if (event) {
        if (event.clientMobile !== clientMobile) {
          return res.status(401).json({ success: false, message: 'Invalid mobile number.' });
        }
        return res.json({ success: true, requiresPassword: true, event: null });
      }
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    const event = await Event.findOne({ eventCode });
    if (!event) return res.status(404).json({ success: false, message: 'Event not found.' });
    if (event.clientMobile !== clientMobile) {
      return res.status(401).json({ success: false, message: 'Invalid mobile number.' });
    }

    res.json({ success: true, requiresPassword: true, event: null });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
//  PHOTO PROXY ROUTES (clients never see Google Drive URLs)
// ─────────────────────────────────────────────────────────────────────────────

// @desc    Proxy a single photo/video from Drive (or redirect mock to Unsplash)
// @route   GET /api/gallery/photos/:fileId/view
// @access  Public
router.get('/photos/:fileId/view', async (req, res) => {
  const { fileId } = req.params;
  const isDownload = req.query.download === 'true';

  try {
    const result = await getFileStream(fileId);

    if (!result) {
      return res.status(404).json({ success: false, message: 'File not found.' });
    }

    // ── Mock: redirect to Unsplash ──
    if (result.isMock) {
      if (isDownload) {
        // Fetch and stream the image for real download
        const remoteStream = await fetchRemoteStream(result.url);
        res.setHeader('Content-Type', 'image/jpeg');
        res.setHeader('Content-Disposition', `attachment; filename="${fileId}.jpg"`);
        res.setHeader('Cache-Control', 'public, max-age=3600');
        return remoteStream.pipe(res);
      }
      return res.redirect(result.url);
    }

    // ── Drive: stream through backend ──
    const meta = await getFileMeta(fileId);
    res.setHeader('Content-Type', meta.mimeType || 'image/jpeg');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    if (isDownload) {
      res.setHeader('Content-Disposition', `attachment; filename="${meta.name || fileId + '.jpg'}"`);
    }
    result.stream.pipe(res);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @desc    Proxy thumbnail (same as view but smaller — Drive returns same stream)
// @route   GET /api/gallery/photos/:fileId/thumbnail
// @access  Public
router.get('/photos/:fileId/thumbnail', async (req, res) => {
  const { fileId } = req.params;

  try {
    const result = await getFileStream(fileId);

    if (!result) return res.status(404).json({ success: false, message: 'File not found.' });

    if (result.isMock) {
      // Use smaller Unsplash param for thumbnails
      const thumbUrl = result.url.replace('w=1200', 'w=400');
      return res.redirect(thumbUrl);
    }

    const meta = await getFileMeta(fileId);
    res.setHeader('Content-Type', meta.mimeType || 'image/jpeg');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    result.stream.pipe(res);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
//  ZIP DOWNLOAD
// ─────────────────────────────────────────────────────────────────────────────

// @desc    Download selected or all photos as ZIP
// @route   POST /api/gallery/events/:code/download-zip
// @access  Public (password-verified)
router.post('/events/:code/download-zip', async (req, res) => {
  const { eventPassword, fileIds } = req.body;
  const code = req.params.code.toUpperCase();
  const { ZipArchive } = require('archiver');

  try {
    const mongoose = require('mongoose');
    let photos = [];
    let isMock = false;

    // ── Validate access ──
    if (mongoose.connection.readyState !== 1) {
      const event = MOCK_EVENTS.find(e => e.eventCode === code && e.eventPassword === eventPassword);
      if (!event) {
        return res.status(401).json({ success: false, message: 'Access denied.' });
      }
      await logAccess(event.eventCode, event.clientMobile, 'zip_download', `Downloaded ${fileIds && fileIds.length > 0 ? fileIds.length + ' selected' : 'all'} photos as ZIP`);
      if (event.googleDriveFolderId) {
        const result = await listFolderFiles(event.googleDriveFolderId);
        photos = result.photos;
        isMock = result.isMock;
      } else {
        photos = MOCK_PHOTOS;
        isMock = true;
      }
    } else {
      const event = await Event.findOne({ eventCode: code });
      if (!event) return res.status(404).json({ success: false, message: 'Event not found.' });
      if (event.eventPassword !== eventPassword) {
        return res.status(401).json({ success: false, message: 'Access denied.' });
      }
      await logAccess(event.eventCode, event.clientMobile, 'zip_download', `Downloaded ${fileIds && fileIds.length > 0 ? fileIds.length + ' selected' : 'all'} photos as ZIP`);

      const result = await listFolderFiles(event.googleDriveFolderId);
      photos = result.photos;
      isMock = result.isMock;

      // Increment download counter
      event.downloadsCount = (event.downloadsCount || 0) + 1;
      await event.save().catch(() => {});
    }

    // ── Filter to selected file IDs (if provided) ──
    const selectedIds = fileIds && fileIds.length > 0 ? new Set(fileIds) : null;
    const toZip = selectedIds ? photos.filter((p) => selectedIds.has(p.id)) : photos;

    if (toZip.length === 0) {
      return res.status(400).json({ success: false, message: 'No files to download.' });
    }

    // ── Stream ZIP ──
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="${code}_photos.zip"`);

    const archive = new ZipArchive({ zlib: { level: 1 } }); // level 1 = fast
    archive.on('error', (err) => {
      console.error('[ZIP] Archive error:', err);
      if (!res.headersSent) res.status(500).json({ success: false, message: 'ZIP creation failed.' });
    });

    archive.pipe(res);

    // ── Add files to ZIP ──
    for (const photo of toZip) {
      try {
        if (isMock || photo.id.startsWith('mock_')) {
          const mockUrl = (MOCK_URLS[photo.id] || MOCK_URLS.mock_1).replace('w=1200', 'w=800');
          const stream = await fetchRemoteStream(mockUrl);
          archive.append(stream, { name: photo.name });
        } else {
          const result = await getFileStream(photo.id);
          if (result && !result.isMock && result.stream) {
            archive.append(result.stream, { name: photo.name });
          }
        }
      } catch (fileErr) {
        console.warn(`[ZIP] Skipping ${photo.id}:`, fileErr.message);
      }
    }

    await archive.finalize();
  } catch (error) {
    console.error('[ZIP] Route error:', error);
    if (!res.headersSent) {
      res.status(500).json({ success: false, message: error.message });
    }
  }
});

module.exports = router;
