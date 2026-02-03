import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI('AIzaSyD2gbZV6TCMuhcS1029ORl7iflqdbjQYXE');

export const geminiModel = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

export async function askInky(
    userMessage: string,
    documentContent: string,
    knowledgeItems: string[],
    chatHistory: { role: 'user' | 'assistant'; content: string }[]
): Promise<string> {
    const knowledgeContext = knowledgeItems.length > 0
        ? `\n\nRelevant Knowledge/References:\n${knowledgeItems.map((k, i) => `${i + 1}. ${k}`).join('\n')}`
        : '';

    const documentContext = documentContent
        ? `\n\nCurrent Document Content:\n${documentContent}`
        : '\n\nThe document is currently empty.';

    const systemPrompt = `You are Inky, a friendly and helpful AI writing assistant for Ohana Ink - a document writing application. Your role is to help users write and edit their documents.

You have access to:
1. The current document content
2. Knowledge/reference materials the user has added

When helping with writing:
- Be creative but match the user's style and tone
- Reference the provided knowledge when relevant
- Suggest improvements or additions based on context
- If asked to write or edit text, provide the text clearly formatted

Keep responses concise and helpful. Be warm and encouraging.${documentContext}${knowledgeContext}`;

    const formattedHistory = chatHistory.map(msg => ({
        role: msg.role === 'user' ? 'user' : 'model' as const,
        parts: [{ text: msg.content }],
    }));

    const chat = geminiModel.startChat({
        history: [
            { role: 'user', parts: [{ text: systemPrompt }] },
            { role: 'model', parts: [{ text: "Hello! I'm Inky, your AI writing assistant. I'm here to help you craft beautiful documents. I can see your document and any knowledge you've added. How can I help you today?" }] },
            ...formattedHistory,
        ],
    });

    const result = await chat.sendMessage(userMessage);
    const response = await result.response;
    return response.text();
}
