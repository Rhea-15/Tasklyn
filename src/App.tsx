import { useEffect, useRef, useState } from 'react'
import { Dashboard, AvatarStack } from './tasklyn-dashboard'
import { IssueDetail, IssueForm, IssueList, PageTitle, type Values } from './tasklyn-issues'
import { Avatar, Field, Icon, Modal, Select, ghost, heading, iconButton, input, panel, primary, secondary } from './tasklyn-ui'
import { ago, blank, date, exact, load, matches, nextAction, now, stages, uid, type Filters, type Issue, type Notice, type Person, type Project } from './tasklyn'

type View = 'overview'|'mine'|'issues'|'projects'|'saved'|'team'|'settings'|'activity'
type Dialog = 'issue'|'edit'|'project'|'members'|'settings'|'save'|'confirm'|'help'|null
const nav: {id:View;label:string;icon:string}[] = [
  {id:'overview',label:'Overview',icon:'grid'},{id:'mine',label:'My Issues',icon:'user'},{id:'issues',label:'All Issues',icon:'list'},{id:'projects',label:'Projects',icon:'folder'},{id:'saved',label:'Saved Filters',icon:'bookmark'},{id:'team',label:'Team Members',icon:'users'},{id:'settings',label:'Settings',icon:'settings'},
]

