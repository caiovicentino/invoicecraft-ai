import { NextRequest, NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'

const client = new Anthropic()

export async function POST(request: NextRequest) {
  try {
    const { prompt } = await request.json()

    if (!prompt) {
      return NextResponse.json({ error: 'Prompt is required' }, { status: 400 })
    }

    const message = await client.messages.create({
      model: 'claude-haiku-4-5-20250315',
      max_tokens: 1024,
      messages: [
        {
          role: 'user',
          content: `You are an invoice assistant. Based on the user's description, extract invoice information and return a JSON object.

User's description: "${prompt}"

Extract and return a valid JSON object with these fields (use reasonable defaults if not specified):
{
  "toName": "client name",
  "toEmail": "client email if mentioned",
  "toAddress": "client address if mentioned", 
  "items": [
    { "description": "service description", "quantity": 1, "rate": 0 }
  ],
  "notes": "any payment terms or notes mentioned",
  "currency": "USD" // or BRL, EUR, GBP based on context
}

Only include fields that you can reasonably infer from the description.
For rates/prices, parse numbers like "$2500" or "2500 dollars" or "R$500".
If multiple services are mentioned, create multiple items.

Return ONLY the JSON object, no explanation.`
        }
      ]
    })

    // Extract the text content
    const content = message.content[0]
    if (content.type !== 'text') {
      return NextResponse.json({ error: 'Unexpected response type' }, { status: 500 })
    }

    // Parse the JSON response
    try {
      // Clean the response - remove markdown code blocks if present
      let jsonText = content.text.trim()
      if (jsonText.startsWith('```json')) {
        jsonText = jsonText.slice(7)
      }
      if (jsonText.startsWith('```')) {
        jsonText = jsonText.slice(3)
      }
      if (jsonText.endsWith('```')) {
        jsonText = jsonText.slice(0, -3)
      }
      
      const invoice = JSON.parse(jsonText.trim())
      return NextResponse.json({ invoice })
    } catch (parseError) {
      console.error('Failed to parse AI response:', content.text)
      return NextResponse.json({ error: 'Failed to parse AI response' }, { status: 500 })
    }

  } catch (error) {
    console.error('AI generation error:', error)
    return NextResponse.json({ error: 'AI generation failed' }, { status: 500 })
  }
}
