import { useEffect, useState } from "react";
import { Card, Button, TabNav, FieldRow, Select, IconWarn, IconInfo, IconHelp } from "./components/ui";
import SelectNative from "./components/SelectNative";
import api from "./api";
// eslint-disable-next-line @typescript-eslint/no-unused-vars
import { ResponsiveContainer, Bar, XAxis, YAxis, Tooltip, Legend, LineChart, Line } from "recharts";
import "./index.css";
import Chat, { type ChatMessage } from "./components/Chat";

type Digest = { date:string; newFilings:number; highlights:{title:string;detail:string;severity:'warning'|'info'}[]; };
type SentimentPoint = { section:string; positive:number; neutral:number; negative:number; };
type NegSentence = { sentenceId:number; section:string; page:number; text:string; };
type EntitiesResp = { topOrgs:{name:string; count:number}[]; topGeos:{name:string; count:number}[]; };
type Meta = { banks: string[]; quarters: string[] };
type Topic = { topicId: number; label: string; count: number };
type TopicsResp = { bank: string; quarter: string; topics: Topic[] };

function QaCard({ bank, quarter }:{ bank:string; quarter:string }) {
  const [msgs, setMsgs] = useState<ChatMessage[]>([
    { id: "q1", role: "user", content: `What did ${bank} say about CRE provisioning in ${quarter}?` },
    {
      id: "a1",
      role: "assistant",
      content: "HSBC reported increased provisioning requirements for CRE, driven by higher defaults and market pressures.",
      citations: [{ text: "HSBC_Q2_2025, Q&A, p.17" }],
    },
  ]);
  const [sending, setSending] = useState(false);

  const onSend = async (text: string) => {
    const id = crypto.randomUUID();
    setMsgs(m => [...m, { id, role: "user", content: text }]);
    setSending(true);
    try {
      // const res = await api.ask(text, bank, quarter);
      await new Promise(r => setTimeout(r, 600));
      setMsgs(m => [...m, {
        id: crypto.randomUUID(),
        role: "assistant",
        content: "They indicated CRE provisioning increased vs prior quarter due to continued office sector stress.",
        citations: [{ text: `${bank}_${quarter}, CFO Remarks, p.9` }],
      }]);
    } finally {
      setSending(false);
    }
  };

  return (
    <Card title="Ask a Question">
      <Chat messages={msgs} onSend={onSend} isSending={sending} />
    </Card>
  );
}

