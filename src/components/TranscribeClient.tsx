'use client';

import React, { useState } from 'react';

interface Transcript {
    id: string
    title: string
    text: string
    createdAt: Date
}


export default function TranscribeClient({ initialList }: { initialList: Transcript[] }) {
    // 1) State
    const [transcripts, setTranscripts] = useState<Transcript[]>(initialList);
    const [loading, setLoading] = useState(false);
    const [isOpen, setIsOpen] = useState(false);
    const [url, setUrl] = useState('');
    const [selectedId, setSelectedId] = useState<string | null>(null);  // ← NEW

    // 2) Open/close the “new transcript” modal
    const openModal = () => setIsOpen(true);
    const closeModal = () => {
        setUrl('');
        setIsOpen(false);
    };

    // 3) Submit a new URL for transcription
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!url) return;
        setLoading(true);

        const res = await fetch('/api/transcripts', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ url }),
        });
        const job = await res.json();
        if(!res.ok) {
            console.error('Failed to submit job:', job);
            setLoading(false);
            return;
        }
        const newTranscript = {
            id: job.id,
            title: job.title,
            text: '',                     // no text yet
            createdAt: new Date(job.createdAt)  // convert to Date object
        }
        setTranscripts(prev => [newTranscript, ...prev]);
        setLoading(false);
        closeModal();
    };

    // 4) When you click a transcript, fetch its text (once)
    const handleSelect = async (id: string) => {
        console.log("Selected ID: ", id)
        setSelectedId(id);

        // If we've already loaded text for this ID, skip fetching again
        const found = transcripts.find(t => t.id === id);
        if (found?.text) return;

        // Otherwise, fetch the body
        const res = await fetch(`/api/transcripts/${id}`);
        if (!res.ok) {
            console.error('Failed to load transcript text');
            return;
        }
        const data = await res.json();
        const text = data.text as string;
        setTranscripts(prev =>
            prev.map(t => t.id === id ? { ...t, text } : t)
        );
        console.log("Pulling transcript: ", text)
    };

    return (
        <div>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2>Your Transcripts</h2>
                <button onClick={openModal} style={{ fontSize: '1.5rem' }}>＋</button>
            </div>

            {/* Submission status */}
            {loading && <p>Submitting job…</p>}
            {!loading && transcripts.length === 0 && <p>No transcripts yet.</p>}

            {/* Transcript list */}
            <ul style={{ listStyle: 'none', padding: 0 }}>
                {transcripts.map(t => (
                <li key={t.id} style={{ margin: '0.5rem 0' }}>
                    <div
                    onClick={() => handleSelect(t.id)}
                    style={{
                        border: '1px solid #ccc',
                        padding: '0.5rem',
                        cursor: 'pointer',
                        background: t.id === selectedId ? '#eef' : 'white',
                    }}
                    >
                    <strong>{t.title}</strong>
                    <div style={{ fontSize: '0.8rem', color: '#666' }}>
                        {new Date(t.createdAt).toLocaleString()}
                    </div>
                    </div>
                </li>
                ))}
            </ul>

            {/* Selected transcript body */}
            {selectedId && (
                <div style={{ marginTop: '1rem' }}>
                {transcripts.find(t => t.id === selectedId)?.text ? (
                    <pre style={{
                    whiteSpace: 'pre-wrap',
                    background: '#f4f4f4',
                    padding: '1rem',
                    borderRadius: '4px'
                    }}>
                    {transcripts.find(t => t.id === selectedId)!.text}
                    </pre>
                ) : (
                    <p>Loading transcript…</p>
                )}
                </div>
            )}

            {/* Modal for new transcription */}
            {isOpen && (
                <div style={{
                position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
                background: 'rgba(0,0,0,0.5)', display:'flex',
                justifyContent:'center', alignItems:'center'
                }}>
                <form onSubmit={handleSubmit} style={{
                    background: '#fff', padding: '2rem',
                    borderRadius: '4px', minWidth: '300px'
                }}>
                    <h3>New Transcription</h3>
                    <input
                    type="text"
                    placeholder="YouTube or live-stream URL"
                    value={url}
                    onChange={e => setUrl(e.currentTarget.value)}
                    style={{ width: '100%', marginBottom: '1rem' }}
                    />
                    <div style={{ display:'flex', justifyContent:'flex-end' }}>
                    <button type="button" onClick={closeModal} style={{ marginRight: '0.5rem' }}>
                        Cancel
                    </button>
                    <button type="submit">Submit</button>
                    </div>
                </form>
                </div>
            )}
        </div>
    );
}
