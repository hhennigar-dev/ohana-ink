'use client';

import Link from 'next/link';
import styles from './page.module.css';

export default function LandingPage() {
    return (
        <div className={styles.page}>
            {/* Header */}
            <header className={styles.header}>
                <div className={styles.logo}>
                    <span className={styles.logoIcon}>✒</span>
                    <span className={styles.logoText}>Ohana Ink</span>
                </div>
                <nav className={styles.nav}>
                    <Link href="/auth" className="btn btn-ghost">Sign In</Link>
                    <Link href="/auth" className="btn btn-primary">Get Started</Link>
                </nav>
            </header>

            {/* Hero Section */}
            <main className={styles.hero}>
                <div className={styles.heroContent}>
                    <h1 className={styles.heroTitle}>
                        Write with <span className={styles.accent}>clarity</span>,<br />
                        powered by <span className={styles.accent}>knowledge</span>
                    </h1>
                    <p className={styles.heroSubtitle}>
                        Ohana Ink is your AI-powered writing companion. Add your references,
                        and let <strong>Inky</strong> help you craft beautiful documents that
                        draw from your knowledge.
                    </p>
                    <div className={styles.heroCta}>
                        <Link href="/auth" className="btn btn-accent btn-lg">
                            Start Writing
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M5 12h14M12 5l7 7-7 7" />
                            </svg>
                        </Link>
                    </div>
                </div>
                <div className={styles.heroVisual}>
                    <div className={styles.editorPreview}>
                        <div className={styles.previewHeader}>
                            <div className={styles.previewDots}>
                                <span></span><span></span><span></span>
                            </div>
                            <span className={styles.previewTitle}>My Document</span>
                        </div>
                        <div className={styles.previewContent}>
                            <div className={styles.previewLine} style={{ width: '80%' }}></div>
                            <div className={styles.previewLine} style={{ width: '95%' }}></div>
                            <div className={styles.previewLine} style={{ width: '60%' }}></div>
                            <div className={styles.previewLine} style={{ width: '75%' }}></div>
                            <div className={styles.previewCursor}></div>
                        </div>
                    </div>
                </div>
            </main>

            {/* Features Section */}
            <section className={styles.features}>
                <div className={styles.featureGrid}>
                    <div className={styles.feature}>
                        <div className={styles.featureIcon}>📚</div>
                        <h3>Knowledge Integration</h3>
                        <p>Add references and context to your documents. Your knowledge becomes Inky's inspiration.</p>
                    </div>
                    <div className={styles.feature}>
                        <div className={styles.featureIcon}>✨</div>
                        <h3>AI-Powered Writing</h3>
                        <p>Inky helps you write, edit, and refine your text with context-aware suggestions.</p>
                    </div>
                    <div className={styles.feature}>
                        <div className={styles.featureIcon}>🖋</div>
                        <h3>Rich Text Editing</h3>
                        <p>Format your documents with a beautiful, distraction-free editor designed for focus.</p>
                    </div>
                </div>
            </section>

            {/* Footer */}
            <footer className={styles.footer}>
                <p>© 2026 Ohana Ink. Crafted with care.</p>
            </footer>
        </div>
    );
}
