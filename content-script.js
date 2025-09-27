// This script is injected into the page to handle the selection UI.

(() => {
  // Prevent script from running multiple times
  if (document.getElementById('ocr-selection-overlay')) {
    return;
  }

  const overlay = document.createElement('div');
  overlay.id = 'ocr-selection-overlay';
  document.body.appendChild(overlay);

  const selectionBox = document.createElement('div');
  selectionBox.id = 'ocr-selection-box';
  document.body.appendChild(selectionBox);

  let startX = 0, startY = 0;
  let isSelecting = false;

  const cleanup = () => {
    overlay.remove();
    selectionBox.remove();
    document.body.style.cursor = 'default';
    window.removeEventListener('mousedown', handleMouseDown);
    window.removeEventListener('mousemove', handleMouseMove);
    window.removeEventListener('mouseup', handleMouseUp);
  };

  const handleMouseDown = (e) => {
    e.preventDefault();
    isSelecting = true;
    startX = e.clientX;
    startY = e.clientY;
    selectionBox.style.left = `${startX}px`;
    selectionBox.style.top = `${startY}px`;
    selectionBox.style.width = '0px';
    selectionBox.style.height = '0px';
    selectionBox.style.display = 'block';
  };

  const handleMouseMove = (e) => {
    if (!isSelecting) return;
    const currentX = e.clientX;
    const currentY = e.clientY;

    const width = Math.abs(currentX - startX);
    const height = Math.abs(currentY - startY);
    const newX = Math.min(startX, currentX);
    const newY = Math.min(startY, currentY);

    selectionBox.style.left = `${newX}px`;
    selectionBox.style.top = `${newY}px`;
    selectionBox.style.width = `${width}px`;
    selectionBox.style.height = `${height}px`;
  };

  const handleMouseUp = (e) => {
    if (!isSelecting) return;
    isSelecting = false;
    
    const rect = selectionBox.getBoundingClientRect();

    // Only capture if the selection is a meaningful size
    if (rect.width > 10 && rect.height > 10) {
      // Hide the selection UI before taking the screenshot
      overlay.style.display = 'none';
      selectionBox.style.display = 'none';

      // Send a message to the background script to capture the visible tab
      // We add a small delay to ensure the DOM has updated and the selection box is hidden
      setTimeout(() => {
        chrome.runtime.sendMessage({
          action: 'capture-area',
          area: {
            x: rect.left,
            y: rect.top,
            width: rect.width,
            height: rect.height,
          }
        });
        cleanup();
      }, 50);

    } else {
      cleanup();
    }
  };

  document.body.style.cursor = 'crosshair';
  window.addEventListener('mousedown', handleMouseDown);
  window.addEventListener('mousemove', handleMouseMove);
  window.addEventListener('mouseup', handleMouseUp);

  // Listen for message from background script to crop the image
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'crop-image') {
      const { dataUrl, area } = message;
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        // Account for device pixel ratio for high-res screens
        const dpr = window.devicePixelRatio || 1;
        canvas.width = area.width * dpr;
        canvas.height = area.height * dpr;

        if (ctx) {
            ctx.drawImage(
                img,
                area.x * dpr, area.y * dpr, // source x, y
                area.width * dpr, area.height * dpr, // source width, height
                0, 0, // destination x, y
                canvas.width, canvas.height // destination width, height
            );
            const croppedDataUrl = canvas.toDataURL('image/png');
            chrome.runtime.sendMessage({ action: 'process-cropped-image', dataUrl: croppedDataUrl });
        }
      };
      img.src = dataUrl;
    }
  });

})();
