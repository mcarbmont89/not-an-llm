import React, { useState, useCallback, useEffect, useRef } from 'react';
import { ViewType, GitHubAnalysisResultData } from '../types';
import { analyzeImage, analyzeCodebase, transcribeAudio, analyzeVideo, analyzeDocument } from '../services/geminiService';
import { pickFileFromDrive } from '../services/googleDriveService';
import { LoaderIcon, UploadIcon, CodeIcon, DownloadIcon, GoogleDriveIcon } from './Icons';
import GitHubAnalysisResult from './GitHubAnalysisResult';

interface IngestorProps {
  type: 'video' | 'image' | 'audio' | 'github' | 'document';
  onCreateSuggestion: (content: string) => void;
}

const config = {
  video: {
    title: 'Ingest from Video',
    description: 'Upload a video file to analyze its content. You can select a specific segment for a focused analysis.',
    inputType: 'file',
    accept: 'video/*',
    promptLabel: 'What should I look for in the video segment?',
    promptPlaceholder: 'e.g., Summarize the user flow shown in this screen recording.',
  },
  image: {
    title: 'Ingest from Image',
    description: 'Upload an image to analyze its content. Describe what you want Gemini to do with the image.',
    inputType: 'file',
    accept: 'image/*',
    promptLabel: 'What should I analyze in the image?',
    promptPlaceholder: 'e.g., Describe the UI in this screenshot.',
  },
  audio: {
    title: 'Ingest from Audio',
    description: 'Upload an audio file to transcribe its content.',
    inputType: 'file',
    accept: 'audio/*',
    promptLabel: 'Any specific instructions for transcription?',
    promptPlaceholder: 'e.g., Focus on action items.',
  },
  document: {
    title: 'Ingest from Document',
    description: 'Upload a document file (e.g., .txt, .md) to analyze and extract its content.',
    inputType: 'file',
    accept: 'text/plain,.md,.txt',
    promptLabel: 'What information should I extract or summarize?',
    promptPlaceholder: 'e.g., Summarize the key requirements from this document.',
  },
  github: {
    title: 'Ingest from GitHub',
    description: 'Provide a GitHub repository URL to analyze the codebase for compatibility and guardrails.',
    inputType: 'text',
    accept: '',
    placeholder: 'https://github.com/example/repo',
    promptLabel: 'What is the goal of the new feature?',
    promptPlaceholder: 'e.g., We are adding a new real-time chat feature.',
  }
} as const;


function formatAnalysisForPrd(data: GitHubAnalysisResultData): string {
    return `
## GitHub Repository Analysis: ${data.projectName}

**Summary:**
${data.summary}

**Languages:**
${data.languages.map(l => `- ${l.name}: ${l.percentage}%`).join('\n')}

**Key Modules:**
${data.modules.map(m => `- **${m.path}**: ${m.summary}`).join('\n')}

**Dependencies:**
${data.dependencies.join(', ')}

**Potential Risks:**
${data.risks.map(r => `- ${r}`).join('\n')}

**Potential Synergies:**
${data.synergies.map(s => `- ${s}`).join('\n')}
  `.trim();
}

