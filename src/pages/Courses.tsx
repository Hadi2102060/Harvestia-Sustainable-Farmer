import React from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { AudioButton } from "@/components/ui/audio-button"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Input } from "@/components/ui/input"
import { StatsCard } from "@/components/StatsCard"
import { ProgressRing } from "@/components/ProgressRing"
import type { Course } from '@/lib/courses'
import { useCoursesCatalog } from '@/hooks/useCoursesCatalog'
import { useUserProgress } from '@/hooks/useUserProgress'
import { useCourseRatings } from '@/hooks/useCourseRatings'
import { useAuth } from '@/hooks/useAuth'
import { CourseRatingControl } from '@/components/CourseRatingControl'
import { useNavigate } from 'react-router-dom'
import { 
  BookOpen, 
  Play, 
  Award, 
  Clock, 
  Users,
  Star,
  GraduationCap,
  TrendingUp,
  CheckCircle
} from "lucide-react"
import { Search, Sprout, Briefcase, Database } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

function courseCategory(course: Course) {
  if (course.track === 'Agriculture') return 'Agriculture'
  return course.tags?.[0] || course.track || 'Agriculture'
}

function categoryIcon(category: string) {
  if (/data|analytic|nasa|remote/i.test(category)) return Database
  if (/project|professional|safety|leadership|strategy|product|agile|okrs/i.test(category)) return Briefcase
  return Sprout
}

function thumbnailTone(category: string) {
  if (/data|analytic|nasa|remote/i.test(category)) return 'from-sky-950 via-cyan-800 to-emerald-500'
  if (/project|professional|safety|leadership|strategy|product|agile|okrs/i.test(category)) return 'from-indigo-950 via-slate-800 to-emerald-600'
  return 'from-emerald-950 via-green-800 to-lime-500'
}

