import 'dotenv/config'
import express from 'express'
import OpenAI from 'openai'

const app = express()
const port = Number(process.env.PORT || 8787)

app.use(express.json({ limit: '1mb' }))

const openai = process.env.OPENAI_API_KEY ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY }) : null

function makeFallbackQuestions(input) {
  const scores = input?.previousScores || {}
  const weakAreas = Array.isArray(input?.weakAreas) ? input.weakAreas : []

  const lowWriting = Number(scores.writing || 0) < 70
  const lowMath = Number(scores.math || 0) < 70
  const highReasoning = Number(scores.reasoning || 0) >= 85

  return {
    writing: {
      question: lowWriting
        ? '20-minute easy writing: Do you agree that students should read 20 minutes every day? Write about 80-120 words with two reasons and one example.'
        : '20-minute easy writing: Should students have homework on weekends? Write about 100-140 words, discuss both sides, then give your opinion.',
      focus: weakAreas.includes('writing vocabulary')
        ? 'easy 20-minute writing with stronger vocabulary in arguments'
        : 'easy 20-minute clear discussion writing',
    },
    math: [
      {
        question: lowMath || weakAreas.includes('math patterns')
          ? 'NZQA Year 9 一元一次方程: Solve 2x + 7 = 19. What is x?'
          : 'NZQA Year 9 algebra: Solve 4x - 5 = 23. What is x?',
        answer_type: 'number',
        focus: 'NZQA Year 9 algebra / 一元一次方程',
      },
      {
        question: 'NZQA Year 9 geometry: A rectangle has length 12 cm and width 5 cm. What is its area?',
        answer_type: 'number',
        focus: 'NZQA Year 9 geometry area',
      },
      {
        question: 'NZQA Year 9 一元一次方程: Solve 3x + 4 = 25. What is x?',
        answer_type: 'number',
        focus: 'NZQA Year 9 algebra / 一元一次方程',
      },
      {
        question: 'NZQA Year 9 geometry: The perimeter of a square is 36 cm. What is one side length?',
        answer_type: 'number',
        focus: 'NZQA Year 9 geometry perimeter',
      },
      {
        question: 'NZQA Year 9 algebra: Solve 5(x - 1) = 30. What is x?',
        answer_type: 'number',
        focus: 'NZQA Year 9 algebra',
      },
    ],
    reasoning: [
      {
        question: 'NZQA Year 9 reasoning 1: If all kapa haka students attended rehearsal and Aroha is in kapa haka, what must be true?',
        options: [
          'Aroha missed rehearsal',
          'Aroha attended rehearsal',
          'Aroha is not in kapa haka',
          'No conclusion can be made',
        ],
        focus: 'NZQA Year 9 deductive logic',
      },
      {
        question: 'NZQA Year 9 reasoning 2: Which option is the strongest evidence in a school argument?',
        options: [
          'A personal guess',
          'A survey of 200 students',
          'A random comment online',
          'A rumor from a friend',
        ],
        focus: 'NZQA Year 9 evidence evaluation',
      },
      {
        question: highReasoning
          ? 'NZQA Year 9 reasoning 3: If P implies Q and Q implies R, and P is true, what can we conclude?'
          : 'NZQA Year 9 reasoning 3: If every multiple of 3 is divisible by 3 and 21 is a multiple of 3, what is true?',
        options: highReasoning
          ? ['R is true', 'R is false', 'P is false', 'No conclusion']
          : ['21 is divisible by 3', '21 is prime', '21 is even', 'No conclusion'],
        focus: highReasoning ? 'NZQA Year 9 chain reasoning' : 'NZQA Year 9 category reasoning',
      },
      {
        question: 'NZQA Year 9 reasoning 4: Your conclusion does not match your data table. What should you do first?',
        options: [
          'Ignore it',
          'Check facts and revise your claim',
          'Delete everything',
          'Choose a random answer',
        ],
        focus: 'NZQA Year 9 consistency checking',
      },
      {
        question: 'NZQA Year 9 reasoning 5: Two answers look possible. What is the best way to choose?',
        options: [
          'Pick the shortest one',
          'Pick the one with clearer proof',
          'Pick the first one',
          'Pick the most popular one',
        ],
        focus: 'NZQA Year 9 decision reasoning',
      },
    ],
  }
}

