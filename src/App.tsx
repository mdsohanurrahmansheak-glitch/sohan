/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Mic, 
  MicOff, 
  Send, 
  Settings, 
  Terminal, 
  User, 
  Bot, 
  Cpu, 
  Volume2, 
  VolumeX,
  Globe,
  Sparkles,
  Search,
  Power,
  RefreshCw,
  FolderOpen
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { askOstad } from './lib/gemini';
import { useVoice } from './hooks/useVoice';
import { cn } from './lib/utils';

interface Message {
  role: 'user' | 'model';
  content: string;
  timestamp: Date;
  action?: string;
}

interface CommandLog {
  command: string;
  status: 'pending' | 'success' | 'failed';
  timestamp: Date;
  executionTime?: number;
  output?: string;
  error?: string;
}

export default function App() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [logs, setLogs] = useState<CommandLog[]>([]);
  const [isAutoSpeak, setIsAutoSpeak] = useState(true);
  const [activeLanguage, setActiveLanguage] = useState<'bn-BD' | 'en-US'>('bn-BD');
  const [isBackgroundMode, setIsBackgroundMode] = useState(false);
  
  const chatEndRef = useRef<HTMLDivElement>(null);
  const { isListening, transcript, isSpeaking, startListening, stopListening, speak, setLanguage } = useVoice();

  // Scroll to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Handle Transcript updates
  useEffect(() => {
    if (transcript) {
      const lowerTranscript = transcript.toLowerCase();
      // Expanded phonetic matches for "ostad koi re"
      const wakeWords = [
        'ostad koi re', 
        'ustad koi re', 
        'ostad kire', 
        'ওস্তাদ কই রে', 
        'ওস্তাদ কইরে',
        'ওস্তাদ কি খবর'
      ];
      
      const isWakeWordDetected = wakeWords.some(word => lowerTranscript.includes(word));

      if (isWakeWordDetected) {
        speak("Ji Ostad, ami eikhane! Bolun ki korte hobe?", 'bn-BD');
        
        // Add visual log for activation
        setLogs(prev => [{
          command: "Activation: Wake Word detected",
          status: 'success',
          timestamp: new Date()
        }, ...prev]);

        // If there's more in the transcript than just the wake word, process its remainder
        // For simplicity here, we'll just acknowledge and then handle the full transcript
        handleUserSubmit(transcript);
        return;
      }
      
      handleUserSubmit(transcript);
    }
  }, [transcript]);

  // Initial startup: Try to start listening for wake word
  useEffect(() => {
    const initVoice = setTimeout(() => {
      if (!isListening) {
        startListening();
      }
    }, 1000);
    return () => clearTimeout(initVoice);
  }, []);

  const handleUserSubmit = async (text: string) => {
    if (!text.trim() || isProcessing) return;

    const userMessage: Message = {
      role: 'user',
      content: text,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInputText('');
    setIsProcessing(true);

    // Call Gemini
    const history = messages.map(m => ({
      role: m.role,
      parts: [{ text: m.content }]
    }));

    const response = await askOstad(text, history);
    
    // Extract potential action
    const actionMatch = response.match(/```action\n([\s\S]*?)```/);
    const actionJson = actionMatch ? actionMatch[1] : undefined;
    const cleanResponse = response.replace(/```action\n[\s\S]*?```/, '').trim();

    const ostadMessage: Message = {
      role: 'model',
      content: cleanResponse,
      timestamp: new Date(),
      action: actionJson
    };

    setMessages(prev => [...prev, ostadMessage]);
    setIsProcessing(false);

    if (isAutoSpeak) {
      speak(cleanResponse, activeLanguage);
    }

    if (actionJson) {
      handleAction(actionJson);
    }
  };

  const handleAction = (actionStr: string) => {
    try {
      const action = JSON.parse(actionStr);
      const startTime = Date.now();
      
      setLogs(prev => [{
        command: action.command || 'System Operation',
        status: 'pending',
        timestamp: new Date()
      }, ...prev]);

      // Simulate execution
      const simulationDelay = 800 + Math.random() * 1200;
      setTimeout(() => {
        const endTime = Date.now();
        const success = Math.random() > 0.05; // 95% success rate
        
        setLogs(prev => prev.map((log, i) => i === 0 ? { 
          ...log, 
          status: success ? 'success' : 'failed',
          executionTime: endTime - startTime,
          output: success ? "Executed in secure sandbox environment." : undefined,
          error: success ? undefined : "System call interrupted or permission mismatch."
        } : log));
      }, simulationDelay);
    } catch (e) {
      console.error("Action parse error", e);
    }
  };

  const toggleVoice = () => {
    if (isListening) stopListening();
    else startListening();
  };

  return (
    <div className="min-h-screen bg-[#FFF7ED] text-[#431407] font-sans selection:bg-orange-200 overflow-hidden flex flex-col">
      {/* Top Header */}
      <header className="px-8 h-16 flex items-center justify-between bg-white border-b border-orange-100 shadow-sm sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="relative group">
            <div className="w-10 h-10 vibrant-gradient rounded-xl flex items-center justify-center shadow-md">
              <span className="text-white font-black text-xl leading-none pt-0.5">O</span>
            </div>
          </div>
          <div className="flex flex-col">
            <h1 className="text-xl font-extrabold tracking-tight text-orange-950 leading-none">Ostad <span className="text-orange-500 font-bold">AI</span></h1>
            <div className="flex items-center gap-1.5 mt-1">
              <div className="w-2 h-2 rounded-full bg-green-500"></div>
              <span className="text-[10px] uppercase font-extrabold tracking-[0.15em] text-green-700/60">System Ready</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-6">
          <div className="flex bg-orange-100/60 p-1 rounded-full border border-orange-200/50">
            <button 
              onClick={() => {
                setActiveLanguage('bn-BD');
                setLanguage('bn-BD');
              }}
              className={cn(
                "px-4 py-1.5 rounded-full text-[11px] font-extrabold tracking-wider transition-all",
                activeLanguage === 'bn-BD' ? "bg-white text-orange-950 shadow-sm" : "text-orange-700/50 hover:text-orange-950"
              )}
            >
              BN
            </button>
            <button 
              onClick={() => {
                setActiveLanguage('en-US');
                setLanguage('en-US');
              }}
              className={cn(
                "px-4 py-1.5 rounded-full text-[11px] font-extrabold tracking-wider transition-all",
                activeLanguage === 'en-US' ? "bg-white text-orange-950 shadow-sm" : "text-orange-700/50 hover:text-orange-950"
              )}
            >
              EN
            </button>
          </div>
          
          <button 
             onClick={() => setIsAutoSpeak(!isAutoSpeak)}
             className={cn(
               "p-2.5 rounded-xl transition-all duration-300",
               isAutoSpeak ? "bg-orange-100 text-orange-600 shadow-sm" : "bg-orange-50 text-orange-300"
             )}
          >
            {isAutoSpeak ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>

          <button className="p-2.5 hover:bg-orange-50 rounded-xl transition-colors text-orange-300">
            <Settings size={18} />
          </button>
        </div>
      </header>

      <main className="flex-1 flex overflow-hidden relative">
        {/* Left Sidebar: Command Hub */}
        <aside className="hidden lg:flex w-72 bg-white border-r border-orange-100 p-6 flex-col gap-8">
          <section>
            <div className="flex items-center gap-2 mb-4">
              <h2 className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-orange-400">System Command Hub</h2>
            </div>
            <div className="space-y-3">
              {[
                { icon: '📂', label: 'Organize Files', sub: 'Clean up Downloads', color: 'bg-blue-50 text-blue-500 border-blue-100' },
                { icon: '🌐', label: 'Smart Search', sub: 'Across all drives', color: 'bg-purple-50 text-purple-500 border-purple-100' },
                { icon: '⚙️', label: 'Optimization', sub: 'Clear Cache & Temp', color: 'bg-orange-50 text-orange-500 border-orange-100' },
              ].map((cmd) => (
                <div key={cmd.label} className="p-3 bg-white rounded-xl border border-orange-100 shadow-sm flex items-center gap-3 cursor-pointer group hover:border-orange-300 transition-all hover:shadow-md">
                  <div className={cn("w-9 h-9 rounded-lg flex items-center justify-center text-sm border", cmd.color)}>{cmd.icon}</div>
                  <div>
                    <p className="text-sm font-bold text-orange-950">{cmd.label}</p>
                    <p className="text-[10px] text-orange-800/40 font-bold uppercase tracking-wide">{cmd.sub}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="flex-1 overflow-hidden flex flex-col">
            <div className="flex items-center gap-2 mb-4">
              <h2 className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-orange-400">Activity Log</h2>
            </div>
            <div className="space-y-2 overflow-y-auto custom-scrollbar pr-2 flex-1">
              <AnimatePresence initial={false}>
                {logs.length === 0 ? (
                  <div className="h-full flex items-center justify-center border-2 border-dashed border-orange-100 rounded-2xl">
                    <p className="text-[10px] font-bold text-orange-800/20 uppercase tracking-widest">Awaiting Command...</p>
                  </div>
                ) : (
                  logs.map((log, i) => (
                    <motion.div 
                      key={log.timestamp.getTime()}
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="bg-white p-3 rounded-xl border border-orange-100/50 shadow-sm overflow-hidden"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-[11px] font-bold text-orange-900 truncate">{log.command}</span>
                        <div className={cn(
                          "w-1.5 h-1.5 rounded-full shrink-0",
                          log.status === 'success' ? "bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.4)]" : 
                          log.status === 'failed' ? "bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.4)]" :
                          "bg-orange-400 animate-pulse"
                        )} />
                      </div>
                      
                      <div className="mt-2 space-y-1.5">
                        <div className="flex justify-between items-center opacity-40 text-[9px] font-mono text-orange-950">
                           <span className="capitalize">{log.status}</span>
                           <span>{log.executionTime ? `${log.executionTime}ms` : '--'}</span>
                        </div>
                        
                        {(log.output || log.error) && (
                          <motion.div 
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            className={cn(
                              "text-[9px] p-2 rounded-lg font-mono break-words leading-tight",
                              log.status === 'success' ? "bg-green-50 text-green-700 border border-green-100" : "bg-red-50 text-red-700 border border-red-100"
                            )}
                          >
                            <span className="opacity-60 block mb-0.5 uppercase tracking-tighter">
                              {log.status === 'success' ? "Output" : "Error"}
                            </span>
                            {log.output || log.error}
                          </motion.div>
                        )}
                        
                        <div className="pt-1 text-[8px] text-orange-950/20 font-mono text-right">
                          {log.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit'})}
                        </div>
                      </div>
                    </motion.div>
                  ))
                )}
              </AnimatePresence>
            </div>
          </section>

          <section className="mt-auto">
            <div className="p-5 bg-orange-600 rounded-3xl text-white shadow-xl relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-24 h-24 bg-white/10 rounded-full -translate-y-12 translate-x-12 blur-2xl group-hover:bg-white/20 transition-colors"></div>
              <p className="text-[9px] uppercase font-black tracking-[0.2em] opacity-70 mb-1">Trigger Phrase</p>
              <p className="text-xl font-black italic tracking-tighter leading-none italic">"Ostad koi re"</p>
              <div className="mt-4 h-1.5 w-full bg-white/20 rounded-full overflow-hidden">
                <motion.div 
                   animate={{ width: isListening ? '100%' : '66%' }}
                   className="h-full bg-white" 
                />
              </div>
            </div>
          </section>
        </aside>

        {/* Main Interface */}
        <div className="flex-1 flex flex-col relative bg-[#FFFBEB]/30">
          <div className="flex-1 overflow-y-auto px-8 py-10 custom-scrollbar focus:outline-none">
            <div className="max-w-3xl mx-auto space-y-12 pb-32">
              
              {/* Centered Assistant Sphere */}
              {messages.length === 0 && (
                <div className="flex flex-col items-center justify-center py-20 text-center gap-10">
                  <div className="relative">
                    <motion.div 
                      animate={{ 
                        scale: isListening ? [1, 1.1, 1] : isProcessing || isSpeaking ? [1, 1.05, 1] : 1,
                        rotate: 360 
                      }}
                      transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
                      className="w-64 h-64 vibrant-gradient rounded-full blur-[70px] opacity-20 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
                    />
                    <motion.div 
                      animate={{ 
                        scale: isListening ? [1, 1.05, 1] : 1,
                      }}
                      transition={{ duration: 1.5, repeat: Infinity }}
                      className={cn(
                        "w-48 h-48 rounded-full vibrant-gradient flex items-center justify-center relative z-10 transition-all duration-500 shadow-2xl",
                        isListening ? "active-ring scale-105" : "shadow-orange-500/30"
                      )}
                    >
                      <Sparkles className="w-20 h-20 text-white" />
                    </motion.div>
                    
                    {isListening && (
                      <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 bg-white px-8 py-2.5 rounded-full shadow-2xl border border-orange-100 flex items-center gap-3">
                        <div className="flex gap-1">
                          {[1,2,3].map(i => (
                            <motion.div 
                              key={i}
                              animate={{ height: [4, 10, 4] }}
                              transition={{ duration: 0.5, repeat: Infinity, delay: i * 0.1 }}
                              className="w-1 bg-orange-600 rounded-full"
                            />
                          ))}
                        </div>
                        <span className="text-orange-600 font-extrabold text-sm tracking-tight text-nowrap">Listening...</span>
                      </div>
                    )}
                  </div>
                  
                  <div className="space-y-4">
                    <h2 className="text-5xl font-black text-orange-950 tracking-tight leading-[1.1]">
                      আমি আপনার ওস্তাদ!
                    </h2>
                    <p className="text-orange-900/60 text-xl font-bold max-w-lg leading-relaxed mx-auto italic font-serif">
                      "হুকুম করুন ওস্তাদ, আপনার পিসির সব কাজ কি এক নিমিষেই করে দিবো?"
                    </p>
                  </div>
                </div>
              )}

              {/* Messages */}
              <AnimatePresence>
                {messages.map((msg, idx) => (
                  <motion.div 
                    key={idx}
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={cn(
                      "flex gap-6",
                      msg.role === 'user' ? "flex-row-reverse" : "flex-row"
                    )}
                  >
                    <div className={cn(
                      "w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-lg border-2",
                      msg.role === 'user' ? "bg-white border-orange-100 text-orange-600" : "vibrant-gradient border-white/20 text-white"
                    )}>
                      {msg.role === 'user' ? <User size={22} strokeWidth={2.5} /> : <Bot size={22} strokeWidth={2.5} />}
                    </div>
                    <div className={cn(
                      "max-w-[75%] space-y-2",
                      msg.role === 'user' ? "text-right" : "text-left"
                    )}>
                      <div className={cn(
                        "rounded-[28px] px-7 py-5 text-base font-bold shadow-sm transition-all border outline outline-4 outline-transparent hover:outline-orange-100/30",
                        msg.role === 'user' 
                          ? "bg-white border-orange-100 text-orange-950 rounded-tr-none" 
                          : "bg-white border-orange-100 text-orange-950 rounded-tl-none"
                      )}>
                        <div className="prose prose-orange prose-sm max-w-none">
                          <ReactMarkdown>{msg.content}</ReactMarkdown>
                        </div>
                      </div>
                      <span className="text-[10px] text-orange-950/20 uppercase tracking-[0.2em] font-black px-1">
                        {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
              
              {isProcessing && (
                <div className="flex gap-6 animate-pulse">
                  <div className="w-12 h-12 rounded-2xl vibrant-gradient flex items-center justify-center shrink-0 shadow-lg border-2 border-white/20">
                    <Bot size={22} className="text-white" strokeWidth={2.5} />
                  </div>
                  <div className="bg-white border border-orange-100 px-7 py-5 rounded-[28px] rounded-tl-none shadow-sm">
                    <div className="flex gap-2">
                      <span className="w-2 h-2 bg-orange-400 rounded-full animate-bounce [animation-delay:-0.3s]" />
                      <span className="w-2 h-2 bg-orange-400 rounded-full animate-bounce [animation-delay:-0.15s]" />
                      <span className="w-2 h-2 bg-orange-400 rounded-full animate-bounce" />
                    </div>
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>
          </div>

          {/* Bottom Bar: Voice & Input */}
          <div className="absolute bottom-10 left-1/2 -translate-x-1/2 w-full max-w-3xl px-8">
            <div className="glass p-3.5 rounded-[40px] flex items-center gap-4 shadow-[0_40px_60px_-15px_rgba(67,20,7,0.1)] border-white/70">
              <button 
                onClick={toggleVoice}
                className={cn(
                  "p-4 rounded-[28px] transition-all duration-500 group relative shadow-lg border-2",
                  isListening 
                    ? "vibrant-gradient text-white border-white/20 active-ring scale-110" 
                    : "bg-white text-orange-600 border-orange-50 hover:bg-orange-50"
                )}
              >
                {isListening ? <MicOff size={26} strokeWidth={2.5} /> : <Mic size={26} strokeWidth={2.5} />}
              </button>
              
              <div className="flex-1 flex items-center px-4 h-full">
                <input 
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleUserSubmit(inputText)}
                  placeholder={isListening ? "Listening..." : "হুকুম করুন ওস্তাদ..."}
                  disabled={isProcessing}
                  className="w-full bg-transparent border-none focus:outline-none text-orange-950 text-lg font-bold placeholder:text-orange-950/20"
                />
              </div>

              <button 
                onClick={() => handleUserSubmit(inputText)}
                disabled={isProcessing || !inputText.trim()}
                className="w-16 h-16 vibrant-gradient text-white rounded-[32px] flex items-center justify-center shadow-xl border-2 border-white/10 transition-all hover:scale-105 active:scale-95 disabled:opacity-30 disabled:grayscale disabled:scale-100"
              >
                <Send size={24} strokeWidth={2.5} className="relative left-0.5" />
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* Mini Footer Stats */}
      <footer className="h-12 bg-white border-t border-orange-100 flex items-center justify-center gap-12 px-8 shrink-0">
        <div className="flex gap-10 text-[10px] font-black text-orange-300 uppercase tracking-[0.25em]">
          <span className="flex items-center gap-2 pr-10 border-r border-orange-50 last:border-0"><div className="w-1.5 h-1.5 bg-orange-400 rounded-full" />CPU 12%</span>
          <span className="flex items-center gap-2 pr-10 border-r border-orange-50 last:border-0"><div className="w-1.5 h-1.5 bg-orange-400 rounded-full" />RAM 4.2GB</span>
          <span className="flex items-center gap-2 last:border-0"><div className="w-1.5 h-1.5 bg-green-500 rounded-full shadow-[0_0_8px_rgba(34,197,94,0.3)]" />WIFI STABLE</span>
        </div>
      </footer>

      <style dangerouslySetInnerHTML={{ __html: `
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.05);
          border-radius: 10px;
        }
        @keyframes subtle-glow {
          0%, 100% { opacity: 0.5; }
          50% { opacity: 1; }
        }
      `}} />
    </div>
  );
}
