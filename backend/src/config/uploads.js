const fs = require("fs");
const path = require("path");

const EVIDENCE_DIR = path.join(__dirname, "..", "..", "uploads", "evidence");
fs.mkdirSync(EVIDENCE_DIR, { recursive: true });

module.exports = {
  EVIDENCE_DIR,
  MAX_PHOTOS: 3,
  MAX_PHOTO_BYTES: 5 * 1024 * 1024,
  ALLOWED_MIME: ["image/jpeg", "image/png", "image/webp"],
};
