import { NextResponse } from 'next/server';

function addDays(date, days){ const d=new Date(date); d.setDate(d.getDate()+days); return d; }
function startOfWeek(date){ const d=new Date(date); const day=(d.getDay()+6)%7; d.setDate(d.getDate()-day); d.setHours(0,0,0,0); return d; }
function weeksBetween(a,b){ const ms=startOfWeek(b)-startOfWeek(a); return Math.round(ms/(7*24*60*60*1000)); }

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

function yyyymmdd(d){
  const y=d.getFullYear();
  const m=String(d.getMonth()+1).padStart(2,'0');
  const da=String(d.getDate()).padStart(2,'0');
  return `${y}${m}${da}`;
}

export async function GET(req){
  const { searchParams } = new URL(req.url);
  const releaseDate = searchParams.get('releaseDate') || new Date().toISOString().slice(0,10);
  const platforms = (searchParams.get('platforms')||'spotify,tiktok,ig,youtube').split(',').filter(Boolean);
  const budget = Number(searchParams.get('budget')||0);
  const contentPerWeek = Number(searchParams.get('contentPerWeek')||5);

  const tasks = buildTasks({ releaseDate, platforms, budget, contentPerWeek });

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Faetre//Release Planner//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH'
  ];

  tasks.forEach(t=>{
    const dt = new Date(t.due);
    const dtStart = yyyymmdd(dt);
    const dtEnd = yyyymmdd(new Date(dt.getFullYear(), dt.getMonth(), dt.getDate()+1));
    const summary = `${t.area}: ${t.title}`.replace(/\n/g,' ');
    const desc = (t.details || '').replace(/\n/g,' ');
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
  const ics = lines.join('\r\n');
  return new NextResponse(ics, { headers: { 'Content-Type': 'text/calendar; charset=utf-8' } });
}
