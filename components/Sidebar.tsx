
import React from 'react';
import { ViewType, ExtractedFeature } from '../types';
import { VideoIcon, ImageIcon, MicIcon, BrainstormIcon, GithubIcon, DocumentIcon, SparkleIcon, FileTextIcon, BuildIcon } from './Icons';

interface SidebarProps {
  activeView: ViewType;
  setActiveView: (view: ViewType) => void;
  extractedFeatures: ExtractedFeature[];
  builtFeatures: ExtractedFeature[];
  onSelectFeature: (feature: ExtractedFeature) => void;
}

const NavItem: React.FC<{
  icon: React.ReactNode;
  label: string;
  view: ViewType;
  activeView: ViewType;
  onClick: (view: ViewType) => void;
}> = ({ icon, label, view, activeView, onClick }) => {
  const isActive = activeView === view;
  return (
    <button
      onClick={() => onClick(view)}
      className={`flex items-center w-full px-4 py-3 text-sm font-medium rounded-lg transition-colors duration-200 ${
        isActive
          ? 'bg-primary text-white'
          : 'text-gray-400 hover:bg-gray-700 hover:text-white'
      }`}
    >
      <span className="mr-3">{icon}</span>
      <span>{label}</span>
    </button>
  );
};

export default function Sidebar({ activeView, setActiveView, extractedFeatures, builtFeatures, onSelectFeature }: SidebarProps) {
  const builtFeatureIds = new Set(builtFeatures.map(f => f.id));
  
  return (
    <nav className="w-64 p-4 bg-gray-800 border-r border-gray-700 flex flex-col overflow-hidden">
        <div className="flex items-center mb-8">
            <SparkleIcon className="w-8 h-8 text-primary" />
            <span className="ml-2 text-2xl font-bold text-white">VibeCode</span>
        </div>
      <div className="space-y-2">
        <NavItem
          icon={<DocumentIcon />}
          label="PRD Editor"
          view="prd"
          activeView={activeView}
          onClick={setActiveView}
        />
        <h3 className="px-4 pt-4 pb-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">
          Ingest Context
        </h3>
        <NavItem
          icon={<VideoIcon />}
          label="From Video"
          view="video"
          activeView={activeView}
          onClick={setActiveView}
        />
        <NavItem
          icon={<ImageIcon />}
          label="From Image"
          view="image"
          activeView={activeView}
          onClick={setActiveView}
        />
        <NavItem
          icon={<FileTextIcon />}
          label="From Document"
          view="document"
          activeView={activeView}
          onClick={setActiveView}
        />
        <NavItem
          icon={<MicIcon />}
          label="From Audio"
          view="audio"
          activeView={activeView}
          onClick={setActiveView}
        />
        <NavItem
          icon={<BrainstormIcon />}
          label="Live Brainstorming"
          view="brainstorming"
          activeView={activeView}
          onClick={setActiveView}
        />
        <NavItem
          icon={<GithubIcon />}
          label="From GitHub"
          view="github"
          activeView={activeView}
          onClick={setActiveView}
        />
      </div>

      {extractedFeatures.length > 0 && (
        <div className="flex-1 space-y-2 overflow-y-auto pt-4">
            <h3 className="px-4 pb-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">
              Extracted Features
            </h3>
            {extractedFeatures.map(feature => {
              const isBuilt = builtFeatureIds.has(feature.id);
              return (
                <button
                  key={feature.id}
                  onClick={() => onSelectFeature(feature)}
                  className="flex items-center w-full px-4 py-3 text-sm font-medium rounded-lg transition-colors duration-200 text-gray-400 hover:bg-gray-700 hover:text-white"
                  title={`${feature.title}.md`}
                >
                  {isBuilt ? (
                    <BuildIcon className="w-4 h-4 mr-3 flex-shrink-0 text-primary" />
                  ) : (
                    <DocumentIcon className="w-4 h-4 mr-3 flex-shrink-0" />
                  )}
                  <span className={`truncate ${isBuilt ? 'text-gray-300 font-medium' : ''}`}>{feature.title}.md</span>
                </button>
              );
            })}
        </div>
      )}

      <div className="mt-auto p-4 bg-gray-700 rounded-lg text-center">
          <p className="text-sm text-gray-300">Powered by Gemini</p>
          <p className="text-xs text-gray-500 mt-1">Multi-modal AI for next-gen development.</p>
      </div>
    </nav>
  );
}
