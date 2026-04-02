import { useMemo, useState } from 'react'
import { NavLink, Route, Routes, useNavigate } from 'react-router-dom'

function formatDateKey(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const baseQuestions = [
  {
    id: 'writing-1',
    type: 'writing',
    title: 'Writing',
    prompt:
      '20-minute easy writing: Should students set a weekly study plan? Write about 100-140 words, explain one benefit and one challenge, then give your opinion.',
  },
  {
    id: 'math-1',
    type: 'math',
    title: 'Math 1',
    prompt: 'NZQA Year 9 algebra: Solve 5x - 8 = 27. What is x?',
    answer: '7',
  },
  {
    id: 'math-2',
    type: 'math',
    title: 'Math 2',
    prompt: 'NZQA Year 9 geometry: A rectangle has length 9 cm and width 4 cm. What is its area?',
    answer: '36',
  },
  {
    id: 'math-3',
    type: 'math',
    title: 'Math 3',
    prompt: 'NZQA Year 9 一元一次方程: Solve 2x + 9 = 25. What is x?',
    answer: '8',
  },
  {
    id: 'math-4',
    type: 'math',
    title: 'Math 4',
    prompt: 'NZQA Year 9 algebra: Solve 3(x - 2) = 18. What is x?',
    answer: '8',
  },
  {
    id: 'math-5',
    type: 'math',
    title: 'Math 5',
    prompt: 'NZQA Year 9 geometry: The perimeter of a square is 28 cm. What is one side length?',
    answer: '7',
  },
  {
    id: 'reasoning-1',
    type: 'reasoning',
    title: 'Reasoning 1',
    prompt: 'NZQA Year 9 reasoning 1: If all scholarship applicants must attend orientation and Mei is a scholarship applicant, what must be true?',
    options: [
      'Mei may skip orientation',
      'Mei attended orientation',
      'Mei is not an applicant',
      'No conclusion can be made',
    ],
    answer: 'Mei attended orientation',
  },
  {
    id: 'reasoning-2',
    type: 'reasoning',
    title: 'Reasoning 2',
    prompt: 'NZQA Year 9 reasoning 2: Which is the strongest evidence for a claim about improving Year 9 study outcomes?',
    options: [
      'A class poll with 280 students and clear data',
      'One student says it works',
      'A random social post',
      'A guess from a friend',
    ],
    answer: 'A class poll with 280 students and clear data',
  },
  {
    id: 'reasoning-3',
    type: 'reasoning',
    title: 'Reasoning 3',
    prompt: 'NZQA Year 9 reasoning 3: If P implies Q and Q implies R, and P is true, what follows?',
    options: [
      'R is true',
      'R is false',
      'P is false',
      'No conclusion',
    ],
    answer: 'R is true',
  },
  {
    id: 'reasoning-4',
    type: 'reasoning',
    title: 'Reasoning 4',
    prompt: 'NZQA Year 9 reasoning 4: A geometry conclusion does not match the measurements collected. What is the best next step?',
    options: [
      'Ignore the mismatch',
      'Check measurements and assumptions, then test again',
      'Delete all working immediately',
      'Choose a random conclusion',
    ],
    answer: 'Check measurements and assumptions, then test again',
  },
  {
    id: 'reasoning-5',
    type: 'reasoning',
    title: 'Reasoning 5',
    prompt: 'NZQA Year 9 reasoning 5: Two methods solve the same algebra problem but give different answers. How do you choose the better method?',
    options: [
      'Pick the longer method',
      'Check each method against definitions and verify steps',
      'Pick the first method you used',
      'Pick the method your friend likes',
    ],
    answer: 'Check each method against definitions and verify steps',
  },
]

const initialPerformance = {
  previousAnswers: {
    writing: 'My school should start later because students need sleep for better focus.',
    math: '44',
    reasoning: ['A verified statistic', 'No conclusion is possible'],
  },
  previousScores: {
    writing: 62,
    math: 55,
    reasoning: 71,
  },
  weakAreas: ['writing vocabulary', 'math patterns'],
}

function toQuestionList(payload) {
  const questions = []

  questions.push({
    id: 'writing-1',
    type: 'writing',
    title: 'Writing',
    prompt: payload.writing.question,
    focus: payload.writing.focus,
  })

  const mathItems = Array.isArray(payload.math)
    ? payload.math
    : payload.math
      ? [payload.math]
      : []

  mathItems.slice(0, 5).forEach((item, index) => {
    questions.push({
      id: `math-${index + 1}`,
      type: 'math',
      title: `Math ${index + 1}`,
      prompt: item.question,
      focus: item.focus,
      answerType: item.answer_type,
    })
  })

  payload.reasoning.forEach((item, index) => {
    questions.push({
      id: `reasoning-${index + 1}`,
      type: 'reasoning',
      title: `Reasoning ${index + 1}`,
      prompt: item.question,
      options: item.options,
      focus: item.focus,
    })
  })

  return questions
}

function createLocalAdaptiveQuestions(input) {
  const { previousScores, weakAreas } = input
  const writingLow = previousScores.writing < 70
  const mathLow = previousScores.math < 70
  const reasoningLow = previousScores.reasoning < 70
  const writingHarder = previousScores.writing >= 85
  const mathHarder = previousScores.math >= 85
  const reasoningHarder = previousScores.reasoning >= 85

  const writingQuestion = writingLow
    ? '20-minute easy writing: Do you agree that homework should be shorter? Write about 80-120 words with one opinion and two reasons.'
    : writingHarder
      ? '20-minute easy writing: Should students do one hour of community service each week? Write about 100-140 words and explain both sides before your opinion.'
      : '20-minute easy writing: Are school uniforms helpful for students? Write about 80-120 words with clear reasons and one short example.'

  const mathQuestion = weakAreas.includes('math patterns') || mathLow
    ? 'NZQA Year 9 pattern: 6, 11, 18, 27, 38, ?'
    : mathHarder
      ? 'NZQA Year 9 algebra: Solve 3x + 7 = 31. What is x?'
      : 'NZQA Year 9 number: A student saves $18 each week for 6 weeks, then spends $25. How much is left?'

  return {
    writing: {
      question: writingQuestion,
      focus: weakAreas.includes('writing vocabulary')
        ? 'easy 20-minute argument structure and stronger vocabulary choice'
        : writingLow
          ? 'easy 20-minute clear argument with reasons'
          : 'easy 20-minute balanced discussion writing',
    },
    math: {
      question: mathQuestion,
      answer_type: 'number',
      focus: weakAreas.includes('math patterns') ? 'pattern recognition' : 'numeric operations',
    },
    reasoning: [
      {
        question: 'NZQA Year 9 reasoning 1: If all Year 9 netball players attended training and Maia is a Year 9 netball player, what must be true?',
        options: [
          'Maia might have missed training',
          'Maia attended training',
          'Maia is not in netball',
          'No conclusion can be made',
        ],
        focus: reasoningLow ? 'deductive basics' : 'deductive inference',
      },
      {
        question: 'NZQA Year 9 reasoning 2: Which evidence best supports a claim about improving student wellbeing?',
        options: [
          'A friend says it is true',
          'A survey of 300 students with clear results',
          'A random social media post',
          'A personal guess',
        ],
        focus: 'evidence quality',
      },
      {
        question: reasoningHarder
          ? 'NZQA Year 9 reasoning 3: If P implies Q and Q implies R, and P is true, what follows?'
          : 'NZQA Year 9 reasoning 3: If all multiples of 4 are even and 28 is a multiple of 4, what can you conclude?',
        options: reasoningHarder
          ? ['R is true', 'R is false', 'P is false', 'No conclusion']
          : ['28 is even', '28 is odd', '28 is prime', 'No conclusion'],
        focus: reasoningHarder ? 'chain logic' : 'categorical logic',
      },
      {
        question: reasoningHarder
          ? 'NZQA Year 9 reasoning 4: A hypothesis fails in a class investigation. What is the best next step?'
          : 'NZQA Year 9 reasoning 4: Your explanation does not match your data table. What should you do first?',
        options: [
          'Ignore the mismatch',
          'Check method, assumptions, and test again',
          'Delete all notes immediately',
          'Choose a random conclusion',
        ],
        focus: 'problem-solving logic',
      },
      {
        question: reasoningHarder
          ? 'NZQA Year 9 reasoning 5: Two explanations fit the same data. How do you choose the stronger one?'
          : 'NZQA Year 9 reasoning 5: Two answers look possible in a graph question. What is the best way to decide?',
        options: [
          'Choose the one with more evidence and clearer reasoning',
          'Choose the first one you read',
          'Choose the one with more difficult words',
          'Choose the one your friend prefers',
        ],
        focus: 'evaluation and comparison',
      },
    ],
  }
}

async function generateAdaptiveQuestionSet(input) {
  const response = await fetch('/api/generate-daily-questions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'gpt-5.4-mini',
      input,
      output_format: {
        writing: { question: 'string', focus: 'string' },
        math: [{ question: 'string', answer_type: 'number', focus: 'string' }],
        reasoning: [{ question: 'string', options: ['A', 'B', 'C', 'D'], focus: 'string' }],
      },
    }),
  })

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}))
    throw new Error(errorBody?.error || 'Generation failed')
  }

  const payload = await response.json()
  return payload
}

