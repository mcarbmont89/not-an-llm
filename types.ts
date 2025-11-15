
export type ViewType = 'prd' | 'video' | 'image' | 'audio' | 'brainstorming' | 'github' | 'document';

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

export interface User {
  name: string;
  avatar: string;
}

export type SuggestionStatus = 'pending' | 'approved' | 'rejected';

export interface Suggestion {
  id: string;
  author: User;
  createdAt: string;
  sourceType: ViewType;
  analyzedContent: string;
  status: SuggestionStatus;
}


export interface GitHubAnalysisResultData {
  projectName: string;
  summary: string;
  languages: { name: string; percentage: number }[];
  modules: { path: string; summary: string }[];
  dependencies: string[];
  risks: string[];
  synergies: string[];
  fileTree: string[];
  testAnalysis: {
    testFileCount: number;
    sourceFileCount: number;
    summary: string;
  };
}

export interface ExtractedFeature {
  id: string;
  title: string;
  description: string;
  technicalConsiderations: string[];
}