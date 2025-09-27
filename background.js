import { extractTextFromImageUrl } from './services/geminiService.js';

// --- Context Menu Setup ---
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: 'extract-text-from-image',
    title: 'Extract Text from Image',
    contexts: ['image']
  });
});

// A minimal SVG icon as a data URI for notifications.
const ICON_DATA_URL = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIGhlaWdodD0iMjQiIHZpZXdCb3g9IjAgMCAyNCAyNCIgd2lkdGg9IjI0IiBmaWxsPSIjZmZmZmZmIj48cGF0aCBkPSJNMCAwaDI0djI0SDBWMHptMCAwaDI0djI0SDBWMHoiIGZpbGw9Im5vbmUiLz48cGF0aCBkPSJNMjAgNEg0Yy0xLjEgMC0xLjk5LjktMS45OSAyTDIgMThjMCAxLjEuOSAyIDIgMmgxNmMxLjEgMCAyLS45IDItMlY2YzAtMS4xLS45LTItMi0yem0wIDE0SDRWN2w4IDUgOC01djExek0xMiA5TDQgNmgxNkwxMiA5eiIvPjwvc3ZnPg==';

// --- Main Logic Handler ---
const handleExtraction = async (imageUrl, tabId) => {
  try {
    const extractedText = await extractTextFromImageUrl(imageUrl);
    if (extractedText && extractedText.trim().length > 0) {
      await chrome.scripting.executeScript({
        target: { tabId: tabId },
        func: copyTextToClipboard,
        args: [extractedText]
      });
      showNotification('Text Extracted!', 'The extracted text has been copied to your clipboard.');
    } else {
      showNotification('Extraction Complete', 'No text was found in the image.');
    }
  } catch (error) {
    console.error('Error during text extraction:', error);
    const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred. Check the service worker console.';
    showNotification('Extraction Failed', errorMessage);
  }
};

// --- Listeners ---

// Listener for the context menu item click.
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'extract-text-from-image' && info.srcUrl && tab?.id) {
    handleExtraction(info.srcUrl, tab.id);
  }
});

// Listener for messages from the popup or content scripts.
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  // Must return true to indicate you wish to send a response asynchronously
  const tabId = sender.tab?.id;
  if (!tabId) return false;

  if (message.action === 'initiate-selection') {
    chrome.scripting.insertCSS({ target: { tabId }, files: ['content-script.css'] });
    chrome.scripting.executeScript({ target: { tabId }, files: ['content-script.js'] });
    sendResponse({ status: 'initiated' });
  } else if (message.action === 'capture-area') {
    chrome.tabs.captureVisibleTab(null, { format: 'png' }, (dataUrl) => {
      if (chrome.runtime.lastError) {
        console.error(chrome.runtime.lastError.message);
        showNotification('Capture Failed', 'Could not capture the screen. Please try again.');
        return;
      }
      // Send the full screenshot and coords back to the content script for cropping
      chrome.tabs.sendMessage(tabId, {
          action: 'crop-image',
          dataUrl: dataUrl,
          area: message.area
      });
    });
  } else if (message.action === 'process-cropped-image') {
    handleExtraction(message.dataUrl, tabId);
  }
  return true;
});


// --- Helper Functions ---

function showNotification(title, message) {
  chrome.notifications.create('', {
    type: 'basic',
    iconUrl: ICON_DATA_URL,
    title: title,
    message: message
  });
}

/**
 * This function is injected into the active tab's content to copy text to the clipboard.
 * @param {string} text - The text to be copied to the clipboard.
 */
function copyTextToClipboard(text) {
  navigator.clipboard.writeText(text).catch(err => {
    console.error('Failed to copy text to clipboard in content script:', err);
  });
}
