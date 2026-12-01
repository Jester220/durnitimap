// Accepts OPTIONAL multipart photos in the field "photos". JSON requests pass straight through.
const multer = require("multer");
const { MAX_PHOTOS, MAX_PHOTO_BYTES, ALLOWED_MIME } = require("../config/uploads");

const upload = multer({
  storage: multer.memoryStorage(), // nothing touches the disk until the report is validated
  limits: { fileSize: MAX_PHOTO_BYTES, files: MAX_PHOTOS, fields: 20, fieldSize: 20 * 1024 },
  fileFilter(req, file, cb) {
    if (!ALLOWED_MIME.includes(file.mimetype)) {
      const err = new Error("Only JPG, PNG or WebP photos are allowed");
      err.code = "BAD_FILE_TYPE";
      return cb(err);
    }
    cb(null, true);
  },
}).array("photos", MAX_PHOTOS);

const reject = (res, message) => res.status(400).json({ message: "Please fix the errors", errors: { photos: message } });

module.exports = function uploadPhotos(req, res, next) {
  upload(req, res, (err) => {
    if (!err) return next();
    if (err.code === "LIMIT_FILE_SIZE") return reject(res, `Each photo must be ${MAX_PHOTO_BYTES / 1024 / 1024} MB or smaller`);
    if (err.code === "LIMIT_FILE_COUNT" || err.code === "LIMIT_UNEXPECTED_FILE") return reject(res, `You can attach up to ${MAX_PHOTOS} photos`);
    if (err.code === "BAD_FILE_TYPE") return reject(res, err.message);
    if (err.name === "MulterError") return reject(res, "The upload could not be read. Please try again.");
    next(err);
  });
};
