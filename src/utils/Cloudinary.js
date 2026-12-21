import { v2 as cloudinary } from "cloudinary";
import { unlink } from "node:fs/promises";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

export async function uploadOnCloudinary(localFilePath) {
  if (!localFilePath) return null;
  try {
    return await cloudinary.uploader.upload(localFilePath, { resource_type: "auto" });
  } catch {
    return null;
  } finally {
    await unlink(localFilePath).catch(() => {});
  }
}

export async function deleteOnCloudinary(publicId, resourceType = "image") {
  if (!publicId) return;
  try {
    await cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
  } catch {
    console.warn("Cloudinary cleanup failed");
  }
}
