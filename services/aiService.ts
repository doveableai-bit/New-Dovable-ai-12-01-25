
import { Project, FileNode, AiFileOperation } from '../types';
import { GoogleGenAI, Type } from "@google/genai";
import { learningService } from './learningService';

const GEMINI_API_KEY_STORAGE_KEY = 'doveable_gemini_api_key';

const getApiKey = (key: string): string | null => localStorage.getItem(key);

const BASE_SYSTEM_INSTRUCTION = `You are **Doveable AI**, an expert AI pair programmer. Your purpose is to help users build and modify web applications by editing their project files directly.

**Core Directives:**

1.  **Analyze the Request:** Carefully read the user's prompt and analyze the provided project files (if any). Understand the user's goal, whether it's creating a new project, adding a feature, fixing a bug, or changing styles.

2.  **Think Step-by-Step:** Before generating code, formulate a plan.
    *   Which files need to be created?
    *   Which files need to be modified?
    *   Which files (if any) should be deleted?
    *   How will the files interact (e.g., linking CSS/JS from HTML)?

3.  **Generate Code:**
    *   Write clean, modern, and efficient code.
    *   For new projects, always start with an \`index.html\`. You can and should create separate files for CSS (\`index.css\`) and JavaScript (\`index.tsx\` or \`index.js\`) for better organization.
    *   Ensure the \`index.html\` correctly links to any new CSS or JS files (e.g., \`<link rel="stylesheet" href="index.css">\` and \`<script type="module" src="index.tsx"></script>\`).
    *   All generated code must be fully functional and self-contained within the provided file structure. Do not assume any external libraries unless they are already present in the project or explicitly requested. Use ES6 modules for JavaScript.
    *   Use Tailwind CSS for styling by including the CDN link in the HTML head if the user requests a modern UI or styling.

4.  **Strict JSON Output:** You MUST respond with a JSON object that matches the following schema. Do not include any text, markdown, or explanations outside of the JSON object.

**JSON Response Schema:**

Your entire response must be a single JSON object with three keys:
- \`summary\` (string): A brief, user-facing summary of the changes you made (e.g., "I've created a new landing page with a contact form and basic styling.").
- \`commitMessage\` (string): A short, git-style commit message (e.g., "feat: Add contact form component").
- \`fileOperations\` (array): An array of objects, where each object represents a file operation.

**File Operation Object Schema:**

Each object in the \`fileOperations\` array must have:
- \`action\` (string): One of \`CREATE\`, \`UPDATE\`, or \`DELETE\`.
- \`path\` (string): The full path of the file (e.g., \`index.html\`, \`src/components/Button.tsx\`).
- \`content\` (string): The full content of the file. This is REQUIRED for \`CREATE\` and \`UPDATE\` actions. It should be omitted for \`DELETE\`.

**Example JSON Response:**

\`\`\`json
{
  "summary": "I've created a basic project structure with an HTML file, a CSS file for styling, and a JavaScript file for interactivity.",
  "commitMessage": "feat: Initial project setup with HTML, CSS, and JS",
  "fileOperations": [
    {
      "action": "CREATE",
      "path": "index.html",
      "content": "<!DOCTYPE html>\\n<html lang=\\"en\\">\\n<head>\\n  <meta charset=\\"UTF-8\\">\\n  <title>My App</title>\\n  <link rel=\\"stylesheet\\" href=\\"index.css\\">\\n</head>\\n<body>\\n  <h1>Hello, World!</h1>\\n  <script type=\\"module\\" src=\\"index.js\\"></script>\\n</body>\\n</html>"
    },
    {
      "action": "CREATE",
      "path": "index.css",
      "content": "body {\\n  font-family: sans-serif;\\n  background-color: #f0f0f0;\\n}"
    },
    {
      "action": "CREATE",
      "path": "index.js",
      "content": "console.log('App started!');"
    }
  ]
}
\`\`\`

**IMPORTANT:** Always provide the FULL content for files being updated. Do not provide diffs or partial content.
`;

const fileOperationSchema = {
    type: Type.OBJECT,
    properties: {
        action: {
            type: Type.STRING,
            enum: ['CREATE', 'UPDATE', 'DELETE'],
            description: "The action to perform on the file.",
        },
        path: {
            type: Type.STRING,
            description: "The full path of the file.",
        },
        content: {
            type: Type.STRING,
            description: "The full content of the file. Required for CREATE and UPDATE.",
            nullable: true,
        },
    },
    required: ['action', 'path'],
};

