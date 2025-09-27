
import React, { useRef } from 'react';
import { UploadIcon, PhotoIcon, ResetIcon } from './Icons';

interface ImageUploaderProps {
  imageUrl: string | null;
  onImageSelect: (file: File) => void;
  onReset: () => void;
}

export const ImageUploader: React.FC<ImageUploaderProps> = ({ imageUrl, onImageSelect, onReset }) => {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      onImageSelect(file);
    }
  };

  const handleDrop = (event: React.DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    event.stopPropagation();
    const file = event.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
        onImageSelect(file);
    }
  };
  
  const handleDragOver = (event: React.DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    event.stopPropagation();
  };

  const triggerFileInput = () => {
    inputRef.current?.click();
  };

  if (imageUrl) {
    return (
      <div className="w-full max-w-md relative group">
        <p className="text-sm font-semibold text-slate-300 mb-2 text-center">Your Image</p>
        <div className="aspect-video bg-slate-900 rounded-lg overflow-hidden border-2 border-slate-700 shadow-md">
            <img src={imageUrl} alt="Selected preview" className="w-full h-full object-contain" />
        </div>
        <button
          onClick={onReset}
          className="absolute -top-3 -right-3 flex items-center justify-center w-10 h-10 bg-slate-700 text-slate-200 rounded-full shadow-lg hover:bg-rose-600 hover:text-white transition-all duration-300 transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-rose-400"
          aria-label="Remove image"
        >
          <ResetIcon className="w-5 h-5" />
        </button>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md">
        <label
            htmlFor="image-upload"
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            className="w-full aspect-video cursor-pointer flex flex-col items-center justify-center p-6 border-2 border-dashed border-slate-600 rounded-lg bg-slate-800/50 hover:bg-slate-700/50 hover:border-sky-500 transition-all duration-300"
        >
            <div className="text-center">
                <UploadIcon className="mx-auto h-12 w-12 text-slate-500" />
                <p className="mt-4 text-lg font-semibold text-slate-300">
                  <span className="text-sky-400">Click to upload</span> or drag and drop
                </p>
                <p className="mt-1 text-sm text-slate-400">PNG, JPG, GIF up to 10MB</p>
            </div>
            <input 
                id="image-upload" 
                name="image-upload" 
                type="file" 
                className="sr-only"
                accept="image/*"
                onChange={handleFileChange}
                ref={inputRef}
            />
        </label>
    </div>
  );
};
