const mongoose = require('mongoose');

const AccessLogSchema = new mongoose.Schema({
  eventCode: { type: String, required: true, trim: true },
  clientMobile: { type: String, required: true, trim: true },
  action: { type: String, required: true }, // 'login', 'view_photos', 'zip_download'
  details: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('AccessLog', AccessLogSchema);
