// Fix: Add type declaration for the chrome extension API to fix "Cannot find name 'chrome'" errors.
declare const chrome: any;

import React, { useState, useCallback } from 'react';
import { ImageUploader } from './components/ImageUploader';
import { ExtractedTextView } from './components/ExtractedTextView';
import { Notification } from './components/Notification';
import { extractTextFromImage } from './services/geminiService';
import { AppState, Status } from './types';
import { LogoIcon, SparklesIcon, LoaderIcon, SelectionIcon } from './components/Icons';

const App: React.FC = () => {
  const [appState, setAppState] = useState<AppState>({
    status: Status.IDLE,
    imageFile: null,
    imageUrl: null,
    extractedText: null,
    error: null,
  });
  const [notification, setNotification] = useState<string | null>(null);

  const handleImageSelect = (file: File) => {
    const imageUrl = URL.createObjectURL(file);
    setAppState({
      status: Status.IMAGE_SELECTED,
      imageFile: file,
      imageUrl,
      extractedText: null,
      error: null,
    });
  };

  const handleExtractText = useCallback(async () => {
    if (!appState.imageFile) return;

    setAppState(prev => ({ ...prev, status: Status.LOADING, error: null }));
    try {
      const text = await extractTextFromImage(appState.imageFile);
      setAppState(prev => ({ ...prev, status: Status.SUCCESS, extractedText: text }));
    } catch (err) {
      const error = err instanceof Error ? err.message : 'An unknown error occurred.';
      setAppState(prev => ({ ...prev, status: Status.ERROR, error }));
    }
  }, [appState.imageFile]);
  
  const handleSelectArea = () => {
    // Check if running in the context of a Chrome extension
    if (chrome && chrome.runtime && chrome.runtime.sendMessage) {
        chrome.runtime.sendMessage({ action: 'initiate-selection' }, () => {
            window.close(); // Close popup after sending message
        });
    } else {
        alert("This feature is only available in the Chrome extension.");
    }
  };

  const handleReset = () => {
    if (appState.imageUrl) {
      URL.revokeObjectURL(appState.imageUrl);
    }
    setAppState({
      status: Status.IDLE,
      imageFile: null,
      imageUrl: null,
      extractedText: null,
      error: null,
    });
  };

  const showNotification = (message: string) => {
    setNotification(message);
    setTimeout(() => {
      setNotification(null);
    }, 3000);
  };

  const isProcessing = appState.status === Status.LOADING;
  const hasResult = appState.status === Status.SUCCESS && appState.extractedText !== null;
  const showUploader = appState.status === Status.IDLE || appState.status === Status.IMAGE_SELECTED;

  return (
    <div className="flex flex-col items-center justify-center p-4 sm:p-6 lg:p-8 font-sans w-[500px] h-[600px] overflow-y-auto">
      <div className="w-full max-w-4xl mx-auto">
        <header className="text-center mb-8">
          <div className="flex items-center justify-center gap-4 mb-4">
            <LogoIcon className="w-12 h-12 text-sky-400" />
            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-sky-400 to-cyan-300">
              OCR Extractor
            </h1>
          </div>
          <p className="text-lg text-slate-400 max-w-2xl mx-auto">
            Upload an image or select an area of your screen.
          </p>
        </header>

        <main className="bg-slate-800/50 rounded-2xl shadow-2xl shadow-slate-950/50 backdrop-blur-sm border border-slate-700 p-6 sm:p-8 transition-all duration-500">
          <div className={`grid gap-8 ${hasResult ? 'lg:grid-cols-2' : 'grid-cols-1'}`}>
            <div className="flex flex-col items-center">
              {showUploader && (
                <div className='w-full'>
                    <ImageUploader 
                        imageUrl={appState.imageUrl} 
                        onImageSelect={handleImageSelect}
                        onReset={handleReset} 
                    />
                    <div className="relative flex py-5 items-center">
                        <div className="flex-grow border-t border-slate-600"></div>
                        <span className="flex-shrink mx-4 text-slate-400">OR</span>
                        <div className="flex-grow border-t border-slate-600"></div>
                    </div>
                    <button
                        onClick={handleSelectArea}
                        className="w-full flex items-center justify-center gap-3 bg-slate-700 text-white font-bold py-3 px-6 rounded-lg shadow-lg hover:bg-slate-600 focus:outline-none focus:ring-4 focus:ring-sky-400 focus:ring-opacity-50 transition-all duration-300 transform hover:scale-105"
                    >
                        <SelectionIcon className="w-5 h-5" />
                        Select Area on Page
                    </button>
                </div>
              )}

              {appState.status === Status.IMAGE_SELECTED && (
                <button
                  onClick={handleExtractText}
                  disabled={isProcessing}
                  className="mt-6 w-full max-w-xs flex items-center justify-center gap-3 bg-sky-500 text-white font-bold py-3 px-6 rounded-lg shadow-lg hover:bg-sky-600 focus:outline-none focus:ring-4 focus:ring-sky-400 focus:ring-opacity-50 transition-all duration-300 transform hover:scale-105 disabled:bg-slate-600 disabled:cursor-not-allowed disabled:scale-100"
                >
                  {isProcessing ? (
                    <>
                      <LoaderIcon className="w-5 h-5 animate-spin" />
                      Extracting...
                    </>
                  ) : (
                    <>
                      <SparklesIcon className="w-5 h-5" />
                      Extract Text from Upload
                    </>
                  )}
                </button>
              )}
            </div>

            {(hasResult || isProcessing) && (
              <div className="flex flex-col">
                {isProcessing && !hasResult && (
                    <div className="flex flex-col items-center justify-center w-full h-full min-h-[200px] bg-slate-900 rounded-lg">
                        <LoaderIcon className="w-8 h-8 animate-spin text-sky-400" />
                        <p className="mt-4 text-slate-300">Extracting text...</p>
                    </div>
                )}
                {hasResult && (
                    <ExtractedTextView 
                      text={appState.extractedText ?? ''} 
                      onCopy={() => showNotification('Text copied to clipboard!')}
                    />
                )}
              </div>
            )}

            {hasResult && !isProcessing && (
                <button
                    onClick={handleReset}
                    className="lg:col-span-2 mt-4 w-full max-w-xs mx-auto flex items-center justify-center gap-3 bg-rose-600 text-white font-bold py-3 px-6 rounded-lg shadow-lg hover:bg-rose-700 focus:outline-none focus:ring-4 focus:ring-rose-400 focus:ring-opacity-50 transition-all duration-300"
                    >
                    Start Over
                </button>
            )}

          </div>
          
          {appState.status === Status.ERROR && (
             <div className="mt-6 text-center text-red-400 bg-red-900/30 border border-red-700 p-4 rounded-lg">
                <p className="font-semibold">Extraction Failed</p>
                <p className="text-sm">{appState.error}</p>
                <button onClick={handleReset} className="mt-2 text-sm text-sky-400 hover:underline">Try again</button>
             </div>
          )}
        </main>
      </div>
      <Notification message={notification} />
    </div>
  );
};

export default App;