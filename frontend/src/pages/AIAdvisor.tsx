import { useState, useRef, useEffect } from 'react';
import { Bot, Send, Loader, Sparkles, Trash2 } from 'lucide-react';
import { api } from '../api';

interface Msg { role: 'user'|'assistant'; content: string; }

const SUGGESTIONS = [
  "What's my biggest migration risk?",
  "How can I optimize my migration queue?",
  "Estimate ETA for 50GB migration",
  "What's needed for Copilot readiness?",
  "How do I fix permission errors?",
  "Explain workstation migration steps",
];

export default function AIAdvisor() {
  const [messages, setMessages] = useState<Msg[]>([
    { role:'assistant', content:"👋 Hi! I'm NexGate AI, your intelligent migration advisor.\n\nI can help you assess risks, optimize queues, troubleshoot errors, and plan migrations. What would you like to know?" }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior:'smooth' }); }, [messages]);

  const send = async (text?: string) => {
    const content = text || input.trim();
    if (!content || loading) return;
    setInput('');
    const updated: Msg[] = [...messages, { role:'user', content }];
    setMessages(updated);
    setLoading(true);
    try {
      const r = await api.aiChat(updated.slice(-10));
      setMessages([...updated, { role:'assistant', content: r.data.response }]);
    } catch {
      setMessages([...updated, { role:'assistant', content:'⚠️ AI service unavailable. Please check your connection.' }]);
    }
    setLoading(false);
  };

  const clear = () => setMessages([{ role:'assistant', content:"Chat cleared! How can I help with your migration?" }]);

  return (
    <div className="animate-fade">
      <div className="page-header">
        <div>
          <h1 className="page-title">AI Migration Advisor</h1>
          <p className="page-subtitle">Natural language answers to all your migration questions</p>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={clear}><Trash2 size={14}/>Clear chat</button>
      </div>

      <div className="page-content">
        <div className="grid-3 mb-4" style={{gridTemplateColumns:'1fr 1fr 1fr'}}>
          {[
            { icon:'🤖', title:'Powered by LLM', desc:'Groq free tier or local Ollama' },
            { icon:'🎯', title:'Context-Aware', desc:'Knows your jobs, risks, and connections' },
            { icon:'⚡', title:'Instant Answers', desc:'No manual log-reading required' },
          ].map(f => (
            <div key={f.title} className="card card-pad" style={{textAlign:'center'}}>
              <div style={{fontSize:24,marginBottom:6}}>{f.icon}</div>
              <div style={{fontWeight:700,fontSize:13,marginBottom:2}}>{f.title}</div>
              <div style={{fontSize:12,color:'var(--text-muted)'}}>{f.desc}</div>
            </div>
          ))}
        </div>

        <div className="card">
          {/* Suggestions */}
          {messages.length <= 1 && (
            <div style={{padding:'16px 20px 0',display:'flex',flexWrap:'wrap',gap:8}}>
              {SUGGESTIONS.map(s => (
                <button key={s} className="btn btn-secondary btn-sm" onClick={() => send(s)} style={{fontSize:12}}>
                  <Sparkles size={11}/>{s}
                </button>
              ))}
            </div>
          )}

          {/* Messages */}
          <div className="chat-messages" style={{minHeight:420}}>
            {messages.map((m,i) => (
              <div key={i} className={`chat-msg ${m.role}`}>
                {m.role==='assistant' && (
                  <div style={{display:'flex',alignItems:'center',gap:6,marginBottom:6,opacity:0.7}}>
                    <Bot size={13}/><span style={{fontSize:11,fontWeight:600}}>NexGate AI</span>
                  </div>
                )}
                <div style={{whiteSpace:'pre-wrap'}}>{m.content}</div>
              </div>
            ))}
            {loading && (
              <div className="chat-msg assistant" style={{display:'flex',alignItems:'center',gap:8}}>
                <Loader size={14} className="spinner"/><span style={{color:'var(--text-muted)'}}>Thinking...</span>
              </div>
            )}
            <div ref={bottomRef}/>
          </div>

          {/* Input */}
          <div className="chat-input-row">
            <input
              className="chat-input"
              placeholder="Ask anything about your migration..."
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key==='Enter' && !e.shiftKey && send()}
            />
            <button className="btn btn-primary" onClick={() => send()} disabled={!input.trim()||loading}>
              {loading ? <Loader size={15} className="spinner"/> : <Send size={15}/>}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
