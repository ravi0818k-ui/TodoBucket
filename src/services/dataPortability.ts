import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system/next';
import { exportData, importData, validateImport } from './storage';

export async function exportToFile(): Promise<{ success: boolean; error?: string }> {
  try {
    const json = await exportData();
    const file = new File(Paths.cache, `todo_bucket_backup_${Date.now()}.json`);
    file.create();
    file.write(json);

    const isAvailable = await Sharing.isAvailableAsync();
    if (!isAvailable) {
      return { success: false, error: 'Sharing is not available on this device.' };
    }
    await Sharing.shareAsync(file.uri, {
      mimeType: 'application/json',
      dialogTitle: 'Export Todo Bucket Data',
    });
    return { success: true };
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'Export failed';
    return { success: false, error: msg };
  }
}

export async function importFromFile(): Promise<{ success: boolean; error?: string }> {
  try {
    const result = await DocumentPicker.getDocumentAsync({
      type: 'application/json',
      copyToCacheDirectory: true,
    });

    if (result.canceled || !result.assets?.[0]) {
      return { success: false, error: 'No file selected.' };
    }

    const fileUri = result.assets[0].uri;
    const file = new File(fileUri);
    const content = await file.text();

    const parsed = JSON.parse(content);
    const validated = validateImport(parsed);

    if (!validated) {
      return { success: false, error: 'Invalid backup file format.' };
    }

    await importData(validated);
    return { success: true };
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'Import failed';
    return { success: false, error: msg };
  }
}
