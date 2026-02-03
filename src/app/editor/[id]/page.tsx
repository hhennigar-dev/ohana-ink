'use client';

import { useEffect, useState, useCallback, use } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { supabase, Document, KnowledgeItem, ChatMessage } from '@/lib/supabase';
import { askInky } from '@/lib/gemini';
import styles from './page.module.css';

type EditorPageProps = {
    params: Promise<{ id: string }>;
};

export default function EditorPage({ params }: EditorPageProps) {
    const { id } = use(params);
    const [document, setDocument] = useState<Document | null>(null);
    const [title, setTitle] = useState('');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [lastSaved, setLastSaved] = useState<Date | null>(null);

    // Knowledge state
    const [knowledge, setKnowledge] = useState<KnowledgeItem[]>([]);
    const [newKnowledge, setNewKnowledge] = useState('');
    const [addingKnowledge, setAddingKnowledge] = useState(false);

    // Chat state
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [newMessage, setNewMessage] = useState('');
    const [sendingMessage, setSendingMessage] = useState(false);

    const router = useRouter();

    const editor = useEditor({
        extensions: [StarterKit],
        content: '',
        editorProps: {
            attributes: {
                class: styles.proseMirror,
            },
        },
        onUpdate: ({ editor }) => {
            // Debounced save would go here
            debouncedSave(editor.getHTML());
        },
    });

    // Debounced save function
    const debouncedSave = useCallback(
        (() => {
            let timeoutId: NodeJS.Timeout;
            return (content: string) => {
                clearTimeout(timeoutId);
                timeoutId = setTimeout(async () => {
                    await saveDocument(content);
                }, 1500);
            };
        })(),
        [id]
    );

    const saveDocument = async (content?: string) => {
        if (!document) return;
        setSaving(true);

        try {
            const updates: { title?: string; content?: object } = {};
            if (content !== undefined) {
                updates.content = { html: content };
            }
            if (title !== document.title) {
                updates.title = title;
            }

            if (Object.keys(updates).length > 0) {
                const { error } = await supabase
                    .from('documents')
                    .update(updates)
                    .eq('id', id);

                if (error) throw error;
                setLastSaved(new Date());
            }
        } catch (error) {
            console.error('Error saving:', error);
        } finally {
            setSaving(false);
        }
    };

    useEffect(() => {
        checkAuthAndFetch();
    }, [id]);

    const checkAuthAndFetch = async () => {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) {
            router.push('/auth');
            return;
        }
        await Promise.all([fetchDocument(), fetchKnowledge(), fetchMessages()]);
    };

    const fetchDocument = async () => {
        try {
            const { data, error } = await supabase
                .from('documents')
                .select('*')
                .eq('id', id)
                .single();

            if (error) throw error;
            setDocument(data);
            setTitle(data.title || 'Untitled Document');

            if (data.content && (data.content as { html?: string }).html) {
                editor?.commands.setContent((data.content as { html: string }).html);
            }
        } catch (error) {
            console.error('Error fetching document:', error);
            router.push('/dashboard');
        } finally {
            setLoading(false);
        }
    };

    const fetchKnowledge = async () => {
        try {
            const { data, error } = await supabase
                .from('knowledge_items')
                .select('*')
                .eq('document_id', id)
                .order('created_at', { ascending: false });

            if (error) throw error;
            setKnowledge(data || []);
        } catch (error) {
            console.error('Error fetching knowledge:', error);
        }
    };

    const fetchMessages = async () => {
        try {
            const { data, error } = await supabase
                .from('chat_messages')
                .select('*')
                .eq('document_id', id)
                .order('created_at', { ascending: true });

            if (error) throw error;
            setMessages(data || []);
        } catch (error) {
            console.error('Error fetching messages:', error);
        }
    };

    const addKnowledge = async () => {
        if (!newKnowledge.trim()) return;
        setAddingKnowledge(true);

        try {
            const { data, error } = await supabase
                .from('knowledge_items')
                .insert({ document_id: id, content: newKnowledge.trim() })
                .select()
                .single();

            if (error) throw error;
            setKnowledge([data, ...knowledge]);
            setNewKnowledge('');
        } catch (error) {
            console.error('Error adding knowledge:', error);
        } finally {
            setAddingKnowledge(false);
        }
    };

    const deleteKnowledge = async (knowledgeId: string) => {
        try {
            const { error } = await supabase
                .from('knowledge_items')
                .delete()
                .eq('id', knowledgeId);

            if (error) throw error;
            setKnowledge(knowledge.filter(k => k.id !== knowledgeId));
        } catch (error) {
            console.error('Error deleting knowledge:', error);
        }
    };

    const sendMessage = async () => {
        if (!newMessage.trim() || sendingMessage) return;
        setSendingMessage(true);

        const userMessageContent = newMessage.trim();
        setNewMessage('');

        try {
            // Save user message
            const { data: userMsg, error: userError } = await supabase
                .from('chat_messages')
                .insert({ document_id: id, role: 'user', content: userMessageContent })
                .select()
                .single();

            if (userError) throw userError;
            setMessages(prev => [...prev, userMsg]);

            // Get AI response
            const documentContent = editor?.getText() || '';
            const knowledgeTexts = knowledge.map(k => k.content);
            const chatHistory = messages.map(m => ({ role: m.role, content: m.content }));

            const aiResponse = await askInky(userMessageContent, documentContent, knowledgeTexts, chatHistory);

            // Save AI message
            const { data: aiMsg, error: aiError } = await supabase
                .from('chat_messages')
                .insert({ document_id: id, role: 'assistant', content: aiResponse })
                .select()
                .single();

            if (aiError) throw aiError;
            setMessages(prev => [...prev, aiMsg]);
        } catch (error) {
            console.error('Error sending message:', error);
        } finally {
            setSendingMessage(false);
        }
    };

    const insertTextFromAI = (text: string) => {
        if (editor) {
            editor.chain().focus().insertContent(text).run();
        }
    };

    const handleTitleBlur = () => {
        if (title !== document?.title) {
            saveDocument();
        }
    };

    const formatTime = (date: Date) => {
        return date.toLocaleTimeString('en-US', {
            hour: 'numeric',
            minute: '2-digit',
        });
    };

    if (loading) {
        return (
            <div className={styles.loadingPage}>
                <div className={styles.spinner}></div>
                <p>Loading document...</p>
            </div>
        );
    }

    return (
        <div className={styles.page}>
            {/* Header */}
            <header className={styles.header}>
                <div className={styles.headerLeft}>
                    <Link href="/dashboard" className={styles.backBtn}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M19 12H5M12 19l-7-7 7-7" />
                        </svg>
                    </Link>
                    <input
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        onBlur={handleTitleBlur}
                        className={styles.titleInput}
                        placeholder="Untitled Document"
                    />
                </div>
                <div className={styles.headerRight}>
                    {saving ? (
                        <span className={styles.saveStatus}>
                            <span className={styles.savingDot}></span>
                            Saving...
                        </span>
                    ) : lastSaved ? (
                        <span className={styles.saveStatus}>
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M20 6L9 17l-5-5" />
                            </svg>
                            Saved at {formatTime(lastSaved)}
                        </span>
                    ) : null}
                </div>
            </header>

            {/* Main Content */}
            <div className={styles.main}>
                {/* Knowledge Panel */}
                <aside className={styles.knowledgePanel}>
                    <div className={styles.panelHeader}>
                        <h2>📚 Knowledge</h2>
                    </div>
                    <div className={styles.panelContent}>
                        <div className={styles.addKnowledge}>
                            <textarea
                                value={newKnowledge}
                                onChange={(e) => setNewKnowledge(e.target.value)}
                                placeholder="Add reference text, notes, or context for Inky..."
                                className={styles.knowledgeInput}
                                rows={3}
                            />
                            <button
                                onClick={addKnowledge}
                                disabled={!newKnowledge.trim() || addingKnowledge}
                                className="btn btn-primary btn-sm"
                            >
                                {addingKnowledge ? 'Adding...' : 'Add Knowledge'}
                            </button>
                        </div>
                        <div className={styles.knowledgeList}>
                            {knowledge.length === 0 ? (
                                <p className={styles.emptyText}>
                                    Add knowledge that Inky can reference when helping you write.
                                </p>
                            ) : (
                                knowledge.map((item) => (
                                    <div key={item.id} className={styles.knowledgeItem}>
                                        <p>{item.content}</p>
                                        <button
                                            onClick={() => deleteKnowledge(item.id)}
                                            className={styles.deleteKnowledgeBtn}
                                            title="Remove"
                                        >
                                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                                <path d="M18 6L6 18M6 6l12 12" />
                                            </svg>
                                        </button>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </aside>

                {/* Editor Panel */}
                <main className={styles.editorPanel}>
                    <div className={styles.toolbar}>
                        <button
                            onClick={() => editor?.chain().focus().toggleBold().run()}
                            className={`${styles.toolbarBtn} ${editor?.isActive('bold') ? styles.active : ''}`}
                            title="Bold"
                        >
                            <strong>B</strong>
                        </button>
                        <button
                            onClick={() => editor?.chain().focus().toggleItalic().run()}
                            className={`${styles.toolbarBtn} ${editor?.isActive('italic') ? styles.active : ''}`}
                            title="Italic"
                        >
                            <em>I</em>
                        </button>
                        <button
                            onClick={() => editor?.chain().focus().toggleStrike().run()}
                            className={`${styles.toolbarBtn} ${editor?.isActive('strike') ? styles.active : ''}`}
                            title="Strikethrough"
                        >
                            <s>S</s>
                        </button>
                        <span className={styles.toolbarDivider}></span>
                        <button
                            onClick={() => editor?.chain().focus().toggleHeading({ level: 1 }).run()}
                            className={`${styles.toolbarBtn} ${editor?.isActive('heading', { level: 1 }) ? styles.active : ''}`}
                            title="Heading 1"
                        >
                            H1
                        </button>
                        <button
                            onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}
                            className={`${styles.toolbarBtn} ${editor?.isActive('heading', { level: 2 }) ? styles.active : ''}`}
                            title="Heading 2"
                        >
                            H2
                        </button>
                        <button
                            onClick={() => editor?.chain().focus().toggleHeading({ level: 3 }).run()}
                            className={`${styles.toolbarBtn} ${editor?.isActive('heading', { level: 3 }) ? styles.active : ''}`}
                            title="Heading 3"
                        >
                            H3
                        </button>
                        <span className={styles.toolbarDivider}></span>
                        <button
                            onClick={() => editor?.chain().focus().toggleBulletList().run()}
                            className={`${styles.toolbarBtn} ${editor?.isActive('bulletList') ? styles.active : ''}`}
                            title="Bullet List"
                        >
                            •
                        </button>
                        <button
                            onClick={() => editor?.chain().focus().toggleOrderedList().run()}
                            className={`${styles.toolbarBtn} ${editor?.isActive('orderedList') ? styles.active : ''}`}
                            title="Numbered List"
                        >
                            1.
                        </button>
                        <button
                            onClick={() => editor?.chain().focus().toggleBlockquote().run()}
                            className={`${styles.toolbarBtn} ${editor?.isActive('blockquote') ? styles.active : ''}`}
                            title="Quote"
                        >
                            "
                        </button>
                    </div>
                    <div className={styles.editorWrapper}>
                        <EditorContent editor={editor} className={styles.editor} />
                    </div>
                </main>

                {/* Chat Panel */}
                <aside className={styles.chatPanel}>
                    <div className={styles.panelHeader}>
                        <h2>✨ Inky</h2>
                    </div>
                    <div className={styles.chatMessages}>
                        {messages.length === 0 ? (
                            <div className={styles.chatWelcome}>
                                <div className={styles.inkyAvatar}>✨</div>
                                <p>
                                    Hi! I'm <strong>Inky</strong>, your AI writing assistant.
                                    I can help you write, edit, and improve your document.
                                    I'll use any knowledge you've added as context!
                                </p>
                            </div>
                        ) : (
                            messages.map((msg) => (
                                <div
                                    key={msg.id}
                                    className={`${styles.message} ${msg.role === 'user' ? styles.userMessage : styles.aiMessage}`}
                                >
                                    <div className={styles.messageContent}>
                                        {msg.content}
                                    </div>
                                    {msg.role === 'assistant' && (
                                        <button
                                            onClick={() => insertTextFromAI(msg.content)}
                                            className={styles.insertBtn}
                                            title="Insert into document"
                                        >
                                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                                <path d="M12 5v14M5 12h14" />
                                            </svg>
                                            Insert
                                        </button>
                                    )}
                                </div>
                            ))
                        )}
                        {sendingMessage && (
                            <div className={`${styles.message} ${styles.aiMessage}`}>
                                <div className={styles.typingIndicator}>
                                    <span></span><span></span><span></span>
                                </div>
                            </div>
                        )}
                    </div>
                    <div className={styles.chatInput}>
                        <textarea
                            value={newMessage}
                            onChange={(e) => setNewMessage(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' && !e.shiftKey) {
                                    e.preventDefault();
                                    sendMessage();
                                }
                            }}
                            placeholder="Ask Inky to help you write..."
                            rows={2}
                        />
                        <button
                            onClick={sendMessage}
                            disabled={!newMessage.trim() || sendingMessage}
                            className="btn btn-accent"
                        >
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" />
                            </svg>
                        </button>
                    </div>
                </aside>
            </div>
        </div>
    );
}
