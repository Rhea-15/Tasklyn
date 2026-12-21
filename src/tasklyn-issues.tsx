import { useId, useRef, useState } from 'react'
import { ago, date, exact, imageSizeLimit, imageTypes, labels, nextAction, priorities, stageColors, stages, types, uid, usedDescriptionImages, type Comment, type Filters, type Issue, type Person, type Project } from './tasklyn'
import { Avatar, Field, Icon, Markdown, MarkdownDownload, Modal, PriorityMark, Select, Status, TypeMark, ghost, heading, iconButton, input, panel, primary, secondary } from './tasklyn-ui'

export type Values = Pick<Issue,'title'|'description'|'descriptionImages'|'type'|'priority'|'assignee'|'labels'|'due'>
export function PageTitle({title,description,children}:{title:string;description:string;children?:React.ReactNode}) {
  return <header className="flex flex-wrap items-end justify-between gap-3"><div><div className="mb-1.5 text-xs font-extrabold tracking-[.14em] text-brand uppercase">Workspace / Project</div><h1 className="text-[36px] leading-tight font-extrabold tracking-[-.055em]">{title}</h1><p className="mt-1.5 text-muted">{description}</p></div>{children}</header>
}
export function IssueList({mine,rows,project,projects,people,filters,setFilter,reset,save,selectProject,open,create}:{mine:boolean;rows:Issue[];project:Project;projects:Project[];people:Person[];filters:Filters;setFilter:(k:keyof Filters,v:string)=>void;reset:()=>void;save:()=>void;selectProject:(id:string)=>void;open:(i:Issue)=>void;create:()=>void}) {
  const [page,setPage]=useState(1)
  const [size,setSize]=useState(8)
  const last=Math.max(1,Math.ceil(rows.length/size))
  const current=Math.min(page,last)
  const start=(current-1)*size
  const pages=Array.from({length:last},(_,k)=>k+1).filter(n=>n===1||n===last||Math.abs(n-current)<=1)
  const fields: {key:keyof Filters; title:string; options:(string|[string,string])[]}[]=[
    {key:'status',title:'Status',options:[...stages]}, {key:'priority',title:'Priority',options:[...priorities]},
    {key:'assignee',title:'Assignee',options:[['unassigned','Unassigned'],...people.map(p=>[p.id,p.name] as [string,string])]},
    {key:'label',title:'Label',options:labels},{key:'type',title:'Type',options:[...types]},
  ]
  return <div className="grid gap-5">
    <PageTitle title={mine?'My Issues':'Issues'} description={`${rows.length} ${rows.length===1?'result':'results'} in ${project.name}`}><button className={primary} onClick={create}><Icon name="plus" size={17}/>Create Issue</button></PageTitle>
    <section className={`${panel} min-w-0`}>
      <div className="grid gap-3 p-4 sm:p-5"><div className="flex flex-wrap gap-3"><div className="relative min-w-[min(100%,260px)] flex-1"><Icon name="search" size={18} className="absolute top-3.5 left-3 text-muted"/><input aria-label="Search issues by title or description" placeholder="Search issues by title or description" value={filters.query} onChange={e=>{setPage(1);setFilter('query',e.target.value)}} className={`${input} pl-10`}/></div><div className="min-w-36"><Select label="Project" value={project.id} options={projects.map(p=>[p.id,p.name])} onChange={v=>{setPage(1);selectProject(v)}}/></div></div>
      <div className="flex flex-wrap items-center gap-2"><Icon name="filter" className="hidden text-muted sm:block" size={18}/>{fields.map(f=><div key={f.key} className="min-w-25"><Select label={f.title} value={filters[f.key]} options={[[ '',f.title],...f.options]} onChange={v=>{setPage(1);setFilter(f.key,v)}}/></div>)}<button className={ghost} onClick={()=>{setPage(1);reset()}}>Clear Filters</button><button className={`${ghost} text-brand`} onClick={save}><Icon name="bookmark" size={16}/>Save Filter</button></div></div>
      {rows.length?<div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Issue table"><table className="w-full min-w-[845px] border-collapse text-left"><thead className="border-y border-line bg-mist text-muted"><tr>{['Issue ID','Issue title','Type','Status','Priority','Assignee','Labels','Updated'].map(s=><th scope="col" key={s} className="px-3 py-3 font-extrabold first:pl-5 last:pr-5">{s}</th>)}</tr></thead><tbody className="divide-y divide-line">{rows.slice(start,start+size).map(i=>{const p=people.find(x=>x.id===i.assignee);return <tr key={i.id} className="cursor-pointer hover:bg-mist" onClick={()=>open(i)}><td className="px-3 py-2 pl-5 font-extrabold whitespace-nowrap text-brand">{i.id}</td><td className="px-3 py-2"><button className="min-h-11 text-left font-extrabold text-ink hover:underline" onClick={e=>{e.stopPropagation();open(i)}}>{i.title}</button></td><td className="px-3 py-2"><TypeMark value={i.type}/></td><td className="px-3 py-2"><Status value={i.status}/></td><td className="px-3 py-2"><PriorityMark value={i.priority}/></td><td className="px-3 py-2"><span className="flex items-center gap-1.5 whitespace-nowrap"><Avatar person={p} size={26}/>{p?.name.split(' ')[0]||'Unassigned'}</span></td><td className="px-3 py-2"><div className="flex flex-wrap gap-1">{i.labels.map(l=><span className="rounded-md bg-mist px-2 py-1 text-xs font-bold text-muted" key={l}>{l}</span>)}</div></td><td className="px-3 py-2 pr-5 whitespace-nowrap text-muted"><time dateTime={i.updated} title={exact(i.updated)}>{ago(i.updated)}</time></td></tr>})}</tbody></table></div>:<div className="grid justify-items-center gap-2 border-t border-line px-4 py-12 text-center"><span className="grid size-12 place-items-center rounded-2xl bg-mint text-brand"><Icon name="search"/></span><h2 className={heading}>No matching issues</h2><p className="text-muted">Try another search or clear your filters to see more issues.</p><button className={secondary} onClick={()=>{setPage(1);reset()}}>Clear Filters</button></div>}
      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-line p-4 text-muted"><span>{rows.length?`${start+1}–${Math.min(start+size,rows.length)} of ${rows.length} results`:'0 results'}</span><div className="flex flex-wrap items-center gap-1"><div className="mr-1"><Select label="Items per page" value={String(size)} options={['8','16','24'].map(n=>[n,`${n} per page`])} onChange={v=>{setSize(Number(v));setPage(1)}}/></div><button className={iconButton} aria-label="Previous page" disabled={current===1} onClick={()=>setPage(current-1)}><Icon name="chevron" className="rotate-180"/></button>{pages.map((n,k)=><span key={n} className="inline-flex items-center">{k>0&&n-pages[k-1]>1&&<span className="px-1">…</span>}<button className={`${iconButton} ${n===current?'bg-sage font-extrabold text-brand':''}`} aria-current={n===current?'page':undefined} onClick={()=>setPage(n)}>{n}</button></span>)}<button className={iconButton} aria-label="Next page" disabled={current===last} onClick={()=>setPage(current+1)}><Icon name="chevron"/></button></div></footer>
    </section>
  </div>
}

export function IssueForm({issue,people,onClose,onSave}:{issue?:Issue;people:Person[];onClose:()=>void;onSave:(v:Values)=>void}) {
  const [v,set]=useState<Values>(()=>issue?{title:issue.title,description:issue.description,descriptionImages:issue.descriptionImages,type:issue.type,priority:issue.priority,assignee:issue.assignee,labels:issue.labels,due:issue.due}:{title:'',description:'',type:'Task',priority:'Medium',assignee:'',labels:[],due:''})
  const [preview,setPreview]=useState(false)
  const [error,setError]=useState(false)
  const [imageError,setImageError]=useState('')
  const [addingImages,setAddingImages]=useState(false)
  const fileInput=useRef<HTMLInputElement>(null)
  const writeTab=useRef<HTMLButtonElement>(null)
  const previewTab=useRef<HTMLButtonElement>(null)
  const text=useRef<HTMLTextAreaElement>(null)
  const update=<K extends keyof Values,>(k:K,x:Values[K])=>set(p=>({...p,[k]:x}))
  const format=(prefix:string,suffix:string,fallback:string)=>{const el=text.current;if(!el)return;const a=el.selectionStart,b=el.selectionEnd;const token=prefix+(v.description.slice(a,b)||fallback)+suffix; update('description',v.description.slice(0,a)+token+v.description.slice(b));requestAnimationFrame(()=>{el.focus();el.setSelectionRange(a+prefix.length,a+token.length-suffix.length)})}
  async function addImages(files:File[]) {
    if(!files.length||addingImages)return
    setImageError('')
    if(files.some(file=>!imageTypes.includes(file.type)||!file.size)){setImageError('Choose a PNG, JPEG, GIF, or WebP image.');return}
    if(files.some(file=>file.size>imageSizeLimit)){setImageError('Each image must be 512 KB or smaller.');return}
    const current=Object.values(usedDescriptionImages(v.description,v.descriptionImages)).reduce((sum,src)=>sum+src.length,0)
    if(current+files.reduce((sum,f)=>sum+Math.ceil(f.size/3)*4+40,0)>1_400_000){setImageError('This description has reached its 1 MB image limit. Remove an image before adding more.');return}
    setAddingImages(true)
    const start=text.current?.selectionStart??v.description.length
    const end=text.current?.selectionEnd??start
    try {
      const assets=await Promise.all(files.map(async file=>{
        const src=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(reader.error);reader.readAsDataURL(file)})
        return {id:uid(),src,alt:file.name.replace(/\.[^.]+$/,'').replace(/[\[\]\r\n]/g,' ').trim()||'Attached image'}
      }))
      const markup=assets.map(({id,alt})=>`![${alt}](attachment:${id})`).join('\n\n')
      const insert=(start>0?'\n\n':'')+markup+(end<v.description.length?'\n\n':'\n')
      set(p=>({ ...p,description:p.description.slice(0,start)+insert+p.description.slice(end),descriptionImages:{...p.descriptionImages,...Object.fromEntries(assets.map(({id,src})=>[id,src]))} }))
      requestAnimationFrame(()=>{if(!text.current?.getClientRects().length)return;text.current.focus();text.current.setSelectionRange(start+insert.length,start+insert.length)})
    } catch {
      setImageError('Could not read the image. Please try another file.')
    } finally {
      setAddingImages(false)
    }
  }
  return <Modal title={issue?`Edit ${issue.id}`:'Create issue'} onClose={onClose} wide><form noValidate className="grid gap-4" onSubmit={e=>{e.preventDefault();if(addingImages)return;if(!v.title.trim()){setError(true);return}const used=usedDescriptionImages(v.description,v.descriptionImages);onSave({...v,title:v.title.trim(),descriptionImages:Object.keys(used).length?used:undefined})}}>
    <Field label="Issue title *"><input autoFocus required aria-invalid={error} aria-describedby={error?'title-error':undefined} value={v.title} placeholder="Give this issue a clear title" maxLength={140} className={input} onChange={e=>{update('title',e.target.value);setError(false)}}/></Field>{error&&<p id="title-error" role="alert" className="-mt-2 font-bold text-[#9c353b]">Enter an issue title to continue.</p>}
    <div className="grid gap-1.5">
      <span id="description-label" className="font-bold">Description</span>
      <div className="rounded-xl border border-line bg-white">
        <div className="flex flex-wrap items-center justify-between gap-x-1 rounded-t-xl border-b border-line bg-mist px-2">
          <div role="tablist" aria-label="Description editor" className="flex gap-1" onKeyDown={e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const next=e.key==='Home'?false:e.key==='End'?true:!preview;setPreview(next);(next?previewTab:writeTab).current?.focus()}}>
            <button type="button" role="tab" id="description-write-tab" ref={writeTab} aria-controls="description-write" aria-selected={!preview} tabIndex={preview?-1:0} className={`${ghost} ${!preview?'bg-white text-brand ring-1 ring-line':''}`} onClick={()=>setPreview(false)}>Write</button>
            <button type="button" role="tab" id="description-preview-tab" ref={previewTab} aria-controls="description-preview" aria-selected={preview} tabIndex={preview?0:-1} className={`${ghost} ${preview?'bg-white text-brand ring-1 ring-line':''}`} onClick={()=>setPreview(true)}>Preview</button>
          </div>
          <MarkdownDownload text={v.description} images={v.descriptionImages} name={issue?`${issue.id}-description`:'issue-description'}/>
        </div>
        <div id="description-write" role="tabpanel" aria-labelledby="description-write-tab" hidden={preview}>
          <div className="flex flex-wrap gap-0.5 border-b border-line px-2">
            <button type="button" aria-label="Bold" className={iconButton} disabled={addingImages} onClick={()=>format('**','**','bold text')}><strong>B</strong></button>
            <button type="button" aria-label="Italic" className={iconButton} disabled={addingImages} onClick={()=>format('*','*','italic text')}><em>I</em></button>
            <button type="button" aria-label="Inline code" className={iconButton} disabled={addingImages} onClick={()=>format('`','`','code')}><span>&lt;/&gt;</span></button>
            <button type="button" aria-label="Bullet list" className={iconButton} disabled={addingImages} onClick={()=>format('\n- ','','List item')}><Icon name="list" size={16}/></button>
            <button type="button" className={ghost} disabled={addingImages} onClick={()=>fileInput.current?.click()}><Icon name="image" size={17}/>Add Images</button>
            <input type="file" accept={imageTypes.join(',')} multiple hidden ref={fileInput} onChange={e=>{const files=Array.from(e.currentTarget.files||[]);e.currentTarget.value='';void addImages(files)}}/>
          </div>
          <textarea id="issue-description" ref={text} rows={5} aria-labelledby="description-label" aria-describedby={imageError?'description-help description-image-error':'description-help'} readOnly={addingImages} className="block w-full resize-y rounded-b-xl px-3 py-2 placeholder:text-muted" placeholder="Add context, reproduction steps, or acceptance criteria…" value={v.description} onChange={e=>update('description',e.target.value)} onPaste={e=>{const files=Array.from(e.clipboardData.files).filter(f=>f.type.startsWith('image/'));if(files.length){e.preventDefault();void addImages(files)}}}/>
        </div>
        <div id="description-preview" role="tabpanel" aria-labelledby="description-preview-tab" tabIndex={preview?0:-1} hidden={!preview} className="min-h-36 p-3">{preview&&(v.description.trim()?<Markdown text={v.description} images={v.descriptionImages||{}}/>:<p className="text-muted">Nothing to preview yet.</p>)}</div>
      </div>
      <p id="description-help" className="text-muted">Markdown supported. Choose or paste PNG, JPEG, GIF, or WebP images up to 512 KB each. You can also use an image URL in Markdown.</p>
      {addingImages&&<p role="status" className="text-muted">Adding images…</p>}
      {imageError&&<p id="description-image-error" role="alert" className="font-bold text-[#9c353b]">{imageError}</p>}
    </div>
    <div className="grid gap-3 sm:grid-cols-2"><Field label="Type"><Select value={v.type} options={[...types]} onChange={x=>update('type',x as Issue['type'])}/></Field><Field label="Priority"><Select value={v.priority} options={[...priorities]} onChange={x=>update('priority',x as Issue['priority'])}/></Field><Field label="Assignee"><Select value={v.assignee} options={[[ '','Unassigned'],...people.map(p=>[p.id,p.name] as [string,string])]} onChange={x=>update('assignee',x)}/></Field><Field label="Due date (optional)"><input type="date" value={v.due} className={input} onChange={e=>update('due',e.target.value)}/></Field></div>
    <fieldset><legend className="mb-1.5 font-bold">Labels</legend><div className="flex flex-wrap gap-2">{labels.map(l=><button key={l} type="button" aria-pressed={v.labels.includes(l)} className={`${secondary} ${v.labels.includes(l)?'!border-sage-line !bg-mint':''}`} onClick={()=>update('labels',v.labels.includes(l)?v.labels.filter(x=>x!==l):[...v.labels,l])}>{v.labels.includes(l)&&<Icon name="check" size={15}/>} {l}</button>)}</div></fieldset>
    <div className="flex justify-end gap-2 border-t border-line pt-4"><button type="button" className={secondary} onClick={onClose}>Cancel</button><button className={primary} disabled={addingImages}>{issue?'Save Changes':'Create Issue'}</button></div>
  </form></Modal>
}

