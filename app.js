const express = require('express');
const fs = require('fs');
const path = require('path');
const bodyParser = require('body-parser');
const mongoose = require('mongoose');
const cors = require('cors');
const HttpError = require('./models/http-error');

const port = process.env.PORT || 5000;

const MoviesRoutes = require('./routes/movies-routes');
const UserRoutes = require('./routes/users-routes');

const app = express();

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, 'uploads', 'images');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Middleware
app.use(cors());
app.use(bodyParser.json({ limit: '10mb' }));
app.use(bodyParser.urlencoded({ extended: true, limit: '10mb' }));

// Serve static files
// server.js - Update the static file serving section
app.use('/uploads/images', express.static(path.join(__dirname, 'uploads', 'images')));

// Add this middleware to handle CORS properly
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'Origin, X-Requested-With, Content-Type, Accept, Authorization'
  );
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
  
  // Handle preflight requests
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});

// Routes
app.use('/api/movies', MoviesRoutes);
app.use('/api/users', UserRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({ message: 'Server is running!' });
});

// Handle undefined routes
app.use((req, res, next) => {
  const error = new HttpError('Could not find this route', 404);
  next(error);
});

// Error handling middleware
app.use((error, req, res, next) => {
  if (req.file) {
    fs.unlink(req.file.path, (err) => {
      if (err) console.log('Error deleting file:', err);
    });
  }
  
  if (res.headerSent) {
    return next(error);
  }
  
  res.status(error.code || 500).json({
    message: error.message || 'An unknown error occurred',
    success: false
  });
});

// MongoDB connection
mongoose
  .connect(
    'mongodb+srv://Dharshan:Sampathkumar5251@mydbdata.9za5itv.mongodb.net/MoviesDB?retryWrites=true&w=majority&appName=myDBData'
    
    || process.env.MONGO_URL,
    {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    }
  )
  .then(() => {
    console.log('Connected to MongoDB successfully');
    app.listen(port, () => {
      console.log(`Server running on port ${port}`);
    });
  })
  .catch((err) => {
    console.log('MongoDB connection error:', err);
  });