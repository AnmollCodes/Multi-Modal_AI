
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Upload, FileText, CheckCircle, AlertCircle,
  Cpu, Eye, Layers, Zap, Download, RefreshCw, Command, MessageSquare
} from 'lucide-react';

const API_URL = 'http://localhost:8000';

// Axios Interceptor for Auth
axios.interceptors.request.use(config => {
  config.headers['x-api-key'] = 'multimodal-admin-key'; // In prod, get from Auth Context
  return config;
});

// Components
const GlassCard = ({ children, className = "" }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    className={`glass-panel rounded-xl p-6 ${className}`}
  >
    {children}
  </motion.div>
);

const StatusBadge = ({ status }) => {
  const colors = {
    QUEUED: 'bg-gray-500/20 text-gray-300 border-gray-500/50',
    PROCESSING: 'bg-blue-500/20 text-blue-300 border-blue-500/50',
    COMPLETED: 'bg-green-500/20 text-green-300 border-green-500/50',
    FAILED: 'bg-red-500/20 text-red-300 border-red-500/50'
  };

  return (
    <span className={`px-3 py-1 rounded-full text-xs font-mono border ${colors[status] || colors.QUEUED} flex items-center gap-2`}>
      {status === 'PROCESSING' && <RefreshCw className="w-3 h-3 animate-spin" />}
      {status}
    </span>
  );
};