export default function App() {
  const [store,setStore]=useState(load)
  const [me,setMe]=useState('alex')
  const [pid,setPid]=useState('PP')
  const [view,setView]=useState<View>('overview')
  const [detail,setDetail]=useState('')
  const [filters,setFilters]=useState<Filters>(blank)
  const [dialog,setDialog]=useState<Dialog>(null)
  const [popover,setPopover]=useState<'notifications'|'profile'|'workspace'|null>(null)
  const [collapsed,setCollapsed]=useState(false)
  const [mobile,setMobile]=useState(false)
  const [toast,setToast]=useState('')
  const [storageError,setStorageError]=useState(false)
  const mobileDialog=useRef<HTMLDialogElement>(null)
  const sidebarToggle=useRef<HTMLButtonElement>(null)
  const person=(id:string)=>store.people.find(p=>p.id===id)
  const accessible=store.projects.filter(p=>p.members.includes(me))
  const project=accessible.find(p=>p.id===pid)||accessible[0]
  const owner=project?.owner===me
  const people=store.people.filter(p=>project?.members.includes(p.id))
  const issues=store.issues.filter(i=>i.project===project?.id).sort((a,b)=>b.updated.localeCompare(a.updated))
  const issue=issues.find(i=>i.id===detail)
  const notices=store.notices.filter(n=>n.person===me).sort((a,b)=>b.at.localeCompare(a.at))
  const unread=notices.filter(n=>!n.read).length
  const rows=issues.filter(i=>matches(i,filters)&&(view!=='mine'||i.assignee===me))
  useEffect(()=>{try{localStorage.setItem('tasklyn-workspace-v1',JSON.stringify(store));setStorageError(false)}catch{setStorageError(true)}},[store])
  useEffect(()=>{if(!toast)return;const id=window.setTimeout(()=>setToast(''),3200);return ()=>clearTimeout(id)},[toast])
  useEffect(()=>{const d=mobileDialog.current;if(mobile&&!d?.open)d?.showModal();else if(!mobile&&d?.open)d.close()},[mobile])
  useEffect(()=>{const key=(e:KeyboardEvent)=>{if(e.key==='Escape')setPopover(null)};window.addEventListener('keydown',key);return ()=>window.removeEventListener('keydown',key)},[])
  function go(v:View) { setView(v);setDetail('');setMobile(false);setPopover(null);if(v==='issues'||v==='mine')setFilters(blank);window.scrollTo(0,0) }
  function open(i:Issue) { setPid(i.project);setDetail(i.id);setPopover(null);window.scrollTo(0,0) }
  function selectProject(id:string) { setPid(id);setDetail('');setFilters(blank);setPopover(null) }
  function notice(id:string,text:string,i:Issue):Notice {return {id:uid(),person:id,text,issue:i.id,at:now(),read:false}}
  function change(next:Issue,more:Notice[]=[]) {setStore(s=>({...s,issues:s.issues.map(x=>x.id===next.id?next:x),notices:[...more,...s.notices]}))}
  function saveIssue(v:Values) {
    if(!project)return
    const at=now()
    if(dialog==='edit'&&issue){
      const display=(key:keyof Values,val:Values[keyof Values])=>key==='assignee'?person(String(val))?.name||'Unassigned':Array.isArray(val)?val.join(', ')||'None':String(val)||'None'
      const history=(Object.keys(v) as (keyof Values)[]).filter(k=>k!=='descriptionImages'&&JSON.stringify(v[k])!==JSON.stringify(issue[k])).map(k=>({person:me,field:k==='due'?'due date':k,from:display(k,issue[k]),to:display(k,v[k]),at}))
      if(history.length)change({...issue,...v,updated:at,history:[...issue.history,...history]},v.assignee&&v.assignee!==me&&v.assignee!==issue.assignee?[notice(v.assignee,`${person(me)?.name} assigned ${issue.title} to you.`,issue)]:[])
      setToast(history.length?'Issue updated.':'No changes to save.')
    }else{
      const sequence=1+Math.max(0,...issues.map(i=>Number(i.id.slice(project.id.length+1))||0))
      const i:Issue={...v,id:`${project.id}-${sequence}`,project:project.id,status:'Open',created:at,updated:at,author:me,comments:[],history:[]}
      const notifications=v.assignee&&v.assignee!==me?[notice(v.assignee,`${person(me)?.name} assigned ${i.title} to you.`,i)]:[]
      setStore(s=>({...s,issues:[i,...s.issues],notices:[...notifications,...s.notices]}));open(i);setToast('Issue created.')
    }
    setDialog(null)
  }
  function advance(confirm=false) {
    if(!issue)return
    const from=stages.indexOf(issue.status)
    if(from>=2&&!confirm){setDialog('confirm');return}
    const to=stages[(from+1)%stages.length],at=now()
    const recipients=[...new Set([issue.assignee,...(issue.followers||[])])].filter(id=>id&&id!==me&&project?.members.includes(id))
    change({...issue,status:to,updated:at,history:[...issue.history,{person:me,field:'status',from:issue.status,to,at}]},recipients.map(id=>notice(id,`${person(me)?.name} moved ${issue.title} to ${to}.`,issue)))
    setDialog(null);setToast(`Issue moved to ${to}.`)
  }
  function mentionedPeople(text:string) {
    return people.filter(p=>text.includes(`@[${p.name}]`)||new RegExp(`(^|\\s)@${p.name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}(?=$|[\\s.,!?])`,'i').test(text)).map(p=>p.id)
  }
  function comment(text:string) {
    if(!issue)return
    const at=now()
    const mentioned=mentionedPeople(text)
    const recipients=[...new Set([...mentioned,...(issue.followers||[])])].filter(id=>id!==me&&project?.members.includes(id))
    change({...issue,updated:at,comments:[...issue.comments,{id:uid(),person:me,text,at}]},recipients.map(id=>notice(id,`${person(me)?.name} ${mentioned.includes(id)?'mentioned you in':'commented on'} ${issue.title}.`,issue)))
    setToast('Comment posted.')
  }
  function editComment(id:string,text:string) {
    const original=issue?.comments.find(c=>c.id===id&&c.person===me)
    const edited=text.trim()
    if(!issue||!original||!edited||edited===original.text)return
    const at=now(),previous=new Set(mentionedPeople(original.text))
    const added=mentionedPeople(edited).filter(personId=>personId!==me&&!previous.has(personId))
    change({...issue,updated:at,comments:issue.comments.map(c=>c.id===id?{...c,text:edited,editedAt:at}:c)},added.map(personId=>notice(personId,`${person(me)?.name} mentioned you in ${issue.title}.`,issue)))
    setToast('Comment updated.')
  }
  function deleteComment(id:string) {
    if(!issue?.comments.some(c=>c.id===id&&c.person===me))return
    change({...issue,updated:now(),comments:issue.comments.filter(c=>c.id!==id)})
    setToast('Comment deleted.')
  }
  function applySaved(id:string) {const s=store.saved.find(x=>x.id===id);if(!s)return;setPid(s.project);go('issues');setFilters(s.filters)}
  const currentLabel=issue?.id||(view==='activity'?'Activity':nav.find(n=>n.id===view)?.label)
  const toggle=(p:typeof popover)=>setPopover(old=>old===p?null:p)
  const sidebarLogo=useRef<HTMLButtonElement>(null)
  function toggleSidebar() {
    setCollapsed(value=>!value)
    setPopover(null)
    requestAnimationFrame(()=>{(collapsed?sidebarLogo:sidebarToggle).current?.focus()})
  }
  const sidebar=(compact:boolean,inDrawer=false)=> <div className="flex h-full min-h-0 flex-col gap-4 overflow-x-hidden overflow-y-auto px-3.5 py-4">
    <div className={`flex min-h-11 items-center ${compact?'justify-center':'justify-between gap-1'}`}>
      {!compact&&<div className="flex min-w-0 items-center gap-1"><button type="button" ref={inDrawer?undefined:sidebarLogo} className={`${iconButton} hover:bg-sage`} aria-label={inDrawer?'Close navigation drawer':'Collapse sidebar using Tasklyn icon'} aria-controls={inDrawer?'mobile-sidebar':'desktop-sidebar'} aria-expanded={true} title={inDrawer?'Close navigation':'Collapse sidebar'} onClick={()=>{if(inDrawer){setMobile(false);setPopover(null)}else{toggleSidebar()}}}><span className="grid size-9 place-items-center rounded-[12px] bg-brand text-white shadow-[0_3px_6px_#244d3b30]"><svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="none"><path d="M5 6h14M12 6v12m-4-8 4 3 4-3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/><circle cx="18.5" cy="17.5" r="2" fill="#a7d4b9"/></svg></span></button><button type="button" className="min-h-11 rounded-xl text-[22px] font-extrabold tracking-[-.07em] text-brand" onClick={()=>go('overview')}>Tasklyn<span className="text-brand-hover">.</span></button></div>}
      {compact&&!inDrawer&&<button type="button" ref={sidebarToggle} className={iconButton} aria-label="Expand sidebar" title="Expand sidebar" aria-controls="desktop-sidebar" aria-expanded={false} onClick={toggleSidebar}><Icon name="panel" size={18} className="rotate-180"/></button>}
      {inDrawer&&<button type="button" className={iconButton} aria-label="Close navigation" onClick={()=>{setMobile(false);setPopover(null)}}><Icon name="x"/></button>}
    </div>
    {!compact&&<div className="relative"><button className="flex min-h-14 w-full items-center gap-2.5 rounded-[15px] border border-line bg-white/70 p-2 text-left hover:bg-white" aria-expanded={popover==='workspace'} onClick={()=>toggle('workspace')}><span className="grid size-8 shrink-0 place-items-center rounded-[10px] bg-sage font-extrabold text-brand">P</span><span className="min-w-0 flex-1"><strong className="block truncate font-extrabold">Paperpillar Studio</strong><span className="block text-sm text-muted">Workspace</span></span><Icon name="down" className="text-muted" size={15}/></button>{popover==='workspace'&&<div className="mt-1 grid gap-1 rounded-xl border border-line bg-white p-1.5 shadow-sm">{accessible.map(p=><button key={p.id} className={`${ghost} justify-start ${p.id===project?.id?'bg-mint':''}`} onClick={()=>{selectProject(p.id);go('overview')}}><Icon name="folder" size={16}/>{p.name}</button>)}</div>}</div>}
    <nav aria-label="Main navigation" className="grid gap-1">{!compact&&<p className="px-2 pt-1 pb-1 text-xs font-extrabold tracking-[.12em] text-muted uppercase">Workspace</p>}{nav.map(n=><button key={n.id} aria-label={n.label} title={compact?n.label:undefined} aria-current={n.id===view?'page':undefined} className={`flex min-h-11 items-center gap-3 rounded-xl px-3 font-extrabold ${compact?'justify-center px-0':''} ${n.id===view?'bg-brand text-white shadow-[0_3px_8px_#244d3b24]':'text-muted hover:bg-sage hover:text-brand'}`} onClick={()=>go(n.id)}><Icon name={n.icon} size={18}/>{!compact&&n.label}</button>)}</nav>
    <div className="mt-auto grid gap-2">{!compact&&<div className="mx-1 flex items-center gap-2 py-2 text-xs font-extrabold tracking-wide text-muted"><span className="size-2 rounded-full bg-brand-hover"/> Local workspace</div>}<button title="Profile settings" className={`flex min-h-12 items-center gap-2 rounded-[14px] border border-white bg-white/65 p-1.5 text-left hover:bg-white ${compact?'justify-center':''}`} onClick={()=>go('settings')}><Avatar person={person(me)} size={34}/>{!compact&&<><span className="min-w-0 flex-1"><strong className="block truncate font-extrabold">{person(me)?.name}</strong><span className="text-muted">{owner?'Project owner':'Member'}</span></span><Icon name="chevron" className="text-muted" size={15}/></>}</button></div>
  </div>

  return <div className={`min-h-dvh bg-[radial-gradient(ellipse_at_4%_25%,#e0e9d9_0%,transparent_45%),radial-gradient(ellipse_at_85%_56%,#d8ece2_0%,transparent_50%),radial-gradient(ellipse_at_20%_92%,#dae8d8_0%,transparent_45%)] bg-fixed md:grid motion-safe:md:transition-[grid-template-columns] motion-safe:md:duration-200 ${collapsed?'md:grid-cols-[76px_minmax(0,1fr)]':'md:grid-cols-[220px_minmax(0,1fr)] xl:grid-cols-[234px_minmax(0,1fr)]'}`}>
    <aside id="desktop-sidebar" className="sticky top-0 hidden h-dvh border-r border-white/85 bg-white/35 shadow-[inset_-1px_0_0_#ffffff40] backdrop-blur-xl md:block">{sidebar(collapsed)}</aside>
    <dialog id="mobile-sidebar" ref={mobileDialog} aria-label="Navigation drawer" onCancel={e=>{e.preventDefault();setMobile(false)}} onClick={e=>{if(e.target===e.currentTarget)setMobile(false)}} className="m-0 h-dvh max-h-none w-[min(84vw,300px)] max-w-none rounded-r-[24px] bg-mist text-ink shadow-xl backdrop:bg-ink/40 md:hidden">{mobile&&sidebar(false,true)}</dialog>
    <div className="min-w-0">
      <header className="sticky top-0 z-20 border-b border-white/85 bg-surface/70 shadow-[0_3px_14px_#244d3b09] backdrop-blur-xl">
        <div className="mx-auto flex min-h-[68px] max-w-[1550px] items-center gap-1.5 px-3 sm:gap-2.5 sm:px-6 xl:px-8">
          <button type="button" className={`${iconButton} md:hidden`} aria-label="Open navigation" aria-controls="mobile-sidebar" aria-expanded={mobile} onClick={()=>setMobile(true)}><Icon name="menu"/></button>
          <div aria-label="Breadcrumb" className="mr-auto flex min-w-0 items-center gap-1.5 font-extrabold text-muted"><button className="hidden min-h-11 shrink-0 items-center rounded-lg hover:text-brand lg:inline-flex" onClick={()=>go('projects')}>Projects</button><Icon name="chevron" size={13} className="hidden lg:block"/><button className="min-h-11 min-w-0 truncate rounded-lg text-ink hover:text-brand" onClick={()=>go('overview')}>{project?.name||'Tasklyn'}</button><Icon name="chevron" size={13} className="hidden xl:block"/><span className="hidden truncate xl:block">{currentLabel}</span></div>
          <div className="relative"><button className={`${iconButton} relative`} aria-label={`Notifications${unread?`, ${unread} unread`:''}`} aria-expanded={popover==='notifications'} onClick={()=>toggle('notifications')}><Icon name="bell" size={19}/>{unread>0&&<span className="absolute top-2.5 right-2.5 size-2 rounded-full border border-white bg-brand-hover"/>}</button>{popover==='notifications'&&<div className="fixed top-16 right-2 z-30 w-[min(92vw,360px)] rounded-2xl border border-line bg-white p-2 shadow-xl sm:absolute sm:top-12 sm:right-0"><div className="flex items-center justify-between gap-2 px-2"><h2 className={heading}>Notifications</h2><button className={ghost} disabled={!unread} onClick={()=>setStore(s=>({...s,notices:s.notices.map(n=>n.person===me?{...n,read:true}:n)}))}>Mark all read</button></div><div className="max-h-80 divide-y divide-line overflow-y-auto">{notices.length?notices.map(n=><button key={n.id} className={`flex min-h-14 w-full items-start gap-2 rounded-lg p-2.5 text-left hover:bg-mint ${!n.read?'bg-mist':''}`} onClick={()=>{setStore(s=>({...s,notices:s.notices.map(x=>x.id===n.id?{...x,read:true}:x)}));const target=store.issues.find(x=>x.id===n.issue&&accessible.some(p=>p.id===x.project));if(target)open(target);else setToast('This issue is no longer accessible.')}}><span className={`mt-1.5 size-2 shrink-0 rounded-full ${!n.read?'bg-brand-hover':'bg-transparent'}`}/><span className="grid gap-0.5"><strong>{n.text}</strong><time className="text-muted" dateTime={n.at} title={exact(n.at)}>{ago(n.at)}</time></span></button>):<p className="p-3 text-muted">You’re all caught up. Mentions and issue updates will appear here.</p>}</div></div>}</div>
          <button className={`${iconButton} hidden lg:inline-flex`} aria-label="Help" onClick={()=>{setPopover(null);setDialog('help')}}><Icon name="help" size={19}/></button>
          <div className="relative"><button className={iconButton} aria-label="Profile menu" aria-expanded={popover==='profile'} onClick={()=>toggle('profile')}><Avatar person={person(me)} size={31}/></button>{popover==='profile'&&<div className="absolute right-0 top-12 z-30 grid w-56 rounded-2xl border border-line bg-white p-2 shadow-xl"><div className="px-2 py-1 font-extrabold text-muted">Preview as a teammate</div>{store.people.map(p=><button key={p.id} aria-pressed={p.id===me} className={`${ghost} justify-start ${p.id===me?'bg-mint':''}`} onClick={()=>{setMe(p.id);go('overview')}}><Avatar person={p} size={24}/>{p.name}{p.id===me&&<Icon name="check" size={14}/>}</button>)}</div>}</div>
          {project&&<button className={`${primary} px-2.5 sm:px-3.5`} aria-label="Create Issue" onClick={()=>{setPopover(null);setDialog('issue')}}><Icon name="plus" size={18}/><span className="hidden sm:inline">Create Issue</span><span className="sm:hidden">Issue</span></button>}
        </div>
      </header>
      <main className="mx-auto max-w-[1550px] px-3.5 pt-5 pb-8 sm:px-6 xl:px-8 xl:pt-6">
        {storageError&&<p role="alert" className="mb-4 rounded-xl bg-[#fae5e2] p-3 font-bold text-[#803b39]">Browser storage is unavailable. Changes will be lost when you reload.</p>}
        {issue?<IssueDetail key={issue.id} issue={issue} people={people} person={person} me={me} onBack={()=>{setDetail('');window.scrollTo(0,0)}} onEdit={()=>setDialog('edit')} onAdvance={()=>advance()} onComment={comment} onEditComment={editComment} onDeleteComment={deleteComment} onFollow={()=>{const list=issue.followers||[];change({...issue,followers:list.includes(me)?list.filter(id=>id!==me):[...list,me]})}}/>:
        view==='projects'?<div className="grid gap-5"><PageTitle title="Projects" description="Manage your workspace projects and their members."><button className={primary} onClick={()=>setDialog('project')}><Icon name="plus" size={17}/>Create Project</button></PageTitle><div className="grid gap-4 lg:grid-cols-2">{accessible.map(p=><article key={p.id} className={`${panel} grid gap-3 p-5`}><div className="flex items-center gap-3"><span className="grid size-11 place-items-center rounded-xl bg-sage font-extrabold text-brand">{p.id}</span><div><h2 className={heading}>{p.name}</h2><p className="text-muted">{p.description}</p></div></div><div className="flex flex-wrap items-center gap-3 text-muted"><AvatarStack ids={p.members} person={person}/><span>{store.issues.filter(i=>i.project===p.id).length} issues</span></div><p className="text-muted"><strong className="text-ink">{person(p.owner)?.name}</strong> · Created {date(p.created)}</p><button className={`${secondary} justify-self-start`} onClick={()=>{selectProject(p.id);go('overview')}}>Open project <Icon name="arrow" size={16}/></button></article>)}</div></div>:
        view==='saved'?<div className="grid gap-5"><PageTitle title="Saved Filters" description="Jump back to the issue views you use most.">{project&&<button className={primary} onClick={()=>setDialog('save')}><Icon name="bookmark" size={16}/>Save Current Filter</button>}</PageTitle><div className="grid gap-4 lg:grid-cols-2">{store.saved.filter(s=>accessible.some(p=>p.id===s.project)).map(s=><article key={s.id} className={`${panel} grid gap-3 p-5`}><div className="flex items-center justify-between gap-3"><h2 className={heading}>{s.name}</h2><span className="rounded-full bg-mint px-2.5 py-1 text-xs font-extrabold text-brand">{store.issues.filter(i=>i.project===s.project&&matches(i,s.filters)).length} matches</span></div><div className="flex flex-wrap gap-2">{Object.entries(s.filters).filter(([,v])=>v).map(([k,v])=><span key={k} className="rounded-md bg-mist px-2 py-1 font-bold text-muted">{k}: {k==='assignee'?person(v)?.name||'Unassigned':v}</span>)}{!Object.values(s.filters).some(Boolean)&&<span className="text-muted">All project issues</span>}</div><div className="flex flex-wrap gap-2"><button className={secondary} onClick={()=>applySaved(s.id)}>Apply filter<Icon name="arrow" size={16}/></button><button className={ghost} onClick={()=>{setStore(x=>({...x,saved:x.saved.filter(f=>f.id!==s.id)}));setToast('Saved filter removed.')}}>Remove</button></div></article>)}</div></div>:
        view==='team'?<div className="grid gap-5"><PageTitle title="Team Members" description="See who works on your projects.">{owner&&<button className={primary} onClick={()=>setDialog('members')}><Icon name="plus" size={17}/>Add Member</button>}</PageTitle><div className={`${panel} overflow-x-auto`} tabIndex={0} role="region" aria-label="Team members"><table className="w-full min-w-[690px] text-left"><thead className="bg-[#e9edf5] text-muted"><tr>{['Name','Email','Role','Projects','Join date'].map(x=><th key={x} className="px-4 py-3">{x}</th>)}</tr></thead><tbody className="divide-y divide-line">{store.people.filter(p=>accessible.some(x=>x.members.includes(p.id))).map(p=><tr key={p.id}><td className="px-4 py-3 font-extrabold"><span className="flex items-center gap-2"><Avatar person={p}/>{p.name}</span></td><td className="px-4 py-3">{p.email}</td><td className="px-4 py-3">{project?.owner===p.id?'Owner':'Member'}</td><td className="px-4 py-3">{accessible.filter(x=>x.members.includes(p.id)).map(x=>x.name).join(', ')}</td><td className="px-4 py-3 whitespace-nowrap">{date(p.joined)}</td></tr>)}</tbody></table></div>{owner&&<button className={`${secondary} justify-self-start`} onClick={()=>setDialog('members')}>Manage project members</button>}</div>:
        view==='settings'?<div className="grid gap-5"><PageTitle title="Settings" description="Manage your project and preview preferences."/><section className={`${panel} grid max-w-2xl gap-4 p-5`}><div className="flex items-center gap-3"><Avatar person={person(me)} size={44}/><div><h2 className={heading}>{person(me)?.name}</h2><p className="text-muted">{person(me)?.email}</p></div></div><p className="text-muted">This is a local prototype. Changes are stored in this browser only. Preview profiles are not authenticated accounts.</p><Field label="Preview profile"><Select value={me} options={store.people.map(p=>[p.id,p.name])} onChange={id=>{setMe(id);setDetail('');setFilters(blank)}}/></Field>{owner&&<button className={`${secondary} justify-self-start`} onClick={()=>setDialog('settings')}><Icon name="settings" size={17}/>Edit project settings</button>}</section></div>:
        !project?<div className="grid gap-4"><PageTitle title="No projects yet" description="Create a project or switch to another preview profile."/><button className={`${primary} justify-self-start`} onClick={()=>setDialog('project')}>Create Project</button></div>:
        view==='overview'?<Dashboard project={project} issues={issues} me={me} person={person} manage={setDialog} open={open} go={go} canManage={owner}/>:
        view==='activity'?<div className="grid gap-5"><PageTitle title="Recent activity" description={`Issue changes and comments in ${project.name}.`}/><section className={`${panel} divide-y divide-line p-4`}>{issues.flatMap(i=>[...i.history.map(h=>({i,at:h.at,person:h.person,text:`changed ${h.field} from ${h.from} to ${h.to}`})),...i.comments.map(c=>({i,at:c.at,person:c.person,text:'commented'}))]).sort((a,b)=>b.at.localeCompare(a.at)).map((a,k)=><button key={k} className="flex min-h-14 w-full items-center gap-3 rounded-lg p-2 text-left hover:bg-mist" onClick={()=>open(a.i)}><Avatar person={person(a.person)}/><span className="flex-1"><strong>{person(a.person)?.name}</strong> {a.text} on <strong>{a.i.title}</strong></span><time className="text-muted" dateTime={a.at}>{exact(a.at)}</time></button>)}{!issues.some(i=>i.comments.length||i.history.length)&&<p className="p-3 text-muted">There is no project activity yet.</p>}</section></div>:
        <IssueList key={`${view}-${project.id}`} mine={view==='mine'} rows={rows} project={project} projects={accessible} people={people} filters={filters} setFilter={(k,v)=>setFilters(f=>({...f,[k]:v}))} reset={()=>setFilters(blank)} save={()=>setDialog('save')} selectProject={selectProject} open={open} create={()=>setDialog('issue')}/>}
      </main>
    </div>
    {(dialog==='issue'||dialog==='edit')&&project&&<IssueForm issue={dialog==='edit'?issue:undefined} people={people} onClose={()=>setDialog(null)} onSave={saveIssue}/>}
    {dialog==='confirm'&&issue&&<Modal title={`${nextAction[stages.indexOf(issue.status)]}?`} onClose={()=>setDialog(null)}><p className="mb-5 text-muted">{issue.status==='Closed'?`Reopen ${issue.id} and move it back to Open?`:`Close ${issue.id} and mark it as completed?`}</p><div className="flex justify-end gap-2"><button className={secondary} onClick={()=>setDialog(null)}>Cancel</button><button className={primary} onClick={()=>advance(true)}>{nextAction[stages.indexOf(issue.status)]}</button></div></Modal>}
    {dialog==='save'&&project&&<NameFilter onClose={()=>setDialog(null)} onSave={name=>{setStore(s=>({...s,saved:[...s.saved,{id:uid(),project:project.id,name,filters:{...filters,assignee:view==='mine'?me:filters.assignee}}]}));setDialog(null);setToast('Filter saved.')}}/>}
    {(dialog==='project'||(dialog==='settings'&&owner))&&<ProjectForm project={dialog==='settings'?project:undefined} people={store.people} ids={store.projects.map(p=>p.id)} me={me} onClose={()=>setDialog(null)} onSave={p=>{setStore(s=>({...s,projects:dialog==='settings'?s.projects.map(x=>x.id===p.id?p:x):[...s.projects,p]}));selectProject(p.id);go('overview');setToast(dialog==='settings'?'Project updated.':'Project created.');setDialog(null)}}/>}
    {dialog==='members'&&project&&owner&&<Members project={project} people={store.people} onClose={()=>setDialog(null)} update={(id,add)=>{setStore(s=>({...s,projects:s.projects.map(p=>p.id===project.id?{...p,members:add?[...new Set([...p.members,id])]:p.members.filter(x=>x!==id)}:p),issues:add?s.issues:s.issues.map(i=>i.project===project.id&&i.assignee===id?{...i,assignee:'',updated:now(),history:[...i.history,{person:me,field:'assignee',from:person(id)?.name||id,to:'Unassigned',at:now()}]}:i)}));setToast(add?'Member added.':'Member removed.')}} invite={(name,email)=>{const id=uid();setStore(s=>({...s,people:[...s.people,{id,name,email,joined:now()}],projects:s.projects.map(p=>p.id===project.id?{...p,members:[...p.members,id]}:p)}));setToast('Member added locally. No email was sent.')}}/>}
    {dialog==='help'&&<Modal title="Tasklyn help" onClose={()=>setDialog(null)}><div className="grid gap-3 text-muted"><p>Use the sidebar to move between project views. To search by title or description, open <strong>All Issues</strong>.</p><p>Issues move from Open → In Progress → In Review → Closed. A closed issue can be reopened.</p><p>Preview as a teammate from the profile menu to see their assignment and mention notifications. This workspace is stored in your browser.</p></div></Modal>}
    {toast&&<div role="status" className="fixed right-3 bottom-4 z-40 flex max-w-[calc(100%-24px)] items-center gap-2 rounded-xl bg-brand px-4 py-3 font-bold text-white shadow-lg"><Icon name="check" size={17}/>{toast}</div>}
  </div>
}

function NameFilter({onClose,onSave}:{onClose:()=>void;onSave:(name:string)=>void}) {
  const [name,setName]=useState('')
  return <Modal title="Save current filter" onClose={onClose}><form className="grid gap-4" onSubmit={e=>{e.preventDefault();if(name.trim())onSave(name.trim())}}><Field label="Filter name"><input autoFocus required className={input} value={name} onChange={e=>setName(e.target.value)} placeholder="e.g. Bugs awaiting review" maxLength={80}/></Field><div className="flex justify-end gap-2"><button type="button" className={secondary} onClick={onClose}>Cancel</button><button className={primary} disabled={!name.trim()}>Save Filter</button></div></form></Modal>
}
function ProjectForm({project,people,ids,me,onClose,onSave}:{project?:Project;people:Person[];ids:string[];me:string;onClose:()=>void;onSave:(p:Project)=>void}) {
  const [name,setName]=useState(project?.name||''),[description,setDescription]=useState(project?.description||''),[id,setId]=useState(project?.id||''),[members,setMembers]=useState<string[]>([me]),[error,setError]=useState('')
  return <Modal title={project?'Project settings':'Create project'} onClose={onClose}><form className="grid gap-4" onSubmit={e=>{e.preventDefault();if(!name.trim()){setError('Enter a project name.');return}if(!project&&(!/^[A-Z][A-Z0-9]{1,5}$/.test(id)||ids.includes(id))){setError('Choose a unique identifier with 2–6 letters or numbers, starting with a letter.');return}onSave(project?{...project,name:name.trim(),description:description.trim()}:{id,name:name.trim(),description:description.trim(),owner:me,members,created:now()})}}>
    <Field label="Project name"><input className={input} autoFocus required maxLength={70} value={name} onChange={e=>setName(e.target.value)}/></Field><Field label="Description"><textarea className={input} rows={2} maxLength={220} value={description} onChange={e=>setDescription(e.target.value)}/></Field><Field label="Project identifier"><input className={input} required disabled={!!project} maxLength={6} placeholder="PP" value={id} onChange={e=>setId(e.target.value.toUpperCase())}/></Field>{!project&&<fieldset><legend className="mb-2 font-extrabold">Initial team members</legend><div className="flex flex-wrap gap-2">{people.filter(p=>p.id!==me).map(p=><button key={p.id} type="button" aria-pressed={members.includes(p.id)} className={`${secondary} ${members.includes(p.id)?'!bg-mint':''}`} onClick={()=>setMembers(m=>m.includes(p.id)?m.filter(x=>x!==p.id):[...m,p.id])}><Avatar person={p} size={22}/>{p.name}{members.includes(p.id)&&<Icon name="check" size={15}/>}</button>)}</div></fieldset>}{error&&<p role="alert" className="font-bold text-[#9c353b]">{error}</p>}<div className="flex justify-end gap-2"><button type="button" className={secondary} onClick={onClose}>Cancel</button><button className={primary}>{project?'Save Changes':'Create Project'}</button></div></form></Modal>
}
function Members({project,people,onClose,update,invite}:{project:Project;people:Person[];onClose:()=>void;update:(id:string,add:boolean)=>void;invite:(name:string,email:string)=>void}) {
  const [selected,setSelected]=useState(''),[name,setName]=useState(''),[email,setEmail]=useState(''),[error,setError]=useState('')
  const available=people.filter(p=>!project.members.includes(p.id))
  return <Modal title="Project members" onClose={onClose}><div className="grid gap-4"><ul className="divide-y divide-line">{people.filter(p=>project.members.includes(p.id)).map(p=><li key={p.id} className="flex min-h-12 items-center gap-2"><Avatar person={p} size={27}/><strong className="flex-1">{p.name}</strong>{p.id===project.owner?<span className="text-muted">Owner</span>:<button className={ghost} aria-label={`Remove ${p.name}`} onClick={()=>update(p.id,false)}>Remove</button>}</li>)}</ul>{available.length>0&&<div className="flex flex-wrap gap-2"><div className="min-w-44 flex-1"><Select label="Existing teammate" value={selected} onChange={setSelected} options={[[ '','Select a teammate'],...available.map(p=>[p.id,p.name] as [string,string])]}/></div><button className={secondary} disabled={!selected} onClick={()=>{update(selected,true);setSelected('')}}>Add Member</button></div>}<form className="grid gap-3 border-t border-line pt-3" onSubmit={e=>{e.preventDefault();if(people.some(p=>p.email.toLowerCase()===email.toLowerCase())){setError('This email already belongs to a teammate.');return}if(!name.trim())return;invite(name.trim(),email.trim());setName('');setEmail('');setError('')}}><h3 className={heading}>Invite a new teammate</h3><p className="text-muted">In this prototype, adding someone creates a local preview profile. No invitation email is sent.</p><Field label="Name"><input required value={name} className={input} onChange={e=>setName(e.target.value)}/></Field><Field label="Email"><input type="email" required value={email} className={input} onChange={e=>setEmail(e.target.value)}/></Field>{error&&<p role="alert" className="font-bold text-[#9c353b]">{error}</p>}<button className={`${primary} justify-self-start`} disabled={!name.trim()||!email.trim()}>Add Teammate</button></form></div></Modal>
}
