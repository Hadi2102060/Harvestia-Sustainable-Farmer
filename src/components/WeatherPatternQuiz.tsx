import { useEffect, useState } from 'react'
import { CheckCircle2, CloudSun, Droplets, RotateCcw, ShieldAlert, Thermometer, Wind, XCircle } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Progress } from '@/components/ui/progress'
import { WEATHER_PATTERN_POINTS_PER_CORRECT_ANSWER, WEATHER_PATTERN_QUESTIONS } from '@/lib/weatherPatternQuiz'

interface WeatherPatternQuizProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  bestScore: number
  onComplete: (score: number) => void
}

const readingIcons = [Droplets, Thermometer, Wind]

export function WeatherPatternQuiz({ open, onOpenChange, bestScore, onComplete }: WeatherPatternQuizProps) {
  const [questionIndex, setQuestionIndex] = useState(0)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [complete, setComplete] = useState(false)

  const currentQuestion = WEATHER_PATTERN_QUESTIONS[questionIndex]
  const selectedAnswer = answers[currentQuestion.id]
  const correctCount = WEATHER_PATTERN_QUESTIONS.filter((item) => answers[item.id] === item.answer).length
  const score = correctCount * WEATHER_PATTERN_POINTS_PER_CORRECT_ANSWER
  const isCorrect = selectedAnswer === currentQuestion.answer

  useEffect(() => {
    if (open) {
      setQuestionIndex(0)
      setAnswers({})
      setComplete(false)
    }
  }, [open])

  const advance = () => {
    if (questionIndex === WEATHER_PATTERN_QUESTIONS.length - 1) {
      setComplete(true)
      onComplete(score)
      return
    }
    setQuestionIndex((index) => index + 1)
  }

  const playAgain = () => {
    setQuestionIndex(0)
    setAnswers({})
    setComplete(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <div className="mb-1 flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-sky-500/10 text-sky-700">
              <CloudSun className="h-5 w-5" />
            </span>
            <Badge variant="secondary">Forecast challenge · 6 questions</Badge>
          </div>
          <DialogTitle className="text-2xl">Weather Pattern Quiz</DialogTitle>
          <DialogDescription>
            Read the sample forecast, choose a farm-ready response, and learn what the pattern can tell you.
          </DialogDescription>
        </DialogHeader>

        {complete ? (
          <div className="space-y-5 py-3 text-center">
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-sky-500/10 text-sky-700">
              <CloudSun className="h-8 w-8" />
            </div>
            <div>
              <h3 className="text-2xl font-bold">Forecast challenge complete</h3>
              <p className="mt-1 text-muted-foreground">
                You answered {correctCount} of {WEATHER_PATTERN_QUESTIONS.length} questions correctly.
              </p>
            </div>
            <Card className="mx-auto max-w-sm text-left">
              <CardContent className="flex items-center justify-between p-4">
                <span className="text-sm text-muted-foreground">Your score</span>
                <span className="text-2xl font-bold text-primary">{score}</span>
              </CardContent>
              <CardContent className="flex items-center justify-between border-t p-4">
                <span className="text-sm text-muted-foreground">Best score</span>
                <span className="font-semibold">{Math.max(bestScore, score)}</span>
              </CardContent>
            </Card>
            <p className="mx-auto max-w-lg text-sm text-muted-foreground">
              Forecasts are estimates, not field measurements. Check trusted local weather services and crop-specific guidance before making farm decisions.
            </p>
            <Button onClick={playAgain}><RotateCcw className="mr-2 h-4 w-4" />Play again</Button>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium">Question {questionIndex + 1} of {WEATHER_PATTERN_QUESTIONS.length}</span>
              <span className="text-muted-foreground">{score} points</span>
            </div>
            <Progress
              value={((questionIndex + 1) / WEATHER_PATTERN_QUESTIONS.length) * 100}
              aria-label="Quiz progress"
            />

            <Card>
              <CardHeader className="pb-3">
                <CardDescription>Sample farm forecast</CardDescription>
                <CardTitle className="text-lg">{currentQuestion.scenario}</CardTitle>
              </CardHeader>
              <CardContent>
                <dl className="grid gap-3 sm:grid-cols-3">
                  {currentQuestion.readings.map((reading, index) => {
                    const ReadingIcon = readingIcons[index % readingIcons.length]
                    return (
                      <div key={reading.label} className="rounded-lg border bg-muted/30 p-3">
                        <dt className="flex items-center gap-2 text-xs text-muted-foreground">
                          <ReadingIcon className="h-4 w-4" />
                          {reading.label}
                        </dt>
                        <dd className="mt-1 font-semibold">{reading.value}</dd>
                      </div>
                    )
                  })}
                </dl>
              </CardContent>
            </Card>

            <fieldset>
              <legend className="mb-3 text-sm font-semibold">{currentQuestion.question}</legend>
              <div className="grid gap-2">
                {currentQuestion.options.map((option) => {
                  const chosen = selectedAnswer === option
                  const correctChoice = Boolean(selectedAnswer) && option === currentQuestion.answer
                  return (
                    <Button
                      key={option}
                      type="button"
                      variant={correctChoice ? 'default' : chosen ? 'destructive' : 'outline'}
                      className="h-auto min-h-12 justify-start whitespace-normal py-3 text-left"
                      disabled={Boolean(selectedAnswer)}
                      onClick={() => setAnswers((previous) => ({ ...previous, [currentQuestion.id]: option }))}
                    >
                      {correctChoice && <CheckCircle2 className="mr-2 h-4 w-4 shrink-0" />}
                      {chosen && !isCorrect && <XCircle className="mr-2 h-4 w-4 shrink-0" />}
                      {option}
                    </Button>
                  )
                })}
              </div>
            </fieldset>

            {selectedAnswer && (
              <Card aria-live="polite" className={isCorrect ? 'border-emerald-500/40 bg-emerald-500/5' : 'border-amber-500/40 bg-amber-500/5'}>
                <CardContent className="space-y-3 p-4">
                  <p className="flex items-center gap-2 font-semibold">
                    {isCorrect
                      ? <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                      : <ShieldAlert className="h-5 w-5 text-amber-600" />}
                    {isCorrect ? 'Correct — good forecast reading!' : `Not quite. The best response is: ${currentQuestion.answer}.`}
                  </p>
                  <p className="text-sm text-muted-foreground">{currentQuestion.explanation}</p>
                </CardContent>
              </Card>
            )}

            <div className="flex justify-end">
              <Button onClick={advance} disabled={!selectedAnswer}>
                {questionIndex === WEATHER_PATTERN_QUESTIONS.length - 1 ? 'Finish quiz' : 'Next question'}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
