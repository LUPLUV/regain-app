"use server"

import { GoogleGenerativeAI } from "@google/generative-ai"

import type { FoodAnalysisResult } from "@/types/dashboard"

const MODEL_NAME = "gemini-3.5-flash"

function getApiKey() {
  const apiKey =
    process.env.GOOGLE_GENERATIVE_AI_API_KEY ?? process.env.GEMINI_API_KEY

  if (!apiKey) {
    throw new Error("Missing GOOGLE_GENERATIVE_AI_API_KEY or GEMINI_API_KEY")
  }

  return apiKey
}

function parseFoodResult(rawText: string): FoodAnalysisResult {
  const jsonText = rawText
    .replace(/```json/g, "")
    .replace(/```/g, "")
    .trim()
  const parsed = JSON.parse(jsonText) as Partial<FoodAnalysisResult>

  return {
    calories: Math.max(0, Math.round(Number(parsed.calories) || 0)),
    protein: Math.max(0, Math.round(Number(parsed.protein) || 0)),
  }
}

async function fileToGenerativePart(file: File) {
  const buffer = Buffer.from(await file.arrayBuffer())

  return {
    inlineData: {
      data: buffer.toString("base64"),
      mimeType: file.type || "image/jpeg",
    },
  }
}

export async function analyzeFood(
  formData: FormData
): Promise<FoodAnalysisResult> {
  const description = String(formData.get("description") ?? "").trim()
  const image = formData.get("image")

  if (!description && !(image instanceof File && image.size > 0)) {
    throw new Error("Describe a meal or attach an image.")
  }

  const genAI = new GoogleGenerativeAI(getApiKey())
  const model = genAI.getGenerativeModel({ model: MODEL_NAME })
  const parts: Array<
    string | Awaited<ReturnType<typeof fileToGenerativePart>>
  > = [
    [
      "Estimate the nutrition for this meal.",
      "Return only valid JSON with this exact shape:",
      '{"calories": number, "protein": number}',
      "Use calories in kcal and protein in grams.",
      "If uncertain, provide a reasonable bodybuilding meal estimate.",
      description ? `Meal description: ${description}` : "",
    ].join("\n"),
  ]

  if (image instanceof File && image.size > 0) {
    parts.push(await fileToGenerativePart(image))
  }

  const result = await model.generateContent(parts)
  const text = result.response.text()

  return parseFoodResult(text)
}
