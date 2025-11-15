import React, { useState, useEffect, useCallback } from 'react';
import { ExtractedFeature } from '../types';
import { generateBoilerplateCode } from '../services/geminiService';
import { BuildIcon, CloseIcon, DocumentIcon, LoaderIcon, CopyIcon, DownloadIcon, StackBlitzIcon, VSCodeIcon, JetBrainsIcon } from './Icons';

interface IDEViewProps {
  feature: ExtractedFeature;
  onClose: () => void;
  isBuilt: boolean;
}

const CodeBlock: React.FC<{ code: string }> = ({ code }) => {
    const codeBlockMatch = code.match(/```(?:\w*)\n([\s\S]*?)```/);
    const codeToDisplay = codeBlockMatch ? codeBlockMatch[1].trim() : code;

    return (
        <pre className="bg-gray-900 h-full">
            <code className="block p-4 text-sm overflow-x-auto font-mono text-gray-300 whitespace-pre-wrap h-full">
                {codeToDisplay}
            </code>
        </pre>
    );
};

const toPascalCase = (str: string) => 
    str
        .replace(/[^a-zA-Z0-9\s]/g, '') // remove special chars
        .replace(/(?:^\w|[A-Z]|\b\w)/g, (word) => word.toUpperCase())
        .replace(/\s+/g, '');

