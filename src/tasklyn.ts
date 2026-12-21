export const stages = ['Open', 'In Progress', 'In Review', 'Closed'] as const
export const priorities = ['Low', 'Medium', 'High', 'Urgent'] as const
export const types = ['Bug', 'Task'] as const
export const labels = ['Frontend', 'Backend', 'Design', 'Payments', 'Accessibility', 'QA']
export type Stage = typeof stages[number]
export type Priority = typeof priorities[number]
export type Kind = typeof types[number]
export type Change = { person: string; field: string; from: string; to: string; at: string }
export type Comment = { id: string; person: string; text: string; at: string; editedAt?: string }
export type DescriptionImages = Record<string, string>
export type Issue = { id: string; project: string; title: string; description: string; descriptionImages?: DescriptionImages; type: Kind; priority: Priority; status: Stage; assignee: string; labels: string[]; due: string; created: string; updated: string; author: string; comments: Comment[]; history: Change[]; followers?: string[] }
export const imageTypes = ['image/png', 'image/jpeg', 'image/gif', 'image/webp']
export const imageSizeLimit = 512 * 1024
export function usedDescriptionImages(text: string, images?: DescriptionImages): DescriptionImages {
  return Object.fromEntries(Object.entries(images || {}).filter(([id]) => text.includes(`(attachment:${id})`)))
}
export function exportDescription(text: string, images?: DescriptionImages): string {
  return text.replace(/(!\[[^\]\n]*\]\()attachment:([a-z0-9-]+)(\))/gi, (match, start, id, end) => {
    const src = images?.[id]
    return src ? `${start}${src}${end}` : match
  })
}
export type Person = { id: string; name: string; email: string; joined: string }
export type Project = { id: string; name: string; description: string; owner: string; members: string[]; created: string }
export type Filters = { query: string; status: string; priority: string; assignee: string; label: string; type: string }
export type Saved = { id: string; project: string; name: string; filters: Filters }
export type Notice = { id: string; person: string; text: string; issue: string; at: string; read: boolean }
export type Store = { projects: Project[]; issues: Issue[]; people: Person[]; saved: Saved[]; notices: Notice[] }
export const blank: Filters = {query:'',status:'',priority:'',assignee:'',label:'',type:''}
export const stageColors = ['#aab98a','#8bbdef','#efa28f','#65ac92']
export const nextAction = ['Start Progress','Move to Review','Close Issue','Reopen Issue']
export const now = () => new Date().toISOString()
export const uid = () => globalThis.crypto.randomUUID()
export const relativeDay = (days: number) => { const d = new Date(); d.setDate(d.getDate()+days); return d.toISOString() }
export const date = (v: string) => v ? new Intl.DateTimeFormat('en',{month:'short',day:'numeric',year:'numeric'}).format(new Date(v.length===10 ? `${v}T12:00:00` : v)) : 'No due date'
export const exact = (v: string) => new Date(v).toLocaleString()
export function ago(v: string) {
  const m = Math.max(0, Math.floor((Date.now()-new Date(v).getTime())/60000))
  return m < 1 ? 'Just now' : m < 60 ? `${m}m ago` : m < 1440 ? `${Math.floor(m/60)}h ago` : m < 10080 ? `${Math.floor(m/1440)}d ago` : date(v)
}
export function matches(i: Issue, f: Filters) {
  return (!f.query.trim() || `${i.id} ${i.title} ${i.description}`.toLowerCase().includes(f.query.trim().toLowerCase())) &&
    (!f.status || i.status === f.status) && (!f.priority || i.priority === f.priority) &&
    (!f.assignee || i.assignee === (f.assignee === 'unassigned' ? '' : f.assignee)) && (!f.label || i.labels.includes(f.label)) && (!f.type || i.type === f.type)
}
const defaultOwnerName = 'Aditi Sharma'
export function seed(): Store {
  const before = (hours: number) => new Date(Date.now()-hours*3600000).toISOString()
  const people = [defaultOwnerName,'Asha Patel','Rhea Kim','Daniel Brooks','Maya Chen'].map((name,k)=>({id:['alex','asha','rhea','daniel','maya'][k], name,email:k===0?'alex.morgan@paperpillar.io':`${name.toLowerCase().replace(' ','.')}@paperpillar.io`,joined:relativeDay(-92+k*3)}))
  const projects = [
    {id:'PP',name:'Paperpillar',description:'Fintech Web Application',owner:'alex',members:people.map(p=>p.id),created:relativeDay(-90)},
    {id:'DS',name:'Design System',description:'Shared components and design foundations',owner:'maya',members:['alex','maya','rhea'],created:relativeDay(-35)},
  ]
  const titles = ['Login Authentication','Payment Gateway Bug','Dashboard Responsiveness','Update account settings','Add transfer confirmation','Improve statement downloads','Fix balance rounding','Create account empty states','Review transaction filters','Update navigation icons','Fix recurring payments','Build activity export','Test password recovery','Add receipt previews','Clean up form validation','Improve loading states','Fix currency formatting','Update accessibility copy','Build support shortcuts','Review payment retries','Refine security settings','Fix notification spacing','Improve table keyboard navigation','Add onboarding checklist']
  const issues: Issue[] = titles.map((title,k)=>{
    const status = k===0 || (k>=12 && k<16) ? 'In Progress' : k===2 || k===16 || k===17 ? 'In Review' : k>=18 ? 'Closed' : 'Open'
    const history: Change[] = k===0 ? [{person:'asha',field:'status',from:'Open',to:'In Progress',at:before(2)}] : k===1 ? [{person:'rhea',field:'priority',from:'Medium',to:'High',at:before(4)}] : []
    const comments: Comment[] = k===2 ? [{id:'seed-comment',person:'daniel',text:'The layout is looking good. Let’s double-check the tablet breakpoint before merging.',at:before(6)}] : []
    return {id:`PP-${24-k}`,project:'PP',title,description:k===0 ? '## Context\nCustomers need a reliable way to sign in to their Paperpillar account.\n\n- Validate the sign-in form\n- Make error messages clear and actionable\n- Verify the experience on mobile' : `## Overview\n${title} for the Paperpillar web application.\n\n- Review the current experience\n- Verify the change before handoff`,type:k===1 || k%5===4?'Bug':'Task',priority:k<2?'High':k%7===0?'Urgent':k%3===0?'Low':'Medium',status,assignee:k<3?'alex':people[(k%4)+1].id,labels:[labels[k%labels.length]],due:relativeDay(k+3).slice(0,10),created:relativeDay(-16+k%14),updated:before(k===0?2:k===1?4:k===2?6:k+8),author:'asha',history,comments}
  })
  issues.push({...issues[3],id:'DS-1',project:'DS',title:'Document button variants',assignee:'maya',labels:['Design']})
  return {projects,issues,people,saved:[['My Open Bugs',{status:'Open',type:'Bug',assignee:'alex'}],['High Priority Issues',{priority:'High'}],['Issues Assigned to Me',{assignee:'alex'}],['Issues Awaiting Review',{status:'In Review'}]].map(([name,f],k)=>({id:`preset-${k}`,project:'PP',name:name as string,filters:{...blank,...(f as Partial<Filters>)}})),notices:[
    {id:'n1',person:'alex',text:'Asha moved Login Authentication to In Progress.',issue:'PP-24',at:before(2),read:false},
    {id:'n2',person:'alex',text:'Rhea assigned Payment Gateway Bug to you.',issue:'PP-23',at:before(4),read:false},
    {id:'n3',person:'alex',text:'Daniel commented on Dashboard Responsiveness.',issue:'PP-22',at:before(6),read:true},
  ]}
}
export function load(): Store {
  try {
    const raw = localStorage.getItem('tasklyn-workspace-v1')
    if(raw) {
      const store = JSON.parse(raw) as Store
      return {...store, people:store.people.map(p=>p.id==='alex'&&p.name==='Alex Morgan'?{...p,name:defaultOwnerName}:p)}
    }
  } catch {}
  return seed()
}
