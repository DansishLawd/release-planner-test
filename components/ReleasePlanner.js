'use client';
import React, { useEffect, useMemo, useState } from "react";
import { LayoutGrid, Calendar as CalendarIcon, Rows3, Download, ChevronLeft, ChevronRight, CheckCircle2, Circle } from "lucide-react";

/** ---------- Utils ---------- **/
function toISODate(d){ return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())).toISOString().slice(0,10); }
function addDays(date, days){ const d=new Date(date); d.setDate(d.getDate()+days); return d; }
function startOfWeek(date){ const d=new Date(date); const day=(d.getDay()+6)%7; d.setDate(d.getDate()-day); d.setHours(0,0,0,0); return d; }
function formatDate(d){ return d.toLocaleDateString(undefined,{year:'numeric',month:'short',day:'numeric'}); }
function toYMD(d){ return d.toISOString().slice(0,10); }
function weeksBetween(a,b){ const ms=startOfWeek(b)-startOfWeek(a); return Math.round(ms/(7*24*60*60*1000)); }

const DEFAULT_PLATFORM_OPTIONS=[
  { key:'spotify', label:'Spotify', icon:'🎧' },
  { key:'apple', label:'Apple Music', icon:'🍎' },
  { key:'youtube', label:'YouTube', icon:'▶️' },
  { key:'tiktok', label:'TikTok', icon:'🎵' },
  { key:'ig', label:'Instagram', icon:'📸' },
];

const AREAS = ['Legal','Admin','Assets','Distribution','Pitching','Content','Ads','Community','Release Day','Post-Release','YouTube','TikTok'];

const AREA_COLOR = {
  Legal:'#a78bfa', Admin:'#7dd3fc', Assets:'#fbbf24', Distribution:'#60a5fa', Pitching:'#f472b6', Content:'#fb7185', Ads:'#14b8a6', Community:'#34d399', 'Release Day':'#d1d5db', 'Post-Release':'#9ca3af', YouTube:'#f87171', TikTok:'#e879f9'
};

/** Build tasks **/
function buildTasks({ releaseDate, platforms, budget, contentPerWeek }){
  const D = new Date(releaseDate);
  const has = (p)=> platforms.includes(p);
  const tasks=[
    { title:'Deal memo signed (single)', due:addDays(D,-28), area:'Legal', details:'Confirm splits, ownership, recoupment, deliverables.'},
    { title:'Split sheet finalized (writers/producers)', due:addDays(D,-25), area:'Legal', details:'Collect IPIs; confirm shares total 100%.'},
    { title:'ISRC assigned & UPC ordered', due:addDays(D,-24), area:'Admin', details:'From distributor or your own prefix.'},
    { title:'Final master ready (WAV 24-bit, TP ≤ -1dB)', due:addDays(D,-22), area:'Assets', details:'Check clipping; trims; QC pass.'},
    { title:'Cover art (3000x3000, no logos/URLs)', due:addDays(D,-22), area:'Assets', details:'RGB <10MB; store-safe.'},
    { title:'Canvas/visualizer + teaser clips', due:addDays(D,-20), area:'Assets', details:'Vertical 9:16 variants.'},
    { title:'Submit to distributor', due:addDays(D,-21), area:'Distribution', details:'Title, artists, ISRC/UPC, lyrics, explicit.'},
    { title:'Enable pre-save / pre-add', due:addDays(D,-21), area:'Distribution', details: has('spotify')?'Enable Spotify pre-save.':'Optional.'},
    { title:'Pitch to Spotify editorial (S4A)', due:addDays(D,-14), area:'Pitching', details:'Story/context; genre; moods.'},
    { title:'Indie playlists + blog outreach', due:addDays(D,-12), area:'Pitching', details:'5–10 priority curators; personalize.'},
    { title:`Content cadence starts (${contentPerWeek}/wk)`, due:addDays(D,-21), area:'Content', details:'Rotate hooks; mix formats.'},
    { title:'UGC seed: 5 creators', due:addDays(D,-18), area:'Content', details:'Deliver clean snippet & captions.'},
    ...(budget>0?[
      { title:'Ads: pixel/UTM + audiences', due:addDays(D,-10), area:'Ads', details:'Prospecting + retargeting.'},
      { title:'Ads on: teaser optimization', due:addDays(D,-7), area:'Ads', details:`Test 3 hooks x 2 edits. Daily cap ≈ ${(budget*0.2).toFixed(0)}/day`},
    ]:[]),
    { title:'DM street team + close friends', due:addDays(D,-6), area:'Community', details:'Personal asks perform best.'},
    { title:'Finalize release-week captions grid', due:addDays(D,-3), area:'Content', details:'Stack 5–7 posts across platforms.'},
    { title:'Release day checklist', due:addDays(D,0), area:'Release Day', details:'Post everywhere, update bios, pin, swap links.'},
    { title:'Thank-you post + comments montage', due:addDays(D,2), area:'Post-Release', details:'Reply to every comment.'},
    { title:'Creator follow-ups + new UGC seeds', due:addDays(D,5), area:'Post-Release', details:'Offer stems/alt edits.'},
    { title:'Playlist/press follow-ups', due:addDays(D,7), area:'Post-Release', details:'Polite one-liners; share early stats.'},
    { title:'Week 2–4 content: remixes/duets', due:addDays(D,14), area:'Post-Release', details:'New angles; same hook.'},
  ];
  if(has('youtube')) tasks.push({ title:'YouTube: art track + Shorts backlog', due:addDays(D,-12), area:'YouTube', details:'SEO title/desc; schedule 5 Shorts.'});
  if(has('tiktok')) tasks.push({ title:'TikTok sound: verify loop/title', due:addDays(D,-14), area:'TikTok', details:'Title: Song – Artist; clean loop.'});
  return tasks.map((t,i)=>({id:i+1,...t})).sort((a,b)=>a.due-b.due);
}

