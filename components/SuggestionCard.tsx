
import React, { useState } from 'react';
import { Suggestion } from '../types';
import { BrainstormIcon, CheckCircleIcon, DocumentIcon, GithubIcon, ImageIcon, MicIcon, VideoIcon, ChevronDownIcon, ChevronUpIcon } from './Icons';

interface SuggestionCardProps {
    suggestion: Suggestion;
    onApprove: (id: string) => void;
}

const SourceIcon: React.FC<{ type: Suggestion['sourceType'] }> = ({ type }) => {
    const iconProps = { className: "w-4 h-4 text-gray-400 flex-shrink-0" };
    switch (type) {
        case 'video': return <VideoIcon {...iconProps} />;
        case 'image': return <ImageIcon {...iconProps} />;
        case 'audio': return <MicIcon {...iconProps} />;
        case 'document': return <DocumentIcon {...iconProps} />;
        case 'github': return <GithubIcon {...iconProps} />;
        case 'brainstorming': return <BrainstormIcon {...iconProps} />;
        default: return null;
    }
}

// FIX: Changed to React.FC to correctly handle React-specific props like 'key' without causing type errors.
const SuggestionCard: React.FC<SuggestionCardProps> = ({ suggestion, onApprove }) => {
    const [isExpanded, setIsExpanded] = useState(false);
    const { id, author, createdAt, sourceType, analyzedContent, status } = suggestion;

    const isApproved = status === 'approved';

    // Generate a short, single-line summary from the first non-empty line of the content, stripping markdown headers.
    const summary = analyzedContent.split('\n').find(line => line.trim() !== '')?.replace(/^[#*-\s>]+/, '').trim() || 'Suggestion';

    return (
        <div className={`rounded-lg border bg-gray-900/50 transition-all mb-2 ${isApproved ? 'border-green-800' : 'border-gray-700'}`}>
            {/* Clickable Header Area */}
            <div className="p-3 cursor-pointer hover:bg-gray-800/50" onClick={() => setIsExpanded(!isExpanded)}>
                <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2 overflow-hidden min-w-0">
                        <SourceIcon type={sourceType} />
                        <span className="text-sm font-semibold text-white truncate flex-1">{summary}</span>
                    </div>
                    <div className="flex items-center space-x-2 flex-shrink-0 ml-2">
                       { isApproved && <CheckCircleIcon className="w-5 h-5 text-green-500" /> }
                       { isExpanded ? <ChevronUpIcon className="w-5 h-5 text-gray-400" /> : <ChevronDownIcon className="w-5 h-5 text-gray-400" /> }
                    </div>
                </div>
                {!isExpanded && (
                     <div className="flex items-center space-x-2 text-xs text-gray-500 mt-1 pl-6">
                        <img src={author.avatar} alt={author.name} className="w-4 h-4 rounded-full" />
                        <span>by {author.name}</span>
                    </div>
                )}
            </div>

            {/* Expandable Content */}
            {isExpanded && (
                <div className="p-4 border-t border-gray-700">
                     <div className="flex items-center space-x-2 mb-3">
                        <img src={author.avatar} alt={author.name} className="w-6 h-6 rounded-full" />
                        <div>
                            <span className="text-sm font-semibold text-white">{author.name}</span>
                            <span className="text-xs text-gray-500 ml-2">suggested on {new Date(createdAt).toLocaleDateString()}</span>
                        </div>
                    </div>

                    <div className="prose prose-sm prose-invert max-w-none text-gray-300 mb-4 whitespace-pre-wrap">
                        {analyzedContent}
                    </div>
                    
                    <div className="flex justify-end">
                        {!isApproved && (
                            <button
                                onClick={() => onApprove(id)}
                                className="px-3 py-1 bg-primary text-white text-sm rounded-md hover:bg-primary-hover focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-50 transition-colors"
                            >
                                Approve & Add to PRD
                            </button>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

export default SuggestionCard;
