
import React, { useState } from 'react';
import { GitHubAnalysisResultData } from '../types';
import { CheckCircleIcon, WarningIcon, DocumentIcon, FolderIcon, FolderOpenIcon, TestTubeIcon } from './Icons';

interface GitHubAnalysisResultProps {
  data: GitHubAnalysisResultData;
}

interface TreeNodeData {
    type: 'file' | 'folder';
    children: Record<string, TreeNodeData> | null;
}

// Helper to transform a flat list of paths into a tree structure
// FIX: Replaced the buggy and poorly-typed implementation of buildFileTree.
// The previous version used 'any' which caused type inference to fail downstream,
// resulting in 'unknown' types for nodes during sorting. This new version is
// type-safe and handles edge cases like file/folder conflicts correctly.
const buildFileTree = (paths: string[]): Record<string, TreeNodeData> => {
    const tree: Record<string, TreeNodeData> = {};

    paths.forEach(path => {
        let currentLevel: Record<string, TreeNodeData> = tree;
        const parts = path.split('/');
        parts.forEach((part, index) => {
            const isLastPart = index === parts.length - 1;

            if (!currentLevel[part]) {
                currentLevel[part] = {
                    type: isLastPart ? 'file' : 'folder',
                    children: isLastPart ? null : {},
                };
            } else if (!isLastPart && currentLevel[part].type === 'file') {
                // We found a file where a directory should be. Convert it.
                currentLevel[part].type = 'folder';
                currentLevel[part].children = currentLevel[part].children || {};
            }
            
            if (!isLastPart) {
                const children = currentLevel[part].children;
                if (children) {
                    currentLevel = children;
                }
            }
        });
    });
    return tree;
};


const TreeNode: React.FC<{ name: string, node: TreeNodeData, level?: number }> = ({ name, node, level = 0 }) => {
    const [isOpen, setIsOpen] = useState(level < 2); // Auto-expand first 2 levels
    const isFolder = node.type === 'folder';

    const handleToggle = () => {
        if (isFolder) {
            setIsOpen(!isOpen);
        }
    };

    const iconProps = { className: "w-4 h-4 mr-2 flex-shrink-0 text-gray-500" };

    return (
        <div>
            <div
                className="flex items-center py-1 cursor-pointer hover:bg-gray-700 rounded"
                onClick={handleToggle}
                style={{ paddingLeft: `${level * 16}px` }}
            >
                {isFolder ? (
                    isOpen ? <FolderOpenIcon {...iconProps} /> : <FolderIcon {...iconProps} />
                ) : (
                    <DocumentIcon {...iconProps} />
                )}
                <span className="text-gray-300 truncate">{name}</span>
            </div>
            {isFolder && isOpen && node.children && (
                <div>
                    {/* FIX: Cast the result of Object.entries to give the sort function's parameters a concrete type, preventing a type inference failure to 'unknown'. */}
                    {(Object.entries(node.children) as [string, TreeNodeData][])
                        .sort(([aName, aNode], [bName, bNode]) => {
                            if (aNode.type === bNode.type) return aName.localeCompare(bName);
                            return aNode.type === 'folder' ? -1 : 1;
                        })
                        .map(([childName, childNode]) => (
                            <TreeNode key={childName} name={childName} node={childNode} level={level + 1} />
                        ))}
                </div>
            )}
        </div>
    );
};


const Section: React.FC<{ title: string; children: React.ReactNode, className?: string }> = ({ title, children, className = '' }) => (
  <div className={`mb-6 ${className}`}>
    <h4 className="text-lg font-semibold text-gray-200 mb-3">{title}</h4>
    {children}
  </div>
);

const LanguageBar: React.FC<{ name: string; percentage: number }> = ({ name, percentage }) => (
    <div className="flex items-center mb-2">
        <span className="w-28 text-sm text-gray-400">{name}</span>
        <div className="flex-1 bg-gray-700 rounded-full h-4">
            <div
                className="bg-primary h-4 rounded-full text-xs flex items-center justify-center text-white"
                style={{ width: `${percentage}%` }}
            >
               {percentage > 10 ? `${percentage}%` : ''}
            </div>
        </div>
    </div>
);

const CalloutCard: React.FC<{ title: string; items: string[]; icon: React.ReactNode; color: 'red' | 'green' }> = ({ title, items, icon, color }) => (
    <div className={`p-4 rounded-lg bg-gray-900 border-l-4 ${color === 'red' ? 'border-red-500' : 'border-green-500'}`}>
        <div className="flex items-center mb-2">
            {icon}
            <h5 className="ml-2 font-semibold text-white">{title}</h5>
        </div>
        <ul className="list-disc list-inside text-gray-400 text-sm space-y-1">
            {items.map((item, index) => <li key={index}>{item}</li>)}
        </ul>
    </div>
);

