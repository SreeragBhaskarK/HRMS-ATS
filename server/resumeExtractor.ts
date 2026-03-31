import mammoth from "mammoth";

/**
 * Extract text from various resume formats (PDF, DOCX, DOC, TXT)
 * @param fileBuffer - The file buffer
 * @param mimeType - The MIME type of the file
 * @param fileName - The original file name
 * @returns Extracted text content
 */
export async function extractResumeText(
  fileBuffer: Buffer,
  mimeType: string,
  fileName: string
): Promise<string> {
  try {
    // Handle PDF files
    if (mimeType === "application/pdf" || fileName.endsWith(".pdf")) {
      return await extractPdfText(fileBuffer);
    }

    // Handle DOCX files
    if (
      mimeType ===
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
      fileName.endsWith(".docx")
    ) {
      return await extractDocxText(fileBuffer);
    }

    // Handle TXT files
    if (mimeType === "text/plain" || fileName.endsWith(".txt")) {
      return fileBuffer.toString("utf-8");
    }

    // Handle DOC files - try basic extraction
    if (mimeType === "application/msword" || fileName.endsWith(".doc")) {
      const text = extractBasicText(fileBuffer);
      if (text.length > 50) {
        return text;
      }
    }

    throw new Error(`Unsupported file format: ${mimeType}`);
  } catch (error) {
    console.error(`Error extracting text from ${fileName}:`, error);
    throw new Error(
      `Failed to extract text from resume: ${
        error instanceof Error ? error.message : "Unknown error"
      }`
    );
  }
}

/**
 * Extract text from PDF using pdf-parse
 */
async function extractPdfText(fileBuffer: Buffer): Promise<string> {
  try {
    // Import PDFParse class
    const { PDFParse } = await import("pdf-parse");

    // Create parser instance with the buffer
    const parser = new PDFParse({ data: fileBuffer });

    // Extract text from all pages
    const result = await parser.getText();
    const fullText = result.text || "";

    if (!fullText.trim()) {
      // If PDF is empty, try basic text extraction
      const basicText = extractBasicText(fileBuffer);
      if (basicText.length > 50) {
        return basicText;
      }
      throw new Error("PDF appears to be empty or unreadable");
    }

    return fullText;
  } catch (error) {
    console.error("PDF extraction error:", error);
    // Fallback to basic text extraction
    const basicText = extractBasicText(fileBuffer);
    if (basicText.length > 50) {
      return basicText;
    }
    throw new Error(
      `Failed to extract text from PDF: ${
        error instanceof Error ? error.message : "Unknown error"
      }`
    );
  }
}

/**
 * Extract text from DOCX using mammoth
 */
async function extractDocxText(fileBuffer: Buffer): Promise<string> {
  try {
    const result = await mammoth.extractRawText({ buffer: fileBuffer });
    const text = result.value || "";

    if (!text.trim()) {
      throw new Error("DOCX appears to be empty");
    }

    return text;
  } catch (error) {
    console.error("DOCX extraction error:", error);
    throw new Error(
      `Failed to extract text from DOCX: ${
        error instanceof Error ? error.message : "Unknown error"
      }`
    );
  }
}

/**
 * Extract readable ASCII text from a buffer (fallback for PDF, DOC, and other formats)
 * This extracts printable characters from the file
 */
function extractBasicText(buffer: Buffer): string {
  try {
    // Extract printable ASCII characters
    let text = "";
    for (let i = 0; i < buffer.length; i++) {
      const byte = buffer[i];
      // Include printable ASCII characters (32-126) and common whitespace
      if (
        (byte >= 32 && byte <= 126) ||
        byte === 9 ||
        byte === 10 ||
        byte === 13
      ) {
        text += String.fromCharCode(byte);
      }
    }

    // Clean up the extracted text
    return text
      .split("\n")
      .map(line => line.trim())
      .filter(line => line.length > 0)
      .join("\n");
  } catch (error) {
    console.error("Basic text extraction error:", error);
    return "";
  }
}

/**
 * Clean and normalize extracted resume text
 */
export function cleanResumeText(text: string): string {
  return text
    .split("\n")
    .map(line => line.trim())
    .filter(line => line.length > 0)
    .join("\n");
}
