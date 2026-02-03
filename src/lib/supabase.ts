import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://iswzakzkpnfsdltsjdlf.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imlzd3pha3prcG5mc2RsdHNqZGxmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njk5NDQ4MTksImV4cCI6MjA4NTUyMDgxOX0.p6PGBTscvoAtSjYaA-yPde5fLp8SjMALEMopXMP5HsA';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Document = {
    id: string;
    user_id: string;
    title: string;
    content: object;
    created_at: string;
    updated_at: string;
};

export type KnowledgeItem = {
    id: string;
    document_id: string;
    content: string;
    created_at: string;
};

export type ChatMessage = {
    id: string;
    document_id: string;
    role: 'user' | 'assistant';
    content: string;
    created_at: string;
};