async function gradeDailyTaskSubmission({ questions, answers }) {
  const response = await fetch('/api/grade-daily-task', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'gpt-5.4-mini',
      questions,
      answers,
    }),
  })

  if (!response.ok) {
    throw new Error('Grading failed')
  }

  return response.json()
}

function getWritingHints(focus = '') {
  const focusText = String(focus).toLowerCase()
  const vocabularyHints = [
    'important, effective, responsible, beneficial, practical',
    'in my view, one key reason is, this shows that',
  ]

  return {
    structure: [
      'Sentence 1: State your opinion clearly.',
      'Sentence 2: Give reason 1 with a simple example.',
      'Sentence 3: Give reason 2 and end with a short conclusion.',
    ],
    connectors: ['First,', 'Also,', 'However,', 'For example,', 'Therefore,'],
    viewpoints: [
      'I agree because ...',
      'I disagree because ...',
      'A balanced view is ...',
      ...(focusText.includes('vocabulary') ? vocabularyHints : []),
    ],
  }
}

function buildWritingSampleEssay(prompt = '', studentAnswer = '') {
  const cleanedAnswer = String(studentAnswer).trim()
  const cleanedPrompt = String(prompt).trim()

  if (cleanedAnswer) {
    const shortAnswer = cleanedAnswer.replace(/\s+/g, ' ').split(' ').slice(0, 12).join(' ')

    return [
      `I believe ${shortAnswer.endsWith('.') ? shortAnswer.slice(0, -1) : shortAnswer} because it can make a real difference for students.`,
      'First, it can help students build better habits and become more confident in their learning.',
      'Also, it can create a more positive school environment where students are prepared and responsible.',
      'For example, when students follow a clear plan and think carefully, they often complete their work more successfully.',
      'Therefore, I think this is a practical and beneficial idea that schools should support.',
    ].join(' ')
  }

  const promptTopic = cleanedPrompt || 'this topic'

  return [
    `I believe ${promptTopic.toLowerCase()} is an important issue for students to think about.`,
    'First, it can help students develop stronger habits and make better decisions in school.',
    'Also, it can improve confidence and create a more positive learning environment for everyone.',
    'For example, when students take this seriously, they often stay more focused and achieve better results.',
    'Therefore, I think this is a worthwhile idea and students should give it careful consideration.',
  ].join(' ')
}

