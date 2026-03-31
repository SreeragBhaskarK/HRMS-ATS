import { invokeLLM } from "./_core/llm";
import { extractResumeText, cleanResumeText } from "./resumeExtractor";

export interface ResumeData {
  name?: string;
  email?: string;
  phone?: string;
  currentTitle?: string;
  currentCompany?: string;
  yearsExperience?: number;
  location?: string;
  expectedSalary?: string;
  availability?: string;
  skills?: string[];
  education?: string;
  certifications?: string[];
}

/**
 * Extract email addresses using regex pattern
 */
function extractEmails(text: string): string[] {
  const emailPattern = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
  return Array.from(new Set(text.match(emailPattern) || []));
}

/**
 * Extract phone numbers using regex patterns
 */
function extractPhones(text: string): string[] {
  const patterns = [
    /\+?1?\s*\(?([0-9]{3})\)?[\s.-]?([0-9]{3})[\s.-]?([0-9]{4})/g, // US format
    /\+?([0-9]{1,3})[\s.-]?([0-9]{1,14})/g, // International format
    /\(?([0-9]{3})\)?[\s.-]?([0-9]{3})[\s.-]?([0-9]{4})/g, // Variations
  ];

  const phones = new Set<string>();
  for (const pattern of patterns) {
    let match;
    // Reset regex lastIndex for global patterns
    pattern.lastIndex = 0;
    while ((match = pattern.exec(text)) !== null) {
      const phone = match[0].trim();
      // Filter out likely false positives (too short or too long)
      if (
        phone.replace(/\D/g, "").length >= 7 &&
        phone.replace(/\D/g, "").length <= 15
      ) {
        phones.add(phone);
      }
    }
  }
  return Array.from(phones);
}

/**
 * Extract job title and company from experience section using regex
 */
