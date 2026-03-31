import { invokeLLM } from "./_core/llm";
import { extractResumeText, cleanResumeText } from "./resumeExtractor";

/**
 * Extracted resume data structure
 */
export interface ParsedResumeData {
  // Lead Information
  name?: string;
  email?: string;
  phone?: string;
  company?: string;
  website?: string;
  position?: string;

  // General Information
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  zipCode?: string;

  // Custom Fields
  bsYear?: string;
  msYear?: string;
  visaStatus?: string;
  yearOfExperience?: string;
  technology?: string;
  teamLead?: string;
  dayMarketing?: string;
  trainer?: string;
  onboardingMonth?: string;
  testingHappyFlow?: string;
  minCommittedIncome?: string;
  openToRelocate?: string;

  // Additional Fields
  status?: string;
  source?: string;
  tags?: string[];

  // Raw resume text for reference
  rawText?: string;
}

/**
 * Extract basic info using regex patterns as fallback
 */
function extractBasicInfo(text: string): Partial<ParsedResumeData> {
  const data: Partial<ParsedResumeData> = {};

  // Extract email
  const emailMatch = text.match(
    /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/
  );
  if (emailMatch) data.email = emailMatch[0];

  // Extract phone
  const phoneMatch = text.match(
    /\+?1?\s*\(?([0-9]{3})\)?[\s.-]?([0-9]{3})[\s.-]?([0-9]{4})/
  );
  if (phoneMatch) data.phone = phoneMatch[0];

  // Extract name (usually first line or after "Name:" label)
  const nameMatch = text.match(/(?:^|\n)([A-Z][a-z]+ [A-Z][a-z]+)(?:\n|,|$)/m);
  if (nameMatch) data.name = nameMatch[1];

  // Extract years of experience
  const expMatch = text.match(
    /(\d+)\s*(?:years?|yrs?)\s+(?:of\s+)?(?:professional\s+)?experience/i
  );
  if (expMatch) data.yearOfExperience = expMatch[1];

  // Extract company
  const companyMatch = text.match(
    /(?:at|@)\s+([A-Z][A-Za-z0-9\s&\-\.]+?)(?:\n|,|$)/m
  );
  if (companyMatch) data.company = companyMatch[1].trim();

  // Extract position/title
  const positionMatch = text.match(/(?:Title|Position|Role)[\s:]*([^\n]+)/i);
  if (positionMatch) data.position = positionMatch[1].trim();

  // Extract visa status
  const visaMatch = text.match(/(?:visa\s+status|visa)[\s:]*([^\n]+)/i);
  if (visaMatch) data.visaStatus = visaMatch[1].trim();

  // Extract education
  const bsMatch = text.match(/(?:bachelor|b\.s\.|bs|b\.a\.|ba)[\s:]*([^\n]+)/i);
  if (bsMatch) data.bsYear = bsMatch[1].trim();

  const msMatch = text.match(/(?:master|m\.s\.|ms|m\.a\.|ma)[\s:]*([^\n]+)/i);
  if (msMatch) data.msYear = msMatch[1].trim();

  // Extract skills/technology
  const skillsMatch = text.match(
    /(?:skills?|technologies?|technical\s+skills?)[\s:]*([^\n]+(?:\n[^\n]+)*?)(?=\n\n|\n[A-Z]|$)/i
  );
  if (skillsMatch) data.technology = skillsMatch[1].trim().replace(/\n/g, ", ");

  return data;
}

/**
 * Parse resume file using LLM with fallback to regex
 * Supports PDF, DOC, DOCX via text extraction first
 */
export async function parseResumeWithLLM(
  fileContent: Buffer,
  mimeType: string
): Promise<ParsedResumeData> {
  try {
    // First, extract text from the file
    console.log("[Resume Parser] Extracting text from file...");
    const text = await extractResumeText(fileContent, mimeType, "resume");
    const cleanedText = cleanResumeText(text);

    console.log("[Resume Parser] Extracted text length:", cleanedText.length);

    // Limit text to 4000 characters to avoid API issues
    const truncatedText = cleanedText.substring(0, 4000);

    try {
      // Call LLM with simple text-based prompt (no file_url to avoid API issues)
      const response = await invokeLLM({
        messages: [
          {
            role: "system",
            content: `You are a resume parser. Extract candidate information and return ONLY valid JSON. Include only fields you find in the resume.`,
          },
          {
            role: "user",
            content: `Extract information from this resume text and return ONLY JSON (no markdown, no explanation):

${truncatedText}

Return JSON with these fields (only include fields found): name, email, phone, company, position, address, city, state, country, zipCode, bsYear, msYear, visaStatus, yearOfExperience, technology, teamLead, dayMarketing, trainer, onboardingMonth, testingHappyFlow, minCommittedIncome, openToRelocate`,
          },
        ],
      });

      // Extract JSON from response - handle both string and array responses
      let content = response.choices[0]?.message?.content;
      if (!content) {
        throw new Error("No response from LLM");
      }

      // Normalize content to string
      let contentStr = "";
      if (typeof content === "string") {
        contentStr = content;
      } else if (
        Array.isArray(content) &&
        content.length > 0 &&
        "text" in content[0]
      ) {
        contentStr = (content[0] as any).text;
      } else {
        contentStr = JSON.stringify(content);
      }

      console.log(
        "[Resume Parser] LLM Response:",
        contentStr.substring(0, 200)
      );

      // Parse JSON response
      let parsedData: ParsedResumeData;
      try {
        // Strip markdown code blocks if present
        let cleanedStr = contentStr.trim();
        if (cleanedStr.startsWith("```json")) {
          cleanedStr = cleanedStr.substring(7);
        } else if (cleanedStr.startsWith("```")) {
          cleanedStr = cleanedStr.substring(3);
        }
        if (cleanedStr.endsWith("```")) {
          cleanedStr = cleanedStr.substring(0, cleanedStr.length - 3);
        }
        cleanedStr = cleanedStr.trim();

        parsedData = JSON.parse(cleanedStr);
      } catch (e) {
        console.warn("Failed to parse LLM JSON, using regex fallback:", e);
        // Fall back to regex extraction
        parsedData = extractBasicInfo(cleanedText);
      }

      // Set default source as "Resume"
      parsedData.source = "Resume";
      parsedData.status = "open";
      parsedData.rawText = cleanedText;

      return parsedData;
    } catch (llmError) {
      console.warn(
        "LLM parsing failed, falling back to regex extraction:",
        llmError
      );
      // Fall back to regex-based extraction
      const basicData = extractBasicInfo(cleanedText);
      basicData.source = "Resume";
      basicData.status = "open";
      basicData.rawText = cleanedText;
      return basicData;
    }
  } catch (error) {
    console.error("Resume parsing error:", error);
    throw new Error(`Failed to parse resume: ${(error as Error).message}`);
  }
}