function CommentComposer({people,initial='',onSubmit,onCancel}:{people:Person[];initial?:string;onSubmit:(text:string)=>void;onCancel?:()=>void}) {
  const editing=!!onCancel
  const [text,setText]=useState(initial)
  const [caret,setCaret]=useState(0)
  const [active,setActive]=useState(0)
  const [hide,setHide]=useState(true)
  const listId=useId()
  const ref=useRef<HTMLTextAreaElement>(null)
  const mention=text.slice(0,caret).match(/(?:^|\s)@([\w.-]*)$/)
  const suggestions=mention&&!hide?people.filter(p=>p.name.toLowerCase().includes(mention[1].toLowerCase())):[]
  const selected=suggestions.length?active%suggestions.length:0
  const canSubmit=!!text.trim()&&(!editing||text.trim()!==initial)
  function pick(p:Person) {
    if(!mention)return
    const a=caret-mention[1].length-1, inserted=`@[${p.name}] `
    setText(text.slice(0,a)+inserted+text.slice(caret))
    setCaret(a+inserted.length)
    setHide(true)
    requestAnimationFrame(()=>{ref.current?.focus();ref.current?.setSelectionRange(a+inserted.length,a+inserted.length)})
  }
  return <form className="relative grid min-w-0 flex-1 gap-2" onSubmit={e=>{e.preventDefault();if(canSubmit){onSubmit(text.trim());if(!editing){setText('');setCaret(0);setHide(true)}}}}>
    <textarea autoFocus={editing} ref={ref} className={`${input} resize-y`} rows={3} aria-label={editing?'Edit comment':'Write a comment'} aria-autocomplete="list" aria-controls={suggestions.length?listId:undefined} aria-activedescendant={suggestions.length?`${listId}-${selected}`:undefined} placeholder="Write a comment… Type @ to mention someone." value={text}
      onChange={e=>{setText(e.target.value);setCaret(e.target.selectionStart);setActive(0);setHide(false)}}
      onClick={e=>{setCaret(e.currentTarget.selectionStart);setHide(false)}}
      onKeyUp={e=>setCaret(e.currentTarget.selectionStart)}
      onKeyDown={e=>{
        if(suggestions.length&&(e.key==='ArrowDown'||e.key==='ArrowUp')){e.preventDefault();setActive((selected+(e.key==='ArrowDown'?1:-1)+suggestions.length)%suggestions.length)}
        else if(suggestions.length&&e.key==='Enter'){e.preventDefault();pick(suggestions[selected])}
        else if(e.key==='Escape'){if(suggestions.length)setHide(true);else onCancel?.()}
      }}/>
    {suggestions.length>0&&<ul id={listId} role="listbox" aria-label="Mention a teammate" className="absolute top-14 z-10 grid max-h-56 w-full max-w-64 overflow-y-auto rounded-xl border border-line bg-white p-1 shadow-lg">{suggestions.map((p,k)=><li key={p.id} id={`${listId}-${k}`} role="option" aria-selected={k===selected} className={`${ghost} cursor-pointer justify-start ${k===selected?'bg-mint':''}`} onMouseDown={e=>e.preventDefault()} onClick={()=>pick(p)}><Avatar person={p} size={24}/>{p.name}</li>)}</ul>}
    <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-muted">Markdown supported</p><div className="flex flex-wrap gap-2">{editing&&<button type="button" className={secondary} onClick={onCancel}>Cancel</button>}<button className={primary} disabled={!canSubmit}><Icon name={editing?'check':'send'} size={16}/>{editing?'Save Changes':'Send'}</button></div></div>
  </form>
}