export default function Ingestor({ type, onCreateSuggestion }: IngestorProps) {
  const [file, setFile] = useState<File | null>(null);
  const [textInput, setTextInput] = useState('');
  const [githubToken, setGithubToken] = useState('');
  const [prompt, setPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<string | GitHubAnalysisResultData | null>(null);
  const [error, setError] = useState('');
  const [inputError, setInputError] = useState('');
  const [driveStatus, setDriveStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');

  // Unified state for video/audio previews
  const [mediaSrc, setMediaSrc] = useState<string | null>(null);
  const [startTime, setStartTime] = useState<number>(0);
  const [endTime, setEndTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const videoRef = useRef<HTMLVideoElement>(null);

  const currentConfig = config[type];

  const validateGitHubUrl = useCallback((url: string): boolean => {
    if (!url.trim()) {
        setInputError('');
        return true; 
    }
    // Looser regex to validate the base URL, allowing for extra paths/queries
    const githubRegex = /^https?:\/\/github\.com\/[a-zA-Z0-9-]+\/[a-zA-Z0-9-._]+/;
    if (!githubRegex.test(url)) {
        setInputError('Invalid URL. Please use the format: https://github.com/owner/repo');
        return false;
    }
    setInputError('');
    return true;
  }, []);
  
  // Effect for GitHub URL validation
  useEffect(() => {
    if (type === 'github') {
        validateGitHubUrl(textInput);
    } else {
        setInputError('');
    }
  }, [textInput, type, validateGitHubUrl]);
  
  // Reset state when type changes
  useEffect(() => {
    setFile(null);
    setTextInput('');
    setGithubToken('');
    setPrompt('');
    setResult(null);
    setError('');
    setInputError('');
    setMediaSrc(null);
    setDriveStatus('idle');
  }, [type]);


  // Effect to create/revoke media object URL
  useEffect(() => {
    let url: string | null = null;
    if (file && (type === 'video' || type === 'audio')) {
      url = URL.createObjectURL(file);
      setMediaSrc(url);
    } else {
      setMediaSrc(null);
    }

    return () => {
      if (url) {
        URL.revokeObjectURL(url);
      }
    };
  }, [file, type]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newFile = e.target.files && e.target.files.length > 0 ? e.target.files[0] : null;
    setFile(newFile);
    setDriveStatus('idle');
    if (type === 'video' && newFile) {
      setStartTime(0);
      setEndTime(0);
      setDuration(0);
      setCurrentTime(0);
    }
  };
  
  const handleLoadedMetadata = () => {
    if (videoRef.current) {
        const videoDuration = videoRef.current.duration;
        setDuration(videoDuration);
        setEndTime(videoDuration);
    }
  };
  
  const setStartTimeFromPlayer = () => videoRef.current && setStartTime(videoRef.current.currentTime);
  const setEndTimeFromPlayer = () => videoRef.current && setEndTime(videoRef.current.currentTime);

  const handleSubmit = useCallback(async () => {
    if (type === 'github' && !validateGitHubUrl(textInput)) {
        return;
    }

    setIsLoading(true);
    setResult(null);
    setError('');

    try {
      let response: string | GitHubAnalysisResultData;
      if (type === 'video' && file) {
        response = await analyzeVideo(file, prompt, startTime, endTime);
      } else if (type === 'github' && textInput) {
        response = await analyzeCodebase(textInput, prompt, githubToken);
      } else if (type === 'image' && file) {
        response = await analyzeImage(file, prompt);
      } else if (type === 'audio' && file) {
        response = await transcribeAudio(file, prompt);
      } else if (type === 'document' && file) {
        response = await analyzeDocument(file, prompt);
      } else {
        throw new Error('No valid input provided.');
      }
      setResult(response);
    } catch (err: any) {
      setError(err.message || 'An error occurred. Please check your input and try again.');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }, [file, textInput, prompt, type, validateGitHubUrl, startTime, endTime, githubToken]);
  
  const handleClone = useCallback(() => {
    if (type !== 'github' || !validateGitHubUrl(textInput)) {
      return;
    }
    const githubUrlMatch = textInput.match(/github\.com\/([^\/]+)\/([^\/]+)/);
    if (githubUrlMatch) {
        const [, owner, repo] = githubUrlMatch;
        const cleanRepo = repo.replace(/\.git$/, '');
        const downloadUrl = `https://github.com/${owner}/${cleanRepo}/archive/refs/heads/main.zip`;
        window.open(downloadUrl, '_blank');
    }
  }, [textInput, type, validateGitHubUrl]);
  
  const handleCreateSuggestion = () => {
    if (!result) return;
    if (type === 'github' && typeof result === 'object') {
      onCreateSuggestion(formatAnalysisForPrd(result as GitHubAnalysisResultData));
    } else if (typeof result === 'string') {
      onCreateSuggestion(result);
    }
  }
  
  const handleGoogleDriveSelect = useCallback(async () => {
    if (type === 'github') return;
    
    setDriveStatus('loading');
    setError('');
    setResult(null);
    setFile(null);

    try {
        const selectedFile = await pickFileFromDrive(config[type].accept);
        setFile(selectedFile);
        setDriveStatus('success');
    } catch (err: any) {
        setError(err.message || "Failed to get file from Google Drive.");
        setDriveStatus('error');
        console.error(err);
    }
  }, [type]);

  const isSubmitDisabled = isLoading || (currentConfig.inputType === 'file' ? !file : !textInput) || !!inputError;

  return (
    <div className="max-w-4xl mx-auto p-8 bg-gray-800 rounded-lg shadow-xl">
      <h2 className="text-2xl font-bold text-white mb-2">{currentConfig.title}</h2>
      <p className="text-gray-400 mb-6">{currentConfig.description}</p>

      <div className="space-y-6">
        {currentConfig.inputType === 'file' ? (
          <div>
            <label htmlFor="dropzone-file" className="flex flex-col items-center justify-center w-full h-40 border-2 border-gray-600 border-dashed rounded-lg cursor-pointer bg-gray-700 hover:bg-gray-600">
              <div className="flex flex-col items-center justify-center pt-5 pb-6">
                <UploadIcon />
                <p className="mb-2 text-sm text-gray-400"><span className="font-semibold">Click to upload</span> or drag and drop</p>
                <p className="text-xs text-gray-500 truncate max-w-full px-4">{file && driveStatus !== 'success' ? file.name : 'No file selected locally'}</p>
              </div>
              <input id="dropzone-file" type="file" className="hidden" accept={currentConfig.accept} onChange={handleFileChange} />
            </label>
            <div className="flex items-center my-4">
              <div className="flex-grow border-t border-gray-600"></div>
              <span className="flex-shrink mx-4 text-gray-500 text-sm">OR</span>
              <div className="flex-grow border-t border-gray-600"></div>
            </div>
            <button
                onClick={handleGoogleDriveSelect}
                disabled={driveStatus === 'loading'}
                className="w-full flex items-center justify-center py-2.5 px-5 text-sm font-medium text-gray-200 focus:outline-none bg-gray-700 rounded-lg border border-gray-600 hover:bg-gray-600 hover:text-white focus:z-10 focus:ring-4 focus:ring-gray-700 disabled:bg-gray-800 disabled:cursor-wait"
            >
                {driveStatus === 'loading' ? (
                    <>
                        <LoaderIcon />
                        <span>Accessing Drive...</span>
                    </>
                ) : (
                    <>
                        <GoogleDriveIcon className="w-5 h-5 mr-2" />
                        <span>Select from Google Drive</span>
                    </>
                )}
            </button>
            {driveStatus === 'success' && file && (
                <p className="mt-2 text-sm text-green-400 text-center">
                    Selected from Drive: <span className="font-medium">{file.name}</span>
                </p>
            )}
          </div>
        ) : (
          <div className="space-y-4">
              <div>
                  <label htmlFor="text-input" className="block text-sm font-medium text-gray-300 mb-2">GitHub Repository URL</label>
                  <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                          <CodeIcon />
                      </div>
                      <input
                        id="text-input"
                        type="text"
                        value={textInput}
                        onChange={(e) => setTextInput(e.target.value)}
                        placeholder={currentConfig.placeholder}
                        className={`w-full bg-gray-700 border rounded-lg py-2 pl-10 pr-4 text-white focus:ring-primary transition-colors ${
                            inputError 
                            ? 'border-red-500 focus:border-red-500 focus:ring-red-500' 
                            : 'border-gray-600 focus:border-primary focus:ring-primary'
                        }`}
                        aria-invalid={!!inputError}
                        aria-describedby="github-url-error"
                      />
                  </div>
                  {inputError && <p id="github-url-error" className="mt-2 text-sm text-red-400">{inputError}</p>}
              </div>
              <div>
                  <label htmlFor="github-token" className="block text-sm font-medium text-gray-300 mb-2">GitHub Personal Access Token (Optional)</label>
                  <input
                    id="github-token"
                    type="password"
                    value={githubToken}
                    onChange={(e) => setGithubToken(e.target.value)}
                    placeholder="Enter token for private repos"
                    className="w-full bg-gray-700 border border-gray-600 rounded-lg py-2 px-4 text-white focus:ring-primary focus:border-primary"
                    aria-describedby="github-token-help"
                  />
                  <p id="github-token-help" className="mt-2 text-xs text-gray-500">
                    Required for private repositories or to avoid API rate limits. 
                    <a href="https://github.com/settings/tokens/new" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline ml-1">
                        Create a new token here.
                    </a>
                  </p>
              </div>
          </div>
        )}

        {type === 'video' && mediaSrc && (
          <div className="space-y-4">
            <video
              ref={videoRef}
              src={mediaSrc}
              controls
              onLoadedMetadata={handleLoadedMetadata}
              onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
              className="w-full rounded-lg bg-black aspect-video"
            />
            {duration > 0 && (
              <div className="mt-4 p-4 border border-gray-700 rounded-lg bg-gray-900/50">
                <h4 className="text-md font-semibold text-gray-200 mb-3">Select Video Segment (Optional)</h4>
                
                <div className="w-full bg-gray-600 rounded-full h-2.5 my-4 relative cursor-pointer" onClick={(e) => {
                    if (videoRef.current) {
                      const rect = e.currentTarget.getBoundingClientRect();
                      const x = e.clientX - rect.left;
                      const percentage = x / rect.width;
                      videoRef.current.currentTime = duration * percentage;
                    }
                }}>
                  <div
                    className="bg-primary h-2.5 rounded-full absolute"
                    style={{
                      left: `${(startTime / duration) * 100}%`,
                      width: `${Math.max(0, (endTime - startTime) / duration) * 100}%`
                    }}
                  ></div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                  <div className="flex flex-col gap-2">
                    <label htmlFor="start-time" className="text-sm font-medium text-gray-400">Start Time</label>
                    <div className="flex gap-2">
                      <input id="start-time" type="number" value={startTime.toFixed(2)} onChange={(e) => setStartTime(Math.max(0, parseFloat(e.target.value) || 0))} className="w-full bg-gray-700 border border-gray-600 rounded-md p-2 text-white focus:ring-primary focus:border-primary" />
                      <button onClick={setStartTimeFromPlayer} className="px-3 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-500 text-sm">Set</button>
                    </div>
                  </div>
                  <div className="text-center pb-2">
                    <p className="text-sm text-gray-400">Current Time</p>
                    <p className="text-lg font-mono text-white">{currentTime.toFixed(2)}s</p>
                  </div>
                  <div className="flex flex-col gap-2">
                    <label htmlFor="end-time" className="text-sm font-medium text-gray-400">End Time</label>
                    <div className="flex gap-2">
                      <input id="end-time" type="number" value={endTime.toFixed(2)} onChange={(e) => setEndTime(Math.min(duration, parseFloat(e.target.value) || 0))} className="w-full bg-gray-700 border border-gray-600 rounded-md p-2 text-white focus:ring-primary focus:border-primary" />
                      <button onClick={setEndTimeFromPlayer} className="px-3 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-500 text-sm">Set</button>
                    </div>
                  </div>
                </div>
                <p className="text-xs text-gray-500 mt-3 text-center">Total duration: {duration.toFixed(2)}s. If start/end are 0, the entire video will be analyzed.</p>
              </div>
            )}
          </div>
        )}
        
        {type === 'audio' && mediaSrc && (
          <div className="mt-4">
            <audio src={mediaSrc} controls className="w-full rounded-lg"></audio>
          </div>
        )}

        <div>
          <label htmlFor="prompt-input" className="block text-sm font-medium text-gray-300 mb-2">{currentConfig.promptLabel}</label>
          <textarea
            id="prompt-input"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={currentConfig.promptPlaceholder}
            rows={3}
            className="w-full bg-gray-700 border border-gray-600 rounded-lg p-2 text-white focus:ring-primary focus:border-primary"
          />
        </div>
        
        <div className="flex items-center gap-4 pt-2">
            <button
                onClick={handleSubmit}
                disabled={isSubmitDisabled}
                className="flex-1 flex justify-center items-center py-3 px-4 bg-primary text-white rounded-md hover:bg-primary-hover disabled:bg-gray-600 disabled:cursor-not-allowed transition-colors"
            >
                {isLoading ? <LoaderIcon /> : `Analyze ${type}`}
            </button>
            {type === 'github' && (
                <button
                    onClick={handleClone}
                    disabled={isSubmitDisabled}
                    className="flex items-center justify-center py-3 px-4 bg-gray-600 text-white rounded-md hover:bg-gray-500 disabled:bg-gray-700 disabled:text-gray-500 disabled:cursor-not-allowed transition-colors"
                    aria-label="Download repository as a ZIP file"
                    title="Download repository as a ZIP file"
                >
                    <DownloadIcon className="w-5 h-5 mr-2"/>
                    <span>Clone to Local</span>
                </button>
            )}
        </div>
      </div>

      {error && <div className="mt-6 p-4 bg-red-900 text-red-200 rounded-lg">{error}</div>}
      
      {result && (
        <div className="mt-6">
          <h3 className="text-xl font-semibold text-white mb-4">Analysis Result</h3>
          {/* FIX: Replaced the conditional rendering logic with a type-safe check on 'result' to prevent rendering an object as a ReactNode. */}
          {typeof result === 'string' ? (
            <div className="p-4 bg-gray-900 rounded-lg prose prose-invert prose-sm max-w-none text-gray-300 whitespace-pre-wrap">
              {result}
            </div>
          ) : (
            <GitHubAnalysisResult data={result} />
          )}
          <button
            onClick={handleCreateSuggestion}
            className="mt-4 py-2 px-4 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
          >
            Create Suggestion
          </button>
        </div>
      )}
    </div>
  );
}