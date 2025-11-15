
import React, { useState, useRef, useEffect, useCallback } from 'react';
// FIX: The 'LiveSession' type is not exported from the '@google/genai' package.
import { GoogleGenAI, LiveServerMessage, Modality, Blob } from '@google/genai';
import { playAudio, createBlob } from '../utils/audio';
import { analyzeTranscript } from '../services/geminiService';
import { MicIcon, LoaderIcon, StopCircleIcon } from './Icons';

interface LiveBrainstormingProps {
  onCreateSuggestion: (content: string) => void;
}

export default function LiveBrainstorming({ onCreateSuggestion }: LiveBrainstormingProps) {
  const [isSessionActive, setIsSessionActive] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [transcription, setTranscription] = useState<string[]>([]);

  // FIX: Replaced non-existent 'LiveSession' type with 'any' for the session promise.
  const sessionPromiseRef = useRef<Promise<any> | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const lastSpeakerRef = useRef<'You' | 'Gemini' | null>(null);
  const transcriptEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [transcription]);

  const stopBrainstorming = useCallback(() => {
    if (sessionPromiseRef.current) {
        sessionPromiseRef.current.then(session => session.close());
        sessionPromiseRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(track => track.stop());
      mediaStreamRef.current = null;
    }
    if (scriptProcessorRef.current) {
      scriptProcessorRef.current.disconnect();
      scriptProcessorRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close();
        audioContextRef.current = null;
    }
    setIsSessionActive(false);
    setIsLoading(false);
  }, []);

  const startBrainstorming = useCallback(async () => {
    if (isSessionActive || isLoading) return;
    setIsLoading(true);
    setError(null);
    setTranscription([]);
    lastSpeakerRef.current = null;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const inputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      audioContextRef.current = inputAudioContext;

      sessionPromiseRef.current = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        callbacks: {
          onopen: () => {
            setIsLoading(false);
            setIsSessionActive(true);
            const source = inputAudioContext.createMediaStreamSource(stream);
            const scriptProcessor = inputAudioContext.createScriptProcessor(4096, 1, 1);
            scriptProcessorRef.current = scriptProcessor;

            scriptProcessor.onaudioprocess = (audioProcessingEvent) => {
              const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
              const pcmBlob: Blob = createBlob(inputData);
              if (sessionPromiseRef.current) {
                  sessionPromiseRef.current.then((session) => {
                    session.sendRealtimeInput({ media: pcmBlob });
                  });
              }
            };
            source.connect(scriptProcessor);
            scriptProcessor.connect(inputAudioContext.destination);
          },
          onmessage: async (message: LiveServerMessage) => {
            const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
            if (base64Audio) {
              await playAudio(base64Audio);
            }
            if (message.serverContent?.inputTranscription) {
              const text = message.serverContent.inputTranscription.text;
               setTranscription(prev => {
                const newTranscription = [...prev];
                if (lastSpeakerRef.current === 'You' && newTranscription.length > 0) {
                  newTranscription[newTranscription.length - 1] += text;
                } else {
                  newTranscription.push(`You: ${text}`);
                }
                return newTranscription;
              });
              lastSpeakerRef.current = 'You';
            }
            if (message.serverContent?.outputTranscription) {
              const text = message.serverContent.outputTranscription.text;
              setTranscription(prev => {
                const newTranscription = [...prev];
                if (lastSpeakerRef.current === 'Gemini' && newTranscription.length > 0) {
                  newTranscription[newTranscription.length - 1] += text;
                } else {
                  newTranscription.push(`Gemini: ${text}`);
                }
                return newTranscription;
              });
              lastSpeakerRef.current = 'Gemini';
            }
          },
          onerror: (e: ErrorEvent) => {
            console.error('Live session error:', e);
            setError('An error occurred during the brainstorming session.');
            stopBrainstorming();
          },
          onclose: () => {
            stopBrainstorming();
          },
        },
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } } },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          systemInstruction: 'You are a friendly AI assistant helping a user build a product requirement document. Keep your answers concise and helpful.'
        },
      });
    } catch (err: any) {
      console.error('Failed to start brainstorming:', err);
      setError('Could not access microphone or start session.');
      setIsLoading(false);
    }
  }, [isSessionActive, isLoading, stopBrainstorming]);
  
  // Cleanup effect
  useEffect(() => {
    return () => {
      stopBrainstorming();
    };
  }, [stopBrainstorming]);

  const handleCreateSuggestionClick = async () => {
    if (!transcription.length || isAnalyzing) return;
    setIsAnalyzing(true);
    setError(null);
    try {
        const fullTranscript = transcription.join('\n');
        const analyzedContent = await analyzeTranscript(fullTranscript);
        onCreateSuggestion(analyzedContent);
    } catch (err) {
        console.error('Failed to analyze transcript:', err);
        setError('Failed to analyze the transcript. Please try again.');
    } finally {
        setIsAnalyzing(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-8 bg-gray-800 rounded-lg shadow-xl text-center">
      <h2 className="text-2xl font-bold text-white mb-2">Live Brainstorming</h2>
      <p className="text-gray-400 mb-6">Talk with Gemini in real-time to capture ideas. An AI-summary will be created as a suggestion for your PRD.</p>
      
      <div className="my-8">
        {!isSessionActive ? (
          <button 
            onClick={startBrainstorming} 
            disabled={isLoading}
            className="px-8 py-4 bg-primary text-white rounded-full flex items-center justify-center mx-auto hover:bg-primary-hover disabled:bg-gray-600 transition-all duration-300 shadow-lg"
          >
            {isLoading ? <LoaderIcon /> : <MicIcon className="w-8 h-8" />}
            <span className="ml-4 text-xl font-semibold">{isLoading ? 'Starting...' : 'Start Brainstorming'}</span>
          </button>
        ) : (
          <button 
            onClick={stopBrainstorming} 
            className="px-8 py-4 bg-red-600 text-white rounded-full flex items-center justify-center mx-auto hover:bg-red-700 transition-all duration-300 shadow-lg"
          >
            <StopCircleIcon className="w-8 h-8" />
            <span className="ml-4 text-xl font-semibold">Stop Brainstorming</span>
          </button>
        )}
      </div>

      {error && <p className="text-red-400 my-4">{error}</p>}
      
      <div className="w-full h-64 bg-gray-900 rounded-lg p-4 text-left overflow-y-auto border border-gray-700">
        <h3 className="text-lg font-semibold mb-2">Transcript</h3>
        {transcription.length > 0 ? (
          transcription.map((line, index) => <p key={index} className="text-gray-300 text-sm mb-1">{line}</p>)
        ) : (
          <p className="text-gray-500">
            {isSessionActive ? 'Listening...' : 'Transcript will appear here...'}
          </p>
        )}
        <div ref={transcriptEndRef} />
      </div>

      {transcription.length > 0 && (
          <button
            onClick={handleCreateSuggestionClick}
            disabled={isAnalyzing}
            className="mt-6 py-2 px-4 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors disabled:bg-gray-600 disabled:cursor-not-allowed flex items-center justify-center mx-auto"
          >
            {isAnalyzing ? (
              <>
                <LoaderIcon />
                Analyzing...
              </>
            ) : (
              'Analyze & Create Suggestion'
            )}
          </button>
      )}
    </div>
  );
}
