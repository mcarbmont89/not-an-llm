import { GoogleGenAI, Chat, Modality, GenerateContentResponse, Type } from '@google/genai';
import { GitHubAnalysisResultData, ExtractedFeature } from '../types';

const getAiClient = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

// --- Helper Functions ---

async function fileToGenerativePart(file: File): Promise<{ inlineData: { data: string; mimeType: string; }; }> {
  const base64EncodedDataPromise = new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve((reader.result as string).split(',')[1]);
    reader.readAsDataURL(file);
  });
  return {
    inlineData: {
      data: await base64EncodedDataPromise,
      mimeType: file.type,
    },
  };
}

// Helper function to fetch data from GitHub API
async function fetchGitHubData(owner: string, repo: string, token?: string): Promise<{ contextForGemini: string, fullFileTree: string[] }> {
    try {
        const headers: HeadersInit = {
            "Accept": "application/vnd.github+json"
        };

        // Prioritize the user-provided token, but fall back to the environment variable if available.
        const authToken = token || process.env.GITHUB_TOKEN;
        if (authToken) {
            headers["Authorization"] = `Bearer ${authToken}`;
        }

        const repoDetailsResponse = await fetch(`https://api.github.com/repos/${owner}/${repo}`, { headers });
        if (!repoDetailsResponse.ok) {
            throw new Error(`Could not fetch repository details (Status: ${repoDetailsResponse.status}). The repository may be private or the URL is incorrect. If it's private, please provide a Personal Access Token.`);
        }
        const repoData = await repoDetailsResponse.json();
        const defaultBranch = repoData.default_branch;

        if (!defaultBranch) {
            throw new Error('Could not determine the default branch for the repository.');
        }

        const readmeResponse = await fetch(`https://api.github.com/repos/${owner}/${repo}/readme`, { headers });
        let readmeContent = 'README not found.';
        if (readmeResponse.ok) {
            const readmeData = await readmeResponse.json();
            readmeContent = atob(readmeData.content);
        } else {
            console.warn(`Could not fetch README for ${owner}/${repo}: ${readmeResponse.statusText}`);
        }

        const treeResponse = await fetch(`https://api.github.com/repos/${owner}/${repo}/git/trees/${defaultBranch}?recursive=1`, { headers });
        if (!treeResponse.ok) {
            throw new Error(`Could not fetch the repository's file tree (Status: ${treeResponse.status}).`);
        }
    
        const treeData = await treeResponse.json();
        if (treeData.truncated) {
            console.warn(`The file tree for ${owner}/${repo} was truncated by the GitHub API as it is very large.`);
        }
        
        const fullFileTree: string[] = treeData.tree.map((item: { path: string }) => item.path);
    
        if (!fullFileTree || fullFileTree.length === 0) {
            throw new Error("Repository appears to be empty or its file tree is too large to fetch completely.");
        }

        const sampleFileList = fullFileTree
            .slice(0, 100)
            .join('\n');

        const contextForGemini = `
GitHub Repository Analysis Context:
Repo: ${owner}/${repo}
Default Branch: ${defaultBranch}

README.md (truncated):
---
${readmeContent.substring(0, 4000)}
---

File Structure (sample of first 100 files):
---
${sampleFileList}
---
        `;
        
        return { contextForGemini, fullFileTree };

    } catch (error) {
        console.error("Error fetching GitHub data:", error);
        throw error;
    }
}


// --- Chat Functionality ---

export function initializeChat(): Chat {
  const ai = getAiClient();
  return ai.chats.create({
    model: 'gemini-2.5-flash',
    config: {
        systemInstruction: 'You are a helpful AI assistant for building Product Requirement Documents. Be concise and provide actionable suggestions. Format code snippets using Markdown fenced code blocks.',
    }
  });
}

export function chatWithGeminiStream(chat: Chat, message: string) {
    return chat.sendMessageStream({ message });
}


// --- Ingestor Functionality ---

export async function analyzeImage(imageFile: File, prompt: string): Promise<string> {
  const ai = getAiClient();
  const imagePart = await fileToGenerativePart(imageFile);
  const textPart = { text: prompt };
  
  const response: GenerateContentResponse = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: { parts: [textPart, imagePart] },
  });

  return response.text;
}

