import { GoogleGenAI } from "@google/genai";

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

// Helper to convert a Blob (which includes File objects) to a base64 string
const blobToBase64 = (blob: Blob): Promise<string> => {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        // The result is a data URL (e.g., "data:image/jpeg;base64,L GES..."),
        // we only need the base64 part after the comma.
        resolve(reader.result.split(',')[1]);
      } else {
        reject(new Error("Failed to read blob as data URL"));
      }
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
};

// Helper to prepare a blob for the Gemini API
const blobToGenerativePart = async (blob: Blob) => {
  const base64Data = await blobToBase64(blob);
  return {
    inlineData: { data: base64Data, mimeType: blob.type },
  };
};

// Reusable function to call the Gemini API for OCR
const callGeminiForOcr = async (imagePart: { inlineData: { data: string, mimeType: string } }): Promise<string> => {
    const textPart = {
      text: "Extract all visible text from this image. Provide only the text content without any additional commentary or formatting.",
    };

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: { parts: [imagePart, textPart] },
    });
    
    return response.text.trim();
};

/**
 * Extracts text from a File object. Used by the popup UI.
 * @param {File} imageFile The image file uploaded by the user.
 * @returns {Promise<string>} The extracted text.
 */
export const extractTextFromImage = async (imageFile: File): Promise<string> => {
  try {
    const imagePart = await blobToGenerativePart(imageFile);
    return await callGeminiForOcr(imagePart);
  } catch (error) {
    console.error("Error extracting text from image file:", error);
    if (error instanceof Error) {
      throw new Error(`Failed to process image with Gemini API: ${error.message}`);
    }
    throw new Error("An unknown error occurred during text extraction.");
  }
};

/**
 * Converts a data URL string to a Blob object.
 * @param {string} dataUrl The data URL to convert.
 * @returns {Blob}
 */
const dataUrlToBlob = (dataUrl: string): Blob => {
  const parts = dataUrl.split(',');
  const mimeType = parts[0].match(/:(.*?);/)?.[1];
  if (!mimeType) {
    throw new Error("Could not determine mime type from data URL");
  }
  const bstr = atob(parts[1]);
  let n = bstr.length;
  const u8arr = new Uint8Array(n);
  while (n--) {
    u8arr[n] = bstr.charCodeAt(n);
  }
  return new Blob([u8arr], { type: mimeType });
};

/**
 * Fetches an image from a URL (http or data URL) and extracts text from it.
 * @param {string} imageUrl The URL of the image to process.
 * @returns {Promise<string>} The extracted text.
 */
export const extractTextFromImageUrl = async (imageUrl: string): Promise<string> => {
    try {
        let blob: Blob;
        if (imageUrl.startsWith('data:')) {
            blob = dataUrlToBlob(imageUrl);
        } else {
            const response = await fetch(imageUrl);
            if (!response.ok) {
                throw new Error(`Failed to fetch image: ${response.status} ${response.statusText}`);
            }
            blob = await response.blob();
        }
        const imagePart = await blobToGenerativePart(blob);
        return await callGeminiForOcr(imagePart);
    } catch (error) {
        console.error("Error extracting text from image URL:", error);
        if (error instanceof Error) {
          throw new Error(`Failed to process image from URL: ${error.message}`);
        }
        throw new Error("An unknown error occurred during text extraction from URL.");
    }
};
