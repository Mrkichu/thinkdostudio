require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const connectDB = require('./config/db');
const cluster = require('cluster');
const os = require('os');

const PORT = process.env.PORT || 5000;

if (cluster.isMaster) {
  // Determine CPU cores count (limit to 2 in local dev to save resources, scale up in prod)
  const numCPUs = process.env.NODE_ENV === 'production' ? os.cpus().length : Math.min(2, os.cpus().length);
  console.log(`[Master] Server setting up ${numCPUs} local load-balancer cluster workers...`);

  for (let i = 0; i < numCPUs; i++) {
    cluster.fork();
  }

  cluster.on('online', (worker) => {
    console.log(`[Master] Worker process ${worker.process.pid} is online & ready to handle traffic`);
  });

  cluster.on('exit', (worker, code, signal) => {
    console.log(`[Master] Worker process ${worker.process.pid} died. Spawning replacement worker...`);
    cluster.fork();
  });
} else {
  // Connect to MongoDB Database
  connectDB();

  const app = express();

  // Middleware
  app.use(cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
  }));
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Serve local uploads folder statically
  const uploadsDir = path.join(__dirname, 'uploads');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
  app.use('/uploads', express.static(uploadsDir));

  // Route Handlers
  app.use('/api/auth', require('./routes/auth'));
  app.use('/api/bookings', require('./routes/bookings'));
  app.use('/api/payments', require('./routes/payments'));
  app.use('/api/gallery', require('./routes/gallery'));
  app.use('/api/rewards', require('./routes/rewards'));

  // Health Check API
  app.get('/api/health', (req, res) => {
    res.json({
      status: 'OK',
      message: 'Think Do Studio Backend is fully functional',
      workerId: cluster.worker.id,
      workerPid: process.pid
    });
  });

  // Error handling middleware
  app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({
      success: false,
      message: err.message || 'Internal Server Error',
    });
  });

  app.listen(PORT, () => {
    console.log(`[Worker ${process.pid}] Listening on port ${PORT}`);
  });
}
