'use client'

import { useState, useCallback, useEffect } from 'react'
import { callAIAgent, type AIAgentResponse } from '@/lib/aiAgent'
import { copyToClipboard } from '@/lib/clipboard'
import { useLyzrAgentEvents } from '@/lib/lyzrAgentEvents'
import { AgentActivityPanel } from '@/components/AgentActivityPanel'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { ScrollArea } from '@/components/ui/scroll-area'
import { FiHome, FiFileText, FiSearch, FiImage, FiCopy, FiDownload, FiRefreshCw, FiArrowRight, FiCheck, FiX, FiAlertCircle, FiTrendingUp, FiBarChart2, FiEye, FiEdit3, FiZap, FiLayout, FiTarget, FiLink, FiType, FiList, FiHash, FiClock, FiChevronRight, FiActivity } from 'react-icons/fi'

// --- Agent IDs ---
const CONTENT_COORDINATOR_ID = '6995c2366f5432d05193e4b5'
const SEO_ANALYZER_ID = '6995c236d207934008243f70'
const GRAPHICS_GENERATOR_ID = '6995c236fda9810fec2ba39f'

// --- TypeScript Interfaces ---
interface ContentResult {
  article_title: string
  meta_description: string
  article_content: string
  keywords_used: string[]
  word_count: number
  seo_score: string
  headings: string[]
  summary: string
}

interface SeoMetric {
  score: number
  details: string
  recommendation: string
}

interface SeoRecommendation {
  priority: string
  action: string
  impact: string
}

interface SeoResult {
  overall_score: number
  keyword_density: SeoMetric
  meta_tags: SeoMetric
  readability: SeoMetric
  heading_structure: SeoMetric
  internal_linking: SeoMetric
  content_length: SeoMetric
  recommendations: SeoRecommendation[]
}

interface GraphicsResultData {
  image_description: string
  asset_type: string
  dimensions: string
  style_notes: string
}

interface ArtifactFile {
  file_url: string
}

interface ActivityLogEntry {
  id: string
  action: string
  agent: string
  timestamp: string
}

type ScreenType = 'dashboard' | 'content' | 'seo' | 'graphics'

// --- Sample Data ---
const SAMPLE_CONTENT_RESULT: ContentResult = {
  article_title: 'The Future of Digital Marketing: AI-Driven Strategies for 2025',
  meta_description: 'Discover how AI is revolutionizing digital marketing with data-driven strategies, predictive analytics, and personalized customer experiences.',
  article_content: '## Introduction\n\nThe digital marketing landscape is undergoing a seismic shift. Artificial intelligence is no longer a futuristic concept -- it is the driving force behind the most effective marketing strategies today.\n\n## Key AI-Driven Strategies\n\n### 1. Predictive Analytics\n\nPredictive analytics uses historical data and machine learning algorithms to forecast future customer behavior. Marketers can now anticipate purchase intent, identify at-risk customers, and optimize campaign timing with unprecedented accuracy.\n\n### 2. Personalized Content at Scale\n\nAI enables hyper-personalization across every touchpoint. From dynamic email subject lines to tailored product recommendations, brands can deliver unique experiences to millions of customers simultaneously.\n\n### 3. Conversational Marketing\n\nChatbots and virtual assistants have evolved beyond scripted responses. Modern AI-powered conversational tools understand context, sentiment, and intent, creating natural interactions that drive conversions.\n\n## Measuring Success\n\nThe key metrics for AI-driven campaigns include:\n- **Customer Lifetime Value (CLV)** increases of 20-35%\n- **Conversion rate improvements** of 15-25%\n- **Marketing ROI** gains of 30-50%\n\n## Conclusion\n\nBrands that embrace AI-driven marketing strategies will gain a significant competitive advantage. The time to act is now.',
  keywords_used: ['AI marketing', 'digital marketing', 'predictive analytics', 'personalization', 'conversational marketing', 'marketing ROI'],
  word_count: 1847,
  seo_score: '87/100',
  headings: ['Introduction', 'Key AI-Driven Strategies', 'Predictive Analytics', 'Personalized Content at Scale', 'Conversational Marketing', 'Measuring Success', 'Conclusion'],
  summary: 'This article explores how AI is transforming digital marketing through predictive analytics, hyper-personalization, and conversational tools. It provides actionable strategies and key metrics for measuring success.'
}

const SAMPLE_SEO_RESULT: SeoResult = {
  overall_score: 78,
  keyword_density: { score: 82, details: 'Primary keyword appears 8 times (1.8% density). Secondary keywords are well distributed throughout the content.', recommendation: 'Add 2-3 more instances of the primary keyword in the body text to reach optimal 2% density.' },
  meta_tags: { score: 90, details: 'Meta title is 58 characters (optimal). Meta description is 152 characters. Open Graph tags are present.', recommendation: 'Add schema markup for enhanced search snippets.' },
  readability: { score: 75, details: 'Flesch-Kincaid grade level: 10.2. Average sentence length: 18 words. Some paragraphs exceed 150 words.', recommendation: 'Break longer paragraphs into shorter ones. Aim for a grade level of 8-9 for broader accessibility.' },
  heading_structure: { score: 85, details: 'H1 present (1). H2 tags: 4. H3 tags: 3. Logical hierarchy maintained throughout.', recommendation: 'Add more H3 subheadings to break up longer sections for better scannability.' },
  internal_linking: { score: 55, details: 'Only 2 internal links found. No links to related content or category pages.', recommendation: 'Add 4-6 relevant internal links to related blog posts and service pages.' },
  content_length: { score: 80, details: 'Content is 1,847 words. Average competitor content is 2,100 words for this topic.', recommendation: 'Expand content to 2,000-2,500 words by adding case studies or data points.' },
  recommendations: [
    { priority: 'High', action: 'Add 4-6 internal links to related content pages', impact: 'Improves site architecture and distributes page authority' },
    { priority: 'High', action: 'Implement schema markup for article rich snippets', impact: 'Can increase click-through rate by 20-30%' },
    { priority: 'Medium', action: 'Expand content to 2,000+ words with case studies', impact: 'Longer content correlates with higher rankings for competitive keywords' },
    { priority: 'Medium', action: 'Improve readability by breaking up long paragraphs', impact: 'Better user engagement and lower bounce rate' },
    { priority: 'Low', action: 'Optimize images with descriptive alt text', impact: 'Improves image search visibility and accessibility' }
  ]
}