function normalizeQuestions(data, input) {
  const fallback = makeFallbackQuestions(input)

  const writingQuestion = data?.writing?.question || fallback.writing.question
  const writingFocus = data?.writing?.focus || fallback.writing.focus

  const mathList = Array.isArray(data?.math)
    ? data.math.slice(0, 5)
    : data?.math
      ? [data.math]
      : []
  const completedMath = [...mathList]

  while (completedMath.length < 5) {
    completedMath.push(fallback.math[completedMath.length])
  }

  const reasoning = Array.isArray(data?.reasoning) ? data.reasoning.slice(0, 5) : []
  const completedReasoning = [...reasoning]

  while (completedReasoning.length < 5) {
    completedReasoning.push(fallback.reasoning[completedReasoning.length])
  }

  return {
    writing: {
      question: String(writingQuestion),
      focus: String(writingFocus),
    },
    math: completedMath.map((item, index) => {
      const fallbackMath = fallback.math[index]
      return {
        question: String(item?.question || fallbackMath.question),
        answer_type: 'number',
        focus: String(item?.focus || fallbackMath.focus),
      }
    }),
    reasoning: completedReasoning.map((item, index) => {
      const fallbackItem = fallback.reasoning[index]
      const options = Array.isArray(item?.options) ? item.options.slice(0, 4) : []

      while (options.length < 4) {
        options.push(fallbackItem.options[options.length])
      }

      return {
        question: String(item?.question || fallbackItem.question),
        options: options.map((opt) => String(opt)),
        focus: String(item?.focus || fallbackItem.focus),
      }
    }),
  }
}

async function generateWithModel(input, requestedModel) {
  if (!openai) {
    throw new Error('OPENAI_API_KEY missing. ChatGPT generation is required for math questions.')
  }

  const model = requestedModel || 'gpt-5.4-mini'

  const prompt = `Generate adaptive daily practice questions for ages 10-14.
Rules:
- Return strict JSON only.
- 1 writing question, 5 math questions with numeric answer type, and exactly 5 reasoning questions.
- Each reasoning question must have exactly 4 options.
- Math must be generated by ChatGPT and must be from one of these Year 9 scholarship topics:
  algebra, geometry, or 一元一次方程.
- Math should be suitable for Year 9 scholarship preparation at Rangiruru Girls' School, Christchurch.
- Writing must be easy for ages 10-14 and finishable in about 20 minutes.
- Writing length target: about 80-140 words.
- Adapt to previous performance: reinforce weak sections, slightly increase difficulty in strong sections.
- Prioritize weak areas when provided.
- Avoid repeating exact previous questions.
- Math and reasoning must match NZQA Year 9 level (clear, curriculum-appropriate, not senior-level).
- Reasoning questions should slightly increase in difficulty from item 1 to item 5.
- Use school-relevant contexts common for Year 9 learners.

JSON schema:
{
  "writing": { "question": "...", "focus": "..." },
  "math": [
    { "question": "...", "answer_type": "number", "focus": "..." }
  ],
  "reasoning": [
    { "question": "...", "options": ["A", "B", "C", "D"], "focus": "..." }
  ]
}

Input data:
${JSON.stringify(input)}`

  const completion = await openai.chat.completions.create({
    model,
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: 'You generate adaptive practice questions in strict JSON.' },
      { role: 'user', content: prompt },
    ],
    temperature: 0.7,
  })

  const content = completion.choices?.[0]?.message?.content
  if (!content) {
    throw new Error('Empty model response')
  }

  const parsed = JSON.parse(content)
  return normalizeQuestions(parsed, input)
}

