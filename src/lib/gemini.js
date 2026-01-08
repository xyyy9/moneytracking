import { GoogleGenerativeAI } from "@google/generative-ai";

const API_KEY = import.meta.env.VITE_GEMINI_API_KEY || import.meta.env.GEMINI_API_KEY;

if (!API_KEY) {
  console.warn("⚠️ No Gemini API Key found. Please set VITE_GEMINI_API_KEY or GEMINI_API_KEY in .env");
}

// Initialize Gemini
const genAI = new GoogleGenerativeAI(API_KEY);

/**
 * Analyzes a bank statement file using Gemini.
 * @param {string} base64Data - The base64 encoded file data (without prefix).
 * @param {string} mimeType - The mime type of the file (e.g., 'application/pdf', 'text/csv').
 * @returns {Promise<Object>} - The parsed transaction data.
 */
export async function analyzeStatement(base64Data, mimeType) {
  if (!API_KEY) throw new Error("Gemini API Key is missing. Please check your .env file.");

  // Use Gemini 2.5 Flash for best performance and speed
  const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

  const prompt = `
  You are an expert AI financial assistant. Your task is to extract transaction details from the provided bank statement document or CSV data.

    First, identify the ** Account Source **:
  - ** Type **: Is this a "Credit Card" or "Debit Card/Checking" ?
  - ** Name **: What is the bank or card name ? (e.g., "Chase Sapphire", "Discover it", "BoA Checking").

    Then, extract the following for EACH transaction found:
      1. Date(format as YYYY - MM - DD)
  2. Description(Simplify the merchant name, remove cryptic codes / numbers)
  3. Category(e.g., Food & Dining, Shopping, Housing, Transport, Utilities, Entertainment, Health, Services, Income, Transfer)
  4. Amount(Number.Positive for expenses.Negative for income / payments / refunds.)

  Return the result in this STRICT JSON format:
  {
    "account": {
      "type": "Credit Card" | "Debit Card",
        "name": "Bank Name"
    },
    "summary": {
      "period": "Unknown Period",
        "total_expense": 0.00
    },
    "transactions": [
      {
        "date": "YYYY-MM-DD",
        "description": "Merchant Name",
        "category": "Category Name",
        "amount": 10.50,
        "type": "Credit Card" // Inherit from account type
      }
    ]
  }

  IMPORTANT:
  - Do not include markdown formatting(like \`\`\`json). Return valid JSON text only.
  - If a transaction is a payment to the credit card itself, label category as "Transfer".
  - Ensure all dates are parsed correctly.
  - Identify if the statement is for a Credit Card (liability) or Debit/Checking (asset) account context.
  `;

  let contentParts = [prompt];

  // Handle CSV as text, others as inlineData (PDF/Image)
  if (mimeType === 'text/csv' || mimeType === 'text/plain' || mimeType === 'application/vnd.ms-excel') {
    try {
      // Decode base64 to string for text-based files
      const textContent = atob(base64Data);
      contentParts.push(`\n\nHere is the bank statement content:\n\n${textContent}`);
    } catch (e) {
      console.error("Failed to decode CSV content", e);
      throw new Error("Failed to decode CSV content");
    }
  } else {
    contentParts.push({
      inlineData: {
        data: base64Data,
        mimeType: mimeType
      }
    });
  }

  try {
    const result = await model.generateContent(contentParts);

    const response = await result.response;
    let text = response.text();

    // Clean up markdown code blocks if present
    if (text.startsWith('```json')) text = text.replace(/^```json/, '').replace(/```$/, '');
    else if (text.startsWith('```')) text = text.replace(/^```/, '').replace(/```$/, '');

    const parsed = JSON.parse(text.trim());

    // Inject account info into every transaction if available
    if (parsed.account && parsed.transactions) {
      parsed.transactions = parsed.transactions.map(t => ({
        ...t,
        accountName: parsed.account.name || "Unknown Account",
        accountType: parsed.account.type || "Unknown Type",
        // Fallback if type wasn't generated per transaction
        type: t.type || parsed.account.type || "Unknown"
      }));
    }

    return parsed;

  } catch (error) {
    console.error("Gemini Analysis Failed:", error);
    throw new Error("Failed to analyze document. " + error.message);
  }
}