const SAMPLE_ACTIVITY: ActivityLogEntry[] = [
  { id: '1', action: 'Generated article: "AI Marketing Strategies"', agent: 'Content Coordinator', timestamp: '2 min ago' },
  { id: '2', action: 'SEO analysis completed (Score: 78/100)', agent: 'SEO Analyzer', timestamp: '5 min ago' },
  { id: '3', action: 'Created hero image for blog post', agent: 'Graphics Generator', timestamp: '12 min ago' },
]

// --- Markdown Renderer ---
function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold">{part}</strong>
    ) : (
      <span key={i}>{part}</span>
    )
  )
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return <h4 key={i} className="font-semibold text-sm mt-3 mb-1 text-foreground">{line.slice(4)}</h4>
        if (line.startsWith('## '))
          return <h3 key={i} className="font-semibold text-base mt-4 mb-1 text-foreground">{line.slice(3)}</h3>
        if (line.startsWith('# '))
          return <h2 key={i} className="font-bold text-lg mt-4 mb-2 text-foreground">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* '))
          return <li key={i} className="ml-4 list-disc text-sm text-foreground/80">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line))
          return <li key={i} className="ml-4 list-decimal text-sm text-foreground/80">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm text-foreground/80 leading-relaxed">{formatInline(line)}</p>
      })}
    </div>
  )
}

// --- Score Helpers ---
function getScoreColor(score: number): string {
  if (score >= 80) return 'text-green-600'
  if (score >= 60) return 'text-amber-600'
  return 'text-red-500'
}

function getScoreBg(score: number): string {
  if (score >= 80) return 'bg-green-100 text-green-700'
  if (score >= 60) return 'bg-amber-100 text-amber-700'
  return 'bg-red-100 text-red-700'
}

function getPriorityColor(priority: string): string {
  const p = (priority ?? '').toLowerCase()
  if (p === 'high') return 'bg-red-100 text-red-700 border-red-200'
  if (p === 'medium') return 'bg-amber-100 text-amber-700 border-amber-200'
  return 'bg-green-100 text-green-700 border-green-200'
}

// --- Sidebar Component ---
function AppSidebar({ activeScreen, onNavigate }: { activeScreen: ScreenType; onNavigate: (screen: ScreenType) => void }) {
  const navItems: { id: ScreenType; label: string; icon: React.ReactNode }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <FiHome className="h-5 w-5" /> },
    { id: 'content', label: 'Content Studio', icon: <FiFileText className="h-5 w-5" /> },
    { id: 'seo', label: 'SEO Analysis', icon: <FiSearch className="h-5 w-5" /> },
    { id: 'graphics', label: 'Graphics Studio', icon: <FiImage className="h-5 w-5" /> },
  ]

  return (
    <div className="w-64 shrink-0 h-screen flex flex-col border-r border-border" style={{ backgroundColor: 'hsl(30 38% 95%)' }}>
      <div className="p-6">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl flex items-center justify-center bg-primary text-primary-foreground">
            <FiZap className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-semibold text-foreground tracking-tight text-sm">Marketing</h1>
            <p className="text-xs text-muted-foreground">Command Center</p>
          </div>
        </div>
      </div>
      <Separator />
      <nav className="flex-1 p-4 space-y-1">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => onNavigate(item.id)}
            className={cn(
              'w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200',
              activeScreen === item.id
                ? 'bg-primary text-primary-foreground shadow-md'
                : 'text-foreground/70 hover:bg-secondary hover:text-foreground'
            )}
          >
            {item.icon}
            {item.label}
          </button>
        ))}
      </nav>
      <div className="p-4">
        <div className="rounded-xl p-4 bg-secondary/60 border border-border">
          <p className="text-xs font-medium text-foreground mb-2">Agent Status</p>
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-green-500" />
              <span className="text-xs text-muted-foreground">Content Coordinator</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-green-500" />
              <span className="text-xs text-muted-foreground">SEO Analyzer</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-green-500" />
              <span className="text-xs text-muted-foreground">Graphics Generator</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

// --- SEO Metric Card ---
function SeoMetricCard({ title, icon, metric }: { title: string; icon: React.ReactNode; metric: SeoMetric }) {
  const score = typeof metric?.score === 'number' ? metric.score : 0
  return (
    <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {icon}
            <CardTitle className="text-sm font-medium">{title}</CardTitle>
          </div>
          <Badge variant="outline" className={cn('text-xs font-semibold', getScoreBg(score))}>{score}/100</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <Progress value={score} className="h-2" />
        <p className="text-xs text-muted-foreground leading-relaxed">{metric?.details ?? 'No details available.'}</p>
        <div className="p-2.5 rounded-lg bg-primary/5 border border-primary/10">
          <p className="text-xs text-foreground/80">
            <FiAlertCircle className="inline h-3 w-3 mr-1 text-primary" />
            {metric?.recommendation ?? 'No recommendation.'}
          </p>
        </div>
      </CardContent>
    </Card>
  )
}

