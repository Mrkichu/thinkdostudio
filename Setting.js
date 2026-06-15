const mongoose = require('mongoose');

const SettingSchema = new mongoose.Schema({
  key: {
    type: String,
    required: true,
    unique: true,
    default: 'global',
  },
  blockedDates: [
    {
      type: Date,
    }
  ],
  photographers: [
    {
      type: String,
      default: ['Praveen', 'Aravind', 'Sujith', 'Varun'],
    }
  ],
  announcements: {
    type: String,
    default: '',
  },
});

module.exports = mongoose.model('Setting', SettingSchema);