function App() {
  const [submission, setSubmission] = useState(null)
  const [generatedQuestions, setGeneratedQuestions] = useState(baseQuestions)
  const [performance, setPerformance] = useState(initialPerformance)
  const [questionSetVersion, setQuestionSetVersion] = useState(1)
  const [submittedDates, setSubmittedDates] = useState(() => {
    try {
      const raw = localStorage.getItem('submittedDailyTaskDates')
      const parsed = raw ? JSON.parse(raw) : []
      return Array.isArray(parsed) ? parsed : []
    } catch {
      return []
    }
  })

  function addSubmittedDate(dateKey) {
    setSubmittedDates((prev) => {
      if (prev.includes(dateKey)) {
        return prev
      }

      const next = [...prev, dateKey]
      localStorage.setItem('submittedDailyTaskDates', JSON.stringify(next))
      return next
    })
  }

  const completion = useMemo(() => {
    if (!submission) {
      return '0%'
    }

    return `${Math.round((submission.answeredCount / submission.total) * 100)}%`
  }, [submission])

  const scoreLabel = submission ? `${submission.score}%` : 'Pending'

  return (
    <div className="shell">
      <header className="topbar">
        <div>
          <p className="eyebrow">Cece&apos;s Scholarship Prep</p>
          <h1>Hi Cece! You&apos;re one step closer today. 💪</h1>
        </div>
        <nav className="nav" aria-label="Primary navigation">
          <AppLink to="/">Dashboard</AppLink>
          <AppLink to="/daily-task">Daily Task</AppLink>
          <AppLink to="/result">Result</AppLink>
        </nav>
      </header>

      <main>
        <Routes>
          <Route path="/" element={<DashboardPage completion={completion} scoreLabel={scoreLabel} />} />
          <Route
            path="/daily-task"
            element={
              <DailyTaskPage
                onSubmitTask={setSubmission}
                submission={submission}
                questions={generatedQuestions}
                performance={performance}
                onQuestionsGenerated={setGeneratedQuestions}
                onPerformanceUpdate={setPerformance}
                questionSetVersion={questionSetVersion}
                onNextQuestionSet={() => setQuestionSetVersion((prev) => prev + 1)}
                submittedDates={submittedDates}
                onSubmittedToday={addSubmittedDate}
              />
            }
          />
          <Route path="/result" element={<ResultPage submission={submission} />} />
        </Routes>
      </main>
    </div>
  )
}

