export async function POST(request: Request) {
  try {
    const { messages } = await request.json()

    // API key se invisible/BOM characters hata do (ye hi crash kar rahe the)
    const apiKey = process.env.GROQ_API_KEY?.replace(/[^\x20-\x7E]/g, '').trim()

    if (!apiKey) {
      return Response.json({ error: 'GROQ_API_KEY is not set' }, { status: 500 })
    }

    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages,
      }),
    })

    const text = await response.text()

    let data
    try {
      data = JSON.parse(text)
    } catch {
      return Response.json({ error: `Invalid response from Groq: ${text.slice(0, 200)}` }, { status: 500 })
    }

    if (!response.ok) {
      return Response.json({ error: data.error?.message ?? 'Groq API error' }, { status: response.status })
    }

    return Response.json(data)
  } catch (err) {
    return Response.json({ error: err instanceof Error ? err.message : 'Internal server error' }, { status: 500 })
  }
}