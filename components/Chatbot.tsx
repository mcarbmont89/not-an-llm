import React, { useState, useRef, useEffect } from 'react';
import { Chat } from '@google/genai';
import { chatWithGeminiStream, initializeChat, transcribeAudio } from '../services/geminiService';
import { ChatMessage } from '../types';
import { SendIcon, LoaderIcon, MicIcon, StopCircleIcon, CopyIcon } from './Icons';

type ChatStatus = 'idle' | 'recording' | 'transcribing' | 'thinking';

const CodeBlock: React.FC<{ language: string; code: string }> = ({ language, code }) => {
  const [isCopied, setIsCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  return (
    <pre className="bg-gray-900 rounded-md my-2">
      <div className="text-xs text-gray-400 px-4 py-1 border-b border-gray-700 flex justify-between items-center">
        <span>{language || 'code'}</span>
        <button onClick={handleCopy} className="text-xs hover:text-white flex items-center">
          <CopyIcon className="w-4 h-4 mr-1" />
          {isCopied ? 'Copied!' : 'Copy'}
        </button>
      </div>
      <code className={`block p-4 text-sm overflow-x-auto font-mono`}>
        {code}
      </code>
    </pre>
  );
};

const ChatMessageContent: React.FC<{ content: string; isStreaming?: boolean }> = ({ content, isStreaming }) => {
    // This regex splits the string by code blocks, keeping the delimiters
    const parts = content.split(/(```(?:\w*)\n[\s\S]*?```)/g);

    return (
        <div>
            {parts.map((part, index) => {
                const codeBlockMatch = part.match(/```(\w*)\n([\s\S]*?)```/);
                if (codeBlockMatch) {
                    const [, language, code] = codeBlockMatch;
                    return <CodeBlock key={index} language={language} code={code.trim()} />;
                } else if (part) { // Render only non-empty parts
                    return <span key={index} className="text-sm whitespace-pre-wrap">{part}</span>;
                }
                return null;
            })}
            {isStreaming && <span className="blinking-cursor" />}
        </div>
    );
};


export default function Chatbot() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: 'model', text: 'Hello! How can I help you build your PRD today? You can paste code snippets for analysis.' },
  ]);
  const [input, setInput] = useState('');
  const [status, setStatus] = useState<ChatStatus>('idle');
  const chatRef = useRef<Chat | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    chatRef.current = initializeChat();
  }, []);
  
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, status]);

  const processStream = async (text: string) => {
    if (!chatRef.current) return;
    setStatus('thinking');

    try {
        const stream = await chatWithGeminiStream(chatRef.current, text);
        for await (const chunk of stream) {
          const chunkText = chunk.text;
          setMessages(prev => {
            const newMessages = [...prev];
            newMessages[newMessages.length - 1].text += chunkText;
            return newMessages;
          });
        }
    } catch (error) {
        console.error('Chat stream error:', error);
        setMessages(prev => {
            const newMessages = [...prev];
            newMessages[newMessages.length - 1].text = 'Sorry, I encountered an error. Please try again.';
            return newMessages;
        });
    } finally {
        setStatus('idle');
    }
  }

  const handleSend = async () => {
    if (!input.trim() || status !== 'idle') return;

    const userMessage: ChatMessage = { role: 'user', text: input };
    const currentInput = input;
    setInput('');
    
    setMessages(prev => [...prev, userMessage, { role: 'model', text: '' }]);
    await processStream(currentInput);
  };

  const handleAudioRecord = async () => {
    if (status === 'recording') {
      mediaRecorderRef.current?.stop();
      // onstop will handle setting the status to 'transcribing'
      return;
    }

    if (status !== 'idle') return;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorderRef.current = new MediaRecorder(stream);
      audioChunksRef.current = [];

      mediaRecorderRef.current.ondataavailable = (event) => {
        audioChunksRef.current.push(event.data);
      };

      mediaRecorderRef.current.onstop = async () => {
        setStatus('transcribing');
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const audioFile = new File([audioBlob], "recording.webm", { type: "audio/webm" });
        
        try {
          const transcribedText = await transcribeAudio(audioFile, "Transcribe this user message for a chat bot.");
          
          if (transcribedText.trim()) {
            const userMessage: ChatMessage = { role: 'user', text: transcribedText };
            setMessages(prev => [...prev, userMessage, { role: 'model', text: '' }]);
            await processStream(transcribedText);
          } else {
              setStatus('idle');
          }
        } catch (error) {
           console.error('Transcription/Chat error:', error);
           const errorMessage: ChatMessage = { role: 'model', text: 'Sorry, I had trouble processing the audio. Please try again.' };
           setMessages(prev => [...prev, errorMessage]);
           setStatus('idle');
        }
        
        // Clean up stream
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorderRef.current.start();
      setStatus('recording');
    } catch (error) {
      console.error("Microphone access denied or not available:", error);
      const errorMessage: ChatMessage = { role: 'model', text: 'Could not access the microphone. Please check your browser permissions.' };
      setMessages(prev => [...prev, errorMessage]);
      setStatus('idle');
    }
  };

  const isRecording = status === 'recording';

  return (
    <div className="flex flex-col h-full bg-gray-800">
      <header className="p-4 border-b border-gray-700">
        <h2 className="text-lg font-semibold text-white">AI Assistant</h2>
      </header>
      <div className="flex-1 p-4 overflow-y-auto space-y-4">
        {messages.map((msg, index) => (
          <div key={index} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-xs md:max-w-md lg:max-w-lg px-4 py-2 rounded-lg ${
                msg.role === 'user'
                  ? 'bg-primary text-white'
                  : 'bg-gray-700 text-gray-200'
              }`}
            >
              <ChatMessageContent 
                content={msg.text} 
                isStreaming={index === messages.length - 1 && status === 'thinking' && msg.role === 'model'}
              />
            </div>
          </div>
        ))}
        {status === 'transcribing' && (
          <div className="flex justify-start">
             <div className="bg-gray-700 text-gray-200 rounded-lg px-4 py-2 flex items-center">
                <LoaderIcon />
                <span className="ml-2">Transcribing...</span>
             </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>
      <div className="p-4 border-t border-gray-700">
        <div className="flex items-center bg-gray-700 rounded-lg">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey && status === 'idle') {
                    e.preventDefault();
                    handleSend();
                }
            }}
            placeholder={isRecording ? "Recording..." : "Ask anything or paste code..."}
            className="flex-1 bg-transparent px-4 py-2 text-white focus:outline-none resize-none"
            rows={1}
            disabled={status !== 'idle'}
          />
          <button
            onClick={handleAudioRecord}
            disabled={status !== 'idle' && status !== 'recording'}
            className="p-2 text-white disabled:text-gray-500 hover:text-primary disabled:cursor-not-allowed"
            aria-label={isRecording ? 'Stop recording' : 'Start recording'}
          >
            {isRecording ? <StopCircleIcon className="text-red-500" /> : <MicIcon />}
          </button>
          <button
            onClick={handleSend}
            disabled={status !== 'idle' || !input.trim()}
            className="p-2 text-white disabled:text-gray-500 hover:text-primary disabled:cursor-not-allowed"
          >
            <SendIcon />
          </button>
        </div>
      </div>
    </div>
  );
}