export async function analyzeVideo(videoFile: File, prompt: string, startTime?: number, endTime?: number): Promise<string> {
  const ai = getAiClient();
  
  let segmentInfo = "The user wants to analyze the entire video.";
  if (startTime !== undefined && endTime !== undefined && endTime > startTime) {
    segmentInfo = `The user wants to analyze the video segment from ${startTime.toFixed(2)} seconds to ${endTime.toFixed(2)} seconds.`;
  }
  
  const fullPrompt = `
    Analyze the following described video content and provide insights based on the user's request.
    
    Video Details:
    - Name: ${videoFile.name}
    - Size: ${(videoFile.size / 1024 / 1024).toFixed(2)} MB
    - Type: ${videoFile.type}
    
    Analysis Scope:
    - ${segmentInfo}

    User Request: "${prompt}"

    Provide a detailed analysis of the specified segment.
  `;
  
  const response = await ai.models.generateContent({
      model: 'gemini-2.5-pro',
      contents: fullPrompt
  });

  return response.text;
}

export async function transcribeAudio(audioFile: File, prompt: string): Promise<string> {
  const ai = getAiClient();
  const audioPart = await fileToGenerativePart(audioFile);
  
  const fullPrompt = `Please transcribe the audio file accurately. The user has provided the following context or instructions: "${prompt}"`;
  const textPart = { text: fullPrompt };

  const response: GenerateContentResponse = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: { parts: [textPart, audioPart] },
  });

  return response.text;
}

export async function analyzeDocument(docFile: File, prompt: string): Promise<string> {
  const ai = getAiClient();
  const docPart = await fileToGenerativePart(docFile);
  
  const fullPrompt = `Please analyze the following document content based on the user's request.
  
  User Request: "${prompt}"

  Document Content is attached. Provide a concise summary or extraction based on the request.
  `;
  const textPart = { text: fullPrompt };

  const response: GenerateContentResponse = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: { parts: [textPart, docPart] },
  });

  return response.text;
}

