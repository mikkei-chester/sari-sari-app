// Product photos: take one with the camera and keep it in the app's own folder.
// The database only stores the file NAME (e.g. "1739870000000.jpg"), not the
// full address, because the app's folder address can change after an update.
import { Directory, File, Paths } from "expo-file-system";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";

// Product photos are kept at 600 × 600: sharp on a card, small on disk
// (~50–100 KB instead of 1–2 MB) and light in memory on cheap phones.
const PHOTO_SIZE = 600;

// Make a smaller copy of a picture and save it as `target`.
// ImageManipulator works in steps: manipulate(picture) → resize → render
// (the work happens here) → save as a JPEG file (compress 0.7 = good quality).
async function saveShrunk(sourceUri: string, target: File) {
  const context = ImageManipulator.manipulate(sourceUri);
  context.resize({ width: PHOTO_SIZE }); // the height follows (photos are square)
  const image = await context.renderAsync();
  const result = await image.saveAsync({ compress: 0.7, format: SaveFormat.JPEG });
  if (target.exists) {
    target.delete();
  }
  new File(result.uri).copy(target);
}

// The app's own documents folder + "product-photos". Unlike the cache folder,
// the phone doesn't clear this one by itself.
function photoFolder(): Directory {
  const folder = new Directory(Paths.document, "product-photos");
  if (!folder.exists) {
    folder.create();
  }
  return folder;
}

// Open the camera. Gives back the saved photo's file name, or null if the
// user cancelled. Throws if the camera isn't allowed.
export async function takeProductPhoto(): Promise<string | null> {
  const permission = await ImagePicker.requestCameraPermissionsAsync();
  if (!permission.granted) {
    throw new Error("The camera isn't allowed. Allow it in the phone's settings.");
  }

  const result = await ImagePicker.launchCameraAsync({
    allowsEditing: true, // let the user crop
    aspect: [1, 1], // square, so it fits nicely in the list
    quality: 0.5, // 0 to 1: smaller file, still clear enough
  });

  if (result.canceled) {
    return null;
  }

  // The camera saves the photo somewhere temporary. Save a 600 px copy in
  // our folder. Date.now() = milliseconds since 1970, a number that's
  // different every time, so it makes a unique file name.
  const fileName = `${Date.now()}.jpg`;
  const saved = new File(photoFolder(), fileName);
  const asset = result.assets[0];
  if (asset.width > PHOTO_SIZE) {
    await saveShrunk(asset.uri, saved);
  } else {
    new File(asset.uri).copy(saved); // already small: keep it as it is
  }

  return fileName;
}

// The address <Image> needs to show a photo, from its file name
export function photoUri(fileName: string): string {
  return new File(photoFolder(), fileName).uri;
}

// Read a photo's bytes (for the backup). null if the file is missing.
export async function readPhotoBytes(fileName: string): Promise<Uint8Array | null> {
  const file = new File(photoFolder(), fileName);
  if (!file.exists) {
    return null;
  }
  return await file.bytes();
}

// Write a photo from bytes (when restoring a backup). Replaces a file with the same name.
export function savePhotoBytes(fileName: string, bytes: Uint8Array) {
  const file = new File(photoFolder(), fileName);
  if (file.exists) {
    file.delete();
  }
  file.create();
  file.write(bytes);
}

// Copy a photo to a new file name (Add Product: the first Snap photo also
// becomes the product photo). A copy, not the same file: removing the Snap
// photo later must not remove the product's photo too.
export function copyPhotoFile(fileName: string): string {
  const copyName = `${Date.now()}-photo.jpg`;
  new File(photoFolder(), fileName).copy(new File(photoFolder(), copyName));
  return copyName;
}

// Delete a photo file that no product uses anymore (after Retake or Remove).
export function deletePhotoFile(fileName: string) {
  const file = new File(photoFolder(), fileName);
  if (file.exists) {
    file.delete();
  }
}

// Pick a picture from the phone's gallery (e.g. a screenshot of my GCash QR)
// and keep a copy in the app's folder. Gives back the file name, or null if
// the user cancelled. Android's photo picker needs no permission for this.
export async function pickImageFromGallery(prefix: string): Promise<string | null> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    quality: 1, // a QR must stay sharp: no extra compression
  });

  if (result.canceled) {
    return null;
  }

  const fileName = `${prefix}-${Date.now()}.jpg`;
  const picked = new File(result.assets[0].uri);
  const saved = new File(photoFolder(), fileName);
  await picked.copy(saved);
  return fileName;
}

// "Shrink old photos" (More → Backup): photos taken before 1.3.1 are full
// size. Make every product photo bigger than 200 KB a 600 px copy, with the
// SAME file name (so the products don't change). The GCash / Maya QR
// pictures are left alone: a QR must stay sharp to scan.
// Gives back how many were shrunk and how many bytes that saved.
export async function shrinkOldPhotos(fileNames: string[]): Promise<{ count: number; savedBytes: number }> {
  let count = 0;
  let savedBytes = 0;
  for (const name of fileNames) {
    const file = new File(photoFolder(), name);
    const before = file.exists ? file.size ?? 0 : 0;
    if (before < 200 * 1024) {
      continue; // missing, or already small
    }
    try {
      await saveShrunk(file.uri, file);
      const after = new File(photoFolder(), name).size ?? before;
      count = count + 1;
      savedBytes = savedBytes + (before - after);
    } catch (error) {
      console.log("Couldn't shrink", name, error); // skip it, keep the old one
    }
  }
  return { count: count, savedBytes: savedBytes };
}