/**
 * Convert value to string, handling arrays and objects
 */
function normalizeToString(value: any): string | undefined {
  if (!value) return undefined;
  if (typeof value === "string") return value;
  if (Array.isArray(value)) {
    // Join array elements with comma
    return value.filter((v: any) => v).join(", ");
  }
  if (typeof value === "object") {
    // Convert object to string
    return JSON.stringify(value);
  }
  return String(value);
}

/**
 * Map parsed resume data to lead form fields
 * Handles dynamic custom fields and normalizes all values to strings
 */
export function mapResumeDataToLeadFields(
  parsedData: ParsedResumeData,
  customFieldDefinitions?: Array<{ id: number; name: string; label: string }>
): Record<string, any> {
  const mapped: Record<string, any> = {};

  // Standard lead fields - normalize to strings
  if (parsedData.name) mapped.name = normalizeToString(parsedData.name);
  if (parsedData.email) mapped.email = normalizeToString(parsedData.email);
  if (parsedData.phone) mapped.phone = normalizeToString(parsedData.phone);
  if (parsedData.company)
    mapped.company = normalizeToString(parsedData.company);
  if (parsedData.website)
    mapped.website = normalizeToString(parsedData.website);
  if (parsedData.position)
    mapped.position = normalizeToString(parsedData.position);

  // General information fields - normalize to strings
  if (parsedData.address)
    mapped.address = normalizeToString(parsedData.address);
  if (parsedData.city) mapped.city = normalizeToString(parsedData.city);
  if (parsedData.state) mapped.state = normalizeToString(parsedData.state);
  if (parsedData.country)
    mapped.country = normalizeToString(parsedData.country);
  if (parsedData.zipCode)
    mapped.zipCode = normalizeToString(parsedData.zipCode);

  // Custom fields - normalize to strings
  if (parsedData.bsYear) mapped.bsYear = normalizeToString(parsedData.bsYear);
  if (parsedData.msYear) mapped.msYear = normalizeToString(parsedData.msYear);
  if (parsedData.visaStatus)
    mapped.visaStatus = normalizeToString(parsedData.visaStatus);
  if (parsedData.yearOfExperience)
    mapped.yearOfExperience = normalizeToString(parsedData.yearOfExperience);
  if (parsedData.technology)
    mapped.technology = normalizeToString(parsedData.technology);
  if (parsedData.teamLead)
    mapped.teamLead = normalizeToString(parsedData.teamLead);
  if (parsedData.dayMarketing)
    mapped.dayMarketing = normalizeToString(parsedData.dayMarketing);
  if (parsedData.trainer)
    mapped.trainer = normalizeToString(parsedData.trainer);
  if (parsedData.onboardingMonth)
    mapped.onboardingMonth = normalizeToString(parsedData.onboardingMonth);
  if (parsedData.testingHappyFlow)
    mapped.testingHappyFlow = normalizeToString(parsedData.testingHappyFlow);
  if (parsedData.minCommittedIncome)
    mapped.minCommittedIncome = normalizeToString(
      parsedData.minCommittedIncome
    );
  if (parsedData.openToRelocate)
    mapped.openToRelocate = normalizeToString(parsedData.openToRelocate);

  // Additional fields
  if (parsedData.status) mapped.status = normalizeToString(parsedData.status);
  if (parsedData.source) mapped.source = normalizeToString(parsedData.source);
  if (parsedData.tags) mapped.tags = parsedData.tags; // Keep as array for tags

  // Map custom fields dynamically if provided - normalize to strings
  if (customFieldDefinitions && customFieldDefinitions.length > 0) {
    for (const fieldDef of customFieldDefinitions) {
      const fieldKey = fieldDef.name;
      if (parsedData[fieldKey as keyof ParsedResumeData]) {
        mapped[fieldKey] = normalizeToString(
          parsedData[fieldKey as keyof ParsedResumeData]
        );
      }
    }
  }

  return mapped;
}
