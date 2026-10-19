// Product photos: take one with the camera and keep it in the app's own folder.
// The database only stores the file NAME (e.g. "1739870000000.jpg"), not the
// full address, because the app's folder address can change after an update.
import { Directory, File, Paths } from "expo-file-system";
import * as ImagePicker from "expo-image-picker";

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

  // The camera saves the photo somewhere temporary. Copy it into our folder.
  // Date.now() = milliseconds since 1970, a number that's different every time,
  // so it makes a unique file name.
  const fileName = `${Date.now()}.jpg`;
  const taken = new File(result.assets[0].uri);
  const saved = new File(photoFolder(), fileName);
  await taken.copy(saved);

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
