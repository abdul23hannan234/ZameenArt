import { Platform } from 'react-native';
import { File } from 'expo-file-system';

// Gallery assets on native can be file:// or content:// URIs. Expo File reads
// both reliably; on web, use fetch for the browser's blob/data URLs.
export async function readLocalFileBytes(uri) {
  if (!uri) throw new Error('The selected image is missing. Please choose it again.');

  let bytes;
  if (Platform.OS === 'web') {
    const response = await fetch(uri);
    if (!response.ok) throw new Error('The selected image could not be read. Please choose it again.');
    bytes = await response.arrayBuffer();
  } else {
    bytes = await new File(uri).arrayBuffer();
  }

  if (!bytes?.byteLength) throw new Error('The selected image is empty. Please choose another image.');
  return bytes;
}

// Supabase recommends uploading an ArrayBuffer for React Native. ImagePicker's
// base64 result avoids file:// and content:// URI differences across devices.
export async function readPickedImageBytes(asset) {
  if (Platform.OS !== 'web' && asset?.base64) {
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    const encoded = asset.base64;
    const bytes = new Uint8Array(Math.floor((encoded.length * 3) / 4));
    let buffer = 0;
    let bitCount = 0;
    let byteCount = 0;

    for (const character of encoded) {
      if (character === '=') break;
      const value = alphabet.indexOf(character);
      if (value < 0) continue;
      buffer = (buffer << 6) | value;
      bitCount += 6;
      if (bitCount >= 8) {
        bitCount -= 8;
        bytes[byteCount] = (buffer >> bitCount) & 0xff;
        byteCount += 1;
        buffer &= (1 << bitCount) - 1;
      }
    }

    const decoded = bytes.slice(0, byteCount).buffer;
    if (!decoded.byteLength) throw new Error('The selected image is empty. Please choose another image.');
    return decoded;
  }

  return readLocalFileBytes(asset?.uri);
}
