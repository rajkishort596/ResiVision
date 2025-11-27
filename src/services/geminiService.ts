import { GoogleGenAI } from "@google/genai";

const getClient = () => {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
  if (!apiKey) {
    console.warn("API Key not found in environment variables");
    return null;
  }
  return new GoogleGenAI({ apiKey });
};

export const explainResistor = async (
  resistance: string,
  tolerance: string,
  tempCoeff: string | undefined
) => {
  const client = getClient();
  if (!client) {
    return "Please configure your API Key to use the AI assistant.";
  }

  const prompt = `
    I have a resistor with the following properties:
    - Resistance: ${resistance}
    - Tolerance: ${tolerance}
    ${tempCoeff ? `- Temperature Coefficient: ${tempCoeff}` : ""}

    Please provide a brief, practical explanation of what this specific resistor value is typically used for in electronic circuits. 
    Mention if it is a standard E12/E24 value. Keep it under 3 sentences.
  `;

  try {
    const response = await client.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
    });
    return response.text;
  } catch (error) {
    console.error("Error fetching explanation:", error);
    return "Unable to analyze this resistor at the moment. Please check your connection or API key.";
  }
};