function extractJobInfo(text: string): {
  title?: string;
  company?: string;
  location?: string;
} {
  // Look for patterns like "Job Title at Company Name" or "Job Title | Company"
  const jobPatterns = [
    /(?:^|\n)\s*([A-Z][A-Za-z\s&\-\.]+?)\s+(?:at|@)\s+([A-Z][A-Za-z0-9\s&\-\.]+?)(?:\n|,|$)/m,
    /(?:^|\n)\s*([A-Z][A-Za-z\s&\-\.]+?)\s*\|\s*([A-Z][A-Za-z0-9\s&\-\.]+?)(?:\n|$)/m,
  ];

  let title: string | undefined;
  let company: string | undefined;

  for (const pattern of jobPatterns) {
    const match = text.match(pattern);
    if (match && match[1] && match[2]) {
      title = match[1].trim();
      company = match[2].trim();
      break;
    }
  }

  // Extract location (City, State pattern)
  const locationPattern =
    /([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*),\s*([A-Z]{2}|[A-Z][a-z]+)/;
  const locationMatch = text.match(locationPattern);
  const location = locationMatch
    ? `${locationMatch[1]}, ${locationMatch[2]}`
    : undefined;

  return { title, company, location };
}

/**
 * Extract skills from text
 */
function extractSkills(text: string): string[] {
  const skillsSection = text.match(
    /(?:skills?|technical\s+skills?|core\s+competencies?)[:\s]*([^\n]*(?:\n[^\n]*)*?)(?=\n\n|\n[A-Z]|$)/im
  );

  if (!skillsSection || !skillsSection[1]) {
    return [];
  }

  const skillsText = skillsSection[1];
  // Split by comma, semicolon, or newline and clean up
  const skills = skillsText
    .split(/[,;•\n]/)
    .map(s => s.trim())
    .filter(s => s.length > 0 && s.length < 50)
    .slice(0, 20); // Limit to 20 skills

  return skills;
}

/**
 * Extract education info
 */
function extractEducation(text: string): {
  degree?: string;
  university?: string;
  year?: number;
} {
  const educationSection = text.match(
    /(?:education|academic|degree)[:\s]*([^\n]*(?:\n[^\n]*)*?)(?=\n\n|\n[A-Z]|$)/im
  );

  if (!educationSection) {
    return {};
  }

  const eduText = educationSection[1];

  // Extract degree
  const degreePattern =
    /(bachelor|master|phd|associate|diploma|certificate|b\.?s\.?|m\.?s\.?|b\.?a\.?|m\.?a\.?|b\.?e\.?|m\.?e\.?)/i;
  const degreeMatch = eduText.match(degreePattern);
  const degree = degreeMatch ? degreeMatch[1] : undefined;

  // Extract university name (usually capitalized words)
  const universityPattern =
    /(?:from|at|,\s*)([A-Z][A-Za-z\s&\-\.]+(?:University|College|Institute|School))/;
  const universityMatch = eduText.match(universityPattern);
  const university = universityMatch ? universityMatch[1].trim() : undefined;

  // Extract year
  const yearPattern = /(?:20\d{2}|19\d{2})/;
  const yearMatch = eduText.match(yearPattern);
  const year = yearMatch ? parseInt(yearMatch[0]) : undefined;

  return { degree, university, year };
}

/**
 * Parse a single resume using LLM with enhanced extraction and fallback logic
 */
export async function parseResume(
  filename: string,
  base64Content: string,
  mimeType: string = "application/octet-stream"
): Promise<{ success: boolean; data?: ResumeData; error?: string }> {
  try {
    // Decode base64 content
    const buffer = Buffer.from(base64Content, "base64");

    // Extract text from resume using appropriate parser
    let text = "";
    try {
      text = await extractResumeText(buffer, mimeType, filename);
      text = cleanResumeText(text).substring(0, 8000);
    } catch (extractError) {
      console.warn(
        `Text extraction failed for ${filename}, attempting fallback:`,
        extractError
      );
      // Fallback: treat as UTF-8 string
      text = buffer.toString("utf-8").substring(0, 8000);
    }

    // Pre-extract emails and phones using regex for better accuracy
    const extractedEmails = extractEmails(text);
    const extractedPhones = extractPhones(text);

    // Pre-extract job info, skills, and education using regex
    const jobInfo = extractJobInfo(text);
    const skillsFromRegex = extractSkills(text);
    const educationFromRegex = extractEducation(text);

    // Use LLM to extract structured data
    console.log(
      "[Resume Parser] Sending request to LLM with resume text length:",
      text.length
    );
    console.log("[Resume Parser] Pre-extracted emails:", extractedEmails);
    console.log("[Resume Parser] Pre-extracted phones:", extractedPhones);
    console.log("[Resume Parser] Pre-extracted job info:", jobInfo);
    console.log("[Resume Parser] Pre-extracted skills:", skillsFromRegex);
    console.log("[Resume Parser] Pre-extracted education:", educationFromRegex);

    const response = await invokeLLM({
      messages: [
        {
          role: "system",
          content: `You are an expert resume parser. Extract information from resumes and return ONLY a valid JSON object.

FIELDS TO EXTRACT:
- name: Full name
- email: Email address
- phone: Phone number
- currentTitle: Most recent job title
- currentCompany: Most recent company
- location: City, State
- yearsExperience: Total years of experience (number)
- skills: Array of skills
- degree: Degree type
- university: University name
- graduationYear: Graduation year (number)
- expectedSalary: Salary or range
- availability: Notice period or start date
- certifications: Array of certifications

IMPORTANT: Return ONLY valid JSON. No markdown, no explanation. Include all fields you can find.`,
        },
        {
          role: "user",
          content: `Extract information from this resume and return ONLY JSON:

${text}

Return ONLY valid JSON object with all fields you can extract. No markdown, no explanation.`,
        },
      ],
    });

    const content = response.choices[0]?.message?.content as any;
    if (!content) {
      return { success: false, error: "No response from LLM" };
    }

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

    console.log("[Resume Parser] Raw LLM Response:", contentStr);

    // Strip markdown code blocks if present
    let cleanedStr = contentStr.trim();
    if (cleanedStr.startsWith("```json")) {
      cleanedStr = cleanedStr.substring(7); // Remove ```json
    } else if (cleanedStr.startsWith("```")) {
      cleanedStr = cleanedStr.substring(3); // Remove ```
    }
    if (cleanedStr.endsWith("```")) {
      cleanedStr = cleanedStr.substring(0, cleanedStr.length - 3); // Remove trailing ```
    }
    cleanedStr = cleanedStr.trim();

    console.log(
      "[Resume Parser] Cleaned response:",
      cleanedStr.substring(0, 200)
    );

    let parsed: any = {};
    try {
      parsed = JSON.parse(cleanedStr);
    } catch (parseError) {
      console.warn(
        "[Resume Parser] JSON parse error, using fallback extraction:",
        parseError
      );
      console.warn(
        "[Resume Parser] Failed to parse:",
        cleanedStr.substring(0, 500)
      );
      // If JSON parsing fails, we'll use regex extraction below
      parsed = {};
    }

    console.log(
      "[Resume Parser] Parsed Data:",
      JSON.stringify(parsed, null, 2)
    );

    // Fallback to regex extraction for missing fields
    let finalEmail = parsed.email || extractedEmails[0];
    let finalPhone = parsed.phone || extractedPhones[0];
    let finalTitle = parsed.currentTitle || jobInfo.title;
    let finalCompany = parsed.currentCompany || jobInfo.company;
    let finalLocation = parsed.location || jobInfo.location;
    let finalSkills =
      parsed.skills && Array.isArray(parsed.skills) && parsed.skills.length > 0
        ? parsed.skills
        : skillsFromRegex;
    let finalDegree = parsed.degree || educationFromRegex.degree;
    let finalUniversity = parsed.university || educationFromRegex.university;
    let finalGraduationYear = parsed.graduationYear || educationFromRegex.year;

    console.log("[Resume Parser] Final extracted fields:");
    console.log("  - name:", parsed.name);
    console.log("  - email:", finalEmail);
    console.log("  - phone:", finalPhone);
    console.log("  - currentTitle:", finalTitle);
    console.log("  - currentCompany:", finalCompany);
    console.log("  - yearsExperience:", parsed.yearsExperience);
    console.log("  - location:", finalLocation);
    console.log("  - skills:", finalSkills);
    console.log("  - degree:", finalDegree);
    console.log("  - university:", finalUniversity);
    console.log("  - graduationYear:", finalGraduationYear);

    return {
      success: true,
      data: {
        name: parsed.name,
        email: finalEmail,
        phone: finalPhone,
        currentTitle: finalTitle,
        currentCompany: finalCompany,
        yearsExperience: parsed.yearsExperience,
        location: finalLocation,
        expectedSalary: parsed.expectedSalary,
        availability: parsed.availability,
        skills: finalSkills || [],
        education: parsed.education,
        certifications: parsed.certifications || [],
        degree: finalDegree,
        university: finalUniversity,
        graduationYear: finalGraduationYear,
      },
    };
  } catch (err) {
    const error = err instanceof Error ? err.message : "Unknown error";
    return { success: false, error };
  }
}

/**
 * Parse multiple resumes in parallel
 */
export async function parseResumesParallel(
  files: Array<{ filename: string; content: string; mimeType: string }>
): Promise<Array<{ success: boolean; data?: ResumeData; error?: string }>> {
  // Parse all resumes in parallel with concurrency control
  const results: Array<{
    success: boolean;
    data?: ResumeData;
    error?: string;
  }> = [];
  const concurrency = 5; // Process 5 resumes at a time

  for (let i = 0; i < files.length; i += concurrency) {
    const batch = files.slice(i, i + concurrency);
    const batchResults = await Promise.all(
      batch.map(f => parseResume(f.filename, f.content, f.mimeType))
    );
    results.push(...batchResults);
  }

  return results;
}