function AppLink({ to, children }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
      end={to === '/'}
    >
      {children}
    </NavLink>
  )
}

function DashboardPage({ completion, scoreLabel }) {
  const dashboardMetrics = [
    { label: 'Questions Per Day', value: '11', detail: '1 writing, 5 math, 5 reasoning' },
    { label: 'Today\'s Progress', value: completion, detail: 'Updates when you submit your answers' },
    { label: 'Your Score', value: scoreLabel, detail: 'Submit today\'s task to see your result' },
  ]

  return (
    <div className="page-grid">
      <section className="hero card hero-card">
        <div>
          <p className="section-label">Overview</p>
          <h2>Welcome back, Cece! Every task you finish brings you closer to Rangiruru. 🌟</h2>
          <p className="lede">
            Your progress is tracked here. Complete today&apos;s 11 questions — writing, math, and
            reasoning — and see how you&apos;re improving each day.
          </p>
        </div>
        <div className="hero-stats">
          <div>
            <span>Today&apos;s completion</span>
            <strong>{completion}</strong>
          </div>
          <div>
            <span>Your score</span>
            <strong>{scoreLabel}</strong>
          </div>
        </div>
      </section>

      <section className="metrics-grid">
        {dashboardMetrics.map((metric) => (
          <article className="card metric-card" key={metric.label}>
            <p>{metric.label}</p>
            <strong>{metric.value}</strong>
            <span>{metric.detail}</span>
          </article>
        ))}
      </section>

      <section className="card split-card">
        <div>
          <p className="section-label">Cece&apos;s Tip of the Day</p>
          <h3>You&apos;ve got this, Cece!</h3>
          <p>
            Write your first draft quickly without worrying about perfection. The best answers are
            clear, confident, and backed with a reason or example — just like you can do!
          </p>
        </div>
        <div className="mini-panel">
          <span>Daily Goal</span>
          <strong>Complete all 11 questions</strong>
          <p>Finish writing first, then tackle math and reasoning. You&apos;re building a winning habit! 🏆</p>
        </div>
      </section>
    </div>
  )
}

