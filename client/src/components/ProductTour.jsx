import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, CheckCircle2, Pause, Play, RotateCcw, X } from 'lucide-react'
import { AiToolsData } from '../assets/assets'
import exampleImage from '../assets/ai_gen_img_1.png'

const examples = [
  {
    title: 'Write an article from a topic',
    description: 'Choose a subject and an article length, then generate a draft you can review and edit.',
    inputTitle: 'Article configuration', input: 'How to build a consistent reading habit', options: ['Short · 500–800 words'],
    action: 'Generate article', resultTitle: 'Generated article',
    result: ['Start with a small, achievable goal. Set aside ten minutes a day and keep a book within reach.', 'Choose books that interest you, and gradually increase your reading time.'],
    hint: 'Review the draft before publishing.'
  },
  {
    title: 'Find a strong headline',
    description: 'Enter a keyword and choose a category to get headline ideas for your next post.',
    inputTitle: 'AI title generator', input: 'Sustainable travel', options: ['Travel'], action: 'Generate title',
    resultTitle: 'Generated titles',
    result: ['A beginner’s guide to sustainable travel', 'Small changes for a greener adventure', 'How to explore more while leaving less behind'],
    hint: 'Pick a title that matches the article you want to write.'
  },
  {
    title: 'Turn an idea into an image',
    description: 'Describe the image you imagine and choose a visual style.',
    inputTitle: 'AI image generator', input: 'A boy fishing from a boat on a quiet lake', options: ['Anime style'], action: 'Generate image',
    resultTitle: 'Existing example image', image: exampleImage,
    hint: 'New images depend on the image provider and your account access.'
  },
  {
    title: 'Remove a photo background',
    description: 'Upload a supported image and isolate the subject from its surroundings.',
    inputTitle: 'Background removal', input: 'product-photo.png', options: ['PNG · JPG · WEBP'], action: 'Remove background',
    resultTitle: 'Processed image', result: ['The processed image will appear here with a transparent background.', 'Check its edges before saving.'],
    hint: 'Open the live tool to upload a real image.'
  },
  {
    title: 'Remove an unwanted object',
    description: 'Upload an image and describe the object you want to remove.',
    inputTitle: 'Object removal', input: 'Describe the object: red mug', options: ['Choose a photo'], action: 'Remove object',
    resultTitle: 'Processed image', result: ['The edited photo appears here after the provider processes your request.', 'Review the edited area and download the result.'],
    hint: 'Use one clearly described object for the best chance of a useful result.'
  },
  {
    title: 'Review your résumé',
    description: 'Upload a text-based PDF and choose AI feedback or private document checks.',
    inputTitle: 'Résumé review', input: 'sample-resume.pdf', options: ['Text-based PDF', 'AI review / Private checks'], action: 'Review résumé',
    resultTitle: 'Analysis results', result: ['Check that the main sections are recognisable.', 'Make achievement bullets specific and measurable.', 'Review wording and technical skills for clarity.'],
    hint: 'Private checks use document rules rather than an AI-generated review.'
  },
]

