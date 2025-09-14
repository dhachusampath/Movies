const multer = require('multer');
const { v4: uuidv4 } = require('uuid');
const path = require('path');
const fs = require('fs');

const MIME_TYPE_MAP = {
  'image/png': 'png',
  'image/jpeg': 'jpeg',
  'image/jpg': 'jpg',
};

// Ensure upload directory exists
const ensureUploadsDir = () => {
  const dir = path.join(__dirname, '..', 'uploads', 'images');
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
};

const fileUpload = multer({
  limits: { fileSize: 5000000 }, // 5MB limit
  storage: multer.diskStorage({
    destination: (req, file, cb) => {
      const uploadPath = ensureUploadsDir();
      cb(null, uploadPath);
    },
    filename: (req, file, cb) => {
      const ext = MIME_TYPE_MAP[file.mimetype];
      cb(null, uuidv4() + '.' + ext);
    }
  }),
  fileFilter: (req, file, cb) => {
    const isValid = !!MIME_TYPE_MAP[file.mimetype];
    let error = isValid ? null : new Error('Invalid mime type! Only PNG, JPEG, and JPG are allowed.');
    cb(error, isValid);
  }
});

module.exports = fileUpload;