function makeFallbackGrading(questions, answers) {
  const breakdown = questions.map((question) => {
    const userAnswer = String(answers?.[question.id] || '').trim()
    const answered = userAnswer.length > 0
    const isWriting = question.id.startsWith('writing-')

    return {
      id: question.id,
      title: question.title,
      is_correct: answered,
      score: answered ? 1 : 0,
      feedback: answered ? 'Answer submitted.' : 'No answer submitted.',
      correct_answer: isWriting ? '' : 'AI grading unavailable. Correct answer not provided.',
      sample_answer: isWriting
        ? answered
          ? `I believe that ${userAnswer.split(' ').slice(0, 10).join(' ')}. This is important because it directly affects students in their daily lives. For example, students who take this seriously build stronger habits and better skills over time. In addition, it creates a more positive and supportive environment for everyone around them. Therefore, I strongly believe this is a worthwhile and beneficial idea that we should all support.`
          : 'I strongly believe this is an important topic for all students today. One key reason is that it helps young people develop better thinking skills and positive habits. For example, students who engage with this topic regularly tend to perform better and feel more confident. In addition, it benefits not just individuals but the wider school community as well. Therefore, we should take this matter seriously and work together to make a positive change.'
        : '',
    }
  })

  const writing = breakdown.filter((item) => item.id.startsWith('writing-'))
  const math = breakdown.filter((item) => item.id.startsWith('math-'))
  const reasoning = breakdown.filter((item) => item.id.startsWith('reasoning-'))

  const scoreFrom = (items) => {
    if (items.length === 0) {
      return 0
    }
    return Math.round((items.reduce((sum, item) => sum + item.score, 0) / items.length) * 100)
  }

  const section_scores = {
    writing: scoreFrom(writing),
    math: scoreFrom(math),
    reasoning: scoreFrom(reasoning),
  }

  const overall_score = Math.round(
    (breakdown.reduce((sum, item) => sum + item.score, 0) / Math.max(questions.length, 1)) * 100,
  )

  return {
    overall_score,
    section_scores,
    breakdown,
    ai_used: false,
    graded_by: 'Local fallback grader',
    strengths: ['Completed submission'],
    improvements: ['Use backend AI grading for detailed correctness and feedback'],
  }
}

function normalizeGradingResult(data, questions, answers) {
  const fallback = makeFallbackGrading(questions, answers)
  const byId = new Map(fallback.breakdown.map((item) => [item.id, item]))

  const normalizedBreakdown = questions.map((question) => {
    const item = Array.isArray(data?.breakdown)
      ? data.breakdown.find((entry) => entry?.id === question.id)
      : null
    const base = byId.get(question.id)

    return {
      id: question.id,
      title: question.title,
      is_correct: Boolean(item?.is_correct ?? base.is_correct),
      score: Number(item?.score ?? base.score) > 0 ? 1 : 0,
      feedback: String(item?.feedback || base.feedback),
      correct_answer: String(item?.correct_answer || base.correct_answer || ''),
      sample_answer: String(item?.sample_answer || base.sample_answer || ''),
    }
  })

  const writing = normalizedBreakdown.filter((item) => item.id.startsWith('writing-'))
  const math = normalizedBreakdown.filter((item) => item.id.startsWith('math-'))
  const reasoning = normalizedBreakdown.filter((item) => item.id.startsWith('reasoning-'))

  const scoreFrom = (items, fallbackScore) => {
    if (items.length === 0) {
      return 0
    }

    const calculated = Math.round((items.reduce((sum, item) => sum + item.score, 0) / items.length) * 100)
    const incoming = Number(fallbackScore)
    return Number.isFinite(incoming) ? Math.max(0, Math.min(100, Math.round(incoming))) : calculated
  }

  return {
    overall_score: scoreFrom(normalizedBreakdown, data?.overall_score),
    section_scores: {
      writing: scoreFrom(writing, data?.section_scores?.writing),
      math: scoreFrom(math, data?.section_scores?.math),
      reasoning: scoreFrom(reasoning, data?.section_scores?.reasoning),
    },
    breakdown: normalizedBreakdown,
    ai_used: true,
    graded_by: 'ChatGPT 5.4 mini',
    strengths: Array.isArray(data?.strengths) ? data.strengths.map((s) => String(s)).slice(0, 4) : fallback.strengths,
    improvements: Array.isArray(data?.improvements)
      ? data.improvements.map((s) => String(s)).slice(0, 4)
      : fallback.improvements,
  }
}