export default function IDEView({ feature, onClose, isBuilt }: IDEViewProps) {
  const [code, setCode] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied'>('idle');
  
  const componentName = toPascalCase(feature.title);

  useEffect(() => {
    const generate = async () => {
      setIsLoading(true);
      if (isBuilt) {
        try {
          const generatedCode = await generateBoilerplateCode(feature);
          setCode(generatedCode);
        } catch (error) {
          console.error("Code generation failed:", error);
          setCode('// Sorry, code generation failed. Please check the console.');
        }
      } else {
        const mdContent = `
\`\`\`markdown
# Feature: ${feature.title}

## Description

${feature.description}

## Technical Considerations

${feature.technicalConsiderations.map(c => `- ${c}`).join('\n')}
\`\`\`
        `;
        setCode(mdContent);
      }
      setIsLoading(false);
    };
    generate();
  }, [feature, isBuilt]);

  const handleCopy = useCallback(() => {
    const codeToCopy = code.match(/```(?:\w*)\n([\s\S]*?)```/)?.[1].trim() ?? code;
    navigator.clipboard.writeText(codeToCopy);
    setCopyStatus('copied');
    setTimeout(() => setCopyStatus('idle'), 2000);
  }, [code]);

  const handleDownload = useCallback(() => {
    const fileExtension = isBuilt ? 'jsx' : 'md';
    const mimeType = isBuilt ? 'text/jsx' : 'text/markdown';
    const codeToDownload = code.match(/```(?:\w*)\n([\s\S]*?)```/)?.[1].trim() ?? code;

    const blob = new Blob([codeToDownload], { type: `${mimeType};charset=utf-8` });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${componentName}.${fileExtension}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [code, isBuilt, componentName]);
  
  const handleStackBlitz = useCallback(() => {
    if (!isBuilt) return;

    const cleanCode = code.match(/```(?:\w*)\n([\s\S]*?)```/)?.[1].trim() ?? code;

    const project = {
        files: {
            [`App.js`]: `import React from "react";
import ${componentName} from "./${componentName}";
import "./styles.css";

export default function App() {
  return (
    <div className="app-container">
      <h1>${feature.title}</h1>
      <p>${feature.description}</p>
      <div className="component-preview">
        <${componentName} />
      </div>
    </div>
  );
}`,
            [`${componentName}.js`]: cleanCode,
            [`index.js`]: `import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";

const container = document.getElementById("root");
const root = createRoot(container);
root.render(<App />);`,
            [`styles.css`]: `body { 
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, 'Open Sans', 'Helvetica Neue', sans-serif;
  background-color: #f4f7f9;
  padding: 2rem;
}
.app-container {
  max-width: 800px;
  margin: 0 auto;
}
.component-preview {
  margin-top: 1rem;
  padding: 1rem;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  background-color: #fff;
  box-shadow: 0 2px 4px rgba(0,0,0,0.05);
}`,
            [`index.html`]: `<div id="root"></div>`
        },
        title: feature.title,
        description: feature.description,
        template: 'create-react-app',
        dependencies: {
            "react": "latest",
            "react-dom": "latest"
        }
    };
    
    const form = document.createElement('form');
    form.action = 'https://stackblitz.com/run?file=App.js&view=preview';
    form.method = 'POST';
    form.target = '_blank';
    
    for (const key in project.files) {
        const input = document.createElement('input');
        input.type = 'hidden';
        input.name = `project[files][${key}]`;
        input.value = project.files[key as keyof typeof project.files];
        form.appendChild(input);
    }
    
    const otherFields: Array<keyof typeof project> = ['title', 'description', 'template'];
    otherFields.forEach(field => {
        const input = document.createElement('input');
        input.type = 'hidden';
        input.name = `project[${field}]`;
        input.value = project[field] as string;
        form.appendChild(input);
    });

    const depsInput = document.createElement('input');
    depsInput.type = 'hidden';
    depsInput.name = 'project[dependencies]';
    depsInput.value = JSON.stringify(project.dependencies);
    form.appendChild(depsInput);

    document.body.appendChild(form);
    form.submit();
    document.body.removeChild(form);

  }, [isBuilt, code, feature, componentName]);
  
  const ExportButton: React.FC<{onClick: () => void, disabled: boolean, children: React.ReactNode, title: string}> = ({onClick, disabled, children, title}) => (
    <button
        onClick={onClick}
        disabled={disabled}
        title={title}
        className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-white bg-gray-700 rounded-md hover:bg-gray-600 disabled:bg-gray-800 disabled:text-gray-500 disabled:cursor-not-allowed transition-colors"
    >
        {children}
    </button>
  );

  const IDELink: React.FC<{href: string, children: React.ReactNode}> = ({href, children}) => (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-1.5 px-2 py-1 text-xs font-medium text-gray-300 bg-gray-700 rounded-md hover:bg-gray-600 hover:text-white transition-colors"
      >
        {children}
      </a>
  )

  return (
    <div className="fixed inset-0 bg-gray-900 text-gray-200 font-sans flex flex-col z-50">
      <header className="flex items-center justify-between p-2 bg-gray-800 border-b border-gray-700 flex-shrink-0">
        <div className="flex items-center min-w-0">
            <BuildIcon className="w-5 h-5 text-primary mx-2 flex-shrink-0" />
            <h1 className="text-md font-bold text-white truncate">
              {isBuilt ? 'Code Preview' : 'Feature Specification'}: <span className="text-primary">{feature.title}</span>
            </h1>
        </div>
        <button onClick={onClose} className="p-2 text-gray-400 hover:text-white" aria-label="Close">
          <CloseIcon className="w-6 h-6" />
        </button>
      </header>
      
      <main className="flex-1 bg-gray-900 relative overflow-auto">
          {isLoading ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <LoaderIcon />
                  <span className="mt-4 text-gray-400">{isBuilt ? 'Generating Code...' : 'Loading Specification...'}</span>
              </div>
          ) : (
              <CodeBlock code={code} />
          )}
      </main>
      
      <footer className="p-3 bg-gray-800 border-t border-gray-700 flex justify-between items-center flex-shrink-0">
          <div className="flex-1">
            {isBuilt ? (
                <div>
                    <h3 className="text-sm font-semibold text-white">Next Step: Continue in your IDE</h3>
                    <p className="text-xs text-gray-400 mb-2">Install Gemini Code Assist for context-aware help.</p>
                    <div className="flex items-center gap-2">
                        <IDELink href="https://marketplace.visualstudio.com/items?itemName=GoogleCloudTools.google-cloud-code">
                            <VSCodeIcon className="w-4 h-4" />
                            <span>VS Code</span>
                        </IDELink>
                         <IDELink href="https://plugins.jetbrains.com/plugin/22538-gemini-code-assist">
                            <JetBrainsIcon className="w-4 h-4" />
                            <span>JetBrains</span>
                        </IDELink>
                    </div>
                </div>
            ) : (
                 <p className="text-sm text-gray-400 hidden sm:block">
                    Review the feature specification.
                </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            <ExportButton onClick={handleCopy} disabled={isLoading} title={isBuilt ? 'Copy JSX code to clipboard' : 'Copy Markdown to clipboard'}>
                <CopyIcon className="w-4 h-4" />
                <span>{copyStatus === 'copied' ? 'Copied!' : (isBuilt ? 'Copy Code' : 'Copy MD')}</span>
            </ExportButton>
            <ExportButton onClick={handleDownload} disabled={isLoading} title={isBuilt ? `Download ${componentName}.jsx` : `Download ${componentName}.md`}>
                <DownloadIcon className="w-4 h-4" />
                <span>Download</span>
            </ExportButton>
            {isBuilt && (
                <ExportButton onClick={handleStackBlitz} disabled={isLoading} title="Open in a new StackBlitz project">
                    <StackBlitzIcon className="w-4 h-4" />
                    <span>Open in StackBlitz</span>
                </ExportButton>
            )}
          </div>
      </footer>
    </div>
  );
}