export default function App(){
  //const bank="HSBC", quarter="2025Q2";
  const [meta, setMeta] = useState<Meta | null>(null);
  const [selectedBank, setSelectedBank] = useState<string>("");
  const [selectedQuarter, setSelectedQuarter] = useState<string>("");
  const [digest,setDigest]=useState<Digest|null>(null);
  const [sent,setSent]=useState<{series:SentimentPoint[];topNegatives:NegSentence[]}|null>(null);
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [ent,setEnt]=useState<EntitiesResp|null>(null);
  const [tab,setTab]=useState("sentiment");
  const [selectedTopic, setSelectedTopic] = useState<Topic | null>(null);
  const [topicRep, setTopicRep] = useState<string>("");
  const [topics, setTopics] = useState<Topic[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [section, setSection] = useState<string | undefined>(undefined);
  type TrendPoint = { quarter: string; value: number };
  const [place, setPlace] = useState<string>("");           // selected geography for trend
  const [trend, setTrend] = useState<TrendPoint[]>([]);

  const onSelectTopic = async (t: Topic) => {
    setSelectedTopic(t);
    const r = await api.getTopicRepresentatives(selectedBank, selectedQuarter, t.topicId);
    setTopicRep(r?.data?.sentences?.[0]?.text ?? ""); // first representative
  };
  // load metadata + digest at start
  useEffect(()=>{
    api.getMetadata().then((m: Meta) => {
      setMeta(m);
      setSelectedBank(m.banks[0] ?? "");
      setSelectedQuarter(m.quarters[0] ?? "");
      setEnt(null); // reset entities when meta changes      
    });
    api.getDigest().then(setDigest);
  },[]);

  // when bank/quarter change, fetch dependent data
  useEffect(()=>{
   
    if (!selectedBank || !selectedQuarter) return;

    // series + default negatives
    api.getSentiment(selectedBank, selectedQuarter).then(r =>
      setSent({ series: r.series, topNegatives: r.topNegatives })
    );

    // if a section is selected, pull sentences for that section
    if (section) {
      api.getSentences(selectedBank, selectedQuarter, section, "negative", 20)
        .then(rows => setSent(prev => prev ? ({ ...prev, topNegatives: rows }) : null));
    }
      
       // NEW: topics
    api.getTopics(selectedBank, selectedQuarter)
      .then((r: TopicsResp) => setTopics(r.topics ?? []));
    // topics call can be added similarly if you render it

    api.getEntities(selectedBank, selectedQuarter).then((r: EntitiesResp) => {
      setEnt({ topOrgs: r.topOrgs, topGeos: r.topGeos });
      // default place = first top geo (if not already chosen)
      const first = r.topGeos?.[0]?.name;
      setPlace(p => p || first || "");
    });

  },[selectedBank, selectedQuarter, section]);

  // fetch trend whenever (selectedBank, place) change
  useEffect(()=>{
    if(!selectedBank || !place) return;
    // Use the selectedQuarter as "latest" to anchor the 6-quarter window
    api.getEntityTrend(selectedBank, place, 6, selectedQuarter).then((r: { series: TrendPoint[] })=>{
      setTrend(r.series ?? []);
    });
  },[selectedBank, selectedQuarter, place]);

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="px-6 py-4 bg-white shadow-sm border-b border-gray-200">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-semibold">Supervisory Insights</h1>

          {/* Global selectors in header (optional) */}
          <div className="flex items-center gap-3">
            <SelectNative
              options={(meta?.banks ?? []).map(b => ({label:b, value:b}))}
              value={selectedBank}
              onChange={setSelectedBank}
            />
            <SelectNative
              options={(meta?.quarters ?? []).map(q => ({label:q, value:q}))}
              value={selectedQuarter}
              onChange={setSelectedQuarter}
            />
          </div>
        </div>
      </header>

      <main className="p-6 grid grid-cols-12 gap-6 auto-rows-fr">
        {/* Morning Digest */}
        <div className="col-span-4">
          <Card title="Morning Digest" subtitle={`Today, ${new Date().toLocaleDateString(undefined,{weekday:'short', day:'numeric', month:'short', year:'numeric'})}`}>
            {!digest ? <p className="text-gray-500">Loading…</p> : (
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm">
                  <IconWarn /><span className="text-gray-800">{digest.newFilings} filings processed overnight</span>
                </div>
                {digest.highlights?.map((h,i)=>(
                  <div key={i} className="flex items-start gap-2 text-sm">
                    {h.severity==='warning' ? <IconHelp/> : <IconInfo/>}
                    <div>
                      <div className="font-medium">{h.title}:</div>
                      <div className="text-gray-600">{h.detail}</div>
                    </div>
                  </div>
                ))}
                <div className="flex gap-2">
                  <Button>View {selectedBank} {selectedQuarter}</Button>
                  <Button variant="outline">Compare Banks</Button>
                </div>
              </div>
            )}
          </Card>
        </div>
        {/* Bank Q Dashboard with Tabs */}
        <div className="col-span-5">
          <Card title={`${selectedBank || "—"} – ${selectedQuarter || "—"}`}>
            <TabNav
              tabs={[
                {key:"sentiment",label:"Sentiment"},
                {key:"entities", label:"Entities"},
                {key:"topics",   label:"Topics"},
                {key:"docs",     label:"Documents"},
                {key:"notes",    label:"Notes"},
              ]}
              value={tab}
              onChange={setTab}
            />
            <div className="px-5 pt-4">
              {tab==="sentiment" && (
                <>
                  <FieldRow>
                    <span className="text-sm text-gray-700">Section</span>
                    <Select label="All"/>
                    <Select label="POS/NEU/NEG"/>
                    <Button variant="ghost" className="ml-auto">Filters</Button>
                    <Button variant="outline">View</Button>
                  </FieldRow>

                  <div className="mt-4">
                    <h4 className="text-sm font-medium text-gray-700 mb-2">Negative Sentences</h4>
                    <ul className="divide-y divide-gray-200">
                      {(sent?.topNegatives ?? []).map(s=>(
                        <li key={s.sentenceId} className="py-2 text-sm flex gap-2 items-start">
                          <span className="text-gray-500 shrink-0">{s.section}</span>
                          <span className="text-gray-800 line-clamp-1">{s.text}</span>
                          <a className="text-indigo-600 ml-auto">View</a>
                        </li>
                      ))}
                    </ul>
                    <div className="flex gap-2 mt-3">
                      <Button variant="outline">Export CSV</Button>
                      <Button variant="ghost">Save Note</Button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </Card>
        </div>

        {/* Entities Card */}
        <div className="col-span-3">
          <Card title={`Entities – ${selectedBank} ${selectedQuarter}`}>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <h4 className="text-sm font-medium mb-2">Top Entities</h4>
                <div className="space-y-3">
                  {(ent?.topOrgs ?? []).map((e, i) => {
                    // pick a color per index
                    const colors = ["bg-blue-500", "bg-green-500", "bg-red-500", "bg-yellow-500"];
                    const color = colors[i % colors.length];

                    // normalize width vs max
                    const max = Math.max(...(ent?.topOrgs?.map(o => o.count) ?? [1]));
                    const width = `${(e.count / max) * 100}%`;

                    return (
                      <div key={i}>
                        <div className="flex justify-between text-sm mb-1">
                          <span className="font-medium text-gray-700">{e.name}</span>
                          <span className="text-gray-600">{e.count}</span>
                        </div>
                        <div className="w-full h-2 bg-gray-200 rounded">
                          <div className={`h-2 rounded ${color}`} style={{ width }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <h4 className="text-sm font-medium mb-2">Top Geographies</h4>
                <div className="space-y-3">
                  {(ent?.topGeos ?? []).map((e, i, arr) => {
                    const palette = ["bg-cyan-500", "bg-indigo-500", "bg-emerald-500", "bg-rose-500", "bg-amber-500"];
                    const color = palette[i % palette.length];

                    // normalize width against the maximum in the list
                    const max = Math.max(...arr.map(g => g.count || 0), 1);
                    const width = `${Math.round((e.count / max) * 100)}%`;

                    return (
                      <div key={i}>
                        <div className="flex items-center justify-between text-sm mb-1">
                          <span className="font-medium text-gray-700">{e.name}</span>
                          <span className="text-gray-600">{e.count}</span>
                        </div>
                        <div className="w-full h-2 bg-gray-200 rounded">
                          <div className={`h-2 rounded ${color}`} style={{ width }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div></div>

            <div className="mt-4">
              <div className="flex items-center justify-between mb-1">
                <p className="text-sm text-gray-600">
                  Trendline on&nbsp;
                  <span className="font-medium">“{place || "—"}”</span>
                  &nbsp;(last 6 quarters)
                </p>

                {/* Simple selector for place */}
                <select
                  value={place}
                  onChange={e => setPlace(e.target.value)}
                  className="border border-gray-300 rounded-md text-xs px-2 py-1 bg-white"
                >
                  {(ent?.topGeos ?? []).map(g => (
                    <option key={g.name} value={g.name}>{g.name}</option>
                  ))}
                </select>
              </div>

              <div className="h-24 bg-white border border-gray-200 rounded-md">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={trend}>
                    <XAxis dataKey="quarter" hide />
                    <YAxis hide />
                    <Tooltip />
                    <Line type="natural" dataKey="value" stroke="#2563eb" strokeWidth={2} dot={false}/>
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="flex gap-2 mt-3">
              <Button variant="outline">Drill into Sentences</Button>
              <Button variant="outline">Compare Across Banks</Button>
            </div>
          </Card>
        </div>

        {/* Topics */}
        <div className="col-span-4">
          <Card title={`Topics – ${selectedBank} ${selectedQuarter}`} subtitle="(BERTopic)">
            <TopicsBubbles
              topics={topics}
              onSelect={onSelectTopic}   // <--- USE IT HERE
            />


            <div className="mt-4">
              <p className="text-sm font-medium mb-1">Representative</p>
              {selectedTopic ? (
                <p className="text-sm text-gray-700">
                  {topicRep || "Select a bubble to load representative sentences."}
                </p>
              ) : (
                <p className="text-sm text-gray-500">Select a topic bubble to view an example sentence.</p>
              )}
            </div>
          </Card>
        </div>

        {/* Q&A */}
        <div className="col-span-4">
          
            <QaCard bank={selectedBank} quarter={selectedQuarter} />
          
        </div>

        {/* PDF snippet */}
        <div className="col-span-4">
          <Card title="HSBC_Q2_2025 pdf (Page 17)">
            <div className="h-28 border border-gray-200 rounded-md bg-[#fbfbfb] flex items-center px-4">
              <p className="text-sm text-gray-800">
                <mark className="bg-yellow-200 rounded px-1">Commercial real estate exposures</mark> continue to require provisioning, especially in Hong Kong.
              </p>
            </div>
            <div className="text-sm text-gray-600 mt-2">Snippet · Stubb</div>
            <div className="flex gap-2 mt-3">
              <Button variant="outline">Add Note</Button>
              <Button variant="outline">Tag: CRE Risk</Button>
              <Button variant="ghost">Go Back</Button>
            </div>
          </Card>
        </div>

      </main>
    </div>
  );
}

/* helper for bubbles */
// Removed unused Bubble function as it was not being utilized in the code.

function TopicsBubbles({
  topics,
  onSelect
}:{
  topics: { topicId:number; label:string; count:number }[];
  onSelect?: (t:{ topicId:number; label:string; count:number }) => void;
}) {
  if (!topics || topics.length === 0) {
    return <p className="text-sm text-gray-500">No topics for this selection.</p>;
  }

  // size scale based on count
  const counts = topics.map(t => t.count);
  const min = Math.min(...counts);
  const max = Math.max(...counts);
  const sizeFor = (c:number) => {
    if (max === min) return 96; // all equal
    // scale between 80px and 140px
    const minPx = 80, maxPx = 140;
    return Math.round(minPx + ((c - min) / (max - min)) * (maxPx - minPx));
  };

  const colors = ["#38bdf8","#60a5fa","#818cf8","#34d399","#f472b6","#f59e0b"];

  return (
    <div className="flex flex-wrap gap-4 items-end">
      {topics.map((t, i) => {
        const size = sizeFor(t.count);
        const color = colors[i % colors.length];
        return (
          <button
            key={t.topicId}
            onClick={()=> onSelect?.(t)}
            className="focus:outline-none"
            title={`${t.label} (${t.count})`}
            style={{ width:size, height:size }}
          >
            <div
              className="rounded-full flex items-center justify-center text-white shadow"
              style={{ backgroundColor: color, width: size, height: size }}
            >
              <div className="text-center px-3">
                <div className="text-[13px] font-semibold leading-tight line-clamp-2">{t.label}</div>
                <div className="text-xs opacity-90 mt-1">{t.count} sentences</div>
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}