// --- Dashboard Screen ---
function DashboardScreen({
  onNavigate,
  stats,
  activityLog,
  showSample,
}: {
  onNavigate: (screen: ScreenType) => void
  stats: { articles: number; seoAudits: number; graphics: number }
  activityLog: ActivityLogEntry[]
  showSample: boolean
}) {
  const displayActivity = showSample ? SAMPLE_ACTIVITY : activityLog
  const displayStats = showSample ? { articles: 12, seoAudits: 28, graphics: 15 } : stats

  const workflows = [
    {
      id: 'content' as ScreenType,
      title: 'Content Studio',
      description: 'Generate SEO-optimized articles with AI-powered research and writing',
      icon: <FiEdit3 className="h-7 w-7" />,
      color: 'from-orange-500 to-amber-500',
    },
    {
      id: 'seo' as ScreenType,
      title: 'SEO Analysis',
      description: 'Analyze content for SEO performance and get actionable recommendations',
      icon: <FiTrendingUp className="h-7 w-7" />,
      color: 'from-rose-500 to-orange-500',
    },
    {
      id: 'graphics' as ScreenType,
      title: 'Graphics Studio',
      description: 'Create stunning marketing visuals and brand assets with AI',
      icon: <FiImage className="h-7 w-7" />,
      color: 'from-amber-500 to-yellow-500',
    },
  ]

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-semibold text-foreground tracking-tight">Dashboard</h2>
        <p className="text-sm text-muted-foreground mt-1">Your marketing command center overview</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
          <CardContent className="p-5 flex items-center gap-4">
            <div className="h-12 w-12 rounded-xl bg-orange-100 flex items-center justify-center">
              <FiFileText className="h-6 w-6 text-orange-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{displayStats.articles}</p>
              <p className="text-xs text-muted-foreground">Articles Generated</p>
            </div>
          </CardContent>
        </Card>
        <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
          <CardContent className="p-5 flex items-center gap-4">
            <div className="h-12 w-12 rounded-xl bg-rose-100 flex items-center justify-center">
              <FiBarChart2 className="h-6 w-6 text-rose-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{displayStats.seoAudits}</p>
              <p className="text-xs text-muted-foreground">SEO Audits Run</p>
            </div>
          </CardContent>
        </Card>
        <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
          <CardContent className="p-5 flex items-center gap-4">
            <div className="h-12 w-12 rounded-xl bg-amber-100 flex items-center justify-center">
              <FiImage className="h-6 w-6 text-amber-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{displayStats.graphics}</p>
              <p className="text-xs text-muted-foreground">Graphics Created</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div>
        <h3 className="text-lg font-semibold text-foreground mb-4">Workflows</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {workflows.map((wf) => (
            <Card key={wf.id} className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md hover:shadow-lg transition-all duration-300 group cursor-pointer" onClick={() => onNavigate(wf.id)}>
              <CardContent className="p-6 space-y-4">
                <div className={cn('h-14 w-14 rounded-2xl bg-gradient-to-br flex items-center justify-center text-white shadow-md', wf.color)}>
                  {wf.icon}
                </div>
                <div>
                  <h4 className="font-semibold text-foreground">{wf.title}</h4>
                  <p className="text-sm text-muted-foreground mt-1 leading-relaxed">{wf.description}</p>
                </div>
                <Button variant="outline" size="sm" className="group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-200">
                  Launch <FiArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-lg font-semibold text-foreground mb-4">Recent Activity</h3>
        <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
          <CardContent className="p-0">
            {displayActivity.length === 0 ? (
              <div className="p-8 text-center">
                <FiClock className="h-8 w-8 text-muted-foreground/40 mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">No recent activity yet. Launch a workflow to get started.</p>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {displayActivity.map((entry) => (
                  <div key={entry.id} className="flex items-center gap-4 px-5 py-4">
                    <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                      <FiActivity className="h-4 w-4 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-foreground truncate">{entry.action}</p>
                      <p className="text-xs text-muted-foreground">{entry.agent}</p>
                    </div>
                    <span className="text-xs text-muted-foreground shrink-0">{entry.timestamp}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

// --- Content Studio Screen ---
function ContentStudioScreen({
  showSample,
  onActivity,
  onStatUpdate,
}: {
  showSample: boolean
  onActivity: (entry: ActivityLogEntry) => void
  onStatUpdate: (key: 'articles' | 'seoAudits' | 'graphics') => void
}) {
  const [topic, setTopic] = useState('')
  const [keywordsInput, setKeywordsInput] = useState('')
  const [keywords, setKeywords] = useState<string[]>([])
  const [tone, setTone] = useState('Professional')
  const [contentType, setContentType] = useState('Blog Post')
  const [wordCount, setWordCount] = useState([1500])
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<ContentResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [sessionId, setSessionId] = useState<string | null>(null)

  const agentEvents = useLyzrAgentEvents(sessionId)

  useEffect(() => {
    if (showSample && !result) {
      setResult(SAMPLE_CONTENT_RESULT)
      setTopic('AI-Driven Marketing Strategies')
      setKeywords(['AI marketing', 'digital marketing', 'predictive analytics'])
    }
  }, [showSample, result])

  const addKeyword = useCallback(() => {
    const trimmed = keywordsInput.trim()
    if (trimmed) {
      const newKeywords = trimmed.split(',').map(k => k.trim()).filter(k => k.length > 0)
      setKeywords(prev => [...prev, ...newKeywords])
      setKeywordsInput('')
    }
  }, [keywordsInput])

  const removeKeyword = (index: number) => {
    setKeywords(prev => prev.filter((_, i) => i !== index))
  }

  const handleGenerate = async () => {
    if (!topic.trim()) return
    setLoading(true)
    setError(null)
    setResult(null)
    agentEvents.setProcessing(true)

    const prompt = `Write a ${contentType} about "${topic}". Target keywords: ${keywords.join(', ')}. Tone: ${tone}. Target word count: ${wordCount[0]}.`

    const apiResult = await callAIAgent(prompt, CONTENT_COORDINATOR_ID)

    if (apiResult?.session_id) {
      setSessionId(apiResult.session_id)
    }

    if (apiResult.success) {
      const data = apiResult.response?.result || {}
      const contentResult: ContentResult = {
        article_title: data.article_title || data.title || 'Untitled Article',
        meta_description: data.meta_description || '',
        article_content: data.article_content || data.content || '',
        keywords_used: Array.isArray(data.keywords_used) ? data.keywords_used : [],
        word_count: typeof data.word_count === 'number' ? data.word_count : 0,
        seo_score: data.seo_score || 'N/A',
        headings: Array.isArray(data.headings) ? data.headings : [],
        summary: data.summary || '',
      }
      setResult(contentResult)
      onStatUpdate('articles')
      onActivity({
        id: Date.now().toString(),
        action: `Generated article: "${contentResult.article_title}"`,
        agent: 'Content Coordinator',
        timestamp: 'Just now',
      })
    } else {
      setError(apiResult.error || 'Failed to generate content. Please try again.')
    }

    agentEvents.setProcessing(false)
    setLoading(false)
  }

  const handleCopy = async () => {
    if (!result) return
    const text = `# ${result.article_title}\n\n${result.meta_description}\n\n${result.article_content}`
    const success = await copyToClipboard(text)
    if (success) {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-foreground tracking-tight">Content Studio</h2>
        <p className="text-sm text-muted-foreground mt-1">Generate SEO-optimized articles with AI-powered research and writing</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Input Panel */}
        <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <FiEdit3 className="h-4 w-4 text-primary" />Content Configuration
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="topic" className="text-sm font-medium">Topic *</Label>
              <Input id="topic" placeholder="e.g., The Future of Digital Marketing" value={topic} onChange={(e) => setTopic(e.target.value)} className="bg-white/50" />
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-medium">Keywords</Label>
              <div className="flex gap-2">
                <Input placeholder="Enter keywords, comma-separated" value={keywordsInput} onChange={(e) => setKeywordsInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addKeyword() } }} className="bg-white/50" />
                <Button variant="outline" size="sm" onClick={addKeyword} className="shrink-0">Add</Button>
              </div>
              {keywords.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {keywords.map((kw, i) => (
                    <Badge key={i} variant="secondary" className="px-2.5 py-1 text-xs gap-1.5">
                      {kw}
                      <button onClick={() => removeKeyword(i)} className="hover:text-destructive">
                        <FiX className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-sm font-medium">Tone</Label>
                <Select value={tone} onValueChange={setTone}>
                  <SelectTrigger className="bg-white/50"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Professional">Professional</SelectItem>
                    <SelectItem value="Casual">Casual</SelectItem>
                    <SelectItem value="Persuasive">Persuasive</SelectItem>
                    <SelectItem value="Informative">Informative</SelectItem>
                    <SelectItem value="Friendly">Friendly</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className="text-sm font-medium">Content Type</Label>
                <Select value={contentType} onValueChange={setContentType}>
                  <SelectTrigger className="bg-white/50"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Blog Post">Blog Post</SelectItem>
                    <SelectItem value="Article">Article</SelectItem>
                    <SelectItem value="Social Media Post">Social Media Post</SelectItem>
                    <SelectItem value="Newsletter">Newsletter</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-sm font-medium">Word Count</Label>
                <span className="text-sm text-muted-foreground font-medium">{wordCount[0]}</span>
              </div>
              <Slider min={500} max={3000} step={100} value={wordCount} onValueChange={setWordCount} />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>500</span>
                <span>3000</span>
              </div>
            </div>

            <Button onClick={handleGenerate} disabled={loading || !topic.trim()} className="w-full bg-primary text-primary-foreground hover:bg-primary/90" size="lg">
              {loading ? (
                <><FiRefreshCw className="mr-2 h-4 w-4 animate-spin" />Generating...</>
              ) : (
                <><FiZap className="mr-2 h-4 w-4" />Generate Content</>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Output Panel */}
        <div className="space-y-4">
          {loading && (
            <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
              <CardContent className="p-6 space-y-4">
                <div className="flex items-center gap-3">
                  <FiRefreshCw className="h-5 w-5 text-primary animate-spin" />
                  <div>
                    <p className="text-sm font-medium text-foreground">Generating your content...</p>
                    <p className="text-xs text-muted-foreground">Researching... Writing... Optimizing...</p>
                  </div>
                </div>
                <div className="space-y-3">
                  <Skeleton className="h-6 w-3/4" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-5/6" />
                  <Skeleton className="h-4 w-4/5" />
                  <Skeleton className="h-20 w-full" />
                </div>
              </CardContent>
            </Card>
          )}

          {error && (
            <Card className="border-destructive/50 bg-destructive/5">
              <CardContent className="p-4 flex items-start gap-3">
                <FiAlertCircle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-destructive">Generation Failed</p>
                  <p className="text-xs text-muted-foreground mt-1">{error}</p>
                </div>
              </CardContent>
            </Card>
          )}

          {!loading && result && (
            <ScrollArea className="h-[calc(100vh-280px)]">
              <div className="space-y-4 pr-4">
                <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
                  <CardContent className="p-6 space-y-4">
                    <h3 className="text-xl font-bold text-foreground leading-tight">{result.article_title}</h3>
                    <div className="p-3.5 rounded-xl bg-primary/5 border border-primary/10">
                      <p className="text-xs font-medium text-primary mb-1">Meta Description</p>
                      <p className="text-sm text-foreground/80">{result.meta_description}</p>
                    </div>
                    <div className="flex items-center gap-3 flex-wrap">
                      <Badge className="bg-primary text-primary-foreground">SEO Score: {result.seo_score}</Badge>
                      <Badge variant="outline"><FiHash className="mr-1 h-3 w-3" />{result.word_count} words</Badge>
                    </div>
                  </CardContent>
                </Card>

                {result.summary && (
                  <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm flex items-center gap-2"><FiEye className="h-4 w-4 text-primary" />Summary</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-foreground/80 leading-relaxed">{result.summary}</p>
                    </CardContent>
                  </Card>
                )}

                <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm flex items-center gap-2"><FiFileText className="h-4 w-4 text-primary" />Article Content</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {renderMarkdown(result.article_content)}
                  </CardContent>
                </Card>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm flex items-center gap-2"><FiTarget className="h-4 w-4 text-primary" />Keywords Used</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="flex flex-wrap gap-2">
                        {Array.isArray(result.keywords_used) && result.keywords_used.length > 0 ? (
                          result.keywords_used.map((kw, i) => (
                            <Badge key={i} variant="secondary" className="text-xs">{kw}</Badge>
                          ))
                        ) : (
                          <p className="text-xs text-muted-foreground">No keywords listed</p>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                  <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm flex items-center gap-2"><FiList className="h-4 w-4 text-primary" />Headings</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-1.5">
                        {Array.isArray(result.headings) && result.headings.length > 0 ? (
                          result.headings.map((h, i) => (
                            <div key={i} className="flex items-center gap-2 text-sm text-foreground/80">
                              <FiChevronRight className="h-3 w-3 text-muted-foreground shrink-0" />
                              <span>{h}</span>
                            </div>
                          ))
                        ) : (
                          <p className="text-xs text-muted-foreground">No headings listed</p>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </div>

                <div className="flex gap-3">
                  <Button variant="outline" onClick={handleCopy} className="flex-1">
                    {copied ? <><FiCheck className="mr-2 h-4 w-4 text-green-600" />Copied!</> : <><FiCopy className="mr-2 h-4 w-4" />Copy to Clipboard</>}
                  </Button>
                  <Button variant="outline" onClick={handleGenerate} disabled={loading || !topic.trim()} className="flex-1">
                    <FiRefreshCw className="mr-2 h-4 w-4" />Regenerate
                  </Button>
                </div>
              </div>
            </ScrollArea>
          )}

          {!loading && !result && !error && (
            <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
              <CardContent className="p-12 text-center">
                <FiFileText className="h-12 w-12 text-muted-foreground/30 mx-auto mb-4" />
                <h4 className="font-medium text-foreground mb-2">Ready to Create</h4>
                <p className="text-sm text-muted-foreground max-w-sm mx-auto">Fill in the topic and settings on the left, then click &quot;Generate Content&quot; to create your SEO-optimized article.</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {(agentEvents.isProcessing || (Array.isArray(agentEvents.events) && agentEvents.events.length > 0)) && (
        <div className="max-w-md">
          <AgentActivityPanel {...agentEvents} className="rounded-xl overflow-hidden" />
        </div>
      )}
    </div>
  )
}

// --- SEO Analysis Screen ---
function SeoAnalysisScreen({
  showSample,
  onActivity,
  onStatUpdate,
}: {
  showSample: boolean
  onActivity: (entry: ActivityLogEntry) => void
  onStatUpdate: (key: 'articles' | 'seoAudits' | 'graphics') => void
}) {
  const [seoMode, setSeoMode] = useState<'url' | 'text'>('text')
  const [seoUrl, setSeoUrl] = useState('')
  const [seoText, setSeoText] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<SeoResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [sessionId, setSessionId] = useState<string | null>(null)

  const agentEvents = useLyzrAgentEvents(sessionId)

  useEffect(() => {
    if (showSample && !result) {
      setResult(SAMPLE_SEO_RESULT)
    }
  }, [showSample, result])

  const handleAnalyze = async () => {
    const input = seoMode === 'url' ? seoUrl : seoText
    if (!input.trim()) return
    setLoading(true)
    setError(null)
    setResult(null)
    agentEvents.setProcessing(true)

    const prompt = `Analyze the following content for SEO performance. ${seoMode === 'url' ? `URL: ${seoUrl}` : `Content: ${seoText}`}. Provide comprehensive scores for keyword density, meta tags, readability, heading structure, internal linking, and content length. Include actionable recommendations.`

    const apiResult = await callAIAgent(prompt, SEO_ANALYZER_ID)

    if (apiResult?.session_id) {
      setSessionId(apiResult.session_id)
    }

    if (apiResult.success) {
      const data = apiResult.response?.result || {}
      setResult({
        overall_score: typeof data.overall_score === 'number' ? data.overall_score : 0,
        keyword_density: data.keyword_density || { score: 0, details: '', recommendation: '' },
        meta_tags: data.meta_tags || { score: 0, details: '', recommendation: '' },
        readability: data.readability || { score: 0, details: '', recommendation: '' },
        heading_structure: data.heading_structure || { score: 0, details: '', recommendation: '' },
        internal_linking: data.internal_linking || { score: 0, details: '', recommendation: '' },
        content_length: data.content_length || { score: 0, details: '', recommendation: '' },
        recommendations: Array.isArray(data.recommendations) ? data.recommendations : [],
      })
      onStatUpdate('seoAudits')
      onActivity({
        id: Date.now().toString(),
        action: `SEO analysis completed (Score: ${typeof data.overall_score === 'number' ? data.overall_score : 0}/100)`,
        agent: 'SEO Analyzer',
        timestamp: 'Just now',
      })
    } else {
      setError(apiResult.error || 'Failed to analyze content. Please try again.')
    }

    agentEvents.setProcessing(false)
    setLoading(false)
  }

  const overallScore = result?.overall_score ?? 0

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-foreground tracking-tight">SEO Analysis</h2>
        <p className="text-sm text-muted-foreground mt-1">Analyze content for SEO performance and get actionable recommendations</p>
      </div>

      <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
        <CardContent className="p-6 space-y-4">
          <div className="flex items-center gap-4">
            <Label className="text-sm font-medium text-muted-foreground">Input Mode</Label>
            <div className="flex items-center gap-2 bg-secondary rounded-lg p-1">
              <button onClick={() => setSeoMode('url')} className={cn('px-4 py-1.5 rounded-md text-sm font-medium transition-all', seoMode === 'url' ? 'bg-white shadow-sm text-foreground' : 'text-muted-foreground')}>
                <FiLink className="inline mr-1.5 h-3.5 w-3.5" />URL
              </button>
              <button onClick={() => setSeoMode('text')} className={cn('px-4 py-1.5 rounded-md text-sm font-medium transition-all', seoMode === 'text' ? 'bg-white shadow-sm text-foreground' : 'text-muted-foreground')}>
                <FiType className="inline mr-1.5 h-3.5 w-3.5" />Text
              </button>
            </div>
          </div>
          {seoMode === 'url' ? (
            <Input placeholder="https://example.com/your-page" value={seoUrl} onChange={(e) => setSeoUrl(e.target.value)} className="bg-white/50" />
          ) : (
            <Textarea placeholder="Paste your content here for SEO analysis..." value={seoText} onChange={(e) => setSeoText(e.target.value)} rows={6} className="bg-white/50" />
          )}
          <Button onClick={handleAnalyze} disabled={loading || !(seoMode === 'url' ? seoUrl.trim() : seoText.trim())} className="bg-primary text-primary-foreground hover:bg-primary/90" size="lg">
            {loading ? (
              <><FiRefreshCw className="mr-2 h-4 w-4 animate-spin" />Analyzing...</>
            ) : (
              <><FiSearch className="mr-2 h-4 w-4" />Analyze SEO</>
            )}
          </Button>
        </CardContent>
      </Card>

      {loading && (
        <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
          <CardContent className="p-6 space-y-4">
            <div className="flex items-center gap-3">
              <FiRefreshCw className="h-5 w-5 text-primary animate-spin" />
              <div>
                <p className="text-sm font-medium text-foreground">Analyzing content structure...</p>
                <p className="text-xs text-muted-foreground">Evaluating keyword density, meta tags, readability...</p>
              </div>
            </div>
            <Progress value={45} className="h-2" />
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {[1, 2, 3, 4, 5, 6].map(i => (
                <Skeleton key={i} className="h-32 rounded-xl" />
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {error && (
        <Card className="border-destructive/50 bg-destructive/5">
          <CardContent className="p-4 flex items-start gap-3">
            <FiAlertCircle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-destructive">Analysis Failed</p>
              <p className="text-xs text-muted-foreground mt-1">{error}</p>
            </div>
          </CardContent>
        </Card>
      )}

      {!loading && result && (
        <div className="space-y-6">
          <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
            <CardContent className="p-6 flex items-center gap-6">
              <div className={cn('h-24 w-24 rounded-full border-4 flex items-center justify-center shrink-0', overallScore >= 80 ? 'border-green-400' : overallScore >= 60 ? 'border-amber-400' : 'border-red-400')}>
                <div className="text-center">
                  <p className={cn('text-3xl font-bold', getScoreColor(overallScore))}>{overallScore}</p>
                  <p className="text-[10px] text-muted-foreground font-medium">/ 100</p>
                </div>
              </div>
              <div>
                <h3 className="text-lg font-semibold text-foreground">Overall SEO Score</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  {overallScore >= 80 ? 'Excellent! Your content is well-optimized.' : overallScore >= 60 ? 'Good, but there is room for improvement.' : 'Needs work. Review the recommendations below.'}
                </p>
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <SeoMetricCard title="Keyword Density" icon={<FiTarget className="h-4 w-4 text-orange-500" />} metric={result.keyword_density} />
            <SeoMetricCard title="Meta Tags" icon={<FiHash className="h-4 w-4 text-rose-500" />} metric={result.meta_tags} />
            <SeoMetricCard title="Readability" icon={<FiEye className="h-4 w-4 text-blue-500" />} metric={result.readability} />
            <SeoMetricCard title="Heading Structure" icon={<FiList className="h-4 w-4 text-purple-500" />} metric={result.heading_structure} />
            <SeoMetricCard title="Internal Linking" icon={<FiLink className="h-4 w-4 text-green-500" />} metric={result.internal_linking} />
            <SeoMetricCard title="Content Length" icon={<FiLayout className="h-4 w-4 text-amber-500" />} metric={result.content_length} />
          </div>

          {Array.isArray(result.recommendations) && result.recommendations.length > 0 && (
            <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <FiTrendingUp className="h-4 w-4 text-primary" />Recommendations
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {result.recommendations.map((rec, i) => (
                    <div key={i} className="flex items-start gap-3 p-3.5 rounded-xl bg-secondary/50 border border-border/50">
                      <Badge variant="outline" className={cn('text-[10px] shrink-0 mt-0.5', getPriorityColor(rec?.priority ?? ''))}>{rec?.priority ?? 'N/A'}</Badge>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground">{rec?.action ?? 'No action specified'}</p>
                        <p className="text-xs text-muted-foreground mt-1">{rec?.impact ?? ''}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {!loading && !result && !error && (
        <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
          <CardContent className="p-12 text-center">
            <FiBarChart2 className="h-12 w-12 text-muted-foreground/30 mx-auto mb-4" />
            <h4 className="font-medium text-foreground mb-2">Ready to Analyze</h4>
            <p className="text-sm text-muted-foreground max-w-sm mx-auto">Enter a URL or paste your content above, then click &quot;Analyze SEO&quot; to get a comprehensive performance report.</p>
          </CardContent>
        </Card>
      )}

      {(agentEvents.isProcessing || (Array.isArray(agentEvents.events) && agentEvents.events.length > 0)) && (
        <div className="max-w-md">
          <AgentActivityPanel {...agentEvents} className="rounded-xl overflow-hidden" />
        </div>
      )}
    </div>
  )
}

// --- Graphics Studio Screen ---
function GraphicsStudioScreen({
  showSample,
  onActivity,
  onStatUpdate,
}: {
  showSample: boolean
  onActivity: (entry: ActivityLogEntry) => void
  onStatUpdate: (key: 'articles' | 'seoAudits' | 'graphics') => void
}) {
  const [graphicsPrompt, setGraphicsPrompt] = useState('')
  const [assetType, setAssetType] = useState('Hero Image')
  const [dimensions, setDimensions] = useState('1200x630')
  const [loading, setLoading] = useState(false)
  const [graphicsData, setGraphicsData] = useState<GraphicsResultData | null>(null)
  const [generatedImages, setGeneratedImages] = useState<ArtifactFile[]>([])
  const [error, setError] = useState<string | null>(null)
  const [sessionId, setSessionId] = useState<string | null>(null)

  const agentEvents = useLyzrAgentEvents(sessionId)

  const handleGenerate = async () => {
    if (!graphicsPrompt.trim()) return
    setLoading(true)
    setError(null)
    setGraphicsData(null)
    setGeneratedImages([])
    agentEvents.setProcessing(true)

    const prompt = `Generate a ${assetType} with dimensions ${dimensions}. Description: ${graphicsPrompt}`

    const apiResult = await callAIAgent(prompt, GRAPHICS_GENERATOR_ID)

    if (apiResult?.session_id) {
      setSessionId(apiResult.session_id)
    }

    if (apiResult.success) {
      const data = apiResult.response?.result || {}
      setGraphicsData({
        image_description: data.image_description || '',
        asset_type: data.asset_type || assetType,
        dimensions: data.dimensions || dimensions,
        style_notes: data.style_notes || '',
      })

      // Extract images from multiple possible locations
      let images: ArtifactFile[] = []

      // 1. Primary: module_outputs at top level (set by API route)
      if (apiResult.module_outputs?.artifact_files) {
        const files = apiResult.module_outputs.artifact_files
        images = (Array.isArray(files) ? files : []).map((f: any) => ({
          file_url: f.file_url || f.url || f.fileUrl || f.image_url || f.src || ''
        })).filter((f: ArtifactFile) => f.file_url)
      }

      // 2. Fallback: check inside response.result for image URLs
      if (images.length === 0 && data.image_url) {
        images = [{ file_url: data.image_url }]
      }
      if (images.length === 0 && data.url) {
        images = [{ file_url: data.url }]
      }
      if (images.length === 0 && data.image) {
        images = [{ file_url: data.image }]
      }
      if (images.length === 0 && Array.isArray(data.images)) {
        images = data.images.map((img: any) => ({
          file_url: typeof img === 'string' ? img : (img?.file_url || img?.url || img?.image_url || img?.src || '')
        })).filter((f: ArtifactFile) => f.file_url)
      }

      // 3. Fallback: parse raw_response for module_outputs if not extracted server-side
      if (images.length === 0 && apiResult.raw_response) {
        try {
          const raw = typeof apiResult.raw_response === 'string' ? JSON.parse(apiResult.raw_response) : apiResult.raw_response
          const mo = raw?.module_outputs || raw?.response?.module_outputs || raw?.data?.module_outputs
          if (mo?.artifact_files && Array.isArray(mo.artifact_files)) {
            images = mo.artifact_files.map((f: any) => ({
              file_url: f.file_url || f.url || f.fileUrl || f.image_url || f.src || ''
            })).filter((f: ArtifactFile) => f.file_url)
          }
        } catch {
          // raw_response wasn't parseable, skip
        }
      }

      setGeneratedImages(images)
      onStatUpdate('graphics')
      onActivity({
        id: Date.now().toString(),
        action: `Created ${assetType}: "${graphicsPrompt.slice(0, 50)}${graphicsPrompt.length > 50 ? '...' : ''}"`,
        agent: 'Graphics Generator',
        timestamp: 'Just now',
      })
    } else {
      setError(apiResult.error || 'Failed to generate graphic. Please try again.')
    }

    agentEvents.setProcessing(false)
    setLoading(false)
  }

  const dimensionPresets = [
    { label: '1200x630', desc: 'Blog/OG' },
    { label: '1080x1080', desc: 'Square' },
    { label: '1920x1080', desc: 'HD' },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-foreground tracking-tight">Graphics Studio</h2>
        <p className="text-sm text-muted-foreground mt-1">Create stunning marketing visuals and brand assets with AI</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Input Panel */}
        <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <FiImage className="h-4 w-4 text-primary" />Image Configuration
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-2">
              <Label className="text-sm font-medium">Prompt *</Label>
              <Textarea placeholder="Describe the image you want to generate. Be specific about colors, style, composition, and subject..." value={graphicsPrompt} onChange={(e) => setGraphicsPrompt(e.target.value)} rows={5} className="bg-white/50" />
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-medium">Asset Type</Label>
              <Select value={assetType} onValueChange={setAssetType}>
                <SelectTrigger className="bg-white/50"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Hero Image">Hero Image</SelectItem>
                  <SelectItem value="Social Media Post">Social Media Post</SelectItem>
                  <SelectItem value="Banner">Banner</SelectItem>
                  <SelectItem value="Ad Creative">Ad Creative</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-medium">Dimensions</Label>
              <div className="flex gap-2">
                {dimensionPresets.map((preset) => (
                  <button key={preset.label} onClick={() => setDimensions(preset.label)} className={cn('flex-1 px-3 py-2.5 rounded-xl text-xs font-medium border transition-all text-center', dimensions === preset.label ? 'bg-primary text-primary-foreground border-primary shadow-md' : 'bg-white/50 text-foreground border-border hover:border-primary/50')}>
                    <span className="block">{preset.label}</span>
                    <span className="block text-[10px] mt-0.5 opacity-70">{preset.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            <Button onClick={handleGenerate} disabled={loading || !graphicsPrompt.trim()} className="w-full bg-primary text-primary-foreground hover:bg-primary/90" size="lg">
              {loading ? (
                <><FiRefreshCw className="mr-2 h-4 w-4 animate-spin" />Generating...</>
              ) : (
                <><FiZap className="mr-2 h-4 w-4" />Generate Graphic</>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Output Panel */}
        <div className="space-y-4">
          {loading && (
            <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
              <CardContent className="p-6 space-y-4">
                <div className="flex items-center gap-3">
                  <FiRefreshCw className="h-5 w-5 text-primary animate-spin" />
                  <div>
                    <p className="text-sm font-medium text-foreground">Generating your visual...</p>
                    <p className="text-xs text-muted-foreground">Creating your {assetType} at {dimensions}...</p>
                  </div>
                </div>
                <Skeleton className="h-64 w-full rounded-xl" />
              </CardContent>
            </Card>
          )}

          {error && (
            <Card className="border-destructive/50 bg-destructive/5">
              <CardContent className="p-4 flex items-start gap-3">
                <FiAlertCircle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-destructive">Generation Failed</p>
                  <p className="text-xs text-muted-foreground mt-1">{error}</p>
                </div>
              </CardContent>
            </Card>
          )}

          {!loading && generatedImages.length > 0 && (
            <ScrollArea className="h-[calc(100vh-280px)]">
              <div className="space-y-4 pr-4">
                {generatedImages.map((img, i) => (
                  <Card key={i} className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md overflow-hidden">
                    <CardContent className="p-0">
                      {img?.file_url && (
                        <div className="relative bg-muted/30 min-h-[200px]">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={img.file_url}
                            alt={graphicsData?.image_description || 'Generated image'}
                            className="w-full h-auto object-contain max-h-[600px]"
                            onError={(e) => {
                              const target = e.target as HTMLImageElement
                              target.style.display = 'none'
                              const parent = target.parentElement
                              if (parent) {
                                const fallback = document.createElement('div')
                                fallback.className = 'flex flex-col items-center justify-center p-8 text-center min-h-[200px]'
                                fallback.innerHTML = '<p class="text-sm text-muted-foreground mb-2">Image could not be displayed</p><a href="' + img.file_url + '" target="_blank" rel="noopener noreferrer" class="text-xs text-primary underline">Open image in new tab</a>'
                                parent.appendChild(fallback)
                              }
                            }}
                          />
                        </div>
                      )}
                      <div className="p-4 space-y-3">
                        {graphicsData?.image_description && (
                          <p className="text-sm text-foreground/80">{graphicsData.image_description}</p>
                        )}
                        <div className="flex flex-wrap gap-2">
                          {graphicsData?.asset_type && <Badge variant="secondary" className="text-xs">{graphicsData.asset_type}</Badge>}
                          {graphicsData?.dimensions && <Badge variant="outline" className="text-xs">{graphicsData.dimensions}</Badge>}
                        </div>
                        {graphicsData?.style_notes && (
                          <p className="text-xs text-muted-foreground">{graphicsData.style_notes}</p>
                        )}
                        {img?.file_url && (
                          <div className="flex gap-2">
                            <a href={img.file_url} download target="_blank" rel="noopener noreferrer" className="flex-1">
                              <Button variant="outline" size="sm" className="w-full">
                                <FiDownload className="mr-2 h-4 w-4" />Download
                              </Button>
                            </a>
                            <a href={img.file_url} target="_blank" rel="noopener noreferrer" className="flex-1">
                              <Button variant="outline" size="sm" className="w-full">
                                <FiEye className="mr-2 h-4 w-4" />View Full
                              </Button>
                            </a>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
                <Button variant="outline" onClick={() => { setGraphicsData(null); setGeneratedImages([]); setGraphicsPrompt('') }} className="w-full">
                  <FiRefreshCw className="mr-2 h-4 w-4" />New Prompt
                </Button>
              </div>
            </ScrollArea>
          )}

          {!loading && graphicsData && generatedImages.length === 0 && !error && (
            <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
              <CardHeader>
                <CardTitle className="text-sm flex items-center gap-2">
                  <FiAlertCircle className="h-4 w-4 text-amber-500" />
                  Image Generation Complete
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {graphicsData.image_description && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-1">Description</p>
                    <p className="text-sm text-foreground/80">{graphicsData.image_description}</p>
                  </div>
                )}
                <div className="flex gap-2 flex-wrap">
                  {graphicsData.asset_type && <Badge variant="secondary" className="text-xs">{graphicsData.asset_type}</Badge>}
                  {graphicsData.dimensions && <Badge variant="outline" className="text-xs">{graphicsData.dimensions}</Badge>}
                </div>
                {graphicsData.style_notes && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-1">Style Notes</p>
                    <p className="text-sm text-foreground/80">{graphicsData.style_notes}</p>
                  </div>
                )}
                <div className="p-3 rounded-lg bg-amber-50 border border-amber-200">
                  <p className="text-xs text-amber-700">The agent responded successfully but no image files were found in the response. The image may still be processing. Try generating again.</p>
                </div>
                <Button variant="outline" onClick={handleGenerate} disabled={loading || !graphicsPrompt.trim()} className="w-full">
                  <FiRefreshCw className="mr-2 h-4 w-4" />Try Again
                </Button>
              </CardContent>
            </Card>
          )}

          {!loading && !graphicsData && generatedImages.length === 0 && !error && (
            <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
              <CardContent className="p-12 text-center">
                <FiImage className="h-12 w-12 text-muted-foreground/30 mx-auto mb-4" />
                <h4 className="font-medium text-foreground mb-2">Ready to Create</h4>
                <p className="text-sm text-muted-foreground max-w-sm mx-auto">Describe your desired image on the left, select asset type and dimensions, then click &quot;Generate Graphic&quot; to create your visual.</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {(agentEvents.isProcessing || (Array.isArray(agentEvents.events) && agentEvents.events.length > 0)) && (
        <div className="max-w-md">
          <AgentActivityPanel {...agentEvents} className="rounded-xl overflow-hidden" />
        </div>
      )}
    </div>
  )
}

// --- Main Page Component ---
export default function Page() {
  const [activeScreen, setActiveScreen] = useState<ScreenType>('dashboard')
  const [showSample, setShowSample] = useState(false)
  const [stats, setStats] = useState({ articles: 0, seoAudits: 0, graphics: 0 })
  const [activityLog, setActivityLog] = useState<ActivityLogEntry[]>([])

  const handleStatUpdate = useCallback((key: 'articles' | 'seoAudits' | 'graphics') => {
    setStats(prev => ({ ...prev, [key]: prev[key] + 1 }))
  }, [])

  const handleActivity = useCallback((entry: ActivityLogEntry) => {
    setActivityLog(prev => [entry, ...prev].slice(0, 20))
  }, [])

  const screenTitle = activeScreen === 'dashboard' ? 'Dashboard' : activeScreen === 'content' ? 'Content Studio' : activeScreen === 'seo' ? 'SEO Analysis' : 'Graphics Studio'

  return (
    <div className="flex h-screen overflow-hidden font-sans" style={{ background: 'linear-gradient(135deg, hsl(30 50% 97%) 0%, hsl(20 45% 95%) 35%, hsl(40 40% 96%) 70%, hsl(15 35% 97%) 100%)' }}>
      <AppSidebar activeScreen={activeScreen} onNavigate={setActiveScreen} />

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <div className="shrink-0 flex items-center justify-between px-8 py-4 border-b border-border bg-white/40 backdrop-blur-md">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-medium text-muted-foreground">{screenTitle}</h2>
          </div>
          <div className="flex items-center gap-3">
            <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer">Sample Data</Label>
            <Switch id="sample-toggle" checked={showSample} onCheckedChange={setShowSample} />
          </div>
        </div>

        <ScrollArea className="flex-1">
          <div className="p-8">
            {activeScreen === 'dashboard' && (
              <DashboardScreen onNavigate={setActiveScreen} stats={stats} activityLog={activityLog} showSample={showSample} />
            )}
            {activeScreen === 'content' && (
              <ContentStudioScreen showSample={showSample} onActivity={handleActivity} onStatUpdate={handleStatUpdate} />
            )}
            {activeScreen === 'seo' && (
              <SeoAnalysisScreen showSample={showSample} onActivity={handleActivity} onStatUpdate={handleStatUpdate} />
            )}
            {activeScreen === 'graphics' && (
              <GraphicsStudioScreen showSample={showSample} onActivity={handleActivity} onStatUpdate={handleStatUpdate} />
            )}
          </div>
        </ScrollArea>
      </div>
    </div>
  )
}
