export interface EmailTemplate {
  id: string;
  name: string;
  subject: string;
  body: string;
  description?: string;
}

export const EMAIL_TEMPLATES: EmailTemplate[] = [
  {
    id: "follow-up",
    name: "Follow-up",
    subject: "Following up on your inquiry",
    body: `Hi {{leadName}},

I wanted to follow up regarding your inquiry. I believe we can provide great value to {{company}}.

Would you be available for a quick call this week?

Best regards`,
    description: "General follow-up email for leads",
  },
  {
    id: "offer",
    name: "Offer",
    subject: "Special Offer for {{company}}",
    body: `Hi {{leadName}},

We have a special offer for {{company}} that I think you'll be interested in. This limited-time opportunity could significantly benefit your organization.

Let's discuss how we can help. Are you available for a brief meeting?

Best regards`,
    description: "Send when making a special offer to a lead",
  },
  {
    id: "rejection",
    name: "Rejection",
    subject: "Thank you for your interest",
    body: `Hi {{leadName}},

Thank you for your interest in working with us. After careful consideration, we've decided to move forward with other candidates at this time.

We appreciate your time and wish you the best in your endeavors.

Best regards`,
    description: "Professional rejection email for leads",
  },
  {
    id: "meeting-confirmation",
    name: "Meeting Confirmation",
    subject: "Meeting Confirmation - {{leadName}}",
    body: `Hi {{leadName}},

Thank you for confirming our meeting. I'm looking forward to speaking with you.

Here are the details:
- Time: [Add meeting time]
- Duration: 30 minutes
- Link: [Add meeting link]

Please let me know if you have any questions.

Best regards`,
    description: "Confirm scheduled meeting with a lead",
  },
  {
    id: "proposal",
    name: "Proposal",
    subject: "Proposal for {{company}}",
    body: `Hi {{leadName}},

Thank you for the opportunity to work with {{company}}. I've attached a detailed proposal based on our discussion.

Please review and let me know if you have any questions or would like to discuss further.

Looking forward to your feedback.

Best regards`,
    description: "Send proposal to interested leads",
  },
  {
    id: "thank-you",
    name: "Thank You",
    subject: "Thank you for your time",
    body: `Hi {{leadName}},

Thank you for taking the time to speak with me today. I really appreciated learning more about {{company}} and your needs.

I'll follow up with the information we discussed shortly.

Best regards`,
    description: "Thank you email after a meeting",
  },
];

export function replaceTemplateVariables(
  text: string,
  variables: Record<string, string>
): string {
  let result = text;
  Object.entries(variables).forEach(([key, value]) => {
    result = result.replace(new RegExp(`{{${key}}}`, "g"), value || "");
  });
  return result;
}
