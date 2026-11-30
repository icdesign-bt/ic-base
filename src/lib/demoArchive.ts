import { publicAsset } from '@/lib/publicAsset';

/** Демо-архив ~1 МБ из `public/demo-archive.zip`. */
export const DEMO_ARCHIVE_SRC = publicAsset('demo-archive.zip');

/** Скачать демо-zip под нужным именем файла. */
export function downloadDemoArchive(fileName: string): void {
  const safe = fileName.replace(/[\\/:*?"<>|]+/g, '_').trim() || 'архив.zip';
  const name = safe.toLowerCase().endsWith('.zip') ? safe : `${safe}.zip`;
  const a = document.createElement('a');
  a.href = DEMO_ARCHIVE_SRC;
  a.download = name;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
}
