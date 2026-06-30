export interface UploadResponse {
  success: boolean;
  message: string;
  data?: {
    uploadId: string;
    storagePath: string;
    width: number;
    height: number;
    previewUrl: string;
  };
  errors?: string[];
}
