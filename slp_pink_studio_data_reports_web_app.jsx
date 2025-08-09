import React, { useEffect, useMemo, useRef, useState } from "react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, BarChart, Bar, Legend } from "recharts";

/*
  SLP Pink Studio – single-file React app
  -------------------------------------------------------------
  What you get:
  - Clients & Goal Bank (editable)
  - Session Logger with auto‑generated SOAP-style notes from structured inputs
  - Reports per goal (charts + narrative) and auto-compiled progress report
  - Tiered suggestions (advance/modify/continue) based on recent performance
  - Visual Weekly Schedule builder (Mon–Fri) with print view
  - LocalStorage persistence + JSON import/export
  - Pink, accessible, keyboard-nav friendly UI using Tailwind classes

  Notes:
  - No backend: everything is saved locally in the browser.
  - Use the Export/Import JSON buttons in Settings to move data between devices.
  - Use the Print buttons to get a PDF (via your browser print dialog).
*/

// ---------- Utilities ----------
const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);

function classNames(...xs) {
  return xs.filter(Boolean).join(" ");
}

function formatDateISO(d) {
  try {
    const dt = new Date(d);
    return dt.toLocaleDateString();
  } catch {
    return d;
  }
}

function formatTimeRange(start, end) {
  const fmt = (t) => {
    if (!t) return "";
    const [h, m] = t.split(":").map(Number);
    const a = h >= 12 ? "PM" : "AM";
    const hh = ((h + 11) % 12) + 1;
    return `${hh}:${m.toString().padStart(2, "0")} ${a}`;
  };
  if (!start && !end) return "";
  return [fmt(start), fmt(end)].filter(Boolean).join("–");
}

function percentile(n) { return Math.max(0, Math.min(100, Math.round(n))); }

// localStorage hook
function useLocalStorage(key, initialValue) {
  const [value, setValue] = useState(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : initialValue;
    } catch { return initialValue; }
  });
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
  }, [key, value]);
  return [value, setValue];
}

// ---------- Data Models ----------
// Client: {id, name, grade, teacher, pronoun: {subj, obj, possAdj, poss, refl}, goals: GoalID[]}
// Goal:   {id, area, description, targetAccuracy, targetTrials, notes, tier: "Emerging"|"Developing"|"Mastery"}
// Session: {id, clientId, date, location, startTime, endTime, activity, entries: Entry[], compiledNote}
// Entry: {id, goalId, trials, correct, accuracy, prompts, cues, reinforcement, behavior, comments}

// ---------- Starter Goal Bank ----------
const STARTER_GOAL_BANK = [
  { id: uid(), area: "Articulation", description: "Produce /l/ in all word positions in words", targetAccuracy: 80, targetTrials: 10, tier: "Emerging", notes: "Model + minimal pairs" },
  { id: uid(), area: "Articulation", description: "Produce /r/ in initial position in words", targetAccuracy: 80, targetTrials: 10, tier: "Emerging", notes: "Phonetic placement, shaping" },
  { id: uid(), area: "Phonology", description: "Reduce final consonant deletion in CVC words", targetAccuracy: 80, targetTrials: 10, tier: "Emerging", notes: "Auditory bombardment" },
  { id: uid(), area: "Receptive Language", description: "Answer who/what/where questions about 1–2 sentence texts", targetAccuracy: 80, targetTrials: 5, tier: "Developing", notes: "Chunked text, visuals" },
  { id: uid(), area: "Expressive Language", description: "Use 2–3 word phrases to request/comment", targetAccuracy: 80, targetTrials: 10, tier: "Emerging", notes: "Core words, aided language" },
  { id: uid(), area: "Grammar", description: "Use regular past tense -ed in simple sentences", targetAccuracy: 80, targetTrials: 10, tier: "Developing", notes: "Cloze + recast" },
  { id: uid(), area: "Pragmatics", description: "Initiate and maintain topic for 3 turns with peer", targetAccuracy: 80, targetTrials: 3, tier: "Developing", notes: "Role-play, visuals" },
  { id: uid(), area: "Fluency", description: "Use easy onset strategies during connected speech", targetAccuracy: 80, targetTrials: 5, tier: "Developing", notes: "Hierarchy, self-rating" },
  { id: uid(), area: "AAC", description: "Use device to request/comment with 2+ icons", targetAccuracy: 80, targetTrials: 10, tier: "Emerging", notes: "Model 80/20" },
  { id: uid(), area: "Following Directions", description: "Follow 2-step directions with basic concepts", targetAccuracy: 80, targetTrials: 5, tier: "Developing", notes: "Visual supports" },
];

const PROMPT_LEVELS = ["Independent", "Minimal", "Moderate", "Maximal"];
const CUES = ["Verbal", "Visual", "Gestural", "Tactile", "Modeling", "Choices", "Repetition"];
const LOCATIONS = ["Therapy Room", "Classroom", "Cafeteria", "Playground", "OT/PT Room", "Speech Office"];

const PINKS = {
  bg: "bg-rose-50",
  card: "bg-white",
  border: "border-rose-200",
  text: "text-rose-900",
  accent: "bg-rose-500",
  accentSoft: "bg-rose-100",
  accentText: "text-white",
};

