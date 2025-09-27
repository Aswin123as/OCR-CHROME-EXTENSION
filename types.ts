
export enum Status {
  IDLE = 'IDLE',
  IMAGE_SELECTED = 'IMAGE_SELECTED',
  LOADING = 'LOADING',
  SUCCESS = 'SUCCESS',
  ERROR = 'ERROR',
}

export interface AppState {
  status: Status;
  imageFile: File | null;
  imageUrl: string | null;
  extractedText: string | null;
  error: string | null;
}
