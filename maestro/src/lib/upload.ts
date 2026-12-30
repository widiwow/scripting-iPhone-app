import * as Crypto from 'expo-crypto';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { supabase } from './supabase';

export type Bucket = 'avatars' | 'portfolio' | 'requests' | 'chat' | 'disputes' | 'documents';
export interface LocalFile { uri: string; mime: string }
const EXT: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'application/pdf': 'pdf' };

export async function pickImages(limit = 1): Promise<LocalFile[]> {
  const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7, allowsMultipleSelection: limit > 1, selectionLimit: limit, exif: false });
  return r.canceled ? [] : r.assets.slice(0, limit).map((a) => ({ uri: a.uri, mime: a.mimeType ?? 'image/jpeg' }));
}
export async function pickDocument(): Promise<LocalFile | null> {
  const r = await DocumentPicker.getDocumentAsync({ type: ['image/*', 'application/pdf'], copyToCacheDirectory: true });
  const a = r.canceled ? null : r.assets[0];
  return a ? { uri: a.uri, mime: a.mimeType ?? 'application/pdf' } : null;
}
/** Sube a la carpeta del usuario con un nombre aleatorio y devuelve la ruta. */
export async function upload(bucket: Bucket, userId: string, file: LocalFile): Promise<string> {
  const ext = EXT[file.mime];
  if (!ext) throw new Error('Formato no admitido. Usa JPG, PNG, WebP o PDF.');
  const body = await (await fetch(file.uri)).arrayBuffer();
  if (body.byteLength > 8 * 1024 * 1024) throw new Error('El archivo supera los 8 MB.');
  const path = `${userId}/${Crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(bucket).upload(path, body, { contentType: file.mime });
  if (error) throw error;
  return path;
}
export const uploadAll = (bucket: Bucket, userId: string, files: LocalFile[]) => Promise.all(files.map((f) => upload(bucket, userId, f)));
export const publicUrl = (bucket: 'avatars' | 'portfolio', path: string | null | undefined) => (path ? supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl : null);
export async function signedUrl(bucket: Bucket, path: string): Promise<string> {
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, 600);
  if (error) throw error;
  return data.signedUrl;
}
