import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react'
import { exportDescription, priorities, stageColors, stages, type DescriptionImages, type Kind, type Person, type Priority, type Stage } from './tasklyn'

const paths: Record<string,string> = {
  grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  user:'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  users:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0m9 14v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8',
  list:'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
  folder:'M3 6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z',
  bookmark:'M6 4h12v17l-6-4-6 4z',
  settings:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm0-6 2 2 3-.2 1 3 2.7 1.4-.7 3.1 1.2 2.8-2.6 1.8-.6 3-3 .2-2 2.9-2.5-2-3 .2-1-3-2.7-1.4.7-3.1-1.2-2.8 2.6-1.8.6-3 3-.2Z',
  search:'M21 21l-4.5-4.5M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0Z',
  bell:'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-9 12a2 2 0 0 0 4 0',
  help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM9 9a3 3 0 1 1 4 3c-1 .4-1 1-1 2m0 3h.01',
  plus:'M12 5v14M5 12h14',
  chevron:'m9 18 6-6-6-6', down:'m6 9 6 6 6-6',
  panel:'M3 4h18v16H3zM9 4v16m7-11-3 3 3 3',
  menu:'M4 6h16M4 12h16M4 18h16',
  clock:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 6v6l4 2',
  circle:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z',
  progress:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 6v6h5',
  check:'m5 12 4 4L19 6',
  closed:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM8 12l3 3 5-6',
  trend:'m3 17 6-6 4 4 7-8m-5 0h5v5',
  arrow:'M4 12h15m-6-6 6 6-6 6',
  bug:'M8 7a4 4 0 0 1 8 0m-9 1h10v7a5 5 0 0 1-10 0ZM3 9l4 2m10 0 4-2M3 15h4m10 0h4M4 21l4-3m8 0 4 3M12 10v7',
  task:'M4 4h16v16H4z m4 8 3 3 5-6',
  flag:'M5 21V4m0 1c5-4 9 4 15 0v10c-6 4-10-4-15 0',
  calendar:'M4 6h16v15H4zM8 3v6m8-6v6M4 11h16',
  x:'m6 6 12 12M18 6 6 18',
  edit:'m4 17-1 4 4-1L20 7l-3-3ZM14 7l3 3',
  message:'M4 4h16v13H9l-5 4z',
  filter:'M4 6h16M7 12h10m-7 6h4',
  send:'m22 2-7 20-4-9-9-4 20-7ZM22 2 11 13',
  image:'M4 4h16v16H4zM4 17l5-5 4 4 3-3 4 4M15.5 8.5h.01',
  download:'M12 3v12m-4-4 4 4 4-4M4 16v4h16v-4',
  layers:'m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5m-18 4 9 5 9-5',
}
export function Icon({name,size=19,className=''}:{name:string;size?:number;className?:string}) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`}><path d={paths[name]||paths.circle}/></svg>
}
export const button = 'inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl px-3.5 text-sm font-extrabold transition-colors disabled:cursor-not-allowed disabled:opacity-50'
export const primary = `${button} bg-brand text-white hover:bg-brand-hover`
export const secondary = `${button} border border-line bg-white/75 text-brand hover:bg-mist`
export const ghost = `${button} text-muted hover:bg-mist hover:text-brand`
export const iconButton = 'inline-flex size-11 shrink-0 items-center justify-center rounded-xl text-muted hover:bg-mist hover:text-brand disabled:opacity-40'
export const panel = 'rounded-[22px] border border-white bg-surface/85 shadow-[0_4px_18px_#244d3b08]'
export const glassPanel = 'rounded-[22px] border border-white/85 bg-white/40 bg-[linear-gradient(145deg,#ffffff85,transparent_68%)] shadow-[inset_0_1px_0_#ffffffb0,0_8px_24px_#244d3b0e] backdrop-blur-xl'
export const input = 'min-h-11 w-full rounded-xl border border-line bg-white px-3 py-2 text-sm text-ink placeholder:text-muted'
export const heading = 'text-[19px] font-extrabold tracking-[-.035em] text-ink'
const portraits = [
  ['#dce8d8','#edd0b5','#513a37','#54745d'],
  ['#f3d9c7','#b97955','#34262d','#db826c'],
  ['#ebead7','#f1bc97','#342b2a','#8b8b57'],
  ['#d4e6ee','#d59f7f','#473533','#547d98'],
  ['#d7e8dd','#e8b38b','#352e37','#689681'],
]
export function Avatar({person,size=32}:{person?:Person;size?:number}) {
  if (!person) return <span title="Unassigned" className="inline-grid shrink-0 place-items-center rounded-full bg-mist text-muted" style={{width:size,height:size}}><Icon name="user" size={size*.54}/></span>
  const known = ['owner@tasklyn.demo','member@tasklyn.demo','rhea@tasklyn.demo','daniel@tasklyn.demo','maya@tasklyn.demo'].indexOf(person.email.toLowerCase())
  if(known<0) return <span title={person.name} className="inline-grid shrink-0 place-items-center rounded-full bg-sage text-xs font-extrabold text-brand" style={{width:size,height:size}}>{person.name.split(' ').slice(0,2).map(x=>x[0]).join('')}</span>
  const [bg,skin,hair,shirt] = portraits[known]
  return <svg role="img" aria-label={person.name} width={size} height={size} viewBox="0 0 40 40" className="shrink-0 rounded-full"><title>{person.name}</title><path fill={bg} d="M0 0h40v40H0z"/><circle cx="29" cy="10" r="7" fill="white" opacity=".2"/><path fill={hair} d={known===1||known===2||known===4?'M10 17c0-14 21-15 21 0l2 16H8Z':'M10 18c-2-12 12-16 17-11 4 1 5 6 3 12Z'}/><path fill={shirt} d="M3 40c1-8 8-13 17-13s16 5 17 13Z"/><path fill={skin} d="M16 23h8v8q-4 4-8 0Z"/><ellipse fill={skin} cx="20" cy="18" rx="8.4" ry="10"/><path fill={hair} d={known===3?'M11 16q1-13 15-9l4 7q-6-3-13-3l-5 7Z':'M11 17q-1-11 10-12 9 1 9 13l-3-3q-6 0-9-5-2 5-7 7Z'}/><path stroke="#513931" strokeWidth="1.1" strokeLinecap="round" d="M16.5 18h.2m6.5 0h.2M18 23q2 1 4 0" fill="none"/></svg>
}
export function Status({value}:{value:Stage}) {
  const ix=stages.indexOf(value)
  return <span className="inline-flex w-fit items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-extrabold" style={{background:['#ecf0df','#e0effd','#fce9e3','#d9f0e5'][ix],color:['#465533','#24567f','#823e2d','#285c47'][ix]}}><span className="size-1.5 rounded-full" style={{background:stageColors[ix]}}/>{value}</span>
}
export function PriorityMark({value}:{value:Priority}) {
  const i=priorities.indexOf(value)
  return <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-bold text-muted"><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" fill={['#77859a','#92651b','#a24734','#a12f50'][i]}>{[0,1,2].map(j=><rect key={j} x={j*5} width="3" y={9-j*3} height={4+j*3} rx="1" opacity={j<=i?1:.24}/>)}</svg>{value}</span>
}
export function TypeMark({value}:{value:Kind}) {
  return <span className="inline-flex items-center gap-1.5 text-sm font-bold text-muted"><Icon className={value==='Bug'?'text-[#a84c49]':'text-brand-hover'} name={value==='Bug'?'bug':'task'} size={16}/>{value}</span>
}
export function Modal({title,onClose,children,wide=false}:{title:string;onClose:()=>void;children:ReactNode;wide?:boolean}) {
  const ref=useRef<HTMLDialogElement>(null)
  useEffect(()=>{const dialog=ref.current; dialog?.showModal(); return ()=>dialog?.close()},[])
  return <dialog ref={ref} onCancel={e=>{e.preventDefault();onClose()}} onClick={e=>{if(e.target===e.currentTarget) onClose()}} aria-label={title} className={`m-auto max-h-[94dvh] w-[calc(100%-24px)] ${wide?'max-w-3xl':'max-w-lg'} rounded-[24px] bg-surface text-ink shadow-2xl backdrop:bg-ink/40 backdrop:backdrop-blur-[2px]`}>
    <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-line bg-surface px-5 py-2 sm:px-6"><h2 className={heading}>{title}</h2><button type="button" className={iconButton} aria-label="Close dialog" onClick={onClose}><Icon name="x"/></button></div>
    <div className="p-5 sm:p-6">{children}</div>
  </dialog>
}
export function Field({label,children}:{label:string;children:ReactNode}) {
  return <label className="grid content-start gap-1.5 font-bold text-ink"><span>{label}</span>{children}</label>
}
export function Select({value,onChange,options,label}:{value:string;onChange:(v:string)=>void;options:(string|[string,string])[];label?:string}) {
  return <select aria-label={label} value={value} onChange={e=>onChange(e.target.value)} className={input}>{options.map(o=>{const [v,t]=typeof o==='string'?[o,o]:o;return <option key={v} value={v}>{t}</option>})}</select>
}
function MarkdownImage({src,alt}:{src?:string;alt:string}) {
  const [failed,setFailed]=useState(false)
  if(!src||failed)return <span className="my-2 inline-flex max-w-full items-center gap-2 rounded-lg border border-line bg-mist p-3 text-muted"><Icon name="image" size={17}/>Image unavailable{alt?`: ${alt}`:''}</span>
  return <img className="my-2 block h-auto max-h-[32rem] max-w-full rounded-xl border border-line object-contain" src={src} alt={alt} loading="lazy" referrerPolicy="no-referrer" onError={()=>setFailed(true)}/>
}
function inline(text:string, images?:DescriptionImages) {
  return text.split(/(`[^`]+`|!\[[^\]]*\]\((?:<[^>]+>|[^)\s]+)\)|\*\*[^*]+\*\*|\*[^*]+\*|@\[[^\]]+\])/g).map((s,i)=>{
    const image=images&&s.match(/^!\[([^\]]*)\]\(<?([^>]+?)>?\)$/)
    if(image){
      const [,alt,url]=image
      const resolved=url.startsWith('attachment:')?images[url.slice(11)]:url
      const src=resolved&&(/^(https?:\/\/)/i.test(resolved)||/^data:image\/(?:png|jpeg|gif|webp);base64,[a-z0-9+/=]+$/i.test(resolved))?resolved:undefined
      return <MarkdownImage key={`${i}-${url}`} src={src} alt={alt}/>
    }
    return s.startsWith('**')&&s.endsWith('**')&&s.length>4?<strong key={i}>{s.slice(2,-2)}</strong>:s.startsWith('`')&&s.endsWith('`')&&s.length>2?<code key={i} className="rounded bg-mist px-1">{s.slice(1,-1)}</code>:s.startsWith('@[')&&s.endsWith(']')?<strong key={i} className="text-brand">@{s.slice(2,-1)}</strong>:s.startsWith('*')&&s.endsWith('*')&&s.length>2?<em key={i}>{s.slice(1,-1)}</em>:<Fragment key={i}>{s}</Fragment>
  })
}
export function Markdown({text,images}:{text:string;images?:DescriptionImages}) {
  const blocks=text.split(/(```[^\n]*\n[\s\S]*?\n```)/g)
  return <div className="grid gap-3 whitespace-pre-wrap break-words leading-relaxed">{blocks.flatMap((part,i)=>part.startsWith('```')&&part.endsWith('```')?<pre key={i} className="overflow-x-auto rounded-lg border border-line bg-mist p-3"><code>{part.slice(part.indexOf('\n')+1,-4)}</code></pre>:part.split(/\n{2,}/).filter(block=>block.trim()).map((block,k)=><div key={`${i}-${k}`}>{block.split('\n').map((line,j)=>{
    const hx=line.match(/^(#{1,3}) (.+)$/)
    if(hx){const Tag=hx[1].length===1?'h3':hx[1].length===2?'h4':'h5';return <Tag key={j} className={`${hx[1].length===1?'text-xl':hx[1].length===2?'text-lg':'text-base'} mb-1 font-extrabold`}>{inline(hx[2],images)}</Tag>}
    return line.startsWith('- ')?<div key={j} className="pl-2">• {inline(line.slice(2),images)}</div>:<div key={j}>{line?inline(line,images):<br/>}</div>
  })}</div>))}</div>
}
export function MarkdownDownload({text,images,name='description'}:{text:string;images?:DescriptionImages;name?:string}) {
  function download() {
    const blob=new Blob([exportDescription(text,images)],{type:'text/markdown;charset=utf-8'})
    const url=URL.createObjectURL(blob)
    const link=document.createElement('a')
    link.href=url
    link.download=`${name}.md`
    document.body.append(link)
    link.click()
    link.remove()
    window.setTimeout(()=>URL.revokeObjectURL(url),1000)
  }
  return <button type="button" className={ghost} disabled={!text.trim()} onClick={download}><Icon name="download" size={17}/>Download .md</button>
}
export function HeroArt() {
  return <svg className="pointer-events-none absolute right-2 top-1/2 hidden w-[40%] max-w-[420px] -translate-y-1/2 overflow-visible md:block" viewBox="0 0 400 194" fill="none" aria-hidden="true">
    <defs><pattern id="hero-dots" width="10" height="10" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="#608e6c" opacity=".28"/></pattern><linearGradient id="hero-paper" x2="0" y2="1" gradientUnits="objectBoundingBox"><stop stopColor="#fbfff9"/><stop offset="1" stopColor="#edf7ee"/></linearGradient><filter id="paper-shadow" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="0" dy="9" stdDeviation="11" floodColor="#345e47" floodOpacity=".17"/></filter></defs>
    <ellipse cx="218" cy="104" rx="154" ry="57" transform="rotate(-12 218 104)" stroke="#89af93" strokeOpacity=".55"/><ellipse cx="219" cy="105" rx="174" ry="74" transform="rotate(-12 219 105)" stroke="#89af93" strokeOpacity=".35"/>
    <path d="M248 14h92v65h-92zM72 114h91v65H72z" fill="url(#hero-dots)"/>
    <g transform="rotate(12 238 94)" filter="url(#paper-shadow)"><rect x="153" y="43" width="151" height="105" rx="16" fill="#aac8a9" stroke="#f0f7ec"/><rect x="169" y="60" width="25" height="24" rx="7" fill="#dcebd8"/><path d="M202 69h61m-61 9h39" stroke="#557e5e" strokeOpacity=".51" strokeWidth="4" strokeLinecap="round"/></g>
    <g transform="rotate(-11 193 106)" filter="url(#paper-shadow)"><rect x="111" y="54" width="161" height="105" rx="16" fill="url(#hero-paper)" stroke="white"/><rect x="125" y="69" width="31" height="31" rx="9" fill="#d0e8d6"/><path d="m133 85 5 5 10-11" stroke="#3f7455" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"/><path d="M166 79h70m-70 11h49" stroke="#a2bca4" strokeWidth="4" strokeLinecap="round"/><path d="M125 112h126" stroke="#dceadd"/><rect x="125" y="123" width="44" height="13" rx="6.5" fill="#d9ebf9"/><rect x="175" y="123" width="30" height="13" rx="6.5" fill="#d9eddf"/><circle cx="236" cy="131" r="7" fill="#83a47e"/><circle cx="246" cy="131" r="7" fill="#9dcbb7" stroke="#f1fbf2" strokeWidth="1.5"/></g>
    <circle cx="332" cy="112" r="15" fill="#f6d4d0" stroke="#fff1f1"/><path d="M332 106v12m-6-6h12" stroke="#a25f65" strokeWidth="1.7" strokeLinecap="round"/><circle cx="83" cy="58" r="10" fill="#c4ddf5" stroke="#fff"/><path d="m79 58 3 3 5-6" stroke="#577aab" strokeWidth="1.6" strokeLinecap="round"/><path d="M292 28v16m-8-8h16m-209 99v12m-6-6h12" stroke="#729e7b" strokeWidth="1.5" strokeLinecap="round"/><circle cx="310" cy="151" r="4" fill="#91b49a"/><circle cx="122" cy="37" r="3" fill="#91b49a"/>
  </svg>
}