function CommentItem({comment:c,author,own,people,onEdit,onDelete}:{comment:Comment;author?:Person;own:boolean;people:Person[];onEdit:(text:string)=>void;onDelete:()=>void}) {
  const [editing,setEditing]=useState(false)
  const editButton=useRef<HTMLButtonElement>(null)
  function stopEditing() {setEditing(false);requestAnimationFrame(()=>editButton.current?.focus())}
  return <article className="flex gap-3 border-b border-line pb-3">
    <Avatar person={author}/>
    <div className="min-w-0 flex-1">
      <div className="mb-1 flex flex-wrap items-center justify-between gap-x-3">
        <div className="flex flex-wrap items-center gap-x-2"><strong>{author?.name||'Teammate'}</strong><time className="text-muted" dateTime={c.at} title={exact(c.at)}>{ago(c.at)}</time>{c.editedAt&&<time className="text-muted" dateTime={c.editedAt} title={`Edited ${exact(c.editedAt)}`}>· edited</time>}</div>
        {own&&!editing&&<div className="flex flex-wrap gap-0.5"><button ref={editButton} type="button" className={ghost} aria-label="Edit comment" onClick={()=>setEditing(true)}>Edit</button><button type="button" className={`${ghost} text-[#943b36] hover:bg-[#fbe9e6] hover:text-[#79312c]`} aria-label="Delete comment" onClick={onDelete}>Delete</button></div>}
      </div>
      {own&&editing?<CommentComposer initial={c.text} people={people} onCancel={stopEditing} onSubmit={text=>{onEdit(text);stopEditing()}}/>:<Markdown text={c.text}/>}
    </div>
  </article>
}