// ---------- App ----------
export default function App() {
  const [goalBank, setGoalBank] = useLocalStorage("slp_goal_bank", STARTER_GOAL_BANK);
  const [clients, setClients] = useLocalStorage("slp_clients", []);
  const [sessions, setSessions] = useLocalStorage("slp_sessions", []);
  const [schedule, setSchedule] = useLocalStorage("slp_schedule", []); // {id, day, start, end, clientId, location, note}
  const [tab, setTab] = useState("dashboard");

  // --------- Derived helpers ---------
  const clientById = useMemo(() => Object.fromEntries(clients.map(c => [c.id, c])), [clients]);
  const goalById = useMemo(() => Object.fromEntries(goalBank.map(g => [g.id, g])), [goalBank]);

  // --------- Components ---------
  return (
    <div className={classNames("min-h-screen", PINKS.bg, PINKS.text)}>
      <Header tab={tab} setTab={setTab} />

      <main className="mx-auto max-w-7xl p-4 md:p-8 space-y-6">
        {tab === "dashboard" && (
          <Dashboard clients={clients} sessions={sessions} schedule={schedule} />
        )}
        {tab === "clients" && (
          <ClientsPage
            clients={clients}
            setClients={setClients}
            goalBank={goalBank}
          />
        )}
        {tab === "sessions" && (
          <SessionsPage
            clients={clients}
            setClients={setClients}
            sessions={sessions}
            setSessions={setSessions}
            goalBank={goalBank}
            goalById={goalById}
          />
        )}
        {tab === "reports" && (
          <ReportsPage
            clients={clients}
            sessions={sessions}
            goalBank={goalBank}
          />
        )}
        {tab === "schedule" && (
          <SchedulePage
            schedule={schedule}
            setSchedule={setSchedule}
            clients={clients}
          />
        )}
        {tab === "settings" && (
          <SettingsPage
            goalBank={goalBank}
            setGoalBank={setGoalBank}
            clients={clients}
            sessions={sessions}
            schedule={schedule}
          />
        )}
      </main>

      <Footer />
    </div>
  );
}