export default function Courses() {
  const navigate = useNavigate()
  const { user, isGuest } = useAuth()
  const { courseProgress, loading: progressLoading, error: progressError } = useUserProgress()
  const { courses, loading: coursesLoading } = useCoursesCatalog()
  const { ratings, myRatings, loading: ratingsLoading, error: ratingsError, rateCourse } = useCourseRatings()
  const [preview, setPreview] = React.useState<{ open: boolean; course: Course | null }>({ open: false, course: null })
  const [searchTerm, setSearchTerm] = React.useState('')
  const [category, setCategory] = React.useState('All')
  const getPct = (id: string) => courseProgress.find(c => c.course_id === id)?.progress ?? 0
  const totalCourses = courses.length
  const completedCourses = courses.filter(c => {
    const progress = courseProgress.find((entry) => entry.course_id === c.id)
    return !!progress && (progress.completed || (progress.progress ?? 0) >= 100)
  }).length
  const inProgressCourses = courses.filter(c => {
    const p = getPct(c.id); return p > 0 && p < 100
  }).length
  const totalRatingSum = Object.values(ratings).reduce((sum, rating) => sum + rating.sum, 0)
  const totalRatingCount = Object.values(ratings).reduce((count, rating) => count + rating.count, 0)
  const avgRating = totalRatingCount > 0 ? (totalRatingSum / totalRatingCount).toFixed(1) : '—'
  const statsLoading = progressLoading || coursesLoading || ratingsLoading
  const statsError = progressError || ratingsError
  const categories = Array.from(new Set(courses.map(courseCategory))).sort()
  const normalizedSearch = searchTerm.trim().toLowerCase()
  const filtered = courses.filter(course => {
    const matchesCategory = category === 'All' || courseCategory(course) === category
    const searchableText = [course.title, course.description, course.instructor, course.track, ...(course.tags ?? [])].join(' ').toLowerCase()
    return matchesCategory && (!normalizedSearch || searchableText.includes(normalizedSearch))
  })

  return (
    <div className="container py-6">
      <div className="mb-8 animate-fade-in">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground flex items-center">
              <GraduationCap className="h-8 w-8 mr-3 text-primary animate-float" />
              Agricultural Courses
            </h1>
            <p className="text-muted-foreground mt-2">
              Master sustainable farming with expert-led courses and earn certificates
            </p>
          </div>
          <div className="text-center">
            <ProgressRing progress={totalCourses ? (completedCourses / totalCourses) * 100 : 0} size={80} />
            <p className="text-xs text-muted-foreground mt-1">Course Progress</p>
          </div>
        </div>
      </div>

      {/* Enhanced Stats */}
  <div className="grid md:grid-cols-4 gap-4 mb-8">
        <StatsCard
          title="Total Courses"
          value={coursesLoading ? '…' : totalCourses}
          icon={BookOpen}
          animate={true}
        />
        <StatsCard
          title="Completed"
          value={statsLoading ? '…' : statsError ? '—' : completedCourses}
          icon={CheckCircle}
          animate={true}
        />
        <StatsCard
          title="In Progress"
          value={statsLoading ? '…' : statsError ? '—' : inProgressCourses}
          icon={TrendingUp}
          animate={true}
        />
        <StatsCard
          title="Avg Rating"
          value={ratingsLoading ? '…' : ratingsError ? '—' : avgRating}
          icon={Star}
          animate={true}
        />
      </div>

      <section className="mb-6 space-y-4 rounded-2xl border bg-card p-4 shadow-sm sm:p-5" aria-label="Find a course">
        <div className="relative max-w-2xl">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={searchTerm} onChange={event => setSearchTerm(event.target.value)} placeholder="Search courses, topics, or instructors…" className="h-11 pl-10" aria-label="Search courses" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-sm font-medium text-muted-foreground">Categories</span>
          {['All', ...categories].map(item => (
            <AudioButton key={item} size="sm" variant={category === item ? 'default' : 'outline'} onClick={() => setCategory(item)} soundType="button">{item}</AudioButton>
          ))}
          <span className="ml-auto text-sm text-muted-foreground">{filtered.length} of {courses.length} courses</span>
        </div>
      </section>

      {filtered.length === 0 ? (
        <Card className="border-dashed"><CardContent className="flex flex-col items-center py-14 text-center">
          <Search className="mb-3 h-8 w-8 text-muted-foreground" />
          <p className="font-semibold">No matching courses</p>
          <p className="mt-1 text-sm text-muted-foreground">Try another search or select a different category.</p>
          <Button variant="link" onClick={() => { setSearchTerm(''); setCategory('All') }}>Clear filters</Button>
        </CardContent></Card>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((course, index) => {
            const courseCat = courseCategory(course)
            const ThumbnailIcon = categoryIcon(courseCat)
            const courseProgressPct = getPct(course.id)
            return (
              <Card key={course.id} className="group flex h-full flex-col overflow-hidden border-border/70 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl animate-fade-in" style={{ animationDelay: `${Math.min(index, 8) * 0.06}s` }}>
                <div className={`relative aspect-[16/9] overflow-hidden bg-gradient-to-br ${thumbnailTone(courseCat)}`}>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="absolute -right-10 -top-12 h-48 w-48 rounded-full border border-white/20" />
                    <div className="absolute -bottom-20 -left-10 h-56 w-56 rounded-full border border-white/20" />
                    <div className="relative flex flex-col items-center gap-2 text-white drop-shadow-sm">
                      <ThumbnailIcon className="h-14 w-14 opacity-90" strokeWidth={1.4} />
                      <span className="text-xs font-semibold uppercase tracking-[0.2em]">Harvestia Learning</span>
                    </div>
                  </div>
                  {course.coverImage && <img src={course.coverImage} alt={`${course.title} course thumbnail`} loading="lazy" onError={event => { event.currentTarget.style.display = 'none' }} className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />}
                  <Badge className="absolute left-3 top-3 border border-white/25 bg-background/90 text-foreground shadow-sm hover:bg-background/90">{courseCat}</Badge>
                  <Badge variant="secondary" className="absolute right-3 top-3 shadow-sm">{course.difficulty}</Badge>
                </div>
                <CardHeader className="flex-1 space-y-3 p-5">
                  <div className="flex min-h-6 flex-wrap gap-2">
                    {course.certificate && <Badge variant="outline" className="text-primary"><Award className="mr-1 h-3 w-3" />Certificate</Badge>}
                    {course.tags?.slice(0, 2).map(tagItem => <Badge key={tagItem} variant="secondary" className="font-normal">{tagItem}</Badge>)}
                  </div>
                  <div><CardTitle className="line-clamp-2 text-lg leading-snug">{course.title}</CardTitle><CardDescription className="mt-2 line-clamp-3 text-sm">{course.description}</CardDescription></div>
                  <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{course.duration}</span>
                    <span className="inline-flex items-center gap-1"><BookOpen className="h-3.5 w-3.5" />{course.lessons.length} lessons</span>
                  </div>
                  <CourseRatingControl
                    courseId={course.id}
                    title={course.title}
                    summary={ratings[course.id]}
                    myRating={myRatings[course.id]}
                    canRate={Boolean(user && !isGuest)}
                    unavailable={Boolean(ratingsError)}
                    onRate={rateCourse}
                    compact
                  />
                  <p className="text-xs text-muted-foreground">Instructor: {course.instructor}</p>
                </CardHeader>
                <CardContent className="space-y-4 px-5 pb-5 pt-0">
                  {courseProgressPct > 0 && <div className="space-y-1.5"><div className="flex justify-between text-xs"><span className="font-medium">Your progress</span><span className="text-muted-foreground">{courseProgressPct}%</span></div><Progress value={courseProgressPct} className="h-1.5" /></div>}
                  <div className="flex gap-2">
                    <AudioButton onClick={() => navigate(`/courses/${course.id}`)} className="flex-1" soundType="button"><Play className="mr-2 h-4 w-4" />{courseProgressPct > 0 ? 'Continue' : 'Start Course'}</AudioButton>
                    <AudioButton variant="outline" onClick={() => setPreview({ open: true, course })} soundType="notification">Preview</AudioButton>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
      {/* Preview Modal */}
      <Dialog open={preview.open} onOpenChange={(open) => setPreview(prev => ({ open, course: open ? prev.course : null }))}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-primary" />
              {preview.course?.title ?? 'Course Preview'}
            </DialogTitle>
            <DialogDescription>
              {preview.course?.description}
            </DialogDescription>
          </DialogHeader>
          {preview.course && (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-3 text-sm text-muted-foreground">
                <span className="inline-flex items-center"><Clock className="h-4 w-4 mr-1" /> {preview.course.duration}</span>
                <span className="inline-flex items-center"><Users className="h-4 w-4 mr-1" /> {preview.course.students.toLocaleString()} students</span>
                <Badge variant="outline">{preview.course.difficulty}</Badge>
              </div>
              <CourseRatingControl
                courseId={preview.course.id}
                title={preview.course.title}
                summary={ratings[preview.course.id]}
                myRating={myRatings[preview.course.id]}
                canRate={Boolean(user && !isGuest)}
                unavailable={Boolean(ratingsError)}
                onRate={rateCourse}
              />
              <div>
                <h4 className="text-sm font-medium mb-2">What you'll learn</h4>
                <ul className="list-disc pl-5 space-y-1 text-sm text-muted-foreground">
                  {preview.course.lessons.slice(0, 4).map(l => (
                    <li key={l.id}>{l.title} <span className="text-xs">({l.minutes} min)</span></li>
                  ))}
                </ul>
              </div>
              <div className="flex items-center gap-2">
                <AudioButton onClick={() => { setPreview({ open: false, course: null }); navigate(`/courses/${preview.course?.id}`) }} className="flex-1" soundType="button">
                  <Play className="h-4 w-4 mr-2" /> Start Learning
                </AudioButton>
                <AudioButton variant="secondary" onClick={() => setPreview({ open: false, course: null })} soundType="button">Close</AudioButton>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