async function gradeSubmissionWithModel({ questions, answers, requestedModel }) {
  if (!openai) {
    return makeFallbackGrading(questions, answers)
  }

  const model = requestedModel || 'gpt-5.4-mini'
  const prompt = `You are grading a student's practice submission (age 10-14, NZQA Year 9 level).
Grade fairly. Keep feedback to 1-2 sentences.

Return strict JSON only with this exact schema:
{
  "overall_score": 0,
  "section_scores": { "writing": 0, "math": 0, "reasoning": 0 },
  "breakdown": [
    {
      "id": "...",
      "is_correct": true,
      "score": 1,
      "feedback": "...",
      "correct_answer": "...",
      "sample_answer": "..."
    }
  ],
  "strengths": ["..."],
  "improvements": ["..."]
}

MANDATORY RULES — every rule is required:
1. Include EVERY question id from input in the breakdown. Do not skip any.
2. score must be 0 or 1 only.
3. WRITING questions (id starts with "writing-"):
   - correct_answer = "" (empty string always)
   - sample_answer = a FULL 4-5 sentence essay paragraph. THIS IS REQUIRED AND MUST NOT BE EMPTY.
     If student wrote something: rewrite it with better vocabulary, connector words (First, Also, However, Therefore), a clear opinion, two reasons, and a conclusion.
     If student left it blank: write a 4-5 sentence essay on the writing topic provided.
4. MATH questions (id starts with "math-"):
   - correct_answer = the correct numeric or expression answer
   - sample_answer = step-by-step working
5. REASONING questions (id starts with "reasoning-"):
   - correct_answer = the correct option text
   - sample_answer = a brief explanation of why that option is correct
6. feedback = 1-2 short sentences, age-appropriate, kind and constructive.

Questions and answers to grade:
${JSON.stringify({ questions, answers })}`

  const completion = await openai.chat.completions.create({
    model,
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: 'You are a strict JSON grading engine. For every writing question, you MUST write a complete 4-5 sentence sample essay in the sample_answer field. Never leave sample_answer empty for writing questions.' },
      { role: 'user', content: prompt },
    ],
    temperature: 0.3,
    max_tokens: 4000,
  })

  const content = completion.choices?.[0]?.message?.content
  if (!content) {
    throw new Error('Empty grading response')
  }

  const parsed = JSON.parse(content)
  return normalizeGradingResult(parsed, questions, answers)
}

app.post('/api/generate-daily-questions', async (req, res) => {
  try {
    const { input, model } = req.body || {}
    const result = await generateWithModel(input || {}, model)
    res.json(result)
  } catch (error) {
    res.status(503).json({
      error:
        error instanceof Error
          ? error.message
          : 'ChatGPT generation unavailable. Please check API key and backend service.',
    })
  }
})

app.post('/api/grade-daily-task', async (req, res) => {
  try {
    const { questions, answers, model } = req.body || {}
    const safeQuestions = Array.isArray(questions) ? questions : []
    const safeAnswers = answers && typeof answers === 'object' ? answers : {}

    const grading = await gradeSubmissionWithModel({
      questions: safeQuestions,
      answers: safeAnswers,
      requestedModel: model,
    })

    res.json(grading)
  } catch (_error) {
    const fallback = makeFallbackGrading(req.body?.questions || [], req.body?.answers || {})
    res.status(200).json(fallback)
  }
})

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'adaptive-questions-api' })
})

app.listen(port, () => {
  console.log(`API server running on http://localhost:${port}`)
})