export async function analyzeTranscript(transcript: string): Promise<string> {
  const ai = getAiClient();
  const fullPrompt = `
    You are an expert technical writer and project manager tasked with cleaning up a raw conversation transcript for inclusion in a Product Requirement Document (PRD).

    Analyze the following transcript and extract the key information. Structure your output in clean, readable Markdown.

    Your output should focus on summarizing the conversation and extracting actionable insights. Consider including sections like:
    - **Summary**: A brief overview of what was discussed.
    - **Key Decisions**: Any final decisions that were agreed upon.
    - **Action Items**: A bulleted list of tasks.
    - **User Requirements**: Specific features or needs that were brought up.

    If a section is not relevant to the conversation, omit it. The output should be concise and ready to be pasted directly into a PRD.

    Here is the transcript:
    ---
    ${transcript}
    ---
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: fullPrompt,
  });

  return response.text;
}

const githubAnalysisSchema = {
    type: Type.OBJECT,
    properties: {
        projectName: { type: Type.STRING },
        summary: { type: Type.STRING },
        languages: {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                properties: {
                    name: { type: Type.STRING },
                    percentage: { type: Type.NUMBER },
                },
                required: ['name', 'percentage'],
            },
        },
        modules: {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                properties: {
                    path: { type: Type.STRING },
                    summary: { type: Type.STRING },
                },
                required: ['path', 'summary'],
            },
        },
        dependencies: { type: Type.ARRAY, items: { type: Type.STRING } },
        risks: { type: Type.ARRAY, items: { type: Type.STRING } },
        synergies: { type: Type.ARRAY, items: { type: Type.STRING } },
        testAnalysis: {
            type: Type.OBJECT,
            properties: {
                testFileCount: { type: Type.NUMBER, description: 'The total count of identified test files (e.g., *.test.js, *.spec.ts)' },
                sourceFileCount: { type: Type.NUMBER, description: 'The total count of identified source code files (excluding tests, configs, etc.)' },
                summary: { type: Type.STRING, description: 'A brief summary of the testing strategy or lack thereof.' },
            },
            required: ['testFileCount', 'sourceFileCount', 'summary'],
        },
    },
    required: ['projectName', 'summary', 'languages', 'modules', 'dependencies', 'risks', 'synergies', 'testAnalysis'],
};

export async function analyzeCodebase(repoUrl: string, prompt: string, token?: string): Promise<GitHubAnalysisResultData> {
  const ai = getAiClient();
  
  const githubUrlMatch = repoUrl.match(/github\.com\/([^\/]+)\/([^\/]+)/);
  if (!githubUrlMatch) {
      throw new Error("Invalid GitHub URL. Please use the format https://github.com/owner/repo");
  }
  const [, owner, repo] = githubUrlMatch;

  const { contextForGemini, fullFileTree } = await fetchGitHubData(owner, repo.replace(/\.git$/, ''), token);

  const fullPrompt = `
    ${contextForGemini}

    Based on the provided repository context (README and file structure), act as a senior software architect.
    User's Goal: "${prompt}"

    Provide a detailed analysis in JSON format. The JSON object must adhere to the provided schema.
    The analysis should include:
    1.  A short, descriptive 'projectName' derived from the repo name.
    2.  A one-paragraph 'summary' of the repository's purpose and overall architecture.
    3.  A 'languages' array with the percentage breakdown of programming languages used.
    4.  A 'modules' array identifying key directories/modules and a brief summary of their purpose.
    5.  A 'dependencies' array listing the top 5-10 most important dependencies.
    6.  A 'risks' array outlining potential risks or challenges for integrating the new feature.
    7.  A 'synergies' array describing how the new feature could positively interact with the existing codebase.
    8.  A 'testAnalysis' object, based on the file tree, including counts for test files versus source files and a summary of the project's testing approach. Distinguish between source files (e.g. .js, .ts, .py) and test files (e.g. .test.js, .spec.ts).
  `;
  
  const response = await ai.models.generateContent({
      model: 'gemini-2.5-pro',
      contents: fullPrompt,
      config: {
          thinkingConfig: { thinkingBudget: 32768 },
          responseMimeType: "application/json",
          responseSchema: githubAnalysisSchema,
      }
  });

  try {
      const analysisResult = JSON.parse(response.text);
      return {
          ...analysisResult,
          fileTree: fullFileTree,
      };
  } catch (e) {
      console.error("Failed to parse JSON response from Gemini:", response.text);
      throw new Error("The analysis could not be completed. The AI returned an unexpected format.");
  }
}

// --- Text-to-Speech ---

export async function generateSpeech(text: string): Promise<string> {
  const ai = getAiClient();
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-preview-tts",
    contents: [{ parts: [{ text: text }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' },
          },
      },
    },
  });

  const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (!base64Audio) {
      throw new Error("No audio data returned from API.");
  }
  return base64Audio;
}

// --- PRD Feature Extraction & Code Generation ---

const featureExtractionSchema = {
    type: Type.OBJECT,
    properties: {
        features: {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                properties: {
                    title: { type: Type.STRING, description: 'A short, clear title for the feature (e.g., "Real-time Chat Interface").' },
                    description: { type: Type.STRING, description: 'A user-story style description of the feature (e.g., "As a user, I want to send and receive messages in real-time...").' },
                    technicalConsiderations: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                        description: 'A list of key technical points, potential challenges, or components to consider for implementation.'
                    },
                },
                required: ['title', 'description', 'technicalConsiderations'],
            },
        },
    },
    required: ['features'],
};

export async function extractFeaturesFromPrd(prdContent: string, githubContext?: string): Promise<ExtractedFeature[]> {
    const ai = getAiClient();
    const fullPrompt = `
        Act as a principal engineer and tech lead. Your task is to analyze the provided Product Requirement Document (PRD) and break it down into a list of actionable development features.

        ${githubContext ? `
        CRITICAL: You MUST also consider the following context from an existing GitHub repository. The features you identify should be compatible with this existing codebase.
        --- GITHUB CONTEXT START ---
        ${githubContext}
        --- GITHUB CONTEXT END ---
        ` : ''}
        
        For each feature, provide a title, a user-story style description, and a list of key technical considerations for the development team.

        Return the result as a JSON object that adheres to the provided schema.

        Here is the PRD content:
        --- PRD CONTENT START ---
        ${prdContent}
        --- PRD CONTENT END ---
    `;
    
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-pro',
        contents: fullPrompt,
        config: {
            thinkingConfig: { thinkingBudget: 32768 },
            responseMimeType: "application/json",
            responseSchema: featureExtractionSchema,
        }
    });

    try {
        const result = JSON.parse(response.text);
        // Add a unique ID to each feature for state management
        return (result.features || []).map((feature: Omit<ExtractedFeature, 'id'>, index: number) => ({
            ...feature,
            id: `feat_${Date.now()}_${index}`,
        }));
    } catch (e) {
        console.error("Failed to parse JSON response from Gemini for feature extraction:", response.text);
        throw new Error("The feature extraction could not be completed. The AI returned an unexpected format.");
    }
}

export async function generateBoilerplateCode(feature: ExtractedFeature): Promise<string> {
    const ai = getAiClient();
    const fullPrompt = `
        Act as a senior full-stack developer. Your task is to generate high-quality boilerplate code for a given feature.
        The code should be a starting point for a developer. For a React component, include basic structure, state, and placeholders.
        The code should be returned as a single Markdown code block.

        Feature Title: ${feature.title}
        Feature Description: ${feature.description}
        Technical Considerations:
        ${feature.technicalConsiderations.map(c => `- ${c}`).join('\n')}

        Generate the initial code file for this feature.
    `;
    
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-pro',
        contents: fullPrompt,
        config: {
            thinkingConfig: { thinkingBudget: 16384 }, // Less budget needed than full analysis
        }
    });

    return response.text;
}