
import React, { useState } from 'react';
import { CopyIcon, CheckIcon } from './Icons';

interface ExtractedTextViewProps {
  text: string;
  onCopy: () => void;
}

export const ExtractedTextView: React.FC<ExtractedTextViewProps> = ({ text, onCopy }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      onCopy();
      setTimeout(() => setCopied(false), 2000);
    }).catch(err => {
        console.error('Failed to copy text: ', err);
    });
  };

  return (
    <div className="w-full h-full flex flex-col">
      <div className="flex justify-between items-center mb-2">
        <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-wider">Extracted Text</h2>
        <button
          onClick={handleCopy}
          className="flex items-center gap-2 text-sm font-medium text-slate-300 hover:text-sky-400 transition-colors duration-200 px-3 py-1.5 rounded-md bg-slate-700/50 hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500"
        >
          {copied ? <CheckIcon className="w-4 h-4 text-green-400" /> : <CopyIcon className="w-4 h-4" />}
          {copied ? 'Copied!' : 'Copy'}
        </button>
      </div>
      <textarea
        readOnly
        value={text}
        className="flex-grow w-full p-4 bg-slate-900 text-slate-200 border-2 border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 transition-all duration-300 min-h-[200px] resize-none"
        placeholder="Extracted text will appear here..."
      />
    </div>
  );
};
