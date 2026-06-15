const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/thinkdo_studio', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.warn(`WARNING: Error connecting to MongoDB: ${error.message}`);
    console.warn(`The server will run in mock/local fallback mode for previewing.`);
  }
};

module.exports = connectDB;
