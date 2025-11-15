
import React, { useState, useCallback } from 'react';
import { generateSpeech } from '../services/geminiService';
import { playAudio } from '../utils/audio';
import { AudioWaveIcon, LoaderIcon, BuildIcon } from './Icons';
import { Suggestion } from '../types';
import SuggestionCard from './SuggestionCard';

interface PRDEditorProps {
  content: string;
  onChange: (content: string) => void;
  suggestions: Suggestion[];
  onApproveSuggestion: (id: string) => void;
  onExtractFeatures: () => void;
  isExtractingFeatures: boolean;
  extractionError: string;
}

export default function PRDEditor({ content, onChange, suggestions, onApproveSuggestion, onExtractFeatures, isExtractingFeatures, extractionError }: PRDEditorProps) {
  const [isGeneratingSpeech, setIsGeneratingSpeech] = useState(false);
  const [speechError, setSpeechError] = useState<string | null>(null);

  const handleGenerateSpeech = useCallback(async () => {
    const textToSpeak = window.getSelection()?.toString() || content;
    if (!textToSpeak.trim()) {
      setSpeechError("Please select text or have content in the editor to generate speech.");
      return;
    }

    setIsGeneratingSpeech(true);
    setSpeechError(null);
    try {
      const audioData = await generateSpeech(textToSpeak);
      await playAudio(audioData);
    } catch (err) {
      console.error("Speech generation failed:", err);
      setSpeechError("Failed to generate speech. Please check the console for details.");
    } finally {
      setIsGeneratingSpeech(false);
    }
  }, [content]);

  const pendingSuggestions = suggestions.filter(s => s.status === 'pending');
  const approvedSuggestions = suggestions.filter(s => s.status === 'approved');

  return (
    <div className="h-full flex gap-6">
      {/* Main Editor Panel */}
      <div className="flex-1 flex flex-col bg-gray-800 rounded-lg shadow-lg">
        <div className="flex items-center justify-between p-4 border-b border-gray-700">
          <h2 className="text-lg font-semibold text-white">Product Requirement Document</h2>
          <div className="flex items-center gap-2">
            <button
              onClick={handleGenerateSpeech}
              disabled={isGeneratingSpeech}
              className="flex items-center px-3 py-2 bg-gray-700 text-white rounded-md hover:bg-gray-600 disabled:bg-gray-600 disabled:cursor-not-allowed transition-colors text-sm"
              title="Read selected text or entire document aloud"
            >
              {isGeneratingSpeech ? (
                <>
                  <LoaderIcon />
                  Generating...
                </>
              ) : (
                <>
                  <AudioWaveIcon className="w-4 h-4 mr-2" />
                  Read Aloud
                </>
              )}
            </button>
            <button
              onClick={onExtractFeatures}
              disabled={isExtractingFeatures}
              className="flex items-center px-3 py-2 bg-primary text-white rounded-md hover:bg-primary-hover disabled:bg-gray-600 disabled:cursor-not-allowed transition-colors text-sm"
              title="Analyze the PRD and extract development features"
            >
              {isExtractingFeatures ? (
                <>
                  <LoaderIcon />
                  Extracting...
                </>
              ) : (
                <>
                  <BuildIcon className="w-4 h-4 mr-2" />
                  Extract Features
                </>
              )}
            </button>
          </div>
        </div>
        {speechError && <div className="p-4 bg-red-900 text-red-200 text-sm">{speechError}</div>}
        {extractionError && <div className="p-4 bg-red-900 text-red-200 text-sm">Feature Extraction Failed: {extractionError}</div>}
        <textarea
          value={content}
          onChange={(e) => onChange(e.target.value)}
          className="flex-1 w-full p-6 bg-transparent text-gray-300 focus:outline-none resize-none leading-relaxed"
          placeholder="Start writing your PRD..."
        />
      </div>

      {/* Suggestions Panel */}
      <div className="w-full max-w-md flex flex-col bg-gray-800 rounded-lg shadow-lg">
         <div className="p-4 border-b border-gray-700">
            <h2 className="text-lg font-semibold text-white">Suggestions for PRD</h2>
         </div>
         <div className="flex-1 p-4 overflow-y-auto space-y-4">
            {pendingSuggestions.length > 0 && (
                <div className="mb-6">
                    <h3 className="text-sm font-semibold text-gray-400 mb-2">Pending Review ({pendingSuggestions.length})</h3>
                    {pendingSuggestions.map(suggestion => (
                        <SuggestionCard 
                            key={suggestion.id}
                            suggestion={suggestion} 
                            onApprove={onApproveSuggestion}
                        />
                    ))}
                </div>
            )}
            
            {approvedSuggestions.length > 0 && (
                 <div>
                    <h3 className="text-sm font-semibold text-gray-400 mb-2">Approved ({approvedSuggestions.length})</h3>
                    {approvedSuggestions.map(suggestion => (
                        <SuggestionCard 
                            key={suggestion.id}
                            suggestion={suggestion} 
                            onApprove={onApproveSuggestion}
                        />
                    ))}
                </div>
            )}
            
            {suggestions.length === 0 && (
                <div className="text-center py-10">
                    <p className="text-gray-500">No suggestions yet.</p>
                    <p className="text-xs text-gray-600 mt-1">Use the "Ingest Context" tools to create new suggestions.</p>
                </div>
            )}
         </div>
      </div>
    </div>
  );
}
