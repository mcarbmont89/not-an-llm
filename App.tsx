
import React, { useState, useCallback } from 'react';
import { ViewType, User, Suggestion, ExtractedFeature } from './types';
import Sidebar from './components/Sidebar';
import PRDEditor from './components/PRDEditor';
import Chatbot from './components/Chatbot';
import Ingestor from './components/Ingestor';
import LiveBrainstorming from './components/LiveBrainstorming';
import FeatureExtractionModal from './components/FeatureExtractionModal';
import IDEView from './components/IDEView';
import { extractFeaturesFromPrd } from './services/geminiService';

const mockUsers: User[] = [
  { name: 'Alex', avatar: 'https://i.pravatar.cc/150?u=a042581f4e29026704d' },
  { name: 'Maria', avatar: 'https://i.pravatar.cc/150?u=a042581f4e29026705d' },
  { name: 'Chen', avatar: 'https://i.pravatar.cc/150?u=a042581f4e29026706d' },
];

export default function App() {
  const [activeView, setActiveView] = useState<ViewType>('prd');
  const [prdContent, setPrdContent] = useState<string>('# Product Requirements Document: My Awesome App\n\n## 1. Introduction\n\nStart building your PRD here. Use the tools on the left to ingest context from various sources. Approved suggestions will be added below.');
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [isChatOpen, setIsChatOpen] = useState(true);
  const [currentUser, setCurrentUser] = useState<User>(mockUsers[0]);

  // State for feature extraction and IDE
  const [isExtractingFeatures, setIsExtractingFeatures] = useState(false);
  const [extractedFeatures, setExtractedFeatures] = useState<ExtractedFeature[]>([]);
  const [isFeatureModalOpen, setIsFeatureModalOpen] = useState(false);
  const [extractionError, setExtractionError] = useState('');
  const [ideFeature, setIdeFeature] = useState<ExtractedFeature | null>(null);
  const [builtFeatures, setBuiltFeatures] = useState<ExtractedFeature[]>([]);


  const handleCreateSuggestion = useCallback((content: string, sourceType: ViewType) => {
    const newSuggestion: Suggestion = {
      id: `sug_${Date.now()}`,
      author: currentUser,
      createdAt: new Date().toISOString(),
      sourceType,
      analyzedContent: content,
      status: 'pending',
    };
    setSuggestions(prev => [newSuggestion, ...prev]);
    setActiveView('prd');
  }, [currentUser]);

  const handleApproveSuggestion = useCallback((suggestionId: string) => {
    const suggestion = suggestions.find(s => s.id === suggestionId);
    if (!suggestion || suggestion.status === 'approved') return;

    const formattedContent = `
---
## Suggestion from ${suggestion.author.name} (Source: ${suggestion.sourceType})
*Approved on: ${new Date().toLocaleDateString()}*

${suggestion.analyzedContent}
`;
    
    setPrdContent(prev => `${prev}\n\n${formattedContent}`);
    setSuggestions(prev => 
      prev.map(s => s.id === suggestionId ? { ...s, status: 'approved' } : s)
    );
  }, [suggestions]);

  const handleExtractFeatures = useCallback(async () => {
    setIsExtractingFeatures(true);
    setExtractionError('');
    
    const githubContextSuggestion = [...suggestions]
      .reverse()
      .find(s => s.status === 'approved' && s.sourceType === 'github');
      
    try {
      const features = await extractFeaturesFromPrd(prdContent, githubContextSuggestion?.analyzedContent);
      setExtractedFeatures(features);
      setIsFeatureModalOpen(true);
    } catch (err: any) {
      setExtractionError(err.message || "An unknown error occurred during feature extraction.");
      console.error(err);
    } finally {
      setIsExtractingFeatures(false);
    }
  }, [prdContent, suggestions]);

  const handleUpdateFeature = useCallback((updatedFeature: ExtractedFeature) => {
    setExtractedFeatures(prev => prev.map(f => f.id === updatedFeature.id ? updatedFeature : f));
  }, []);

  const handleBuildFeature = useCallback((featureToBuild: ExtractedFeature) => {
    setIsFeatureModalOpen(false);
    setIdeFeature(featureToBuild);
    setBuiltFeatures(prev => {
        // Avoid adding duplicates
        if (prev.some(f => f.id === featureToBuild.id)) {
            return prev;
        }
        return [...prev, featureToBuild];
    });
  }, []);

  const handleSelectFeature = (feature: ExtractedFeature) => {
    setIdeFeature(feature);
  };

  const handleCloseIde = () => {
    setIdeFeature(null);
  };
  
  if (ideFeature) {
    const isBuilt = builtFeatures.some(f => f.id === ideFeature.id);
    return (
      <IDEView feature={ideFeature} onClose={handleCloseIde} isBuilt={isBuilt} />
    );
  }

  const renderActiveView = () => {
    switch (activeView) {
      case 'video':
      case 'image':
      case 'audio':
      case 'github':
      case 'document':
        return <Ingestor type={activeView} onCreateSuggestion={(content) => handleCreateSuggestion(content, activeView)} />;
      case 'brainstorming':
        return <LiveBrainstorming onCreateSuggestion={(content) => handleCreateSuggestion(content, 'brainstorming')} />;
      case 'prd':
      default:
        return (
          <PRDEditor 
            content={prdContent} 
            onChange={setPrdContent} 
            suggestions={suggestions}
            onApproveSuggestion={handleApproveSuggestion}
            onExtractFeatures={handleExtractFeatures}
            isExtractingFeatures={isExtractingFeatures}
            extractionError={extractionError}
          />
        );
    }
  };

  return (
    <div className="flex h-screen bg-gray-900 text-gray-200 font-sans">
      <Sidebar 
        activeView={activeView} 
        setActiveView={setActiveView} 
        extractedFeatures={extractedFeatures}
        builtFeatures={builtFeatures}
        onSelectFeature={handleSelectFeature}
      />
      
      <main className="flex-1 flex flex-col transition-all duration-300">
        <header className="flex items-center justify-between p-4 bg-gray-800 border-b border-gray-700">
          <h1 className="text-xl font-bold text-white">VibeCoding PRD Co-pilot</h1>
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <span className="text-sm text-gray-400">Current User:</span>
              <select 
                value={currentUser.name} 
                onChange={(e) => setCurrentUser(mockUsers.find(u => u.name === e.target.value) || mockUsers[0])}
                className="bg-gray-700 border border-gray-600 rounded-md px-2 py-1 text-white text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              >
                {mockUsers.map(user => <option key={user.name} value={user.name}>{user.name}</option>)}
              </select>
            </div>
             <div className="flex -space-x-2">
                {mockUsers.map(user => (
                    <img key={user.name} className={`inline-block h-8 w-8 rounded-full ring-2 ring-gray-800 transition-transform ${currentUser.name === user.name ? 'scale-110' : ''}`} src={user.avatar} alt={user.name} title={user.name}/>
                ))}
            </div>
            <button 
              onClick={() => setIsChatOpen(!isChatOpen)}
              className="px-4 py-2 bg-primary text-white rounded-md hover:bg-primary-hover focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-50"
            >
              {isChatOpen ? 'Hide Chat' : 'Show Chat'}
            </button>
          </div>
        </header>
        <div className="flex-1 p-6 overflow-y-auto">
          {renderActiveView()}
        </div>
      </main>

      <aside className={`transition-all duration-300 bg-gray-800 border-l border-gray-700 ${isChatOpen ? 'w-full max-w-md' : 'w-0'}`}>
        {isChatOpen && <Chatbot />}
      </aside>
      
      <FeatureExtractionModal 
        isOpen={isFeatureModalOpen}
        onClose={() => setIsFeatureModalOpen(false)}
        features={extractedFeatures}
        onUpdateFeature={handleUpdateFeature}
        onBuildFeature={handleBuildFeature}
      />
    </div>
  );
}
