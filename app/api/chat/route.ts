export async function POST(request: Request) {
  const { messages } = await request.json()

  if (!process.env.GROQ_API_KEY) {
    return Response.json({ error: 'GROQ_API_KEY is not set' }, { status: 500 })
  }

  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      messages,
    }),
  })

  const data = await response.json()

  if (!response.ok) {
    return Response.json({ error: data.error?.message ?? 'Groq API error' }, { status: response.status })
  }

  return Response.json(data)
}