export default function ProductTour({ onClose, onOpenTool }) {
  const dialogRef = useRef(null)
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const tool = AiToolsData[index]
  const example = examples[index]
  const Icon = tool.Icon
  const last = index === examples.length - 1

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog.open) dialog.showModal()
    const oldOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = oldOverflow }
  }, [])

  useEffect(() => {
    if (!playing || last) return
    const timer = window.setTimeout(() => {
      setIndex(index + 1)
      if (index + 1 === examples.length - 1) setPlaying(false)
    }, 7000)
    return () => window.clearTimeout(timer)
  }, [index, playing, last])

  const select = (next) => {
    setPlaying(false)
    setIndex(Math.min(examples.length - 1, Math.max(0, next)))
  }
  const close = () => {
    dialogRef.current?.close()
    onClose()
  }
  const openTool = () => {
    dialogRef.current?.close()
    onOpenTool(tool.path)
  }
  const togglePlay = () => {
    if (last) { setIndex(0); setPlaying(true) }
    else setPlaying(value => !value)
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="tour-title"
      aria-describedby="tour-description"
      className="fixed inset-0 m-auto w-[calc(100%-24px)] max-w-4xl max-h-[calc(100dvh-24px)] overflow-y-auto rounded-2xl bg-white p-0 text-slate-800 shadow-2xl backdrop:bg-slate-950/60"
      onCancel={event => { event.preventDefault(); close() }}
      onClick={event => { if (event.target === dialogRef.current) { const rect = event.currentTarget.getBoundingClientRect(); if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) close() } }}
    >
      <div className="p-4 sm:p-7">
        <header className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <h2 id="tour-title" className="text-xl sm:text-2xl font-semibold">QuickAI product walkthrough</h2>
            <p id="tour-description" className="text-sm text-slate-500 mt-1">See how the six tools work. No sign-in or AI credits needed for this tour.</p>
          </div>
          <button type="button" onClick={close} aria-label="Close demo" className="shrink-0 p-2 rounded-lg hover:bg-slate-100 cursor-pointer focus-visible:outline-2 focus-visible:outline-primary"><X size={22}/></button>
        </header>

        <div className="grid grid-cols-6 gap-1.5 py-4" aria-label="Walkthrough progress">
          {examples.map((step, i) => (
            <button key={step.title} type="button" onClick={()=>select(i)} aria-label={`Go to step ${i+1}: ${AiToolsData[i].title}`} aria-current={i === index ? 'step' : undefined} className={`h-3 rounded-full cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${i <= index ? 'bg-primary' : 'bg-slate-200 hover:bg-slate-300'}`} />
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3 mb-4" aria-live={playing ? 'off' : 'polite'}>
          <Icon className="shrink-0 w-11 h-11 p-2.5 rounded-xl text-white" style={{background: `linear-gradient(135deg, ${tool.bg.from}, ${tool.bg.to})`}} />
          <div className="flex-1 min-w-[180px]">
            <p className="text-xs font-semibold text-primary uppercase tracking-wide">Step {index+1} of {examples.length} · {tool.title}</p>
            <h3 className="text-lg sm:text-xl font-semibold">{example.title}</h3>
          </div>
        </div>
        <p className="text-sm text-slate-600 mb-4">{example.description}</p>

        <div className="rounded-xl border border-slate-200 bg-[#F4F7FB] p-3 sm:p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-lg border border-slate-200 bg-white p-4 flex flex-col gap-3">
            <h4 className="font-semibold flex items-center gap-2"><Icon size={17} className="text-primary"/>{example.inputTitle}</h4>
            <p className="text-xs font-medium text-slate-600">Example input</p>
            <div className="rounded-md border border-slate-200 p-3 text-sm min-h-12">{example.input}</div>
            <div className="flex flex-wrap gap-2">
              {example.options.map(option=><span key={option} className="text-xs bg-slate-100 text-slate-700 px-2.5 py-1 rounded-md">{option}</span>)}
            </div>
            <div className="mt-auto rounded-lg text-center text-white py-2.5 px-3 text-sm font-medium" style={{background: `linear-gradient(135deg, ${tool.bg.from}, ${tool.bg.to})`}}>{example.action}</div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-4 flex flex-col gap-3">
            <h4 className="font-semibold">{example.resultTitle}</h4>
            <span className="text-xs font-medium text-slate-500">Illustrative preview · not a live AI request</span>
            {example.image ? <img src={example.image} alt="Existing anime-style example of a boy fishing from a boat" className="w-full max-h-40 rounded-md object-cover object-center"/> : (
              <ul className="space-y-2 text-sm text-slate-700">
                {example.result.map(line=><li className="flex items-start gap-2" key={line}><CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-500"/><span>{line}</span></li>)}
              </ul>
            )}
            <p className="mt-auto pt-3 text-xs text-slate-500 border-t border-slate-100">{example.hint}</p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap justify-between items-center gap-3">
          <div className="flex flex-wrap gap-2" aria-label="Playback controls">
            <button type="button" onClick={()=>select(index-1)} disabled={index===0} className="rounded-lg border border-slate-200 px-3 py-2 text-sm inline-flex items-center gap-1 cursor-pointer disabled:opacity-40 disabled:cursor-default hover:bg-slate-50"><ArrowLeft size={16}/> Previous</button>
            <button type="button" onClick={togglePlay} className="rounded-lg border border-slate-200 px-3 py-2 text-sm inline-flex items-center gap-1 cursor-pointer hover:bg-slate-50">{last ? <RotateCcw size={16}/> : playing ? <Pause size={16}/> : <Play size={16}/>} {last ? 'Replay' : playing ? 'Pause' : 'Play'}</button>
            <button type="button" onClick={()=>select(index+1)} disabled={last} className="rounded-lg border border-slate-200 px-3 py-2 text-sm inline-flex items-center gap-1 cursor-pointer disabled:opacity-40 disabled:cursor-default hover:bg-slate-50">Next <ArrowRight size={16}/></button>
          </div>
          <button type="button" onClick={openTool} className="inline-flex items-center gap-2 bg-primary text-white rounded-lg px-4 py-2 text-sm font-medium cursor-pointer hover:opacity-90">Open live tool <ArrowUpRight size={16}/></button>
        </div>
        <p className="mt-3 text-xs text-slate-500">The tour uses examples. Live tools require sign-in and may require a premium plan or provider availability.</p>
      </div>
    </dialog>
  )
}