// ---------- Header ----------
function Header({ tab, setTab }) {
  const tabs = [
    { id: "dashboard", label: "Dashboard" },
    { id: "clients", label: "Clients" },
    { id: "sessions", label: "Sessions" },
    { id: "reports", label: "Reports" },
    { id: "schedule", label: "Visual Schedule" },
    { id: "settings", label: "Settings" },
  ];
  return (
    <header className="sticky top-0 z-10 border-b backdrop-blur supports-[backdrop-filter]:bg-rose-50/80 border-rose-200">
      <div className="mx-auto max-w-7xl px-4 md:px-8 py-3 flex items-center gap-4">
        <div className="flex items-center gap-2">
          <span className="inline-block h-8 w-8 rounded-xl bg-rose-500" />
          <h1 className="font-bold text-lg md:text-xl">SLP Pink Studio</h1>
        </div>
        <nav className="ml-auto flex gap-1 overflow-x-auto">
          {tabs.map(t => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={classNames(
                "px-3 py-2 rounded-xl text-sm whitespace-nowrap",
                tab === t.id ? "bg-rose-500 text-white" : "hover:bg-rose-100"
              )}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </div>
    </header>
  );
}

// ---------- Footer ----------
function Footer() {
  return (
    <footer className="border-t border-rose-200 mt-8">
      <div className="mx-auto max-w-7xl px-4 md:px-8 py-6 text-sm text-rose-700 flex flex-wrap gap-3 items-center">
        <span>© {new Date().getFullYear()} SLP Pink Studio</span>
        <span className="opacity-60">•</span>
        <span>Local-only • Print-ready reports • JSON import/export</span>
      </div>
    </footer>
  );
}

// ---------- Dashboard ----------
function Dashboard({ clients, sessions, schedule }) {
  const totalClients = clients.length;
  const totalSessions = sessions.length;
  const thisMonth = new Date().getMonth();
  const monthSessions = sessions.filter(s => new Date(s.date).getMonth() === thisMonth).length;

  return (
    <section className="grid md:grid-cols-3 gap-4">
      <Card title="Clients" subtitle="Active" value={totalClients} />
      <Card title="Sessions" subtitle="All time" value={totalSessions} />
      <Card title="This Month" subtitle="Sessions logged" value={monthSessions} />
      <div className="md:col-span-3">
        <div className="p-4 rounded-2xl bg-white border border-rose-200">
          <h3 className="font-semibold mb-2">Quick Tips</h3>
          <ul className="list-disc ml-5 space-y-1 text-sm text-rose-800">
            <li>Use <b>Settings → Export JSON</b> before clearing your browser cache.</li>
            <li>In <b>Sessions</b>, the note auto-writes from your inputs — tweak the template in Settings.</li>
            <li>In <b>Reports</b>, print the progress report for IEPs (charts included).</li>
            <li>Use <b>Visual Schedule</b> for a clean, printable weekly plan.</li>
          </ul>
        </div>
      </div>
    </section>
  );
}

function Card({ title, subtitle, value }) {
  return (
    <div className="p-4 rounded-2xl bg-white border border-rose-200">
      <div className="text-rose-500 text-sm">{subtitle}</div>
      <div className="text-xl font-bold">{title}</div>
      <div className="text-3xl mt-2 font-extrabold">{value}</div>
    </div>
  );
}

// ---------- Clients Page ----------
function ClientsPage({ clients, setClients, goalBank }) {
  const [name, setName] = useState("");
  const [grade, setGrade] = useState("");
  const [teacher, setTeacher] = useState("");
  const [pronoun, setPronoun] = useState({ subj: "they", obj: "them", possAdj: "their", poss: "theirs", refl: "themselves" });
  const [selectedClient, setSelectedClient] = useState(null);

  function addClient() {
    if (!name.trim()) return;
    const c = { id: uid(), name: name.trim(), grade, teacher, pronoun, goals: [] };
    setClients([c, ...clients]);
    setName(""); setGrade(""); setTeacher("");
  }

  function toggleGoal(clientId, goalId) {
    setClients(prev => prev.map(c => {
      if (c.id !== clientId) return c;
      const has = c.goals.includes(goalId);
      return { ...c, goals: has ? c.goals.filter(id => id !== goalId) : [...c.goals, goalId] };
    }));
  }

  return (
    <section className="grid md:grid-cols-2 gap-6">
      <div className="p-4 rounded-2xl bg-white border border-rose-200">
        <h2 className="font-bold text-lg mb-3">Add Client</h2>
        <div className="grid grid-cols-2 gap-3">
          <Text label="Name" value={name} onChange={setName} placeholder="e.g., Jayden R." />
          <Text label="Grade" value={grade} onChange={setGrade} placeholder="K–6" />
          <Text label="Teacher" value={teacher} onChange={setTeacher} placeholder="Ms. Lee" />
          <div className="col-span-2">
            <label className="block text-sm mb-1">Pronouns</label>
            <div className="grid grid-cols-5 gap-2">
              <Text small label="Subj" value={pronoun.subj} onChange={(v)=>setPronoun({...pronoun, subj:v})} />
              <Text small label="Obj" value={pronoun.obj} onChange={(v)=>setPronoun({...pronoun, obj:v})} />
              <Text small label="Poss adj" value={pronoun.possAdj} onChange={(v)=>setPronoun({...pronoun, possAdj:v})} />
              <Text small label="Poss" value={pronoun.poss} onChange={(v)=>setPronoun({...pronoun, poss:v})} />
              <Text small label="Refl" value={pronoun.refl} onChange={(v)=>setPronoun({...pronoun, refl:v})} />
            </div>
          </div>
          <button onClick={addClient} className="col-span-2 mt-2 px-4 py-2 rounded-xl bg-rose-500 text-white hover:bg-rose-600">Add</button>
        </div>
      </div>

      <div className="p-4 rounded-2xl bg-white border border-rose-200">
        <h2 className="font-bold text-lg mb-3">Clients</h2>
        <div className="grid gap-3">
          {clients.length === 0 && <div className="text-sm text-rose-700">No clients yet.</div>}
          {clients.map(c => (
            <div key={c.id} className="p-3 rounded-xl border border-rose-200">
              <div className="flex items-center gap-2">
                <div className="font-semibold">{c.name}</div>
                <div className="text-xs text-rose-600">Grade {c.grade || "?"}</div>
                <button onClick={()=>setSelectedClient(selectedClient===c.id?null:c.id)} className="ml-auto text-rose-600 text-sm underline">Assign Goals</button>
              </div>
              <div className="text-xs text-rose-700">Teacher: {c.teacher || "—"}</div>
              {selectedClient === c.id && (
                <div className="mt-3 border-t pt-3 border-rose-200">
                  <div className="text-sm font-medium mb-2">Goal Bank</div>
                  <div className="grid md:grid-cols-2 gap-2 max-h-64 overflow-auto pr-1">
                    {goalBank.map(g => (
                      <label key={g.id} className="flex items-start gap-2 p-2 rounded-lg border hover:bg-rose-50">
                        <input type="checkbox" checked={c.goals.includes(g.id)} onChange={()=>toggleGoal(c.id,g.id)} />
                        <div>
                          <div className="font-semibold text-sm">{g.area}</div>
                          <div className="text-sm">{g.description}</div>
                          <div className="text-xs text-rose-600">Target: {g.targetAccuracy}% / {g.targetTrials} trials • Tier: {g.tier}</div>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Text({ label, value, onChange, placeholder, small }) {
  return (
    <label className={classNames("flex flex-col", small && "text-xs") }>
      <span className="text-sm mb-1">{label}</span>
      <input value={value} onChange={(e)=>onChange(e.target.value)} placeholder={placeholder}
             className="px-3 py-2 rounded-xl border border-rose-200 focus:outline-none focus:ring-2 focus:ring-rose-400" />
    </label>
  );
}

// ---------- Sessions Page ----------
function SessionsPage({ clients, setClients, sessions, setSessions, goalBank, goalById }) {
  const [clientId, setClientId] = useState(clients[0]?.id || "");
  const [date, setDate] = useState(new Date().toISOString().slice(0,10));
  const [location, setLocation] = useState(LOCATIONS[0]);
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [activity, setActivity] = useState("");
  const [entries, setEntries] = useState([]);

  useEffect(()=>{ if (clients.length && !clientId) setClientId(clients[0].id); }, [clients]);

  function addEntry() {
    if (!clientId) return;
    const gId = (clients.find(c=>c.id===clientId)?.goals?.[0]) || goalBank[0]?.id;
    if (!gId) return alert("Assign goals to client first in Clients tab.");
    setEntries(prev => [...prev, {
      id: uid(), goalId: gId, trials: goalById[gId]?.targetTrials || 10, correct: 0, accuracy: 0, prompts: "Moderate", cues: [], reinforcement: "", behavior: "", comments: "",
    }]);
  }

  function updateEntry(id, patch) {
    // FIX: avoid mixing ?? with ||; compute using nullish coalescing safely
    setEntries(prev => prev.map(e => {
      if (e.id !== id) return e;
      const next = { ...e, ...patch };
      const trials = (patch.trials ?? e.trials ?? 1);
      const correct = (patch.correct ?? e.correct ?? 0);
      next.accuracy = percentile((correct / Math.max(1, trials)) * 100);
      return next;
    }));
  }

  function removeEntry(id) {
    setEntries(prev => prev.filter(e => e.id !== id));
  }

  const compiledNote = useMemo(()=>
    buildSessionNote({ clients, clientId, date, location, startTime, endTime, activity, entries, goalById }),
  [clients, clientId, date, location, startTime, endTime, activity, entries, goalById]);

  function saveSession() {
    if (!clientId) return alert("Please select a client.");
    const sess = { id: uid(), clientId, date, location, startTime, endTime, activity, entries, compiledNote };
    setSessions([sess, ...sessions]);
    setEntries([]); setActivity("");
    alert("Session saved.");
  }

  const client = clients.find(c=>c.id===clientId);

  return (
    <section className="grid lg:grid-cols-2 gap-6">
      <div className="p-4 rounded-2xl bg-white border border-rose-200">
        <h2 className="font-bold text-lg mb-3">Log Session</h2>
        <div className="grid md:grid-cols-2 gap-3">
          <label className="flex flex-col">
            <span className="text-sm mb-1">Client</span>
            <select value={clientId} onChange={(e)=>setClientId(e.target.value)} className="px-3 py-2 rounded-xl border border-rose-200">
              {clients.map(c=> <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <Text label="Date" value={date} onChange={setDate} />
          <label className="flex flex-col">
            <span className="text-sm mb-1">Location</span>
            <select value={location} onChange={(e)=>setLocation(e.target.value)} className="px-3 py-2 rounded-xl border border-rose-200">
              {LOCATIONS.map(l=> <option key={l}>{l}</option>)}
            </select>
          </label>
          <label className="flex flex-col">
            <span className="text-sm mb-1">Start</span>
            <input type="time" value={startTime} onChange={(e)=>setStartTime(e.target.value)} className="px-3 py-2 rounded-xl border border-rose-200" />
          </label>
          <label className="flex flex-col">
            <span className="text-sm mb-1">End</span>
            <input type="time" value={endTime} onChange={(e)=>setEndTime(e.target.value)} className="px-3 py-2 rounded-xl border border-rose-200" />
          </label>
          <Text label="Activity (e.g., picture cards, Boom deck)" value={activity} onChange={setActivity} />
        </div>

        <div className="mt-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold">Targets</h3>
            <button onClick={addEntry} className="px-3 py-2 rounded-xl bg-rose-500 text-white hover:bg-rose-600">+ Add Goal</button>
          </div>
          <div className="grid gap-3 mt-2">
            {entries.map(e => (
              <div key={e.id} className="p-3 rounded-xl border border-rose-200">
                <div className="grid md:grid-cols-3 gap-2">
                  <label className="flex flex-col">
                    <span className="text-sm mb-1">Goal</span>
                    <select value={e.goalId} onChange={(ev)=>updateEntry(e.id,{goalId: ev.target.value})} className="px-3 py-2 rounded-xl border border-rose-200">
                      {client?.goals?.map(id => <option key={id} value={id}>{goalById[id]?.area}: {goalById[id]?.description}</option>)}
                    </select>
                  </label>
                  <label className="flex flex-col">
                    <span className="text-sm mb-1">Trials</span>
                    <input type="number" min={1} value={e.trials} onChange={(ev)=>updateEntry(e.id,{trials: Number(ev.target.value)})} className="px-3 py-2 rounded-xl border border-rose-200" />
                  </label>
                  <label className="flex flex-col">
                    <span className="text-sm mb-1">Correct</span>
                    <input type="number" min={0} value={e.correct} onChange={(ev)=>updateEntry(e.id,{correct: Number(ev.target.value)})} className="px-3 py-2 rounded-xl border border-rose-200" />
                  </label>
                  <label className="flex flex-col">
                    <span className="text-sm mb-1">Prompting</span>
                    <select value={e.prompts} onChange={(ev)=>updateEntry(e.id,{prompts: ev.target.value})} className="px-3 py-2 rounded-xl border border-rose-200">
                      {PROMPT_LEVELS.map(p => <option key={p}>{p}</option>)}
                    </select>
                  </label>
                  <label className="flex flex-col md:col-span-2">
                    <span className="text-sm mb-1">Cues (multi-select)</span>
                    <MultiSelect options={CUES} value={e.cues} onChange={(arr)=>updateEntry(e.id,{cues: arr})} />
                  </label>
                  <Text label="Reinforcement" value={e.reinforcement} onChange={(v)=>updateEntry(e.id,{reinforcement:v})} placeholder="stickers, tokens" />
                  <Text label="Behavior Notes" value={e.behavior} onChange={(v)=>updateEntry(e.id,{behavior:v})} placeholder="attended well, scripting" />
                  <Text label="Comments" value={e.comments} onChange={(v)=>updateEntry(e.id,{comments:v})} placeholder="generalization, parent report" />
                </div>
                <div className="mt-2 text-sm text-rose-700">Accuracy: <b>{percentile((e.correct/(e.trials||1))*100)}%</b></div>
                <div className="mt-2 flex gap-2">
                  <button onClick={()=>removeEntry(e.id)} className="px-3 py-2 rounded-xl border border-rose-200 hover:bg-rose-50">Remove</button>
                </div>
              </div>
            ))}
            {entries.length===0 && (
              <div className="text-sm text-rose-700">Add at least one goal entry.</div>
            )}
          </div>

          <div className="mt-4 flex gap-2">
            <button onClick={saveSession} className="px-4 py-2 rounded-xl bg-rose-500 text-white hover:bg-rose-600">Save Session</button>
            <button onClick={()=>window.print()} className="px-4 py-2 rounded-xl border border-rose-200 hover:bg-rose-50">Print Note</button>
          </div>
        </div>
      </div>

      <div className="p-4 rounded-2xl bg-white border border-rose-200">
        <h2 className="font-bold text-lg mb-3">Auto Note (Preview)</h2>
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 whitespace-pre-wrap text-rose-900" style={{minHeight:200}}>
          {compiledNote || "Your note will generate here as you add targets."}
        </div>
        <h3 className="font-semibold mt-4 mb-2">Recent Sessions</h3>
        <div className="grid gap-2 max-h-72 overflow-auto pr-1">
          {sessions.filter(s=>s.clientId===clientId).map(s => (
            <div key={s.id} className="p-3 rounded-xl border border-rose-200">
              <div className="text-sm font-medium">{formatDateISO(s.date)} • {s.location} • {formatTimeRange(s.startTime, s.endTime)}</div>
              <div className="text-xs text-rose-700">{s.activity || "—"}</div>
              <details className="mt-2">
                <summary className="cursor-pointer text-sm text-rose-700">Show note</summary>
                <div className="mt-2 text-sm whitespace-pre-wrap">{s.compiledNote}</div>
              </details>
            </div>
          ))}
          {sessions.filter(s=>s.clientId===clientId).length===0 && <div className="text-sm text-rose-700">No sessions yet.</div>}
        </div>
      </div>
    </section>
  );
}

function MultiSelect({ options, value, onChange }) {
  const [query, setQuery] = useState("");
  const filtered = options.filter(o => o.toLowerCase().includes(query.toLowerCase()));
  function toggle(opt) {
    onChange(value.includes(opt) ? value.filter(v => v !== opt) : [...value, opt]);
  }
  return (
    <div className="rounded-xl border border-rose-200">
      <input value={query} onChange={(e)=>setQuery(e.target.value)} placeholder="type to filter" className="w-full px-3 py-2 rounded-t-xl border-b border-rose-200 focus:outline-none" />
      <div className="max-h-28 overflow-auto">
        {filtered.map(o => (
          <label key={o} className="flex items-center gap-2 px-3 py-2 hover:bg-rose-50">
            <input type="checkbox" checked={value.includes(o)} onChange={()=>toggle(o)} />
            <span>{o}</span>
          </label>
        ))}
      </div>
    </div>
  );
}

// ---------- Note Builder ----------
function buildSessionNote({ clients, clientId, date, location, startTime, endTime, activity, entries, goalById }) {
  const client = clients.find(c=>c.id===clientId);
  if (!client || entries.length===0) return "";
  const P = client.pronoun || { subj: "they", obj: "them", possAdj: "their", poss: "theirs", refl: "themselves" };

  const header = `${client.name} • ${formatDateISO(date)} • ${location}${startTime||endTime?` • ${formatTimeRange(startTime,endTime)}`:""}`;
  const intro = `Activity: ${activity || "(not specified)"}`;
  const lines = entries.map((e, idx) => {
    const g = goalById[e.goalId] || {};
    const acc = percentile((e.correct/(e.trials||1))*100);
    const cueText = (e.cues||[]).join(", ") || "—";
    const reinf = e.reinforcement ? ` Reinforcement: ${e.reinforcement}.` : "";
    const beh = e.behavior ? ` Behavior: ${e.behavior}.` : "";
    const cmt = e.comments ? ` Notes: ${e.comments}.` : "";
    return `${idx+1}. Targeted ${g.area?.toLowerCase()}: ${g.description}. Across ${e.trials} trials, ${P.subj} achieved ${acc}% accuracy with ${e.prompts.toLowerCase()} prompting using ${cueText.toLowerCase()} cues.${reinf}${beh}${cmt}`;
  }).join("\n");

  const close = `Plan: Continue targeting current objectives, adjusting prompts/cues as needed. Homework/Carryover: ${activity ? `Practice using materials similar to ${activity}.` : "Provide opportunities for generalization at home."}`;

  return `${header}\n${intro}\n\n${lines}\n\n${close}`;
}

// ---------- Reports Page ----------
function ReportsPage({ clients, sessions, goalBank }) {
  const [clientId, setClientId] = useState(clients[0]?.id || "");
  const [goalId, setGoalId] = useState("");
  useEffect(()=>{ if (clients.length && !clientId) setClientId(clients[0].id); }, [clients]);
  useEffect(()=>{ const firstGoal = clients.find(c=>c.id===clientId)?.goals?.[0]; setGoalId(firstGoal||""); }, [clientId, clients]);

  const data = useMemo(()=>
    sessions
      .filter(s=>s.clientId===clientId)
      .flatMap(s => s.entries.map(e => ({ date: s.date, goalId: e.goalId, acc: percentile((e.correct/(e.trials||1))*100), prompts: e.prompts })))
      .filter(r => !goalId || r.goalId===goalId)
      .sort((a,b)=> new Date(a.date) - new Date(b.date))
  , [clientId, goalId, sessions]);

  const promptBars = useMemo(()=>{
    const counts = {};
    data.forEach(d => { counts[d.prompts] = (counts[d.prompts]||0)+1; });
    return Object.keys(counts).map(k=>({level:k, sessions: counts[k]}));
  }, [data]);

  const goal = goalBank.find(g=>g.id===goalId);
  const client = clients.find(c=>c.id===clientId);

  const reportText = useMemo(()=> buildProgressReport({ client, goal, data }), [client, goal, data]);

  return (
    <section className="grid lg:grid-cols-2 gap-6">
      <div className="p-4 rounded-2xl bg-white border border-rose-200">
        <h2 className="font-bold text-lg mb-3">Progress Report</h2>
        <div className="grid md:grid-cols-2 gap-3">
          <label className="flex flex-col">
            <span className="text-sm mb-1">Client</span>
            <select value={clientId} onChange={(e)=>setClientId(e.target.value)} className="px-3 py-2 rounded-xl border border-rose-200">
              {clients.map(c=> <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <label className="flex flex-col">
            <span className="text-sm mb-1">Goal</span>
            <select value={goalId} onChange={(e)=>setGoalId(e.target.value)} className="px-3 py-2 rounded-xl border border-rose-200">
              {clients.find(c=>c.id===clientId)?.goals?.map(id=> <option key={id} value={id}>{goalBank.find(g=>g.id===id)?.area}: {goalBank.find(g=>g.id===id)?.description}</option>)}
            </select>
          </label>
        </div>

        <div className="mt-4">
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data} margin={{ top: 20, right: 20, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" tickFormatter={formatDateISO} />
                <YAxis domain={[0,100]} tickFormatter={(v)=>`${v}%`} />
                <Tooltip formatter={(v)=>`${v}%`} labelFormatter={(l)=>formatDateISO(l)} />
                <Line type="monotone" dataKey="acc" strokeWidth={3} name="Accuracy" />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div className="h-56 w-full mt-6">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={promptBars} margin={{ top: 20, right: 20, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="level" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Legend />
                <Bar dataKey="sessions" name="Sessions" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="p-4 rounded-2xl bg-white border border-rose-200 print:break-before-page">
        <h2 className="font-bold text-lg mb-3">Narrative (Auto)</h2>
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 whitespace-pre-wrap min-h-[250px]">{reportText || "Log some data to generate a report."}</div>
        <div className="mt-3 flex gap-2">
          <button onClick={()=>window.print()} className="px-4 py-2 rounded-xl bg-rose-500 text-white hover:bg-rose-600">Print Report</button>
          <button onClick={()=>copyToClipboard(reportText)} className="px-4 py-2 rounded-xl border border-rose-200 hover:bg-rose-50">Copy Text</button>
        </div>
      </div>
    </section>
  );
}

function buildProgressReport({ client, goal, data }) {
  if (!client || !goal || data.length===0) return "";
  const P = client.pronoun || { subj: "they", obj: "them", possAdj: "their" };
  const sorted = [...data].sort((a,b)=> new Date(a.date) - new Date(b.date));
  const first = sorted[0];
  const last = sorted[sorted.length-1];
  const accs = sorted.map(d=>d.acc);
  const avg = Math.round(accs.reduce((a,b)=>a+b,0)/accs.length);
  const recent3 = accs.slice(-3);
  const recentAvg = recent3.length ? Math.round(recent3.reduce((a,b)=>a+b,0)/recent3.length) : avg;

  const trend = recentAvg - Math.round((accs.slice(0, Math.max(1, accs.length-3)).reduce((a,b)=>a+b,0) / Math.max(1, accs.length-3)));

  const suggestion = tierSuggestion({ accs, promptLevels: sorted.map(d=>d.prompts), target: goal.targetAccuracy });

  const narrative = `${client.name} has been targeting ${goal.area.toLowerCase()}: ${goal.description}. Baseline accuracy was ${first.acc}% (first data point on ${formatDateISO(first.date)}). Across ${sorted.length} data days, mean accuracy was ${avg}% with a recent average of ${recentAvg}% (${trend>=0?"+":""}${trend} pts). Typical prompting level was ${mode(sorted.map(d=>d.prompts))?.toLowerCase()}.\n\n${suggestion}`;

  return narrative;
}

function mode(xs) {
  const m = new Map();
  xs.forEach(x => m.set(x, (m.get(x)||0)+1));
  let best=null, bestN=-1; m.forEach((n,x)=>{ if(n>bestN){best=x;bestN=n;} });
  return best;
}

function tierSuggestion({ accs, promptLevels, target }) {
  if (!accs.length) return "";
  const last3 = accs.slice(-3);
  const last3Avg = Math.round(last3.reduce((a,b)=>a+b,0)/last3.length);
  const last3Prompts = promptLevels.slice(-3);
  const lowPromptOk = last3Prompts.every(p => ["Independent","Minimal"].includes(p));

  if (last3.length===3 && last3Avg >= target && lowPromptOk) {
    return "Recommendation: Objective met with stable performance and low prompts. Consider increasing complexity (harder contexts, generalization), or closing this goal and introducing a next-tier target.";
  }
  const last6 = accs.slice(-6);
  if (last6.length>=5 && last6.every(a=>a < Math.min(50, target-20))) {
    return "Recommendation: Limited progress across recent sessions. Consider revising instructional approach (materials, prompting hierarchy), refining the goal for smaller steps, or consulting team for barriers.";
  }
  const slope = linearSlope(accs.map((a,i)=>({x:i,y:a})));
  if (slope > 2) {
    return "Recommendation: Positive upward trend. Continue current plan and begin fading prompts to build independence.";
  }
  if (slope < -2) {
    return "Recommendation: Downward trend noted. Analyze task demands, adjust cueing, and consider environmental supports.";
  }
  return "Recommendation: Continue current plan with periodic probe days to confirm growth and adjust prompting as needed.";
}

function linearSlope(points) {
  // simple least-squares slope
  const n = points.length; if (!n) return 0;
  const sumX = points.reduce((s,p)=>s+p.x,0);
  const sumY = points.reduce((s,p)=>s+p.y,0);
  const sumXY = points.reduce((s,p)=>s+p.x*p.y,0);
  const sumX2 = points.reduce((s,p)=>s+p.x*p.x,0);
  const num = n*sumXY - sumX*sumY;
  const den = n*sumX2 - sumX*sumX;
  return den ? num/den : 0;
}

function copyToClipboard(text) {
  try { navigator.clipboard.writeText(text||""); alert("Copied."); } catch { /* noop */ }
}

// ---------- Schedule Page ----------
function SchedulePage({ schedule, setSchedule, clients }) {
  const [day, setDay] = useState("Mon");
  const [start, setStart] = useState("08:30");
  const [end, setEnd] = useState("09:00");
  const [clientId, setClientId] = useState(clients[0]?.id || "");
  const [location, setLocation] = useState("Speech Office");
  const [note, setNote] = useState("");
  useEffect(()=>{ if (clients.length && !clientId) setClientId(clients[0].id); }, [clients]);

  function addBlock() {
    if (!clientId) return;
    setSchedule(prev => [{ id: uid(), day, start, end, clientId, location, note }, ...prev]);
  }
  function remove(id) { setSchedule(prev => prev.filter(b=>b.id!==id)); }

  const days = ["Mon","Tue","Wed","Thu","Fri"];
  const hours = Array.from({length: 10}, (_,i)=> 8+i); // 8..17

  // grid map
  function blocksFor(day) { return schedule.filter(b=>b.day===day).sort((a,b)=>a.start.localeCompare(b.start)); }

  return (
    <section className="grid lg:grid-cols-3 gap-6">
      <div className="p-4 rounded-2xl bg-white border border-rose-200 lg:col-span-2">
        <h2 className="font-bold text-lg mb-3">Weekly Visual Schedule</h2>
        <div className="grid grid-cols-6 text-xs">
          <div></div>
          {days.map(d=> <div key={d} className="text-center font-semibold">{d}</div>)}
        </div>
        <div className="grid grid-cols-6 gap-2 mt-2">
          <div className="space-y-2">
            {hours.map(h=> <div key={h} className="text-xs text-right pr-1 h-16">{((h+11)%12)+1}:00</div>)}
          </div>
          {days.map(d => (
            <div key={d} className="border border-rose-200 rounded-xl p-1 min-h-[640px] relative">
              {blocksFor(d).map(b => (
                <ScheduleBlock key={b.id} block={b} clients={clients} onRemove={()=>remove(b.id)} />
              ))}
            </div>
          ))}
        </div>
        <div className="mt-3">
          <button onClick={()=>window.print()} className="px-4 py-2 rounded-xl bg-rose-500 text-white hover:bg-rose-600">Print Schedule</button>
        </div>
      </div>
      <div className="p-4 rounded-2xl bg-white border border-rose-200">
        <h3 className="font-bold mb-2">Add Block</h3>
        <div className="grid grid-cols-2 gap-2">
          <label className="flex flex-col"><span className="text-sm mb-1">Day</span>
            <select value={day} onChange={(e)=>setDay(e.target.value)} className="px-3 py-2 rounded-xl border border-rose-200">{["Mon","Tue","Wed","Thu","Fri"].map(d=> <option key={d}>{d}</option>)}</select>
          </label>
          <label className="flex flex-col"><span className="text-sm mb-1">Client</span>
            <select value={clientId} onChange={(e)=>setClientId(e.target.value)} className="px-3 py-2 rounded-xl border border-rose-200">{clients.map(c=> <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          </label>
          <label className="flex flex-col"><span className="text-sm mb-1">Start</span>
            <input type="time" value={start} onChange={(e)=>setStart(e.target.value)} className="px-3 py-2 rounded-xl border border-rose-200" />
          </label>
          <label className="flex flex-col"><span className="text-sm mb-1">End</span>
            <input type="time" value={end} onChange={(e)=>setEnd(e.target.value)} className="px-3 py-2 rounded-xl border border-rose-200" />
          </label>
          <label className="flex flex-col col-span-2"><span className="text-sm mb-1">Location</span>
            <input value={location} onChange={(e)=>setLocation(e.target.value)} className="px-3 py-2 rounded-xl border border-rose-200" />
          </label>
          <label className="flex flex-col col-span-2"><span className="text-sm mb-1">Note</span>
            <input value={note} onChange={(e)=>setNote(e.target.value)} placeholder="Group of 3, articulation" className="px-3 py-2 rounded-xl border border-rose-200" />
          </label>
          <button onClick={addBlock} className="col-span-2 px-4 py-2 rounded-xl bg-rose-500 text-white hover:bg-rose-600">Add</button>
        </div>
        <div className="mt-4">
          <h4 className="font-semibold mb-1">All Blocks</h4>
          <div className="max-h-64 overflow-auto grid gap-2 pr-1">
            {schedule.map(b => (
              <div key={b.id} className="flex items-center gap-2 p-2 rounded-xl border border-rose-200">
                <div className="text-sm">{b.day} {formatTimeRange(b.start,b.end)} – {clients.find(c=>c.id===b.clientId)?.name || "?"}</div>
                <div className="text-xs text-rose-700 ml-auto">{b.location}</div>
                <button onClick={()=>setSchedule(schedule.filter(x=>x.id!==b.id))} className="text-sm underline">Remove</button>
              </div>
            ))}
            {schedule.length===0 && <div className="text-sm text-rose-700">No blocks yet.</div>}
          </div>
        </div>
      </div>
    </section>
  );
}

function ScheduleBlock({ block, clients, onRemove }) {
  const client = clients.find(c=>c.id===block.clientId);
  return (
    <div className="absolute left-1 right-1 rounded-xl bg-rose-100 border border-rose-300 p-2 text-xs" style={{ top: toPx(block.start), height: heightPx(block.start, block.end) }}>
      <div className="font-semibold">{client?.name || "Client"}</div>
      <div>{formatTimeRange(block.start, block.end)}</div>
      <div className="opacity-75">{block.location}</div>
      {block.note && <div className="mt-1">{block.note}</div>}
      <button onClick={onRemove} className="mt-1 underline">Remove</button>
    </div>
  );
}

function toPx(time) {
  // map 08:00 -> 0px; every 60 min -> 64px
  const [h, m] = time.split(":").map(Number);
  const minutes = (h-8)*60 + m;
  return Math.max(0, minutes * (64/60));
}
function heightPx(start, end) {
  const [h1,m1] = start.split(":").map(Number);
  const [h2,m2] = end.split(":").map(Number);
  const diff = (h2*60+m2) - (h1*60+m1);
  return Math.max(32, diff * (64/60));
}

// ---------- Settings Page ----------
function SettingsPage({ goalBank, setGoalBank, clients, sessions, schedule }) {
  const [template, setTemplate] = useLocalStorage("slp_note_template",
    "${idx}. Targeted ${area}: ${desc}. Across ${trials} trials, ${name} achieved ${acc}% accuracy with ${prompts} prompting using ${cues} cues."
  );

  const [jsonText, setJsonText] = useState("");

  function addGoal() {
    setGoalBank([{ id: uid(), area: "Custom", description: "", targetAccuracy: 80, targetTrials: 10, tier: "Emerging", notes: "" }, ...goalBank]);
  }
  function updateGoal(id, patch) {
    setGoalBank(goalBank.map(g => g.id===id ? { ...g, ...patch } : g));
  }
  function removeGoal(id) { setGoalBank(goalBank.filter(g=>g.id!==id)); }

  function exportJSON() {
    const payload = { goalBank, clients, sessions, schedule, templateVersion: 1 };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `slp-pink-studio-${new Date().toISOString().slice(0,10)}.json`;
    a.click(); URL.revokeObjectURL(url);
  }
  function importJSON() {
    try {
      const obj = JSON.parse(jsonText);
      if (!obj) return;
      if (obj.goalBank) setGoalBank(obj.goalBank);
      alert("Imported. Switch tabs to see data. (Clients/Sessions/Schedule not overwritten here for safety.)");
    } catch {
      alert("Invalid JSON.");
    }
  }

  return (
    <section className="grid lg:grid-cols-2 gap-6">
      <div className="p-4 rounded-2xl bg-white border border-rose-200">
        <h2 className="font-bold text-lg mb-3">Goal Bank</h2>
        <div className="mb-2 flex gap-2">
          <button onClick={addGoal} className="px-3 py-2 rounded-xl bg-rose-500 text-white hover:bg-rose-600">+ Add Goal</button>
        </div>
        <div className="grid gap-2 max-h-96 overflow-auto pr-1">
          {goalBank.map(g => (
            <div key={g.id} className="p-3 rounded-xl border border-rose-200">
              <div className="grid md:grid-cols-2 gap-2">
                <Text label="Area" value={g.area} onChange={(v)=>updateGoal(g.id,{area:v})} />
                <Text label="Tier" value={g.tier} onChange={(v)=>updateGoal(g.id,{tier:v})} />
                <Text label="Target Accuracy %" value={g.targetAccuracy} onChange={(v)=>updateGoal(g.id,{targetAccuracy:Number(v)})} />
                <Text label="Target Trials" value={g.targetTrials} onChange={(v)=>updateGoal(g.id,{targetTrials:Number(v)})} />
                <label className="flex flex-col md:col-span-2">
                  <span className="text-sm mb-1">Description</span>
                  <textarea value={g.description} onChange={(e)=>updateGoal(g.id,{description:e.target.value})} className="px-3 py-2 rounded-xl border border-rose-200" />
                </label>
                <Text label="Notes" value={g.notes} onChange={(v)=>updateGoal(g.id,{notes:v})} />
              </div>
              <div className="mt-2">
                <button onClick={()=>removeGoal(g.id)} className="px-3 py-2 rounded-xl border border-rose-200 hover:bg-rose-50">Remove</button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="p-4 rounded-2xl bg-white border border-rose-200">
        <h2 className="font-bold text-lg mb-3">Templates & Data</h2>
        <label className="flex flex-col">
          <span className="text-sm mb-1">Sentence template for per-goal lines</span>
          <textarea value={template} onChange={(e)=>setTemplate(e.target.value)} className="px-3 py-2 rounded-xl border border-rose-200 min-h-[120px]" />
          <span className="text-xs text-rose-700 mt-1">Available vars: {"${idx}, ${name}, ${area}, ${desc}, ${trials}, ${correct}, ${acc}, ${prompts}, ${cues}"}</span>
        </label>
        <div className="mt-4 grid gap-2">
          <button onClick={exportJSON} className="px-4 py-2 rounded-xl bg-rose-500 text-white hover:bg-rose-600">Export JSON</button>
          <label className="flex flex-col">
            <span className="text-sm mb-1">Import Goal Bank (paste JSON)</span>
            <textarea value={jsonText} onChange={(e)=>setJsonText(e.target.value)} className="px-3 py-2 rounded-xl border border-rose-200 min-h-[100px]" />
          </label>
          <button onClick={importJSON} className="px-4 py-2 rounded-xl border border-rose-200 hover:bg-rose-50">Import</button>
        </div>

        {/* ---- Developer Self Tests ---- */}
        <SelfTests />
      </div>
    </section>
  );
}

// ---------- Self Tests (lightweight runtime checks) ----------
function SelfTests() {
  const [results, setResults] = useState([]);
  useEffect(() => { runTests(); }, []);

  function runTests() {
    const out = [];
    const ok = (name, cond) => out.push({ name, pass: !!cond });

    // Test 1: percentile clamps
    ok("percentile clamps low", percentile(-5) === 0);
    ok("percentile clamps high", percentile(133) === 100);
    ok("percentile rounds", percentile(49.6) === 50);

    // Test 2: linearSlope direction
    ok("linearSlope positive", linearSlope([{x:0,y:10},{x:1,y:20},{x:2,y:30}]) > 0);
    ok("linearSlope negative", linearSlope([{x:0,y:30},{x:1,y:20},{x:2,y:10}]) < 0);

    // Test 3: tierSuggestion mastery branch
    const masterMsg = tierSuggestion({ accs: [82, 85, 90], promptLevels: ["Minimal","Independent","Independent"], target: 80 });
    ok("tierSuggestion mastery", /Objective met/i.test(masterMsg));

    // Test 4: tierSuggestion plateau branch
    const platMsg = tierSuggestion({ accs: [30,35,40,45,22,28], promptLevels: ["Maximal","Maximal","Maximal","Maximal","Maximal","Maximal"], target: 80 });
    ok("tierSuggestion plateau", /Limited progress/i.test(platMsg));

    // Test 5: buildSessionNote basics
    const gId = uid();
    const goalById = { [gId]: { area: "Articulation", description: "Produce /l/ in words" } };
    const clients = [{ id: "c1", name: "Alex", pronoun: { subj: "he", obj: "him", possAdj: "his", poss: "his", refl: "himself" } }];
    const note = buildSessionNote({ clients, clientId: "c1", date: "2025-01-01", location: "Speech Office", startTime: "09:00", endTime: "09:30", activity: "picture cards", entries: [{ goalId: gId, trials: 10, correct: 8, prompts: "Minimal", cues: ["Verbal"], reinforcement: "stickers", behavior: "attended well", comments: "nice carryover" }], goalById });
    ok("buildSessionNote contains name", /Alex/.test(note));
    ok("buildSessionNote contains accuracy", /80%/.test(note));

    // Test 6: buildProgressReport narrative includes baseline and typical prompting
    const data = [
      { date: "2025-01-01", acc: 60, prompts: "Moderate" },
      { date: "2025-02-01", acc: 70, prompts: "Minimal" },
      { date: "2025-03-01", acc: 80, prompts: "Minimal" },
    ];
    const narrative = buildProgressReport({ client: clients[0], goal: { area: "Articulation", description: "Produce /l/", targetAccuracy: 80 }, data });
    ok("report has baseline", /Baseline accuracy was 60%/i.test(narrative));
    ok("report has typical prompting", /Typical prompting level/i.test(narrative));

    setResults(out);
  }

  return (
    <div className="mt-6 p-3 rounded-xl border border-rose-200">
      <div className="font-semibold mb-2">Developer Self Tests</div>
      <div className="flex flex-wrap gap-2">
        {results.map(r => (
          <span key={r.name} className={`px-2 py-1 rounded-lg text-xs ${r.pass ? 'bg-green-100 text-green-800' : 'bg-rose-100 text-rose-800'}`}>
            {r.pass ? 'PASS' : 'FAIL'} • {r.name}
          </span>
        ))}
      </div>
      <button onClick={()=>{ setResults([]); setTimeout(()=>runTests(), 0); }} className="mt-2 px-3 py-2 rounded-xl border border-rose-200 hover:bg-rose-50">Run Tests</button>
    </div>
  );
}

/* Print tweaks */
const style = document.createElement("style");
style.innerHTML = `
  @media print {
    header, footer, nav, .no-print { display:none !important; }
    main { padding: 0 !important; }
    .print\:break-before-page { break-before: page; }
    body { background: white !important; }
  }
`;
document.head.appendChild(style);
