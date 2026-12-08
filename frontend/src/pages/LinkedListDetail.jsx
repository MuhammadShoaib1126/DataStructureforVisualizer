import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';

function LinkedListDetail() {
    const navigate = useNavigate();
    const { id } = useParams();
    const isNew = id === 'new';

    return (
        <div style={styles.container}>
            <button onClick={() => navigate('/linkedlists')} style={styles.backButton}>
                ← Back to Lists
            </button>
            
            <h1 style={styles.title}>
                {isNew ? 'Create New Linked List' : 'Edit Linked List'}
            </h1>
            
            <div style={styles.placeholder}>
                <p>Linked List Editor Coming Soon!</p>
                <p>This page will let you create and edit linked lists visually.</p>
            </div>
        </div>
    );
}

const styles = {
    container: {
        minHeight: '100vh',
        background: '#0a1f0a',
        padding: '20px',
        color: 'white'
    },
    backButton: {
        background: '#2a4a2a',
        border: 'none',
        color: 'white',
        padding: '10px 20px',
        borderRadius: '8px',
        cursor: 'pointer',
        marginBottom: '20px'
    },
    title: {
        color: '#4a90e2',
        marginBottom: '30px'
    },
    placeholder: {
        background: '#1a2a1a',
        border: '2px dashed #4a90e2',
        borderRadius: '12px',
        padding: '50px',
        textAlign: 'center',
        color: '#8a9a8a'
    }
};

export default LinkedListDetail;