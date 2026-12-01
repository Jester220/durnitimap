// Proof photos: validate the real file content, remove hidden data (GPS, camera, time) and shrink.
const sharp = require("sharp");

const LIMIT = { limitInputPixels: 40_000_000, failOn: "error" };

function badImage() {
  const err = new Error("One of the files is not a valid photo. Use a JPG, PNG or WebP image.");
  err.code = "BAD_IMAGE";
  return err;
}

async function processImage(buffer) {
  try {
    const meta = await sharp(buffer, LIMIT).metadata();
    if (!["jpeg", "png", "webp"].includes(meta.format)) throw badImage();
    // rotate() applies the camera orientation; sharp writes NO metadata unless asked, so EXIF/GPS is dropped.
    const out = await sharp(buffer, LIMIT)
      .rotate()
      .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
      .flatten({ background: "#ffffff" })
      .jpeg({ quality: 82, progressive: true })
      .toBuffer({ resolveWithObject: true });
    return { buffer: out.data, width: out.info.width, height: out.info.height, size: out.info.size, mime: "image/jpeg" };
  } catch (err) {
    if (err.code === "BAD_IMAGE") throw err;
    throw badImage();
  }
}

module.exports = { processImage };
