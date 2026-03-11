"use client";

import { useState, useEffect, useRef } from "react";
import Image from "next/image";

export default function Home() {
  const isServer = typeof window === "undefined";
  
  // States
  const [darkMode, setDarkMode] = useState(true); // Default dark mode như Gemini
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedModel, setSelectedModel] = useState("@cf/meta/llama-3-8b-instruct");
  const [thinkingMode, setThinkingMode] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [expandedThinking, setExpandedThinking] = useState({});
  const messagesEndRef = useRef(null);

  // Models
  const models = [
    { id: "@cf/meta/llama-3-8b-instruct", name: "Llama 3.1 8B", description: "Nhanh & cân bằng" },
    { id: "@cf/qwen/qwen2.5-coder-32b-instruct", name: "Qwen 2.5 Coder", description: "Chuyên code" },
    { id: "@cf/qwen/qwen3-30b-a3b-fp8", name: "Qwen 3 30B A3B", description: "Mạnh mẽ, đa năng" },
    { id: "@cf/deepseek-ai/deepseek-r1-distill-qwen-32b", name: "DeepSeek R1", description: "Reasoning tốt" },
  ];

  // Load from localStorage
  useEffect(() => {
    if (isServer) return;
    
    const savedTheme = localStorage.getItem("theme");
    if (savedTheme) setDarkMode(savedTheme === "dark");
    
    const savedMessages = localStorage.getItem("chatMessages");
    if (savedMessages) {
      try {
        setMessages(JSON.parse(savedMessages));
      } catch (_) {
        setMessages([]);
      }
    }
  }, [isServer]);

  // Save to localStorage
  useEffect(() => {
    if (isServer) return;
    localStorage.setItem("theme", darkMode ? "dark" : "light");
    document.documentElement.classList.toggle("dark", darkMode);
  }, [darkMode, isServer]);

  useEffect(() => {
    if (isServer) return;
    localStorage.setItem("chatMessages", JSON.stringify(messages));
  }, [messages, isServer]);

  // Auto scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isGenerating]);

  const clearHistory = () => {
    setMessages([]);
    if (!isServer) localStorage.removeItem("chatMessages");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!input.trim() || isGenerating) return;

    const userMessage = { id: Date.now(), role: "user", content: input };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsGenerating(true);

    try {
      const systemPrompt = thinkingMode 
        ? "Bạn là trợ lý AI hữu ích. Hãy suy nghĩ từng bước logic trước khi trả lởi. Trả lờ bằng tiếng Việt."
        : "Bạn là trợ lý AI hữu ích. Trả lờ bằng tiếng Việt, rõ ràng và ngắn gọn.";

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [
            { role: "system", content: systemPrompt },
            userMessage
          ],
          model: selectedModel,
        }),
      });

      if (!response.ok) throw new Error("API call failed");

      const data = await response.json();
      const content = data.response || data.result?.response || "Xin lỗi, tôi không thể trả lờ lúc này.";
      
      // Parse thinking from API response (Qwen3 has reasoning_content field)
      let finalContent = content;
      let thinkingContent = data.reasoning || null;
      
      // If no reasoning from API, try to parse from content (<think> tags, etc.)
      if (!thinkingContent) {
        // Handle <think> tags (case insensitive, with optional whitespace)
        const thinkMatch = content.match(/<think\s*>([\s\S]*?)<\/think\s*>/i);
        if (thinkMatch) {
          thinkingContent = thinkMatch[1].trim();
          finalContent = content.replace(/<think\s*>[\s\S]*?<\/think\s*>/i, "").trim();
        } 
        // Handle "Suy nghĩ:" or "Thinking:" format
        else if (thinkingMode && (content.includes("Suy nghĩ:") || content.includes("Thinking:"))) {
          const parts = content.split(/(?:Suy nghĩ:|Thinking:)/i);
          if (parts.length > 1) {
            thinkingContent = parts[1].split(/(?:Trả lờ:|Answer:|Kết quả:)/i)[0]?.trim();
            finalContent = parts[1].split(/(?:Trả lờ:|Answer:|Kết quả:)/i)[1]?.trim() || content;
          }
        }
      }
      
      // Clean up empty content
      if (!finalContent && thinkingContent) {
        finalContent = "(AI đã suy nghĩ xong)";
      }

      const assistantMessage = {
        id: Date.now() + 1,
        role: "assistant",
        content: finalContent,
        thinking: thinkingContent,
        model: selectedModel,
      };
      
      setMessages((prev) => [...prev, assistantMessage]);
    } catch (error) {
      setMessages((prev) => [...prev, {
        id: Date.now() + 1,
        role: "assistant",
        content: "❌ Có lỗi xảy ra khi gọi API. Vui lòng kiểm tra cấu hình .env.",
      }]);
    } finally {
      setIsGenerating(false);
    }
  };

  const toggleThinking = (msgId) => {
    setExpandedThinking((prev) => ({ ...prev, [msgId]: !prev[msgId] }));
  };

  const bgColor = darkMode ? "bg-[#1e1f20]" : "bg-white";
  const sidebarBg = darkMode ? "bg-[#0d0d0d]" : "bg-gray-50";
  const textColor = darkMode ? "text-gray-100" : "text-gray-800";
  const secondaryText = darkMode ? "text-gray-400" : "text-gray-500";
  const inputBg = darkMode ? "bg-[#2d2d2e]" : "bg-gray-100";
  const borderColor = darkMode ? "border-gray-700" : "border-gray-200";
  const userBubble = "bg-[#8ab4f8] text-gray-900";
  const aiBubble = darkMode ? "bg-[#2d2d2e] text-gray-100" : "bg-white text-gray-800";

  return (
    <div className={`flex h-screen ${bgColor} ${textColor} transition-colors duration-300 overflow-hidden`}>
      {/* Sidebar */}
      <aside className={`
        fixed lg:static inset-y-0 left-0 z-50 w-72 ${sidebarBg} border-r ${borderColor}
        transform transition-transform duration-300 ease-in-out
        ${sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}
      `}>
        <div className="flex flex-col h-full">
          {/* Sidebar Header */}
          <div className="p-4 flex items-center justify-between">
            <button 
              onClick={clearHistory}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg ${darkMode ? "hover:bg-gray-800" : "hover:bg-gray-200"} transition-colors`}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              <span className="text-sm font-medium">Cuộc trò chuyện mới</span>
            </button>
            <button 
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-2 rounded-lg hover:bg-gray-700"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Chat History */}
          <div className="flex-1 overflow-y-auto px-3 py-2 space-y-1">
            <div className={`text-xs font-medium ${secondaryText} px-3 py-2`}>Gần đây</div>
            {messages.length > 0 ? (
              <div className={`p-3 rounded-lg ${darkMode ? "bg-gray-800/50" : "bg-gray-100"} cursor-pointer`}>
                <div className="text-sm truncate">{messages[0]?.content?.slice(0, 30)}...</div>
              </div>
            ) : (
              <div className={`text-sm ${secondaryText} px-3`}>Chưa có cuộc trò chuyện</div>
            )}
          </div>

          {/* Sidebar Footer */}
          <div className={`p-4 border-t ${borderColor}`}>
            <button className={`flex items-center gap-3 w-full px-3 py-2 rounded-lg ${darkMode ? "hover:bg-gray-800" : "hover:bg-gray-200"}`}>
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-sm font-bold">
                U
              </div>
              <span className="text-sm">User</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className={`flex items-center justify-between px-4 py-3 border-b ${borderColor}`}>
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg hover:bg-gray-700/50"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full overflow-hidden">
                <Image src="/logo.jpg" alt="AI" width={32} height={32} className="w-full h-full object-cover" />
              </div>
              <h1 className="text-lg font-medium">Quoc Loi AI Chat</h1>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <button
              onClick={() => setDarkMode(!darkMode)}
              className={`p-2 rounded-lg ${darkMode ? "hover:bg-gray-700" : "hover:bg-gray-200"} transition-colors`}
            >
              {darkMode ? (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
              ) : (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                </svg>
              )}
            </button>
          </div>
        </header>

        {/* Chat Area */}
        <div className="flex-1 overflow-y-auto">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center px-4">
              <div className="text-center space-y-4">
                <div className="w-16 h-16 mx-auto rounded-full overflow-hidden">
                  <Image src="/logo.jpg" alt="AI" width={64} height={64} className="w-full h-full object-cover" />
                </div>
                <h2 className="text-2xl font-light">Tôi có thể giúp gì cho bạn?</h2>
                <div className="flex flex-wrap justify-center gap-2 max-w-2xl">
                  {["Viết code", "Giải thích khái niệm", "Phân tích dữ liệu", "Sáng tạo nội dung"].map((item) => (
                    <button
                      key={item}
                      onClick={() => setInput(item)}
                      className={`px-4 py-2 rounded-full text-sm ${darkMode ? "bg-gray-800 hover:bg-gray-700" : "bg-gray-100 hover:bg-gray-200"} transition-colors`}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="max-w-3xl mx-auto py-6 px-4 space-y-6">
              {messages.map((msg) => (
                <div key={msg.id} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                  <div className={`flex gap-3 max-w-[85%] ${msg.role === "user" ? "flex-row-reverse" : ""}`}>
                    {/* Avatar */}
                    <div className={`w-8 h-8 rounded-full flex-shrink-0 overflow-hidden flex-shrink-0
                      ${msg.role === "user" 
                        ? "bg-gradient-to-br from-blue-400 to-blue-600" 
                        : ""
                      }`}
                    >
                      {msg.role === "user" ? (
                        <div className="w-full h-full flex items-center justify-center text-white font-bold text-sm">U</div>
                      ) : (
                        <Image src="/logo.jpg" alt="AI" width={32} height={32} className="w-full h-full object-cover" />
                      )}
                    </div>
                    
                    {/* Message Content */}
                    <div className="space-y-2">
                      {/* Thinking Section (DeepSeek style) */}
                      {msg.thinking && (
                        <div className={`rounded-lg overflow-hidden ${darkMode ? "bg-gray-800/50" : "bg-gray-100"} border ${borderColor} mb-2`}>
                          <button
                            onClick={() => toggleThinking(msg.id)}
                            className="w-full flex items-center justify-between px-4 py-2 text-sm hover:bg-black/5 transition-colors"
                          >
                            <div className="flex items-center gap-2">
                              <svg className="w-4 h-4 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                              </svg>
                              <span className="text-purple-400 font-medium">Quá trình suy nghĩ</span>
                            </div>
                            <svg 
                              className={`w-4 h-4 transition-transform ${expandedThinking[msg.id] ? "rotate-180" : ""}`} 
                              fill="none" stroke="currentColor" viewBox="0 0 24 24"
                            >
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                            </svg>
                          </button>
                          {expandedThinking[msg.id] && (
                            <div className={`px-4 py-3 text-sm ${secondaryText} border-t ${borderColor} font-mono whitespace-pre-wrap break-words max-h-96 overflow-y-auto`}>
                              {msg.thinking}
                            </div>
                          )}
                        </div>
                      )}
                      
                      {/* Main Message */}
                      <div className={`
                        px-4 py-3 rounded-2xl text-sm leading-relaxed overflow-wrap-break-word
                        ${msg.role === "user" 
                          ? userBubble + " rounded-br-md" 
                          : aiBubble + " rounded-bl-md border " + borderColor
                        }
                      `}>
                        {msg.content.split('\n').map((line, i) => (
                          <span key={i}>
                            {line}
                            {i < msg.content.split('\n').length - 1 && <br />}
                          </span>
                        ))}
                      </div>
                      
                      {/* Message Actions */}
                      {msg.role === "assistant" && (
                        <div className="flex items-center gap-1 opacity-0 hover:opacity-100 transition-opacity">
                          <button className={`p-1.5 rounded ${darkMode ? "hover:bg-gray-800" : "hover:bg-gray-200"}`}>
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                            </svg>
                          </button>
                          <button className={`p-1.5 rounded ${darkMode ? "hover:bg-gray-800" : "hover:bg-gray-200"}`}>
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905 0 .714-.211 1.412-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5" />
                            </svg>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
              
              {/* Loading */}
              {isGenerating && (
                <div className="flex justify-start">
                  <div className="flex gap-3">
                    <div className="w-8 h-8 rounded-full overflow-hidden flex-shrink-0">
                      <Image src="/logo.jpg" alt="AI" width={32} height={32} className="w-full h-full object-cover" />
                    </div>
                    <div className={`px-4 py-3 rounded-2xl rounded-bl-md border ${borderColor} ${aiBubble}`}>
                      <div className="flex gap-1">
                        <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                        <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                        <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                      </div>
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Input Area */}
        <div className={`p-4 border-t ${borderColor}`}>
          <div className="max-w-3xl mx-auto">
            <form onSubmit={handleSubmit} className={`relative rounded-2xl border ${borderColor} ${inputBg} shadow-lg`}>
              {/* Toolbar */}
              <div className="flex items-center gap-2 px-4 py-2 border-b border-gray-700/30">
                {/* Model Selector */}
                <div className="relative group">
                  <button type="button" className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm ${darkMode ? "hover:bg-gray-700" : "hover:bg-gray-200"} transition-colors`}>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.384-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
                    </svg>
                    <span className="max-w-[120px] truncate">
                      {models.find(m => m.id === selectedModel)?.name}
                    </span>
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>
                  
                  {/* Dropdown */}
                  <div className={`absolute bottom-full left-0 mb-2 w-64 rounded-xl shadow-2xl border ${borderColor} ${darkMode ? "bg-[#2d2d2e]" : "bg-white"} opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50`}>
                    {models.map((model) => (
                      <button
                        key={model.id}
                        type="button"
                        onClick={() => setSelectedModel(model.id)}
                        className={`w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-gray-700/30 first:rounded-t-xl last:rounded-b-xl ${selectedModel === model.id ? "bg-blue-500/20" : ""}`}
                      >
                        <div className={`w-2 h-2 rounded-full ${selectedModel === model.id ? "bg-blue-500" : "bg-gray-500"}`} />
                        <div>
                          <div className="text-sm font-medium">{model.name}</div>
                          <div className={`text-xs ${secondaryText}`}>{model.description}</div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Thinking Toggle */}
                <button
                  type="button"
                  onClick={() => setThinkingMode(!thinkingMode)}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm transition-colors
                    ${thinkingMode 
                      ? "bg-purple-500/20 text-purple-400" 
                      : `${darkMode ? "hover:bg-gray-700" : "hover:bg-gray-200"}`
                    }`}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                  </svg>
                  <span>Thinking</span>
                  <div className={`w-8 h-4 rounded-full transition-colors ${thinkingMode ? "bg-purple-500" : "bg-gray-600"}`}>
                    <div className={`w-3 h-3 bg-white rounded-full transition-transform ${thinkingMode ? "translate-x-4" : "translate-x-0.5"} mt-0.5`} />
                  </div>
                </button>
              </div>

              {/* Textarea */}
              <div className="px-4 py-3">
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSubmit(e);
                    }
                  }}
                  placeholder="Nhập tin nhắn của bạn..."
                  rows={1}
                  className={`w-full bg-transparent resize-none outline-none text-sm min-h-[24px] max-h-[200px] ${textColor} placeholder-gray-500`}
                  style={{ overflow: "hidden" }}
                  onInput={(e) => {
                    e.target.style.height = "auto";
                    e.target.style.height = e.target.scrollHeight + "px";
                  }}
                />
              </div>

              {/* Send Button */}
              <div className="flex items-center justify-end px-4 pb-3">
                <button
                  type="submit"
                  disabled={!input.trim() || isGenerating}
                  className={`
                    p-2 rounded-xl transition-all
                    ${input.trim() && !isGenerating
                      ? "bg-blue-500 hover:bg-blue-600 text-white" 
                      : "bg-gray-700 text-gray-400 cursor-not-allowed"
                    }
                  `}
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                  </svg>
                </button>
              </div>
            </form>
            
            <div className={`text-center text-xs ${secondaryText} mt-2`}>
              AI có thể đưa ra thông tin không chính xác. Hãy kiểm tra các thông tin quan trọng.
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
    </div>
  );
}
