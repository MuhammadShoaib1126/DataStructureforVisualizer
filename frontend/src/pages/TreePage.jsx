import React from 'react';
import { useNavigate } from 'react-router-dom';
import TreeDetail from './TreeDetail';

function TreePage() {
    const navigate = useNavigate();

    return (
        <div>
            <button 
                onClick={() => navigate('/')}
                style={{
                    position: 'fixed',
                    top: '20px',
                    left: '20px',
                    zIndex: 1000,
                    background: '#2a4a2a',
                    color: 'white',
                    border: 'none',
                    padding: '10px 20px',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontSize: '16px'
                }}
            >
                ← Back to Home
            </button>
            <TreeDetail />
        </div>
    );
}

export default TreePage;