function DailyTaskPage({
  onSubmitTask,
  submission,
  questions,
  performance,
  onQuestionsGenerated,
  onPerformanceUpdate,
  questionSetVersion,
  onNextQuestionSet,
  submittedDates,
  onSubmittedToday,
}) {
  const navigate = useNavigate()
  const [isGenerating, setIsGenerating] = useState(false)
  const [generateError, setGenerateError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')

  const [answers, setAnswers] = useState(() => {
    const initial = {}
    questions.forEach((question) => {
      initial[question.id] = submission?.answers?.[question.id] ?? ''
    })
    return initial
  })

  function updateAnswer(id, value) {
    setAnswers((prev) => ({ ...prev, [id]: value }))
  }

  const canGenerateNextSet = !submission || submission.questionSetVersion === questionSetVersion

  async function handleGenerate() {
    if (!canGenerateNextSet) {
      setGenerateError('Complete and submit the current questions before generating the next set.')
      return
    }

    setIsGenerating(true)
    setGenerateError('')

    const input = {
      previousAnswers: submission?.answers ?? performance.previousAnswers,
      previousScores: submission
        ? {
            writing: submission.sectionScores.writing,
            math: submission.sectionScores.math,
            reasoning: submission.sectionScores.reasoning,
          }
        : performance.previousScores,
      weakAreas: performance.weakAreas,
    }

    try {
      const payload = await generateAdaptiveQuestionSet(input)
      const nextQuestions = toQuestionList(payload)
      onQuestionsGenerated(nextQuestions)
      onNextQuestionSet()

      const nextAnswers = {}
      nextQuestions.forEach((question) => {
        nextAnswers[question.id] = ''
      })
      setAnswers(nextAnswers)
    } catch (error) {
      setGenerateError(
        error instanceof Error
          ? error.message
          : 'Could not generate questions. Please ensure backend ChatGPT is available.',
      )
    } finally {
      setIsGenerating(false)
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitError('')
    setIsSubmitting(true)

    try {
      const grading = await gradeDailyTaskSubmission({ questions, answers })
      const submittedOn = formatDateKey(new Date())

      const breakdown = questions.map((question) => {
        const graded = Array.isArray(grading?.breakdown)
          ? grading.breakdown.find((item) => item.id === question.id)
          : null

        return {
          id: question.id,
          title: question.title,
          type: question.type,
          prompt: question.prompt,
          studentAnswer: String(answers[question.id] || ''),
          isCorrect: Boolean(graded?.is_correct),
          feedback: String(graded?.feedback || ''),
          correctAnswer: String(graded?.correct_answer || ''),
          sampleAnswer: String(graded?.sample_answer || ''),
        }
      })

      const answeredCount = Object.values(answers).filter((value) => value.trim() !== '').length
      const correctCount = breakdown.filter((item) => item.isCorrect).length
      const sectionScores = {
        writing: Number(grading?.section_scores?.writing) || 0,
        math: Number(grading?.section_scores?.math) || 0,
        reasoning: Number(grading?.section_scores?.reasoning) || 0,
      }

      const weakAreas = []
      if (sectionScores.writing < 70) {
        weakAreas.push('writing vocabulary')
      }
      if (sectionScores.math < 70) {
        weakAreas.push('math patterns')
      }
      if (sectionScores.reasoning < 70) {
        weakAreas.push('logical inference')
      }

      onPerformanceUpdate({
        previousAnswers: answers,
        previousScores: sectionScores,
        weakAreas,
      })

      onSubmitTask({
        answers,
        breakdown,
        correctCount,
        answeredCount,
        score: Number(grading?.overall_score) || 0,
        total: questions.length,
        sectionScores,
        questionSetVersion,
        submittedOn,
        gradedBy: String(grading?.graded_by || 'ChatGPT 5.4 mini'),
        aiUsed: Boolean(grading?.ai_used),
        strengths: Array.isArray(grading?.strengths) ? grading.strengths : [],
        improvements: Array.isArray(grading?.improvements) ? grading.improvements : [],
      })

      onSubmittedToday(submittedOn)

      navigate('/result')
    } catch {
      setSubmitError('Could not grade submission right now. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="page-stack">
      <div className="card section-head">
        <p className="section-label">Daily Task</p>
        <h2>Cece&apos;s Daily Task — 1 writing, 5 math &amp; 5 reasoning. You can do it! ✨</h2>
        <SubmissionCalendar submittedDates={submittedDates} />
        <div className="task-actions">
          <button
            className="generate-button"
            type="button"
            onClick={handleGenerate}
            disabled={isGenerating || !canGenerateNextSet}
          >
            {isGenerating ? 'Generating...' : 'Generate'}
          </button>
          <p className="generate-hint">
            Submit your current answers first, then generate a new set of questions adapted to your performance, Cece.
          </p>
        </div>
        {generateError ? <p className="generate-error">{generateError}</p> : null}
      </div>

      <form className="task-form" onSubmit={handleSubmit}>
        {questions.map((question) => (
          <article className="card question-card" key={question.id}>
            <p className="section-label">{question.title}</p>
            <h3>{question.prompt}</h3>
            {question.focus ? <p className="question-focus">Focus: {question.focus}</p> : null}

            {question.type === 'writing' ? (
              <>
                <div className="writing-hints" aria-label="Writing hints">
                  <p className="hint-title">Writing hints</p>
                  <div className="hint-grid">
                    <div>
                      <p className="hint-label">Structure</p>
                      <ul>
                        {getWritingHints(question.focus).structure.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <p className="hint-label">连接词 (connectors)</p>
                      <p className="hint-inline">{getWritingHints(question.focus).connectors.join(' ')}</p>
                    </div>
                    <div>
                      <p className="hint-label">Viewpoint starters</p>
                      <ul>
                        {getWritingHints(question.focus).viewpoints.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>

                <textarea
                  className="task-input task-textarea"
                  value={answers[question.id]}
                  onChange={(event) => updateAnswer(question.id, event.target.value)}
                  rows={4}
                  required
                />
              </>
            ) : question.type === 'math' ? (
              <input
                className="task-input"
                type="number"
                value={answers[question.id]}
                onChange={(event) => updateAnswer(question.id, event.target.value)}
                required
              />
            ) : (
              <div className="options-grid">
                {question.options.map((option) => (
                  <label className="option-item" key={option}>
                    <input
                      type="radio"
                      name={question.id}
                      value={option}
                      checked={answers[question.id] === option}
                      onChange={(event) => updateAnswer(question.id, event.target.value)}
                      required
                    />
                    <span>{option}</span>
                  </label>
                ))}
              </div>
            )}
          </article>
        ))}

        <button className="submit-button" type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Grading your answers, Cece...' : 'Submit My Answers'}
        </button>
        {submitError ? <p className="generate-error">{submitError}</p> : null}
      </form>
    </section>
  )
}

function SubmissionCalendar({ submittedDates }) {
  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth()
  const firstDay = new Date(year, month, 1)
  const lastDay = new Date(year, month + 1, 0)
  const startWeekDay = firstDay.getDay()
  const totalDays = lastDay.getDate()
  const todayKey = formatDateKey(now)

  const cells = []
  for (let i = 0; i < startWeekDay; i += 1) {
    cells.push({ type: 'empty', id: `empty-${i}` })
  }
  for (let day = 1; day <= totalDays; day += 1) {
    const date = new Date(year, month, day)
    const key = formatDateKey(date)
    cells.push({
      type: 'day',
      id: key,
      day,
      submitted: submittedDates.includes(key),
      isToday: key === todayKey,
    })
  }

  return (
    <section className="calendar-box" aria-label="Daily task submission calendar">
      <p className="calendar-title">
        {now.toLocaleString('en-NZ', { month: 'long', year: 'numeric' })}
      </p>
      <div className="calendar-weekdays">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
          <span key={day}>{day}</span>
        ))}
      </div>
      <div className="calendar-grid">
        {cells.map((cell) => {
          if (cell.type === 'empty') {
            return <span className="calendar-cell empty" key={cell.id} />
          }

          const className = [
            'calendar-cell',
            cell.submitted ? 'submitted' : '',
            cell.submitted ? 'completed' : '',
            cell.isToday ? 'today' : '',
          ]
            .filter(Boolean)
            .join(' ')

          return (
            <span
              className={className}
              key={cell.id}
              title={cell.submitted ? 'Completed' : ''}
              aria-label={cell.submitted ? `Day ${cell.day} completed` : `Day ${cell.day}`}
            >
              {cell.day}
            </span>
          )
        })}
      </div>
      <p className="calendar-legend">
        <span className="legend-dot" aria-hidden="true" /> Completed day
      </p>
    </section>
  )
}

function ResultPage({ submission }) {
  if (!submission) {
    return (
      <section className="page-grid result-grid">
        <article className="card spotlight-card">
          <p className="section-label">Result</p>
          <h2>No submission yet, Cece!</h2>
          <p className="lede">Head to the Daily Task page, answer all 11 questions, and submit to see your score and personalized feedback here.</p>
        </article>
      </section>
    )
  }

  return (
    <section className="page-grid result-grid">
      <article className="card spotlight-card">
        <p className="section-label">Result</p>
        <h2>Amazing work, Cece! Here&apos;s how you did. 🎉</h2>
        <div className="result-meta">
          <span className="result-badge">Completed</span>
          {submission.submittedOn ? <span className="result-badge">Date: {submission.submittedOn}</span> : null}
          {submission.gradedBy ? <span className="result-badge">Graded by {submission.gradedBy}</span> : null}
          {submission.aiUsed ? <span className="result-badge">OpenAI API key active</span> : <span className="result-badge">Fallback mode</span>}
        </div>
        <p className="lede">
          Cece, you answered {submission.correctCount} out of {submission.total} questions correctly. Keep it up!
        </p>
        <div className="result-score">
          <span>Overall score</span>
          <strong>{submission.score}%</strong>
        </div>
      </article>

      <section className="result-list">
        {submission.breakdown.map((item) => {
          const displaySampleAnswer =
            item.type === 'writing'
              ? item.sampleAnswer || buildWritingSampleEssay(item.prompt, item.studentAnswer)
              : item.sampleAnswer

          return (
            <article className="card result-card" key={item.id}>
              <span>{item.title}</span>
              <strong>{item.isCorrect ? 'Correct ✅' : 'Needs work 📝'}</strong>

              {item.studentAnswer ? (
                <div className="result-student-block">
                  <p className="result-student-label">📋 Your answer:</p>
                  <p className="result-student-text">{item.studentAnswer}</p>
                </div>
              ) : (
                <p className="result-student-empty">⚠️ No answer submitted for this question.</p>
              )}

              {item.feedback ? <p className="result-feedback">{item.feedback}</p> : null}

              {item.correctAnswer ? (
                <p className="result-answer"><strong>Correct answer:</strong> {item.correctAnswer}</p>
              ) : null}

              {(item.type === 'writing' || displaySampleAnswer) ? (
                <div className={`result-sample-block${item.type === 'writing' ? ' result-sample-essay' : ''}`}>
                  <p className="result-sample-label">
                    {item.type === 'writing'
                      ? item.studentAnswer
                        ? '✏️ Sample essay (improved from your response, Cece):'
                        : '✏️ Sample essay for you, Cece:'
                      : item.studentAnswer
                        ? '💡 Model solution (based on your working):'
                        : '💡 Model solution:'}
                  </p>
                  <p className="result-sample-text">{displaySampleAnswer}</p>
                </div>
              ) : null}
            </article>
          )
        })}
      </section>

      {(submission.strengths?.length || submission.improvements?.length) ? (
        <section className="card result-notes">
          {submission.strengths?.length ? (
            <div>
              <p className="section-label">Cece&apos;s Strengths 💪</p>
              <ul>
                {submission.strengths.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ) : null}
          {submission.improvements?.length ? (
            <div>
              <p className="section-label">Areas to Grow, Cece 🌱</p>
              <ul>
                {submission.improvements.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>
      ) : null}
    </section>
  )
}

export default App