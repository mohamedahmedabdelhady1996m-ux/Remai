import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as Crypto from 'expo-crypto';
import { PHOTO_BUCKET, supabase } from '@remai/core';

export async function pickPhotos(from: 'library' | 'camera', max: number): Promise<ImagePicker.ImagePickerAsset[]> {
  if (from === 'camera') {
    const p = await ImagePicker.requestCameraPermissionsAsync();
    if (!p.granted) throw { message: 'NO_CAMERA' };
    const r = await ImagePicker.launchCameraAsync({ quality: 1 });
    return r.canceled ? [] : r.assets;
  }
  const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: max, quality: 1 });
  return r.canceled ? [] : r.assets.slice(0, max);
}

/** Clears the photos of deleted products. The product is already gone, so a photo left behind only takes space. */
export async function dropPhotos(paths: string[]) {
  const own = paths.filter((p) => /^[\w-]+\.jpg$/.test(p)).flatMap((p) => [p, p.replace('.jpg', '_s.jpg')]);
  if (own.length) await supabase.storage.from(PHOTO_BUCKET).remove(own).catch(() => {});
}

/** Shrinks to a page-size and a list-size copy before upload: a 5 MB photo becomes about 0.2 MB. */
export async function uploadPhoto(a: { uri: string; width: number }): Promise<string> {
  const id = Crypto.randomUUID();
  for (const [name, width, compress] of [[`${id}.jpg`, 1440, 0.85], [`${id}_s.jpg`, 600, 0.8]] as const) {
    const ctx = ImageManipulator.manipulate(a.uri);
    if (!a.width || a.width > width) ctx.resize({ width });
    const file = await (await ctx.renderAsync()).saveAsync({ format: SaveFormat.JPEG, compress });
    const body = await (await fetch(file.uri)).arrayBuffer();
    const { error } = await supabase.storage.from(PHOTO_BUCKET).upload(name, body, { contentType: 'image/jpeg', cacheControl: '31536000' });
    if (error) throw error;
  }
  return `${id}.jpg`;
}