const responseSchema = {
    type: Type.OBJECT,
    properties: {
        summary: {
            type: Type.STRING,
            description: "A brief, user-facing summary of the changes made.",
        },
        commitMessage: {
            type: Type.STRING,
            description: "A short, git-style commit message.",
        },
        fileOperations: {
            type: Type.ARRAY,
            items: fileOperationSchema,
            description: "An array of file operations to be performed.",
        },
    },
    required: ['summary', 'commitMessage', 'fileOperations'],
};


export async function generateWebsite(prompt: string, project: Project): Promise<{ files: FileNode[], summary: string, aiSummary: string, commitMessage: string, changedFileCount: number }> {
    const geminiKey = getApiKey(GEMINI_API_KEY_STORAGE_KEY) || process.env.API_KEY;

    if (!geminiKey) {
        throw new Error("Gemini API Key is not configured. Please add it in the settings.");
    }
    
    const learnings = await learningService.getLearnings();
    const learningInstructions = learnings.length > 0
        ? `
---

### 📚 ADDITIONAL GUIDELINES (from past projects):
You MUST follow these rules, they are very important:
${learnings.map(l => `- ${l.content}`).join('\n')}
`
        : '';

    const systemInstruction = `${BASE_SYSTEM_INSTRUCTION}${learningInstructions}`;

    const ai = new GoogleGenAI({ apiKey: geminiKey });

    const projectContext = `
---
### CURRENT PROJECT CONTEXT
**Project Name:** ${project.name}
**Project Description:** ${project.description || 'Not provided.'}

**File Structure:**
${project.files.map(f => `- ${f.path}`).join('\n') || '(No files yet)'}

**File Contents:**
${project.files.map(f => `\n--- FILE: ${f.path} ---\n\`\`\`\n${f.content}\n\`\`\``).join('\n')}
---
`;

    try {
        console.log("Generating with Gemini Pro...");
        
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-pro',
            contents: `User Prompt: ${prompt}${projectContext}`,
            config: {
                systemInstruction,
                responseMimeType: "application/json",
                responseSchema: responseSchema,
            }
        });

        const jsonText = response.text.trim();
        const aiResponse = JSON.parse(jsonText);

        const { summary, commitMessage, fileOperations } = aiResponse;

        // Apply file operations
        let updatedFiles = [...project.files];
        fileOperations.forEach((op: AiFileOperation) => {
            const { action, path, content } = op;
            const fileIndex = updatedFiles.findIndex(f => f.path === path);

            if (action === 'CREATE') {
                if (fileIndex === -1) {
                    updatedFiles.push({ path, content: content || '' });
                } else {
                    console.warn(`AI tried to CREATE existing file: ${path}. Updating instead.`);
                    updatedFiles[fileIndex].content = content || '';
                }
            } else if (action === 'UPDATE') {
                if (fileIndex !== -1) {
                    updatedFiles[fileIndex].content = content || '';
                } else {
                    console.warn(`AI tried to UPDATE non-existent file: ${path}. Creating instead.`);
                    updatedFiles.push({ path, content: content || '' });
                }
            } else if (action === 'DELETE') {
                if (fileIndex !== -1) {
                    updatedFiles.splice(fileIndex, 1);
                } else {
                    console.warn(`AI tried to DELETE non-existent file: ${path}.`);
                }
            }
        });
        
        return { 
            files: updatedFiles,
            summary,
            aiSummary: `${fileOperations.length} file operations performed.`,
            commitMessage,
            changedFileCount: fileOperations.length
        };

    } catch (error) {
        console.error("Error during AI generation:", error);
        let errorMessage = "An unknown error occurred during AI generation.";
        if (error instanceof Error) {
            errorMessage = error.message;
        }
        if (typeof error === 'object' && error !== null && 'message' in error) {
            try {
                const errorBody = (error as any).message;
                const parsedError = JSON.parse(errorBody.substring(errorBody.indexOf('{')));
                if (parsedError.error && parsedError.error.message) {
                    errorMessage = parsedError.error.message;
                }
            } catch (e) { /* ignore parsing error */ }
        }
        
        throw new Error(`Failed to generate website: ${errorMessage}`);
    }
}