function groupByWeek(tasks, releaseDate){
  const D=new Date(releaseDate);
  const groups=new Map();
  tasks.forEach((t)=>{
    const w=weeksBetween(startOfWeek(t.due), startOfWeek(D));
    const label = w<0?`W${w}`: w===0? 'W0 (Release Week)' : `W+${w}`;
    if(!groups.has(label)) groups.set(label, []);
    groups.get(label).push(t);
  });
  return Array.from(groups.entries()).sort((a,b)=>{
    const toNum=(s)=> s.includes('W0')?0:Number(s.replace('W+','').replace('W',''));
    return toNum(a[0])-toNum(b[0]);
  });
}

function sameDay(a,b){
  return a.getFullYear()===b.getFullYear() && a.getMonth()===b.getMonth() && a.getDate()===b.getDate();
}

/** ---------- Component ---------- **/
export default function ReleasePlanner(){
  const todayISO = toISODate(new Date());
  const [releaseDate, setReleaseDate] = useState(todayISO);
  const [platforms, setPlatforms] = useState(['spotify','tiktok','ig','youtube']);
  const [budget, setBudget] = useState(0);
  const [contentPerWeek, setContentPerWeek] = useState(5);
  const [search, setSearch] = useState('');
  const [view, setView] = useState('board'); // board | timeline | calendar
  const [status, setStatus] = useState({}); // id -> 'To Do' | 'In Progress' | 'Done'
  const [areaFilter, setAreaFilter] = useState('All');

  // Persist status per release date
  useEffect(()=>{
    const key = `faetre-status-${releaseDate}`;
    const saved = typeof window!=='undefined' ? window.localStorage.getItem(key) : null;
    if(saved){ setStatus(JSON.parse(saved)); }
  },[releaseDate]);
  useEffect(()=>{
    const key = `faetre-status-${releaseDate}`;
    if(typeof window!=='undefined'){
      window.localStorage.setItem(key, JSON.stringify(status));
    }
  },[status, releaseDate]);

  const allTasks = useMemo(()=> buildTasks({ releaseDate, platforms, budget:Number(budget), contentPerWeek:Number(contentPerWeek) }), [releaseDate, platforms, budget, contentPerWeek]);

  const filtered = useMemo(()=>{
    const q = search.trim().toLowerCase();
    return allTasks.filter(t=>{
      if(areaFilter!=='All' && t.area!==areaFilter) return false;
      if(!q) return true;
      return t.title.toLowerCase().includes(q) || t.area.toLowerCase().includes(q) || t.details.toLowerCase().includes(q);
    });
  }, [allTasks, search, areaFilter]);

  // Derive completion from status
  const doneSet = new Set(Object.entries(status).filter(([,st])=>st==='Done').map(([id])=>Number(id)));
  const completedCount = filtered.filter(t=> doneSet.has(t.id)).length;
  const progress = Math.round((completedCount / (filtered.length || 1))*100);

  const groupsByWeek = useMemo(()=> groupByWeek(filtered, releaseDate), [filtered, releaseDate]);

  function cycleStatus(id){
    setStatus(prev=>{
      const cur = prev[id] || 'To Do';
      const next = cur==='To Do' ? 'In Progress' : cur==='In Progress' ? 'Done' : 'To Do';
      return {...prev, [id]: next };
    });
  }

  function exportCSV(){
    const headers=['Week','Due Date','Area','Title','Details','Status'];
    const rows = filtered.map(t=>{
      const w = weeksBetween(startOfWeek(t.due), startOfWeek(new Date(releaseDate)));
      const label = w<0?`W${w}`: w===0?'W0':'W+'+w;
      const st = status[t.id] || 'To Do';
      return [label, formatDate(t.due), t.area, t.title, t.details.replace(/\n/g,' '), st];
    });
    const csv=[headers,...rows].map(r=> r.map(c=>`"${String(c).replace(/"/g,'""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], {type:'text/csv;charset=utf-8;'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href=url; a.download=`faetre-release-plan-${releaseDate}.csv`; a.click();
    URL.revokeObjectURL(url);
  }

  // Calendar helpers
  const [monthAnchor, setMonthAnchor] = useState(()=>{
    const d = new Date(releaseDate); d.setDate(1); d.setHours(0,0,0,0); return d;
  });
  function monthKey(d){ return `${d.getFullYear()}-${d.getMonth()+1}`; }
  function prevMonth(){ const d = new Date(monthAnchor); d.setMonth(d.getMonth()-1); setMonthAnchor(d); }
  function nextMonth(){ const d = new Date(monthAnchor); d.setMonth(d.getMonth()+1); setMonthAnchor(d); }

  function monthDays(anchor){
    const y=anchor.getFullYear(), m=anchor.getMonth();
    const first = new Date(y,m,1); const start = new Date(first);
    const startOffset = (start.getDay()+6)%7; // Monday=0
    start.setDate(start.getDate()-startOffset);
    const days=[];
    for(let i=0;i<42;i++){ const d=new Date(start); d.setDate(start.getDate()+i); days.push(d); }
    return days;
  }
  const days = monthDays(monthAnchor);

  function taskBadge(area){
    const color = AREA_COLOR[area] || '#64748b';
    return { borderColor: color, color };
  }

  // Board columns derived from status
  const columns = ['To Do','In Progress','Done'];
  const tasksByStatus = (st)=> filtered.filter(t => (status[t.id] || 'To Do') === st);

  function buildICS(tasks){
  function yyyymmdd(d){ const y=d.getFullYear(); const m=String(d.getMonth()+1).padStart(2,'0'); const da=String(d.getDate()).padStart(2,'0'); return `${y}${m}${da}`; }
  const lines = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Faetre//Release Planner//EN','CALSCALE:GREGORIAN','METHOD:PUBLISH'];
  tasks.forEach(t=>{
    const dt = new Date(t.due);
    const dtStart = yyyymmdd(dt);
    const dtEnd = yyyymmdd(new Date(dt.getFullYear(), dt.getMonth(), dt.getDate()+1));
    const summary = `${t.area}: ${t.title}`.replace(/\n/g,' ');
    const desc = (t.details||'').replace(/\n/g,' ');
    const uid = `faetre-${releaseDate}-${t.id}@releaseplanner`;
    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${uid}`);
    lines.push(`DTSTART;VALUE=DATE:${dtStart}`);
    lines.push(`DTEND;VALUE=DATE:${dtEnd}`);
    lines.push(`SUMMARY:${summary}`);
    if(desc) lines.push(`DESCRIPTION:${desc}`);
    lines.push('END:VEVENT');
  });
  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

function downloadICS(){
  const ics = buildICS(filtered);
  const blob = new Blob([ics], {type:'text/calendar;charset=utf-8;'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href=url; a.download=`faetre-release-plan-${releaseDate}.ics`; a.click();
  URL.revokeObjectURL(url);
}

function copySubscribeURL(){
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const url = `${origin}/api/ics?releaseDate=${encodeURIComponent(releaseDate)}&platforms=${encodeURIComponent(platforms.join(','))}&budget=${encodeURIComponent(budget)}&contentPerWeek=${encodeURIComponent(contentPerWeek)}`;
  if(typeof navigator!=='undefined' && navigator.clipboard){ navigator.clipboard.writeText(url); }
  alert('Subscription URL copied to clipboard:\n' + url + '\n\nIn Google Calendar: Settings → Add calendar → From URL → paste this link.');
}
return (
    <main className="mx-auto max-w-7xl px-4 py-8">
      {/* Top bar */}
      <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Release Planner</h1>
          <p className="text-sm text-neutral-400">Notion-style · Board • Timeline • Calendar</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={exportCSV} className="btn"><Download className="h-4 w-4"/> Export CSV</button>
          <button onClick={downloadICS} className="btn">.ics file</button>
          <button onClick={copySubscribeURL} className="btn">Subscribe URL</button>
        </div>
      </div>

      {/* Controls */}
      <div className="mb-6 grid grid-cols-1 md:grid-cols-6 gap-4">
        <div className="panel shadow-soft p-4">
          <label className="block text-xs text-neutral-400 mb-1">Release date</label>
          <input type="date" value={releaseDate} onChange={e=>setReleaseDate(e.target.value)} className="w-full rounded-xl bg-black/40 p-2 outline-none border border-neutral-700/60"/>
        </div>
        <div className="panel shadow-soft p-4">
          <label className="block text-xs text-neutral-400 mb-1">Promo budget (USD)</label>
          <input type="number" min={0} value={budget} onChange={e=>setBudget(e.target.value)} className="w-full rounded-xl bg-black/40 p-2 outline-none border border-neutral-700/60" placeholder="0"/>
        </div>
        <div className="panel shadow-soft p-4">
          <label className="block text-xs text-neutral-400 mb-1">Content cadence (posts/week)</label>
          <input type="number" min={1} max={21} value={contentPerWeek} onChange={e=>setContentPerWeek(e.target.value)} className="w-full rounded-xl bg-black/40 p-2 outline-none border border-neutral-700/60"/>
        </div>
        <div className="panel shadow-soft p-4">
          <label className="block text-xs text-neutral-400 mb-1">Search</label>
          <input type="text" value={search} onChange={e=>setSearch(e.target.value)} className="w-full rounded-xl bg-black/40 p-2 outline-none border border-neutral-700/60" placeholder="e.g., Spotify, Ads, Cover art"/>
        </div>
        <div className="panel shadow-soft p-4">
          <label className="block text-xs text-neutral-400 mb-1">Area</label>
          <select value={areaFilter} onChange={e=>setAreaFilter(e.target.value)} className="w-full rounded-xl bg-black/40 p-2 outline-none border border-neutral-700/60">
            <option>All</option>
            {AREAS.map(a=> <option key={a}>{a}</option>)}
          </select>
        </div>
        <div className="panel shadow-soft p-4">
          <div className="text-xs text-neutral-400 mb-1">Platforms</div>
          <div className="flex flex-wrap gap-2">
            {DEFAULT_PLATFORM_OPTIONS.map(p => (
              <button key={p.key} onClick={()=>setPlatforms(prev => prev.includes(p.key)? prev.filter(k=>k!==p.key):[...prev,p.key])}
                className={(platforms.includes(p.key)?'ring-1 ring-emerald-400/40 bg-emerald-500/10 ':'border border-neutral-700/60 hover:bg-neutral-900 ')+'rounded-full px-3 py-1 text-sm transition flex items-center gap-1'}>
                <span>{p.icon}</span><span>{p.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* View switcher + progress */}
      <div className="mb-6 flex items-center gap-2">
        <button onClick={()=>setView('board')} className={`btn ${view==='board'?'ring-1 ring-emerald-400/40':''}`}><LayoutGrid className="h-4 w-4"/> Board</button>
        <button onClick={()=>setView('timeline')} className={`btn ${view==='timeline'?'ring-1 ring-emerald-400/40':''}`}><Rows3 className="h-4 w-4"/> Timeline</button>
        <button onClick={()=>setView('calendar')} className={`btn ${view==='calendar'?'ring-1 ring-emerald-400/40':''}`}><CalendarIcon className="h-4 w-4"/> Calendar</button>
        <div className="ml-auto flex items-center gap-3 text-sm text-neutral-400">
          <span>Progress</span>
          <div className="h-2 w-40 rounded-full bg-neutral-800 overflow-hidden">
            <div className="h-full bg-emerald-500 transition-all" style={{width: `${progress}%`}} />
          </div>
          <span className="text-neutral-300">{completedCount}/{filtered.length||0}</span>
        </div>
      </div>

      {/* BOARD */}
      {view==='board' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {['To Do','In Progress','Done'].map(col => (
            <div key={col} className="panel shadow-soft p-4">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-medium">{col}</h3>
                <span className="text-xs text-neutral-400">{filtered.filter(t=> (status[t.id]||'To Do')===col).length}</span>
              </div>
              <ul className="space-y-3">
                {filtered.filter(t=> (status[t.id]||'To Do')===col).map(t => (
                  <li key={t.id} className="rounded-xl border border-neutral-800/60 bg-black/30 hover:bg-black/40 transition p-3">
                    <div className="flex items-start gap-3">
                      <button onClick={()=>cycleStatus(t.id)} title="Toggle status" className="mt-0.5">
                        {(status[t.id]||'To Do')==='Done' ? <CheckCircle2 className="h-5 w-5 text-emerald-400"/> : <Circle className="h-5 w-5 text-neutral-500"/>}
                      </button>
                      <div className="flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-medium">{t.title}</span>
                          <span className="tag" style={{borderColor: AREA_COLOR[t.area] || '#64748b', color: AREA_COLOR[t.area] || '#64748b'}}>{t.area}</span>
                          <span className="text-xs text-neutral-400">Due {formatDate(t.due)}</span>
                        </div>
                        <p className="text-sm text-neutral-400 mt-1">{t.details}</p>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

      {/* TIMELINE (weeks) */}
      {view==='timeline' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {groupsByWeek.map(([label, items]) => (
            <div key={label} className="panel shadow-soft p-4">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-medium">{label}</h3>
                <span className="text-xs text-neutral-400">{items.length} tasks</span>
              </div>
              <table className="table">
                <thead>
                  <tr>
                    <th className="text-left">Task</th>
                    <th>Area</th>
                    <th>Due</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map(t => (
                    <tr key={t.id}>
                      <td className="text-sm">{t.title}</td>
                      <td className="text-xs"><span className="tag" style={{borderColor: AREA_COLOR[t.area] || '#64748b', color: AREA_COLOR[t.area] || '#64748b'}}>{t.area}</span></td>
                      <td className="text-xs text-neutral-400">{formatDate(t.due)}</td>
                      <td className="text-xs">
                        <button onClick={()=>cycleStatus(t.id)} className="btn px-2 py-1">{status[t.id]||'To Do'}</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      )}

      {/* CALENDAR */}
      {view==='calendar' && (
        <div className="panel shadow-soft p-4">
          <div className="mb-4 flex items-center justify-between">
            <button className="btn" onClick={prevMonth}><ChevronLeft className="h-4 w-4"/> Prev</button>
            <div className="text-sm text-neutral-300">
              {new Date(monthAnchor).toLocaleDateString(undefined,{month:'long', year:'numeric'})}
            </div>
            <button className="btn" onClick={nextMonth}>Next <ChevronRight className="h-4 w-4"/></button>
          </div>
          <div className="grid grid-cols-7 text-xs text-neutral-400 mb-2 px-1">
            {['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d=> <div key={d} className="px-2">{d}</div>)}
          </div>
          <div className="calendar-grid">
            {days.map((day, idx)=>{
              const dayTasks = filtered.filter(t => toYMD(t.due)===toYMD(day));
              const isCurrentMonth = day.getMonth()===monthAnchor.getMonth();
              return (
                <div key={idx} className="calendar-cell">
                  <div className="calendar-date" style={{opacity: isCurrentMonth?1:0.5}}>{day.getDate()}</div>
                  {dayTasks.slice(0,3).map(t => (
                    <div key={t.id} className="calendar-task" style={{borderColor: AREA_COLOR[t.area] || '#64748b', color: AREA_COLOR[t.area] || '#64748b'}} title={t.title}>
                      {t.title.length>22 ? t.title.slice(0,22)+'…' : t.title}
                    </div>
                  ))}
                  {dayTasks.length>3 && <div className="text-[10px] text-neutral-500 mt-1">+{dayTasks.length-3} more</div>}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Footer */}
      <div className="py-10 text-center text-neutral-500 text-xs">© {new Date().getFullYear()} Faetre</div>
    </main>
  );
}
