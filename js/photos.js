/* Compression des photos souvenirs côté client, avant stockage local. */
import { photos, entry, save } from "./store.js";

const MAX_WIDTH = 800;          // largeur maximale en pixels
const TARGET_BYTES = 220 * 1024; // objectif par photo (~220 Ko)

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Image illisible")); };
    img.src = url;
  });
}

/** Redimensionne puis compresse en JPEG, en baissant la qualité si besoin. */
export async function compress(file) {
  const img = await loadImage(file);
  const scale = Math.min(1, MAX_WIDTH / img.naturalWidth);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.naturalWidth * scale);
  canvas.height = Math.round(img.naturalHeight * scale);
  canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
  let quality = 0.78, dataUrl;
  do {
    dataUrl = canvas.toDataURL("image/jpeg", quality);
    quality -= 0.12;
  } while (dataUrl.length * 0.75 > TARGET_BYTES && quality > 0.35);
  return dataUrl;
}

export async function addPhoto(placeId, file) {
  const dataUrl = await compress(file);
  const id = "p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  await photos.put({ id, placeId, dataUrl, createdAt: new Date().toISOString() });
  entry(placeId).photos.push(id);
  save();
  return id;
}

export async function removePhoto(placeId, photoId) {
  await photos.delete(photoId);
  const e = entry(placeId);
  e.photos = e.photos.filter((p) => p !== photoId);
  save();
}
