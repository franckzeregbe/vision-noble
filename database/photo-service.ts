export class PhotoService {
  private readonly PHOTO_DIR = 'photos';

  async savePhoto(base64Data: string, entityType: string, entityId: string): Promise<string> {
    const filename = `${entityType}_${entityId}_${Date.now()}.jpg`;
    const filepath = `${this.PHOTO_DIR}/${filename}`;

    try {
      const binaryString = atob(base64Data.split(',')[1] || base64Data);
      const bytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }

      if (window.FileSystem && window.FileSystem.writeFile) {
        await this.ensureDirectory();
        await FileSystem.writeFile({
          path: filepath,
          data: new Blob([bytes]),
          directory: 'documents'
        });
      } else if (window.cordova?.file) {
        const dirPath = `${cordova.file.documentsDirectory}${this.PHOTO_DIR}/`;
        await this.ensureDirectoryCordova(dirPath);
        await this.writeFileCordova(dirPath + filename, bytes);
      }

      return filepath;
    } catch (error) {
      console.error('Failed to save photo:', error);
      throw error;
    }
  }

  async getPhotoPath(relativePath: string): Promise<string | null> {
    if (!relativePath) return null;

    try {
      if (window.cordova?.file) {
        return `${cordova.file.documentsDirectory}${relativePath}`;
      }
      return relativePath;
    } catch {
      return null;
    }
  }

  async deletePhoto(relativePath: string): Promise<void> {
    if (!relativePath) return;

    try {
      if (window.FileSystem && window.FileSystem.deleteFile) {
        await FileSystem.deleteFile({ path: relativePath, directory: 'documents' });
      }
    } catch (error) {
      console.warn('Failed to delete photo:', error);
    }
  }

  private async ensureDirectory(): Promise<void> {
    try {
      await FileSystem.mkdir({ path: this.PHOTO_DIR, directory: 'documents', recursive: true });
    } catch (error) {
      console.warn('Directory may already exist:', error);
    }
  }

  private async ensureDirectoryCordova(dirPath: string): Promise<void> {
    return new Promise((resolve, reject) => {
      window.resolveLocalFileSystemURL(dirPath, resolve, () => {
        window.resolveLocalFileSystemURL(cordova.file.documentsDirectory, (dirEntry: any) => {
          dirEntry.getDirectory(this.PHOTO_DIR, { create: true, exclusive: false }, resolve, reject);
        }, reject);
      });
    });
  }

  private writeFileCordova(path: string, data: Uint8Array): Promise<void> {
    return new Promise((resolve, reject) => {
      window.resolveLocalFileSystemURL(cordova.file.documentsDirectory, (dirEntry: any) => {
        dirEntry.getFile(path, { create: true }, (fileEntry: any) => {
          fileEntry.createWriter((writer: any) => {
            const blob = new Blob([data]);
            writer.write(blob);
            writer.onwriteend = () => resolve();
            writer.onerror = reject;
          }, reject);
        }, reject);
      }, reject);
    });
  }

  async generateThumbnail(base64Data: string, maxSize: number = 200): Promise<string> {
    const img = await this.createImageBitmap(this.dataURLtoBlob(base64Data));
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    let { width, height } = img;
    if (width > height) {
      if (width > maxSize) {
        height = Math.round((height * maxSize) / width);
        width = maxSize;
      }
    } else {
      if (height > maxSize) {
        width = Math.round((width * maxSize) / height);
        height = maxSize;
      }
    }

    canvas.width = width;
    canvas.height = height;
    ctx?.drawImage(img, 0, 0, width, height);

    return canvas.toDataURL('image/jpeg', 0.7);
  }

  private dataURLtoBlob(dataURL: string): Blob {
    const parts = dataURL.split(';base64,');
    const contentType = parts[0].split(':')[1];
    const byteCharacters = atob(parts[1]);
    const byteArrays = [];

    for (let offset = 0; offset < byteCharacters.length; offset += 512) {
      const slice = byteCharacters.slice(offset, offset + 512);
      const byteNumbers = new Array(slice.length);
      for (let i = 0; i < slice.length; i++) {
        byteNumbers[i] = slice.charCodeAt(i);
      }
      byteArrays.push(new Uint8Array(byteNumbers));
    }

    return new Blob(byteArrays, { type: contentType });
  }

  getFileSize(base64Data: string): number {
    const head = base64Data.replace(/^data:image\/\w+;base64,/, '');
    return Math.round((head.length * 3) / 4);
  }
}

export const photoService = new PhotoService();