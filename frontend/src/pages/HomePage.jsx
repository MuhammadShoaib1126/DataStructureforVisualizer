import React from 'react';
import { useNavigate } from 'react-router-dom';

function HomePage() {
    const navigate = useNavigate();

    const structures = [
        {
            name: 'Trees',
            icon: '🌳',
            color: '#8bc34a',
            bgColor: 'rgba(139, 195, 74, 0.1)',
            path: '/trees',
            description: 'Binary Trees, BST, AVL',
            features: ['Add nodes', 'Delete nodes', 'Traversals', 'Balance check']
        },
        {
            name: 'Linked Lists',
            icon: '🔗',
            color: '#4a90e2',
            bgColor: 'rgba(74, 144, 226, 0.1)',
            path: '/linkedlist',
            description: 'Singly, Doubly, Circular',
            features: ['Insert', 'Delete', 'Reverse', 'Cycle detection']
        },
        {
            name: 'Stacks',
            icon: '📚',
            color: '#f39c12',
            bgColor: 'rgba(243, 156, 18, 0.1)',
            path: '/stack',
            description: 'LIFO - Last In First Out',
            features: ['Push', 'Pop', 'Peek', 'Overflow/Underflow']
        },
        {
            name: 'Graphs',
            icon: '🕸️',
            color: '#e74c3c',
            bgColor: 'rgba(231, 76, 60, 0.1)',
            path: '/graph',
            description: 'Directed, Undirected, Weighted',
            features: ['Add vertices', 'Add edges', 'BFS', 'DFS']
        }
    ];

    return (
        <div style={styles.container}>
            {/* Hero Section */}
            <div style={styles.hero}>
                <h1 style={styles.title}>
                    📊 Data Structure Visualizer
                </h1>
                <p style={styles.subtitle}>
                    Learn data structures through interactive visualization
                </p>
                
                {/* Quick Stats */}
                <div style={styles.statsContainer}>
                    <div style={styles.statBox}>
                        <span style={styles.statNumber}>4</span>
                        <span style={styles.statLabel}>Data Structures</span>
                    </div>
                    <div style={styles.statBox}>
                        <span style={styles.statNumber}>20+</span>
                        <span style={styles.statLabel}>Operations</span>
                    </div>
                    <div style={styles.statBox}>
                        <span style={styles.statNumber}>∞</span>
                        <span style={styles.statLabel}>Possibilities</span>
                    </div>
                </div>
            </div>

            {/* Cards Grid */}
            <div style={styles.grid}>
                {structures.map((item) => (
                    <div
                        key={item.name}
                        onClick={() => navigate(item.path)}
                        style={{
                            ...styles.card,
                            borderColor: item.color,
                            background: `linear-gradient(135deg, ${item.bgColor}, #0a150a)`
                        }}
                        onMouseEnter={(e) => {
                            e.currentTarget.style.transform = 'translateY(-8px)';
                            e.currentTarget.style.boxShadow = `0 20px 40px ${item.color}40`;
                        }}
                        onMouseLeave={(e) => {
                            e.currentTarget.style.transform = 'translateY(0)';
                            e.currentTarget.style.boxShadow = '0 10px 30px rgba(0,0,0,0.3)';
                        }}
                    >
                        <div style={styles.cardIcon}>
                            <span style={{ fontSize: '64px' }}>{item.icon}</span>
                        </div>
                        
                        <h2 style={{ ...styles.cardTitle, color: item.color }}>
                            {item.name}
                        </h2>
                        
                        <p style={styles.cardDescription}>
                            {item.description}
                        </p>
                        
                        <div style={styles.featureList}>
                            {item.features.map((feature, i) => (
                                <span key={i} style={styles.feature}>
                                    • {feature}
                                </span>
                            ))}
                        </div>
                        
                        <div style={styles.cardFooter}>
                            <span style={{ color: item.color }}>
                                Explore →
                            </span>
                        </div>
                    </div>
                ))}
            </div>

            {/* Footer */}
            <div style={styles.footer}>
                <p>Built with React • Interactive Learning • Data Structures</p>
            </div>
        </div>
    );
}

const styles = {
    container: {
        minHeight: '100vh',
        background: 'radial-gradient(circle at 20% 20%, #1a3a1a, #0a150a)',
        padding: '40px 20px',
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
    },
    hero: {
        textAlign: 'center',
        marginBottom: '60px'
    },
    title: {
        color: '#8bc34a',
        fontSize: '52px',
        fontWeight: '800',
        marginBottom: '15px',
        textShadow: '0 4px 12px rgba(139, 195, 74, 0.3)',
        letterSpacing: '-0.5px'
    },
    subtitle: {
        color: '#a5d6a5',
        fontSize: '20px',
        marginBottom: '40px',
        opacity: 0.9
    },
    statsContainer: {
        display: 'flex',
        justifyContent: 'center',
        gap: '60px',
        marginTop: '30px',
        flexWrap: 'wrap'
    },
    statBox: {
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center'
    },
    statNumber: {
        color: '#8bc34a',
        fontSize: '42px',
        fontWeight: '800',
        lineHeight: '1.2'
    },
    statLabel: {
        color: '#8a9a8a',
        fontSize: '14px',
        textTransform: 'uppercase',
        letterSpacing: '1px',
        marginTop: '5px'
    },
    grid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
        gap: '30px',
        maxWidth: '1200px',
        margin: '0 auto'
    },
    card: {
        border: '2px solid',
        borderRadius: '24px',
        padding: '30px 25px',
        cursor: 'pointer',
        transition: 'all 0.3s ease',
        backdropFilter: 'blur(10px)',
        display: 'flex',
        flexDirection: 'column',
        boxShadow: '0 10px 30px rgba(0,0,0,0.3)'
    },
    cardIcon: {
        textAlign: 'center',
        marginBottom: '20px'
    },
    cardTitle: {
        fontSize: '28px',
        fontWeight: '600',
        marginBottom: '10px',
        textAlign: 'center'
    },
    cardDescription: {
        color: '#a5d6a5',
        fontSize: '14px',
        marginBottom: '20px',
        lineHeight: '1.6',
        textAlign: 'center'
    },
    featureList: {
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        marginBottom: '25px',
        flex: 1
    },
    feature: {
        fontSize: '13px',
        color: '#e0e0e0',
        padding: '4px 0'
    },
    cardFooter: {
        textAlign: 'right',
        fontSize: '16px',
        fontWeight: '600',
        borderTop: '1px solid rgba(139, 195, 74, 0.2)',
        paddingTop: '15px'
    },
    footer: {
        textAlign: 'center',
        marginTop: '60px',
        padding: '20px',
        color: '#6a8a6a',
        fontSize: '14px',
        borderTop: '1px solid #2a4a2a'
    }
};

export default HomePage;