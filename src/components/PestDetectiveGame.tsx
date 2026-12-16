import { useState } from 'react'
import { Bug, CheckCircle2, CircleHelp, Eye, Leaf, RotateCcw, ShieldAlert, XCircle } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Progress } from '@/components/ui/progress'
import { PEST_DETECTIVE_CASES, PEST_DETECTIVE_POINTS_PER_CORRECT_ANSWER } from '@/lib/pestDetective'

interface PestDetectiveGameProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  bestScore: number
  onComplete: (score: number) => void
}

const patternStyles = {
  rings: { label: 'Ringed leaf spots' },
  aphids: { label: 'Insect clusters' },
  whorl: { label: 'Whorl feeding damage' },
  powder: { label: 'Powder-like patches' },
  stippling: { label: 'Fine leaf stippling' },
  hopperburn: { label: 'Yellowing at plant base' },
}

function CropIllustration({ cropEmoji, pattern, label }: { cropEmoji: string; pattern: keyof typeof patternStyles; label: string }) {
  return (
    <div
      role="img"
      aria-label={`${label} on crop`}
      className="relative flex min-h-44 flex-col items-center justify-center overflow-hidden rounded-2xl border bg-gradient-to-b from-sky-100 via-emerald-50 to-amber-100 p-3"
    >
      <div className="absolute right-4 top-3 h-7 w-7 rounded-full bg-amber-300/80" />
      <svg viewBox="0 0 220 145" className="relative h-28 w-full max-w-52" aria-hidden="true">
        <path d="M110 139 C108 112 112 87 109 40" fill="none" stroke="#477c37" strokeWidth="8" strokeLinecap="round" />
        <path d="M110 76 C88 53 73 55 55 62 C63 83 86 91 110 83" fill="#76b94e" stroke="#477c37" strokeWidth="3" />
        <path d="M110 99 C134 75 153 77 174 84 C163 106 140 114 110 106" fill="#8bc95a" stroke="#477c37" strokeWidth="3" />
        <path d="M109 56 C93 38 90 23 95 11 C111 19 119 35 112 52" fill="#a2d96d" stroke="#477c37" strokeWidth="3" />
        {pattern === 'rings' && (
          <g fill="none" stroke="#8e5940" strokeWidth="4">
            <circle cx="75" cy="69" r="13" /><circle cx="75" cy="69" r="6" />
            <circle cx="149" cy="94" r="11" /><circle cx="149" cy="94" r="5" />
          </g>
        )}
        {pattern === 'aphids' && (
          <g fill="#283f28">
            <circle cx="103" cy="66" r="4" /><circle cx="99" cy="75" r="4" /><circle cx="105" cy="84" r="4" />
            <circle cx="114" cy="60" r="4" /><circle cx="117" cy="72" r="4" /><circle cx="113" cy="82" r="4" />
          </g>
        )}
        {pattern === 'whorl' && (
          <g fill="none" stroke="#7f5334" strokeWidth="5" strokeLinecap="round">
            <path d="M104 49 l-12 -7 M111 45 l9 -12 M108 55 l16 2 M101 58 l-12 9" />
          </g>
        )}
        {pattern === 'powder' && (
          <g fill="#f7fff0" stroke="#a3bd8e" strokeWidth="1.5">
            <circle cx="69" cy="68" r="5" /><circle cx="83" cy="77" r="6" /><circle cx="76" cy="86" r="4" />
            <circle cx="147" cy="91" r="5" /><circle cx="158" cy="98" r="6" /><circle cx="143" cy="105" r="4" />
          </g>
        )}
        {pattern === 'stippling' && (
          <g fill="#e8e59b">
            <circle cx="67" cy="65" r="2.5" /><circle cx="80" cy="71" r="2.5" /><circle cx="91" cy="78" r="2.5" />
            <circle cx="139" cy="87" r="2.5" /><circle cx="151" cy="93" r="2.5" /><circle cx="162" cy="99" r="2.5" />
            <circle cx="145" cy="104" r="2.5" /><circle cx="157" cy="83" r="2.5" />
          </g>
        )}
        {pattern === 'hopperburn' && (
          <g fill="none" stroke="#e0b83e" strokeWidth="7" strokeLinecap="round">
            <path d="M74 127 Q110 112 146 128" /><path d="M83 135 Q111 125 137 136" />
          </g>
        )}
      </svg>
      <span className="absolute bottom-8 right-7 text-3xl drop-shadow-sm" aria-hidden="true">{cropEmoji}</span>
      <div className="relative mt-1 rounded-full bg-background/90 px-3 py-1 text-center text-xs font-semibold shadow-sm">
        {label}
      </div>
    </div>
  )
}

