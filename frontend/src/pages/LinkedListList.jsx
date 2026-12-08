import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

function LinkedListList() {
    const navigate = useNavigate();
    const [lists, setLists] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadLists();
    }, []);

    const loadLists = async () => {
        try {
            const response = await axios.get('http://localhost:5000/api/linkedlists');
            setLists(response.data);
        } catch (error) {
            console.error('Failed to load lists:', error);
        } finally {
            setLoading(false);
        }
    };

    const deleteList = async (id) => {
        if (!window.confirm('Delete this linked list?')) return;
        try {
            await axios.delete(`http://localhost:5000/api/linkedlists/${id}`);
            loadLists();
        } catch (error) {
            console.error('Failed to delete:', error);
        }
    };

    const getTypeColor = (type) => {
        switch(type) {
            case 'singly': return '#4a90e2';
            case 'doubly': return '#9b59b6';
            case 'circular': return '#f39c12';
            default: return '#6a8a6a';
        }
    };

    if (loading) {
        return (
            <div style={styles.loading}>
                <p>Loading linked lists...</p>
            </div>
        );
    }

    return (
        <div style={styles.container}>
            <div style={styles.header}>
                <button onClick={() => navigate('/')} style={styles.backButton}>
                    ← Back
                </button>
                <h1 style={styles.title}>🔗 Linked Lists</h1>
                <button onClick={() => navigate('/linkedlist/new')} style={styles.newButton}>
                    + New List
                </button>
            </div>

            {lists.length === 0 ? (
                <div style={styles.emptyState}>
                    <p>No linked lists yet. Create your first list!</p>
                    <button onClick={() => navigate('/linkedlist/new')} style={styles.createButton}>
                        Create Linked List
                    </button>
                </div>
            ) : (
                <div style={styles.grid}>
                    {lists.map(list => (
                        <div key={list._id} style={styles.card}>
                            <div style={styles.cardHeader}>
                                <h3>{list.name}</h3>
                                <span style={{...styles.typeBadge, background: getTypeColor(list.type)}}>
                                    {list.type}
                                </span>
                            </div>
                            <p style={styles.description}>{list.description || 'No description'}</p>
                            <div style={styles.stats}>
                                <span>📊 Nodes: {list.stats?.nodeCount || 0}</span>
                                <span>📏 Length: {list.stats?.nodeCount || 0}</span>
                            </div>
                            <div style={styles.cardActions}>
                                <button 
                                    onClick={() => navigate(`/linkedlist/${list._id}`)}
                                    style={styles.viewButton}
                                >
                                    View
                                </button>
                                <button 
                                    onClick={() => deleteList(list._id)}
                                    style={styles.deleteButton}
                                >
                                    Delete
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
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
    header: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '30px'
    },
    backButton: {
        background: '#2a4a2a',
        border: 'none',
        color: 'white',
        padding: '10px 20px',
        borderRadius: '8px',
        cursor: 'pointer'
    },
    title: {
        color: '#4a90e2',
        margin: 0
    },
    newButton: {
        background: '#4a90e2',
        border: 'none',
        color: 'white',
        padding: '10px 20px',
        borderRadius: '8px',
        cursor: 'pointer',
        fontWeight: 'bold'
    },
    emptyState: {
        textAlign: 'center',
        padding: '50px',
        background: '#1a2a1a',
        borderRadius: '12px'
    },
    createButton: {
        background: '#4a90e2',
        border: 'none',
        color: 'white',
        padding: '12px 24px',
        borderRadius: '8px',
        cursor: 'pointer',
        marginTop: '20px',
        fontWeight: 'bold'
    },
    grid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
        gap: '20px'
    },
    card: {
        background: '#1a2a1a',
        border: '1px solid #2a4a2a',
        borderRadius: '12px',
        padding: '20px'
    },
    cardHeader: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '10px'
    },
    typeBadge: {
        padding: '4px 8px',
        borderRadius: '4px',
        fontSize: '12px',
        color: 'white'
    },
    description: {
        color: '#8a9a8a',
        fontSize: '14px',
        marginBottom: '15px'
    },
    stats: {
        display: 'flex',
        gap: '15px',
        marginBottom: '15px',
        fontSize: '14px',
        color: '#e0e0e0'
    },
    cardActions: {
        display: 'flex',
        gap: '10px'
    },
    viewButton: {
        background: '#2a4a2a',
        border: 'none',
        color: 'white',
        padding: '8px 16px',
        borderRadius: '6px',
        cursor: 'pointer',
        flex: 1
    },
    deleteButton: {
        background: '#4a2a2a',
        border: 'none',
        color: '#ff6b6b',
        padding: '8px 16px',
        borderRadius: '6px',
        cursor: 'pointer',
        flex: 1
    },
    loading: {
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#0a1f0a',
        color: 'white'
    }
};

export default LinkedListList;