const ChatInterface = ({ jobId }) => {
  const [messages, setMessages] = useState([
    { role: 'system', content: 'Ready to analyze this document. Ask me anything about figures, tables, or text!' }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = React.useRef(null);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async () => {
    if (!input.trim() || loading) return;

    const userMsg = input;
    setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setInput('');
    setLoading(true);

    try {
      const res = await axios.post(`${API_URL}/chat`, {
        query: userMsg,
        job_id: jobId
      });

      setMessages(prev => [...prev, { role: 'assistant', content: res.data.answer }]);
    } catch (err) {
      setMessages(prev => [...prev, { role: 'error', content: 'Failed to get answer. Please try again.' }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[80%] p-3 rounded-lg text-sm ${msg.role === 'user' ? 'bg-[var(--primary)] text-white' :
              msg.role === 'error' ? 'bg-red-500/20 text-red-200 border border-red-500/50' :
                'bg-[var(--surface)] text-gray-200 border border-[var(--border)]'
              }`}>
              {msg.content}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="bg-[var(--surface)] p-3 rounded-lg border border-[var(--border)]">
              <RefreshCw className="w-4 h-4 animate-spin text-[var(--primary)]" />
            </div>
          </div>
        )}
        <div ref={scrollRef} />
      </div>

      <div className="p-4 border-t border-[var(--border)] bg-[var(--surface)]">
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
            placeholder="Ask about revenue, figures, or specific details..."
            className="flex-1 bg-[#0a0f1d] border border-[var(--border)] rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-[var(--primary)] text-white"
          />
          <button
            onClick={sendMessage}
            disabled={loading}
            className="bg-[var(--primary)] p-2 rounded-lg hover:bg-blue-600 disabled:opacity-50 transition-colors"
          >
            <div className="w-5 h-5 flex items-center justify-center">➤</div>
          </button>
        </div>
      </div>
    </div>
  );
};

function App() {
  const [file, setFile] = useState(null);
  const [filePreview, setFilePreview] = useState(null);
  const [jobId, setJobId] = useState(null);
  const [status, setStatus] = useState(null);
  const [result, setResult] = useState(null);
  const [activeTab, setActiveTab] = useState('summary'); // summary, json, chat

  // File Handler
  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      const selected = e.target.files[0];
      setFile(selected);
      setFilePreview(URL.createObjectURL(selected));
      // Reset state
      setJobId(null);
      setStatus(null);
      setResult(null);
    }
  };

  // Upload Action
  const uploadDocument = async () => {
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    try {
      setStatus('UPLOADING');
      const res = await axios.post(`${API_URL}/upload`, formData);
      setJobId(res.data.job_id);
      setStatus('QUEUED');
    } catch (err) {
      console.error(err);
      setStatus('FAILED');
    }
  };

  // Poll Status
  useEffect(() => {
    if (!jobId || status === 'COMPLETED' || status === 'FAILED') return;

    const interval = setInterval(async () => {
      try {
        const res = await axios.get(`${API_URL}/status/${jobId}`);
        const newStatus = res.data.status;
        setStatus(newStatus);

        if (newStatus === 'COMPLETED') {
          const resultRes = await axios.get(`${API_URL}/results/${jobId}`);
          setResult(resultRes.data);
        } else if (newStatus === 'FAILED') {
          setResult({ error: res.data.error });
        }
      } catch (err) {
        console.error(err);
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [jobId, status]);

  return (
    <div className="flex h-screen w-screen bg-[var(--background)] text-white overflow-hidden">

      {/* LEFT PANEL: Document Viewer */}
      <div className="w-[60%] h-full flex flex-col p-6 border-r border-[var(--border)] relative bg-[var(--surface)]">

        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-600 rounded-lg">
              <Layers className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">DocIntel <span className="text-[var(--primary)]">AI</span></h1>
              <p className="text-xs text-[var(--text-muted)]">Multi-Modal Intelligence Engine</p>
            </div>
          </div>
          <div className="flex gap-4">
            {/* Stats or other tools could go here */}
          </div>
        </div>

        {/* Viewer Area */}
        <div className="flex-1 relative rounded-2xl overflow-hidden border border-[var(--border)] bg-[#0a0f1d] group">
          {/* Grid Background Effect */}
          <div className="absolute inset-0 opacity-20 pointer-events-none"
            style={{ backgroundImage: 'radial-gradient(#3b82f6 1px, transparent 1px)', backgroundSize: '24px 24px' }}>
          </div>

          {!filePreview ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <input
                type="file"
                id="file-upload"
                className="hidden"
                onChange={handleFileChange}
                accept="application/pdf,image/*"
              />
              <label htmlFor="file-upload" className="cursor-pointer group flex flex-col items-center">
                <motion.div
                  whileHover={{ scale: 1.1, rotate: 180 }}
                  transition={{ duration: 0.5 }}
                  className="w-24 h-24 rounded-full bg-[var(--surface)] border border-[var(--border)] flex items-center justify-center mb-6 shadow-2xl shadow-blue-900/20"
                >
                  <Upload className="w-8 h-8 text-[var(--primary)]" />
                </motion.div>
                <h3 className="text-2xl font-light mb-2">Drop your credentials</h3>
                <p className="text-[var(--text-muted)]">Upload PDFs, Invoices, or Scanned Images</p>
              </label>
            </div>
          ) : (
            <div className="w-full h-full relative">
              {/* This would be the PDF/Image Preview */}
              <iframe src={filePreview} className="w-full h-full border-none" title="Preview" />

              {/* Overlay Controls */}
              <div className="absolute top-4 right-4 flex gap-2">
                <button onClick={() => setFile(null) || setFilePreview(null)} className="p-2 bg-[var(--surface-glass)] backdrop-blur rounded-lg border border-[var(--border)] hover:bg-red-500/20 hover:border-red-500 transition-colors">
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Action Bar */}
        <div className="mt-6 flex justify-between items-center">
          <div className="flex items-center gap-4 text-sm text-[var(--text-muted)]">
            {file && (
              <span className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-blue-400" />
                {file.name}
              </span>
            )}
          </div>

          {file && !jobId && (
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={uploadDocument}
              className="bg-[var(--primary)] text-white px-8 py-3 rounded-lg font-medium shadow-lg shadow-blue-500/25 flex items-center gap-2"
            >
              <Zap className="w-4 h-4 fill-current" />
              Initialize Analysis
            </motion.button>
          )}
        </div>
      </div>

      {/* RIGHT PANEL: Intelligence */}
      <div className="w-[40%] h-full bg-[var(--background)] flex flex-col border-l border-[var(--border)]">

        {/* Tabs */}
        <div className="flex border-b border-[var(--border)] bg-[var(--surface)]">
          {['summary', 'json', 'rag'].map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 py-4 text-sm font-medium transition-colors relative ${activeTab === tab ? 'text-white' : 'text-[var(--text-muted)] hover:text-white'}`}
            >
              {tab.toUpperCase()}
              {activeTab === tab && (
                <motion.div layoutId="activeTab" className="absolute bottom-0 left-0 right-0 h-0.5 bg-[var(--primary)]" />
              )}
            </button>
          ))}
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-6 scrollbar-thin">
          <AnimatePresence mode="wait">

            {!jobId && (
              <motion.div
                initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                className="h-full flex flex-col items-center justify-center text-[var(--text-muted)] space-y-4"
              >
                <Cpu className="w-12 h-12 opacity-20" />
                <p>Awaiting Input Data...</p>
                {status === 'FAILED' && (
                  <div className="p-4 bg-red-500/10 border border-red-500/50 rounded-lg text-red-300 text-sm max-w-xs text-center">
                    Upload Failed. Please ensure the Backend (Port 8000) is running.
                  </div>
                )}
                {status === 'UPLOADING' && (
                  <div className="flex items-center gap-2 text-blue-400">
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    Uploading...
                  </div>
                )}
              </motion.div>
            )}

            {jobId && !result && (
              <div className="space-y-6">
                <GlassCard className="border-[var(--primary)]/30">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="font-semibold text-lg flex items-center gap-2">
                      <RefreshCw className="w-5 h-5 animate-spin text-[var(--primary)]" />
                      Processing Pipeline
                    </h3>
                    <StatusBadge status={status || 'INIT'} />
                  </div>
                  <div className="space-y-3">
                    {['Vision Agent', 'Text Agent', 'Fusion Agent', 'Validation Agent', 'Synthesis Agent'].map((step, i) => (
                      <div key={i} className="flex items-center gap-3 text-sm">
                        <div className={`w-2 h-2 rounded-full ${status === 'PROCESSING' ? 'bg-blue-500 animate-pulse' : 'bg-[var(--border)]'}`} />
                        <span className="text-gray-400">{step}</span>
                      </div>
                    ))}
                  </div>
                </GlassCard>
              </div>
            )}

            {result && activeTab === 'summary' && (
              <motion.div
                key="summary"
                initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                {/* Summary Card */}
                <GlassCard>
                  <h3 className="text-[var(--text-muted)] text-sm uppercase tracking-wider mb-2">High Level Summary</h3>
                  <p className="leading-relaxed text-gray-200">
                    {result.document_summary?.high_level_summary || "Analysis complete."}
                  </p>
                </GlassCard>

                {/* Key Values */}
                {result.pages?.[0]?.regions?.map((region, idx) => (
                  region.content?.structured_data?.key_values?.length > 0 && (
                    <div key={idx} className="space-y-2">
                      {region.content.structured_data.key_values.map((kv, kIdx) => (
                        <div key={kIdx} className="flex justify-between items-center p-3 rounded bg-[var(--surface)] border border-[var(--border)]">
                          <span className="text-sm text-gray-400">{kv.field}</span>
                          <span className="text-sm font-medium text-blue-300">{kv.value}</span>
                        </div>
                      ))}
                    </div>
                  )
                ))}

                {/* Validation Status */}
                <div className="p-4 rounded-lg bg-[var(--surface)] border border-[var(--border)] flex items-center gap-4">
                  {result.global_validation?.needs_human_review ? (
                    <AlertCircle className="w-6 h-6 text-yellow-500" />
                  ) : (
                    <CheckCircle className="w-6 h-6 text-green-500" />
                  )}
                  <div>
                    <h4 className="font-medium">Confidence Score: {(result.global_validation?.overall_confidence * 100).toFixed(0)}%</h4>
                    <p className="text-xs text-[var(--text-muted)]">{result.global_validation?.needs_human_review ? "Human Review Recommended" : "High Confidence Extraction"}</p>
                  </div>
                </div>
              </motion.div>
            )}

            {result && activeTab === 'json' && (
              <motion.div
                key="json"
                initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                className="h-full relative"
              >
                <pre className="text-xs font-mono bg-[#0d1117] p-4 rounded-lg overflow-auto h-full border border-[var(--border)] text-gray-300">
                  {JSON.stringify(result, null, 2)}
                </pre>
                <button className="absolute top-4 right-4 p-2 bg-[var(--surface)] border border-[var(--border)] rounded hover:bg-white/10"
                  onClick={() => {
                    const blob = new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url; a.download = 'extraction.json'; a.click();
                  }}>
                  <Download className="w-4 h-4" />
                </button>
              </motion.div>
            )}

            {activeTab === 'rag' && (
              <motion.div
                key="rag"
                initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                className="h-full flex flex-col"
              >
                {!jobId || !result ? (
                  <div className="h-full flex flex-col items-center justify-center text-center p-8 opacity-50">
                    <MessageSquare className="w-12 h-12 mb-4" />
                    <h3 className="text-lg font-medium">Chat with Document</h3>
                    <p className="text-sm">Please process a document first to start chatting.</p>
                  </div>
                ) : (
                  <ChatInterface jobId={jobId} />
                )}
              </motion.div>
            )}

          </AnimatePresence>
        </div>

      </div>
    </div>
  );
}

export default App;