export function PestDetectiveGame({ open, onOpenChange, bestScore, onComplete }: PestDetectiveGameProps) {
  const [caseIndex, setCaseIndex] = useState(0)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [complete, setComplete] = useState(false)

  const currentCase = PEST_DETECTIVE_CASES[caseIndex]
  const selectedAnswer = answers[currentCase.id]
  const correctCount = PEST_DETECTIVE_CASES.filter((item) => answers[item.id] === item.answer).length
  const score = correctCount * PEST_DETECTIVE_POINTS_PER_CORRECT_ANSWER
  const isCorrect = selectedAnswer === currentCase.answer
  const pattern = patternStyles[currentCase.pattern]

  const chooseAnswer = (answer: string) => {
    if (selectedAnswer) return
    setAnswers((previous) => ({ ...previous, [currentCase.id]: answer }))
  }

  const advance = () => {
    if (caseIndex === PEST_DETECTIVE_CASES.length - 1) {
      setComplete(true)
      onComplete(score)
      return
    }
    setCaseIndex((index) => index + 1)
  }

  const playAgain = () => {
    setCaseIndex(0)
    setAnswers({})
    setComplete(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <div className="mb-1 flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-500/10 text-emerald-700"><Bug className="h-5 w-5" /></span>
            <Badge variant="secondary">Field investigation · 6 cases</Badge>
          </div>
          <DialogTitle className="text-2xl">Pest Detective</DialogTitle>
          <DialogDescription>Inspect the clues, choose the most likely cause, and learn what to check next.</DialogDescription>
        </DialogHeader>

        {complete ? (
          <div className="space-y-5 py-3 text-center">
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-500/10 text-emerald-700">
              <Eye className="h-8 w-8" />
            </div>
            <div>
              <h3 className="text-2xl font-bold">Investigation complete</h3>
              <p className="mt-1 text-muted-foreground">You correctly identified {correctCount} of {PEST_DETECTIVE_CASES.length} cases.</p>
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
              These clues are for learning, not a confirmed diagnosis. Similar symptoms can have different causes; verify with local agricultural guidance.
            </p>
            <Button onClick={playAgain}><RotateCcw className="mr-2 h-4 w-4" />Play again</Button>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium">Case {caseIndex + 1} of {PEST_DETECTIVE_CASES.length}</span>
              <span className="text-muted-foreground">{score} points</span>
            </div>
            <Progress value={((caseIndex + 1) / PEST_DETECTIVE_CASES.length) * 100} aria-label="Game progress" />

            <div className="grid gap-4 sm:grid-cols-[150px_1fr]">
              <CropIllustration cropEmoji={currentCase.cropEmoji} pattern={currentCase.pattern} label={pattern.label} />
              <Card>
                <CardHeader className="pb-3">
                  <CardDescription className="flex items-center gap-2"><Leaf className="h-4 w-4" />Crop under inspection</CardDescription>
                  <CardTitle>{currentCase.crop}</CardTitle>
                </CardHeader>
                <CardContent>
                  <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold"><Eye className="h-4 w-4" />Field notes</h3>
                  <ul className="space-y-2 text-sm text-muted-foreground">
                    {currentCase.clues.map((clue) => <li key={clue} className="flex gap-2"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />{clue}</li>)}
                  </ul>
                </CardContent>
              </Card>
            </div>

            <fieldset>
              <legend className="mb-3 flex items-center gap-2 text-sm font-semibold"><CircleHelp className="h-4 w-4" />What is the most likely cause?</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {currentCase.options.map((option) => {
                  const chosen = selectedAnswer === option
                  const correctChoice = selectedAnswer && option === currentCase.answer
                  return (
                    <Button
                      key={option}
                      type="button"
                      variant={correctChoice ? 'default' : chosen ? 'destructive' : 'outline'}
                      className="h-auto min-h-12 justify-start whitespace-normal py-3 text-left"
                      disabled={Boolean(selectedAnswer)}
                      onClick={() => chooseAnswer(option)}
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
                    {isCorrect ? <CheckCircle2 className="h-5 w-5 text-emerald-600" /> : <ShieldAlert className="h-5 w-5 text-amber-600" />}
                    {isCorrect ? 'Correct — good field observation!' : `Not quite. The likely cause is ${currentCase.answer}.`}
                  </p>
                  <p className="text-sm text-muted-foreground">{currentCase.explanation}</p>
                  <p className="text-sm"><strong>What to do next:</strong> {currentCase.response}</p>
                </CardContent>
              </Card>
            )}

            <div className="flex justify-end">
              <Button onClick={advance} disabled={!selectedAnswer}>
                {caseIndex === PEST_DETECTIVE_CASES.length - 1 ? 'Finish investigation' : 'Next case'}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