const TestOverview: React.FC<{ data: GitHubAnalysisResultData['testAnalysis'] }> = ({ data }) => {
    const { testFileCount, sourceFileCount, summary } = data;
    const totalFiles = testFileCount + sourceFileCount;
    const testPercentage = totalFiles > 0 ? Math.round((testFileCount / totalFiles) * 100) : 0;

    const radius = 50;
    const circumference = 2 * Math.PI * radius;
    // Calculate the part of the circle for tests.
    // We want the green part to represent tests, so the offset will leave the green part visible.
    const testStrokeDashoffset = circumference - (testPercentage / 100) * circumference;

    if (totalFiles === 0) {
        return (
             <div className="p-3 bg-gray-800 rounded-md">
                <div className="flex items-center text-primary mb-2">
                    <TestTubeIcon className="w-5 h-5 mr-2" />
                    <p className="font-semibold">Test vs. Source</p>
                </div>
                <p className="text-sm text-gray-400 mt-2">{summary}</p>
             </div>
        );
    }

    return (
        <div className="p-4 bg-gray-800 rounded-md">
            <div className="flex items-center gap-4">
                <div className="relative w-24 h-24 flex-shrink-0">
                    <svg className="w-full h-full" viewBox="0 0 120 120">
                        {/* Background for the source part (purple) */}
                        <circle cx="60" cy="60" r={radius} fill="transparent" stroke="#8A2BE2" strokeWidth="15" />
                        {/* Foreground for the test part (green) */}
                        {testPercentage > 0 && <circle
                            cx="60"
                            cy="60"
                            r={radius}
                            fill="transparent"
                            stroke="#4ade80" // Tailwind green-400
                            strokeWidth="15"
                            strokeDasharray={circumference}
                            strokeDashoffset={testStrokeDashoffset}
                            transform="rotate(-90 60 60)"
                            strokeLinecap="round"
                        />}
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-2xl font-bold text-white">{testPercentage}%</span>
                        <span className="text-xs text-gray-400">Tests</span>
                    </div>
                </div>
                <div className="flex-1">
                    <div className="flex items-center mb-1">
                        <div className="w-3 h-3 rounded-full bg-green-400 mr-2"></div>
                        <span className="text-sm text-gray-300">{testFileCount} Test Files</span>
                    </div>
                    <div className="flex items-center">
                        <div className="w-3 h-3 rounded-full bg-primary mr-2"></div>
                        <span className="text-sm text-gray-300">{sourceFileCount} Source Files</span>
                    </div>
                </div>
            </div>
            <p className="text-sm text-gray-400 mt-3">{summary}</p>
        </div>
    );
};

export default function GitHubAnalysisResult({ data }: GitHubAnalysisResultProps) {
  const fileTree = buildFileTree(data.fileTree);
  return (
    <div className="bg-gray-900 p-6 rounded-lg">
      <h3 className="text-xl font-bold text-white mb-2">{data.projectName}</h3>
      <p className="text-gray-400 mb-6">{data.summary}</p>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Column 1: File Structure */}
        <Section title="File Structure" className="lg:col-span-1">
            <div className="bg-gray-800 p-3 rounded-md font-mono text-sm max-h-[500px] overflow-y-auto">
                {Object.keys(fileTree).length > 0 ? (
                    Object.entries(fileTree).map(([name, node]) => (
                        <TreeNode key={name} name={name} node={node} />
                    ))
                ) : (
                    <p className="text-gray-500">No file structure available.</p>
                )}
            </div>
        </Section>
        
        {/* Column 2: Languages & Modules */}
        <div className="lg:col-span-1">
          <Section title="Languages">
            {data.languages.map(lang => <LanguageBar key={lang.name} {...lang} />)}
          </Section>
          
          <Section title="Key Modules">
            <div className="space-y-3">
                {data.modules.map(mod => (
                    <div key={mod.path} className="p-3 bg-gray-800 rounded-md">
                        <p className="font-mono text-sm text-primary font-semibold truncate">{mod.path}</p>
                        <p className="text-sm text-gray-400">{mod.summary}</p>
                    </div>
                ))}
            </div>
          </Section>
        </div>
        
        {/* Column 3: Dependencies, Risks, Synergies */}
        <div className="lg:col-span-1">
            <Section title="Test Overview">
              {data.testAnalysis && <TestOverview data={data.testAnalysis} />}
            </Section>
            
            <Section title="Dependencies">
                <div className="flex flex-wrap gap-2">
                    {data.dependencies.map(dep => (
                        <span key={dep} className="px-2 py-1 bg-gray-700 text-gray-300 text-xs font-medium rounded-full">
                            {dep}
                        </span>
                    ))}
                </div>
            </Section>
            
            <div className="space-y-4">
                <CalloutCard title="Potential Risks" items={data.risks} icon={<WarningIcon className="text-red-500" />} color="red" />
                <CalloutCard title="Potential Synergies" items={data.synergies} icon={<CheckCircleIcon className="text-green-500" />} color="green" />
            </div>
        </div>
      </div>
    </div>
  );
}
