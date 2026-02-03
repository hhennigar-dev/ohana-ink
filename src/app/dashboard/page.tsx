'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabase, Document } from '@/lib/supabase';
import styles from './page.module.css';

export default function DashboardPage() {
    const [documents, setDocuments] = useState<Document[]>([]);
    const [loading, setLoading] = useState(true);
    const [creating, setCreating] = useState(false);
    const router = useRouter();

    useEffect(() => {
        checkAuthAndFetch();
    }, []);

    const checkAuthAndFetch = async () => {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) {
            router.push('/auth');
            return;
        }
        fetchDocuments();
    };

    const fetchDocuments = async () => {
        try {
            const { data, error } = await supabase
                .from('documents')
                .select('*')
                .order('updated_at', { ascending: false });

            if (error) throw error;
            setDocuments(data || []);
        } catch (error) {
            console.error('Error fetching documents:', error);
        } finally {
            setLoading(false);
        }
    };

    const createDocument = async () => {
        setCreating(true);
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return;

            const { data, error } = await supabase
                .from('documents')
                .insert({ user_id: user.id, title: 'Untitled Document' })
                .select()
                .single();

            if (error) throw error;
            router.push(`/editor/${data.id}`);
        } catch (error) {
            console.error('Error creating document:', error);
        } finally {
            setCreating(false);
        }
    };

    const deleteDocument = async (id: string, e: React.MouseEvent) => {
        e.stopPropagation();
        e.preventDefault();

        if (!confirm('Are you sure you want to delete this document?')) return;

        try {
            const { error } = await supabase.from('documents').delete().eq('id', id);
            if (error) throw error;
            setDocuments(documents.filter(doc => doc.id !== id));
        } catch (error) {
            console.error('Error deleting document:', error);
        }
    };

    const handleSignOut = async () => {
        await supabase.auth.signOut();
        router.push('/');
    };

    const formatDate = (dateStr: string) => {
        const date = new Date(dateStr);
        return date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            hour: 'numeric',
            minute: '2-digit',
        });
    };

    if (loading) {
        return (
            <div className={styles.loadingPage}>
                <div className={styles.spinner}></div>
                <p>Loading your documents...</p>
            </div>
        );
    }

    return (
        <div className={styles.page}>
            <header className={styles.header}>
                <Link href="/" className={styles.logo}>
                    <span className={styles.logoIcon}>✒</span>
                    <span className={styles.logoText}>Ohana Ink</span>
                </Link>
                <button onClick={handleSignOut} className="btn btn-ghost">
                    Sign Out
                </button>
            </header>

            <main className={styles.main}>
                <div className={styles.titleRow}>
                    <h1>Your Documents</h1>
                    <button
                        onClick={createDocument}
                        className="btn btn-accent"
                        disabled={creating}
                    >
                        {creating ? (
                            <span className={styles.btnSpinner}></span>
                        ) : (
                            <>
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <path d="M12 5v14M5 12h14" />
                                </svg>
                                New Document
                            </>
                        )}
                    </button>
                </div>

                {documents.length === 0 ? (
                    <div className={styles.empty}>
                        <div className={styles.emptyIcon}>📝</div>
                        <h2>No documents yet</h2>
                        <p>Create your first document to start writing with Inky</p>
                        <button onClick={createDocument} className="btn btn-primary btn-lg">
                            Create Document
                        </button>
                    </div>
                ) : (
                    <div className={styles.grid}>
                        {documents.map((doc) => (
                            <Link
                                key={doc.id}
                                href={`/editor/${doc.id}`}
                                className={styles.docCard}
                            >
                                <div className={styles.docIcon}>📄</div>
                                <div className={styles.docInfo}>
                                    <h3 className={styles.docTitle}>{doc.title || 'Untitled'}</h3>
                                    <p className={styles.docDate}>
                                        Last edited {formatDate(doc.updated_at)}
                                    </p>
                                </div>
                                <button
                                    className={styles.deleteBtn}
                                    onClick={(e) => deleteDocument(doc.id, e)}
                                    title="Delete document"
                                >
                                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                        <path d="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2m3 0v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6h14z" />
                                    </svg>
                                </button>
                            </Link>
                        ))}
                    </div>
                )}
            </main>
        </div>
    );
}
