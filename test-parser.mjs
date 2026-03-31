import { parseResume } from "./server/resume-parser.ts";
import fs from "fs";

const pdfPath = "/home/ubuntu/upload/ResumeJOEMISHAEIL.pdf";
const pdfContent = fs.readFileSync(pdfPath);
const base64Content = pdfContent.toString("base64");

console.log("Testing resume parser with JOE MISHAEIL resume...");
console.log("File size:", pdfContent.length, "bytes");

const result = await parseResume(
  "ResumeJOEMISHAEIL.pdf",
  base64Content,
  "application/pdf"
);
console.log("\n=== FINAL RESULT ===");
console.log(JSON.stringify(result, null, 2));