export function IssueDetail({issue:i,people,person,me,onBack,onEdit,onAdvance,onComment,onEditComment,onDeleteComment,onFollow}:{issue:Issue;people:Person[];person:(id:string)=>Person|undefined;me:string;onBack:()=>void;onEdit:()=>void;onAdvance:()=>void;onComment:(text:string)=>void;onEditComment:(id:string,text:string)=>void;onDeleteComment:(id:string)=>void;onFollow:()=>void}) {
  const [tab,setTab]=useState<'comments'|'history'>('comments')
  const [pendingDelete,setPendingDelete]=useState('')
  const commentsButton=useRef<HTMLButtonElement>(null)
  const ix=stages.indexOf(i.status)
  const properties=[['Status',<Status value={i.status}/>],['Priority',<PriorityMark value={i.priority}/>],['Assignee',<span className="inline-flex items-center gap-1.5"><Avatar person={person(i.assignee)} size={24}/>{person(i.assignee)?.name||'Unassigned'}</span>],['Due date',date(i.due)],['Created by',person(i.author)?.name||'Teammate'],['Created',date(i.created)],['Last updated',date(i.updated)]]
  return <div className="grid gap-5"><div><button className={`${ghost} -ml-3`} onClick={onBack}><Icon name="chevron" className="rotate-180" size={16}/>Back</button></div><PageTitle title={i.title} description={`${i.id} · Issue details`}><div className="flex flex-wrap gap-2"><button className={secondary} aria-pressed={i.followers?.includes(me)||false} onClick={onFollow}><Icon name="bell" size={17}/>{i.followers?.includes(me)?'Following':'Follow'}</button><button className={secondary} onClick={onEdit}><Icon name="edit" size={17}/>Edit Issue</button></div></PageTitle>
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_330px]">
      <div className="grid min-w-0 gap-5"><section className={`${panel} min-w-0 p-5`}><div className="mb-4 flex flex-wrap gap-2"><TypeMark value={i.type}/>{i.labels.map(l=><span key={l} className="rounded-md bg-sage px-2 py-1 text-xs font-extrabold text-brand">{l}</span>)}</div><div className="mb-2 flex flex-wrap items-center justify-between gap-2"><h2 className={heading}>Description</h2><MarkdownDownload text={i.description} images={i.descriptionImages} name={`${i.id}-description`}/></div>{i.description?<Markdown text={i.description} images={i.descriptionImages||{}}/>:<p className="text-muted">No description provided.</p>}</section>
      <section className={`${panel} p-5`}><div role="group" aria-label="Collaboration view" className="mb-4 flex flex-wrap gap-2 border-b border-line pb-3"><button ref={commentsButton} className={tab==='comments'?primary:ghost} aria-pressed={tab==='comments'} onClick={()=>setTab('comments')}><Icon name="message" size={16}/>Comments ({i.comments.length})</button><button className={tab==='history'?primary:ghost} aria-pressed={tab==='history'} onClick={()=>setTab('history')}><Icon name="clock" size={16}/>Activity History</button></div>
      {tab==='comments'?<><div className="grid gap-4">{i.comments.length?i.comments.map(c=><CommentItem key={c.id} comment={c} author={person(c.person)} own={c.person===me} people={people} onEdit={text=>onEditComment(c.id,text)} onDelete={()=>setPendingDelete(c.id)}/>):<p className="text-muted">No comments yet. Start the conversation below.</p>}</div>
      <div className="mt-4 flex items-start gap-2.5"><Avatar person={person(me)}/><CommentComposer people={people} onSubmit={onComment}/></div></>:<div className="max-h-[34rem] overflow-y-auto">{i.history.length?<ol className="ml-3 grid gap-4 border-l border-line py-1">{[...i.history].sort((a,b)=>a.at.localeCompare(b.at)).map((h,k)=><li key={k} className="-ml-3 flex items-start gap-2.5"><Avatar person={person(h.person)} size={25}/><div className="min-w-0 break-words"><p><strong>{person(h.person)?.name||'Teammate'}</strong> changed <strong>{h.field}</strong> from <span className="text-muted">{h.from}</span> to <strong>{h.to}</strong>.</p><time className="text-muted" dateTime={h.at}>{exact(h.at)}</time></div></li>)}</ol>:<p className="text-muted">No field changes have been recorded yet.</p>}</div>}
      {pendingDelete&&<Modal title="Delete comment?" onClose={()=>setPendingDelete('')}><p className="mb-5 text-muted">This will permanently remove your comment from the thread.</p><div className="flex flex-wrap justify-end gap-2"><button autoFocus type="button" className={secondary} onClick={()=>setPendingDelete('')}>Cancel</button><button type="button" className={`${primary} bg-[#943b36]! hover:bg-[#79312c]!`} onClick={()=>{onDeleteComment(pendingDelete);setPendingDelete('');requestAnimationFrame(()=>commentsButton.current?.focus())}}>Delete Comment</button></div></Modal>}
      </section></div><aside className="grid gap-5 max-xl:row-start-1"><section className={`${panel} p-5`}><h2 className={heading}>Workflow</h2><ol className="my-4 grid gap-2 sm:grid-cols-4 xl:grid-cols-1">{stages.map((s,k)=><li key={s} aria-current={k===ix?'step':undefined} className={`flex items-center gap-2 rounded-lg px-2 py-2 font-bold ${k===ix?'bg-mint text-brand':'text-muted'}`}><span className="size-2.5 rounded-full" style={{background:stageColors[k]}}/>{s}{k===ix&&<Icon name="check" size={14}/>}</li>)}</ol><button className={`${primary} w-full`} onClick={onAdvance}>{nextAction[ix]}<Icon name="arrow" size={16}/></button></section>
      <section className={`${panel} p-5`}><div className="mb-2 flex items-center justify-between"><h2 className={heading}>Properties</h2><button className={iconButton} aria-label="Edit issue properties" onClick={onEdit}><Icon name="edit" size={17}/></button></div><dl className="divide-y divide-line">{properties.map(([key,val])=><div key={String(key)} className="flex items-center justify-between gap-2 py-2.5"><dt className="font-bold text-muted">{key}</dt><dd className="text-right font-bold">{val}</dd></div>)}</dl></section></aside>
    </div></div>
}
