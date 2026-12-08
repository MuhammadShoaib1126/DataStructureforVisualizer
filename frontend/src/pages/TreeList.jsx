import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { toast, Toaster } from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';
import { 
    FaTree, 
    FaSearch, 
    FaFilter, 
    FaSort, 
    FaPlus, 
    FaTrash, 
    FaChartBar,
    FaCheckCircle,
    FaTimesCircle,
    FaLeaf,
    FaArrowUp,
    FaArrowDown,
    FaCalendarAlt,
    FaTag,
    FaDatabase,
    FaChartPie,
    FaRegChartBar
} from 'react-icons/fa';
import { BiStats, BiGitBranch } from 'react-icons/bi';
import { GiTreeGrowth, GiForest } from 'react-icons/gi';
import { MdHeight, MdOutlineSpaceDashboard } from 'react-icons/md';
import { IoMdRefresh } from 'react-icons/io';

function TreeList() {
    const [trees, setTrees] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterType, setFilterType] = useState('all');
    const [sortBy, setSortBy] = useState('createdAt');
    const [sortOrder, setSortOrder] = useState('desc');
    const [selectedTrees, setSelectedTrees] = useState([]);
    const [viewMode, setViewMode] = useState('grid'); // grid or list
    const [stats, setStats] = useState({
        totalTrees: 0,
        totalNodes: 0,
        avgNodesPerTree: 0,
        bstCount: 0,
        avlCount: 0,
        perfectCount: 0
    });

    // Load trees from MongoDB
    useEffect(() => {
        loadTrees();
    }, []);

    // Update stats whenever trees change
    useEffect(() => {
        if (trees.length > 0) {
            const totalNodes = trees.reduce((sum, tree) => sum + (tree.stats?.nodeCount || 0), 0);
            const bstCount = trees.filter(t => t.stats?.isBST).length;
            const avlCount = trees.filter(t => t.stats?.isAVL).length;
            const perfectCount = trees.filter(t => t.stats?.isPerfect).length;
            
            setStats({
                totalTrees: trees.length,
                totalNodes,
                avgNodesPerTree: trees.length > 0 ? Math.round((totalNodes / trees.length) * 10) / 10 : 0,
                bstCount,
                avlCount,
                perfectCount
            });
        }
    }, [trees]);

    const loadTrees = async () => {
        try {
            setLoading(true);
            const response = await axios.get('http://localhost:5000/api/trees');
            setTrees(response.data);
            setError(null);
        } catch (err) {
            setError('Failed to load trees');
            toast.error('Failed to load trees');
        } finally {
            setLoading(false);
        }
    };

    const goToCreatePage = () => {
        window.location.href = '/tree/new';
    };

    const deleteTree = async (id, e) => {
        e.stopPropagation();
        
        toast((t) => (
            <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                style={confirmPopupStyle}
            >
                <div style={{ fontSize: '48px', marginBottom: '10px' }}>🗑️</div>
                <h3 style={{ color: '#ff6b6b', marginBottom: '10px' }}>Delete Tree?</h3>
                <p style={{ marginBottom: '20px', color: '#b0b0b0' }}>This action cannot be undone.</p>
                <div style={{ display: 'flex', gap: '10px' }}>
                    <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={async () => {
                            toast.dismiss(t.id);
                            try {
                                await axios.delete(`http://localhost:5000/api/trees/${id}`);
                                setTrees(prev => prev.filter(tree => tree._id !== id));
                                toast.success('Tree deleted successfully');
                            } catch (err) {
                                toast.error('Failed to delete tree');
                            }
                        }}
                        style={{ ...popupButtonStyle, background: '#ff6b6b' }}
                    >
                        Yes, Delete
                    </motion.button>
                    <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => toast.dismiss(t.id)}
                        style={{ ...popupButtonStyle, background: '#2a4a2a' }}
                    >
                        Cancel
                    </motion.button>
                </div>
            </motion.div>
        ), {
            duration: 10000,
            position: 'top-center'
        });
    };

    const formatDate = (dateString) => {
        const date = new Date(dateString);
        const now = new Date();
        const diff = now - date;
        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        
        if (days === 0) return 'Today';
        if (days === 1) return 'Yesterday';
        if (days < 7) return `${days} days ago`;
        if (days < 30) return `${Math.floor(days / 7)} weeks ago`;
        return date.toLocaleDateString('en-US', { 
            year: 'numeric', 
            month: 'short', 
            day: 'numeric' 
        });
    };

    const getTreeIcon = (stats) => {
        if (stats?.isPerfect) return <GiTreeGrowth style={{ color: '#ffd700' }} />;
        if (stats?.isAVL) return <GiForest style={{ color: '#8bc34a' }} />;
        if (stats?.isBST) return <FaTree style={{ color: '#4caf50' }} />;
        if (stats?.nodeCount > 0) return <BiGitBranch style={{ color: '#6a8a6a' }} />;
        return <FaLeaf style={{ color: '#8a9a8a' }} />;
    };

    const getTreeTypeColor = (tree) => {
        if (tree.stats?.isPerfect) return '#ffd700';
        if (tree.stats?.isAVL) return '#8bc34a';
        if (tree.stats?.isBST) return '#4caf50';
        return '#6a8a6a';
    };

    const getTreeTypeGradient = (tree) => {
        if (tree.stats?.isPerfect) return 'linear-gradient(135deg, #ffd70020, #00000000)';
        if (tree.stats?.isAVL) return 'linear-gradient(135deg, #8bc34a20, #00000000)';
        if (tree.stats?.isBST) return 'linear-gradient(135deg, #4caf5020, #00000000)';
        return 'linear-gradient(135deg, #6a8a6a20, #00000000)';
    };

    const filteredAndSortedTrees = trees
        .filter(tree => {
            if (searchTerm && !tree.name.toLowerCase().includes(searchTerm.toLowerCase())) {
                return false;
            }
            
            if (filterType !== 'all') {
                if (filterType === 'bst' && !tree.stats?.isBST) return false;
                if (filterType === 'avl' && !tree.stats?.isAVL) return false;
                if (filterType === 'perfect' && !tree.stats?.isPerfect) return false;
                if (filterType === 'empty' && tree.stats?.nodeCount > 0) return false;
                if (filterType === 'non-empty' && tree.stats?.nodeCount === 0) return false;
            }
            
            return true;
        })
        .sort((a, b) => {
            let comparison = 0;
            
            if (sortBy === 'name') {
                comparison = a.name.localeCompare(b.name);
            } else if (sortBy === 'nodeCount') {
                comparison = (a.stats?.nodeCount || 0) - (b.stats?.nodeCount || 0);
            } else if (sortBy === 'height') {
                comparison = (a.stats?.height || 0) - (b.stats?.height || 0);
            } else {
                comparison = new Date(a.createdAt) - new Date(b.createdAt);
            }
            
            return sortOrder === 'asc' ? comparison : -comparison;
        });

    const toggleTreeSelection = (id, e) => {
        e.stopPropagation();
        setSelectedTrees(prev => 
            prev.includes(id) ? prev.filter(t => t !== id) : [...prev, id]
        );
    };

    const deleteSelectedTrees = () => {
        if (selectedTrees.length === 0) return;
        
        toast((t) => (
            <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                style={confirmPopupStyle}
            >
                <div style={{ fontSize: '48px', marginBottom: '10px' }}>🗑️</div>
                <h3 style={{ color: '#ff6b6b', marginBottom: '10px' }}>Delete {selectedTrees.length} Trees?</h3>
                <p style={{ marginBottom: '20px', color: '#b0b0b0' }}>This action cannot be undone.</p>
                <div style={{ display: 'flex', gap: '10px' }}>
                    <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={async () => {
                            toast.dismiss(t.id);
                            try {
                                await Promise.all(selectedTrees.map(id => 
                                    axios.delete(`http://localhost:5000/api/trees/${id}`)
                                ));
                                setTrees(prev => prev.filter(tree => !selectedTrees.includes(tree._id)));
                                setSelectedTrees([]);
                                toast.success(`${selectedTrees.length} trees deleted`);
                            } catch (err) {
                                toast.error('Failed to delete trees');
                            }
                        }}
                        style={{ ...popupButtonStyle, background: '#ff6b6b' }}
                    >
                        Yes, Delete
                    </motion.button>
                    <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => toast.dismiss(t.id)}
                        style={{ ...popupButtonStyle, background: '#2a4a2a' }}
                    >
                        Cancel
                    </motion.button>
                </div>
            </motion.div>
        ), {
            duration: 10000,
            position: 'top-center'
        });
    };

    if (loading) {
        return (
            <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                style={loadingContainerStyle}
            >
                <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                    style={spinnerStyle}
                />
                <motion.p
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                    style={{ color: '#8bc34a', marginTop: '20px', fontSize: '18px' }}
                >
                    Loading your trees...
                </motion.p>
            </motion.div>
        );
    }

    return (
        <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            style={appStyle}
        >
            <Toaster position="top-right" />
            
            <style>{`
                @keyframes spin {
                    to { transform: rotate(360deg); }
                }
                @keyframes float {
                    0%, 100% { transform: translateY(0px); }
                    50% { transform: translateY(-10px); }
                }
                @keyframes glow {
                    0%, 100% { box-shadow: 0 0 20px rgba(139, 195, 74, 0.2); }
                    50% { box-shadow: 0 0 40px rgba(139, 195, 74, 0.4); }
                }
                .tree-card {
                    animation: fadeIn 0.3s ease-out;
                    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
                }
                .tree-card:hover {
                    transform: translateY(-8px) scale(1.02);
                    box-shadow: 0 20px 40px rgba(0, 0, 0, 0.4);
                }
                .stat-card {
                    transition: all 0.3s ease;
                }
                .stat-card:hover {
                    transform: translateY(-4px);
                    box-shadow: 0 12px 24px rgba(0, 0, 0, 0.3);
                }
            `}</style>

            <div style={containerStyle}>
                {/* Header with Gradient */}
                <motion.div 
                    initial={{ y: -20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    style={headerStyle}
                >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                        <motion.div
                            animate={{ rotate: [0, 10, -10, 0] }}
                            transition={{ duration: 5, repeat: Infinity }}
                            style={{ fontSize: '64px', filter: 'drop-shadow(0 8px 16px rgba(139, 195, 74, 0.4))' }}
                        >
                            <FaTree color="#8bc34a" />
                        </motion.div>
                        <div>
                            <motion.h1 
                                initial={{ x: -20, opacity: 0 }}
                                animate={{ x: 0, opacity: 1 }}
                                transition={{ delay: 0.1 }}
                                style={{ 
                                    color: '#8bc34a', 
                                    fontSize: '42px', 
                                    fontWeight: '700', 
                                    margin: 0,
                                    textShadow: '0 4px 8px rgba(0,0,0,0.3)'
                                }}
                            >
                                TreeVisualizer Pro
                            </motion.h1>
                            <motion.p 
                                initial={{ x: -20, opacity: 0 }}
                                animate={{ x: 0, opacity: 1 }}
                                transition={{ delay: 0.2 }}
                                style={{ 
                                    color: '#8a9a8a', 
                                    margin: '5px 0 0 0',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '15px'
                                }}
                            >
                                <span><FaDatabase /> {stats.totalTrees} Trees</span>
                                <span><BiStats /> {stats.totalNodes} Nodes</span>
                                <span><FaCheckCircle color="#8bc34a" /> {stats.bstCount} BSTs</span>
                            </motion.p>
                        </div>
                    </div>
                    
                    <div style={{ display: 'flex', gap: '12px' }}>
                        {selectedTrees.length > 0 && (
                            <motion.button
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                onClick={deleteSelectedTrees}
                                style={{ ...actionButtonStyle, background: '#ff6b6b20', color: '#ff6b6b' }}
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                            >
                                <FaTrash /> Delete {selectedTrees.length}
                            </motion.button>
                        )}
                        <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={loadTrees}
                            style={actionButtonStyle}
                        >
                            <IoMdRefresh /> Refresh
                        </motion.button>
                        <motion.button
                            whileHover={{ scale: 1.05, y: -2 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={goToCreatePage}
                            style={newTreeButtonStyle}
                        >
                            <FaPlus /> New Tree
                        </motion.button>
                    </div>
                </motion.div>

                {/* Stats Dashboard */}
                <motion.div 
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.3 }}
                    style={statsDashboardStyle}
                >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
                        <MdOutlineSpaceDashboard color="#8bc34a" size={24} />
                        <h3 style={{ color: '#8bc34a', margin: 0 }}>Analytics Dashboard</h3>
                    </div>
                    <div style={statsGridStyle}>
                        <StatCard 
                            icon={<FaTree />}
                            label="Total Trees"
                            value={stats.totalTrees}
                            trend="+12%"
                            color="#8bc34a"
                        />
                        <StatCard 
                            icon={<BiStats />}
                            label="Total Nodes"
                            value={stats.totalNodes}
                            trend="+8%"
                            color="#4caf50"
                        />
                        <StatCard 
                            icon={<MdHeight />}
                            label="Avg Height"
                            value={trees.length > 0 ? Math.round(trees.reduce((sum, t) => sum + (t.stats?.height || 0), 0) / trees.length * 10) / 10 : 0}
                            unit=""
                            color="#ffd700"
                        />
                        <StatCard 
                            icon={<FaCheckCircle />}
                            label="BST Rate"
                            value={stats.totalTrees > 0 ? Math.round((stats.bstCount / stats.totalTrees) * 100) : 0}
                            unit="%"
                            color="#8bc34a"
                        />
                    </div>
                </motion.div>

                {/* Filters Bar with Glassmorphism */}
                <motion.div 
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.4 }}
                    style={filtersBarStyle}
                >
                    <div style={searchBoxStyle}>
                        <FaSearch color="#6a8a6a" />
                        <input
                            type="text"
                            placeholder="Search trees by name..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            style={searchInputStyle}
                        />
                    </div>

                    <div style={filterControlsStyle}>
                        <div style={filterGroupStyle}>
                            <FaFilter color="#6a8a6a" />
                            <select 
                                value={filterType} 
                                onChange={(e) => setFilterType(e.target.value)}
                                style={selectStyle}
                            >
                                <option value="all">All Trees</option>
                                <option value="bst">BST Only</option>
                                <option value="avl">AVL Only</option>
                                <option value="perfect">Perfect Trees</option>
                                <option value="empty">Empty Trees</option>
                                <option value="non-empty">Non-Empty Trees</option>
                            </select>
                        </div>

                        <div style={filterGroupStyle}>
                            <FaSort color="#6a8a6a" />
                            <select 
                                value={sortBy} 
                                onChange={(e) => setSortBy(e.target.value)}
                                style={selectStyle}
                            >
                                <option value="createdAt">Date</option>
                                <option value="name">Name</option>
                                <option value="nodeCount">Node Count</option>
                                <option value="height">Height</option>
                            </select>
                        </div>

                        <motion.button 
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc')}
                            style={sortButtonStyle}
                        >
                            {sortOrder === 'asc' ? <FaArrowUp /> : <FaArrowDown />}
                            {sortOrder === 'asc' ? ' Ascending' : ' Descending'}
                        </motion.button>

                        <div style={viewToggleStyle}>
                            <motion.button
                                whileHover={{ scale: 1.1 }}
                                whileTap={{ scale: 0.9 }}
                                onClick={() => setViewMode('grid')}
                                style={{ ...viewButtonStyle, background: viewMode === 'grid' ? '#2a4a2a' : 'transparent' }}
                            >
                                ▦
                            </motion.button>
                            <motion.button
                                whileHover={{ scale: 1.1 }}
                                whileTap={{ scale: 0.9 }}
                                onClick={() => setViewMode('list')}
                                style={{ ...viewButtonStyle, background: viewMode === 'list' ? '#2a4a2a' : 'transparent' }}
                            >
                                ☰
                            </motion.button>
                        </div>
                    </div>
                </motion.div>

                {/* Error Message */}
                <AnimatePresence>
                    {error && (
                        <motion.div
                            initial={{ opacity: 0, y: -20 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -20 }}
                            style={errorStyle}
                        >
                            <span>❌ {error}</span>
                            <motion.button
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={loadTrees}
                                style={retryButtonStyle}
                            >
                                Retry
                            </motion.button>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Tree Grid/List */}
                <AnimatePresence mode="wait">
                    <motion.div 
                        key={viewMode}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        style={viewMode === 'grid' ? gridStyle : listStyle}
                    >
                        {filteredAndSortedTrees.length === 0 ? (
                            <motion.div
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                                style={emptyStateStyle}
                            >
                                <motion.div
                                    animate={{ y: [0, -10, 0] }}
                                    transition={{ duration: 3, repeat: Infinity }}
                                    style={{ fontSize: '100px', marginBottom: '20px' }}
                                >
                                    {searchTerm || filterType !== 'all' ? '🔍' : '🌱'}
                                </motion.div>
                                <h3 style={{ color: '#a5d6a5', fontSize: '28px', marginBottom: '10px' }}>
                                    {searchTerm || filterType !== 'all' ? 'No matching trees' : 'No trees yet'}
                                </h3>
                                <p style={{ color: '#8a9a8a', fontSize: '16px', marginBottom: '30px' }}>
                                    {searchTerm || filterType !== 'all' 
                                        ? 'Try adjusting your filters' 
                                        : 'Click "New Tree" to create your first tree'}
                                </p>
                                {(searchTerm || filterType !== 'all') && (
                                    <motion.button
                                        whileHover={{ scale: 1.05 }}
                                        whileTap={{ scale: 0.95 }}
                                        onClick={() => {
                                            setSearchTerm('');
                                            setFilterType('all');
                                        }}
                                        style={clearFiltersButtonStyle}
                                    >
                                        Clear Filters
                                    </motion.button>
                                )}
                            </motion.div>
                        ) : (
                            filteredAndSortedTrees.map((tree, index) => (
                                <motion.div
                                    key={tree._id}
                                    layout
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, scale: 0.9 }}
                                    transition={{ delay: index * 0.05 }}
                                    className="tree-card"
                                    onClick={() => window.location.href = `/tree/${tree._id}`}
                                    style={{
                                        ...(viewMode === 'grid' ? cardStyle : listCardStyle),
                                        borderColor: getTreeTypeColor(tree),
                                        background: `linear-gradient(135deg, rgba(20, 35, 20, 0.95), rgba(10, 20, 10, 0.98))`,
                                        position: 'relative',
                                        overflow: 'hidden'
                                    }}
                                >
                                    {/* Background Gradient */}
                                    <div style={{
                                        position: 'absolute',
                                        top: 0,
                                        left: 0,
                                        right: 0,
                                        bottom: 0,
                                        background: getTreeTypeGradient(tree),
                                        pointerEvents: 'none'
                                    }} />

                                    {/* Selection Checkbox */}
                                    <motion.div
                                        whileHover={{ scale: 1.1 }}
                                        style={{
                                            position: 'absolute',
                                            top: '10px',
                                            left: '10px',
                                            zIndex: 10
                                        }}
                                    >
                                        <input
                                            type="checkbox"
                                            checked={selectedTrees.includes(tree._id)}
                                            onChange={(e) => toggleTreeSelection(tree._id, e)}
                                            onClick={(e) => e.stopPropagation()}
                                            style={{
                                                width: '20px',
                                                height: '20px',
                                                cursor: 'pointer',
                                                accentColor: '#8bc34a'
                                            }}
                                        />
                                    </motion.div>

                                    {/* Card Content */}
                                    <div style={viewMode === 'grid' ? cardHeaderStyle : listCardHeaderStyle}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                                            <motion.div
                                                whileHover={{ rotate: 360 }}
                                                transition={{ duration: 0.5 }}
                                                style={{ 
                                                    fontSize: viewMode === 'grid' ? '40px' : '32px',
                                                    filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.3))'
                                                }}
                                            >
                                                {getTreeIcon(tree.stats)}
                                            </motion.div>
                                            <div>
                                                <h3 style={{ 
                                                    color: '#ffffff', 
                                                    fontSize: viewMode === 'grid' ? '20px' : '18px', 
                                                    fontWeight: '600', 
                                                    margin: 0,
                                                    textShadow: '0 2px 4px rgba(0,0,0,0.3)'
                                                }}>
                                                    {tree.name}
                                                </h3>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px' }}>
                                                    <FaTag size={12} color="#8a9a8a" />
                                                    <span style={{ color: '#8a9a8a', fontSize: '13px' }}>
                                                        {tree.treeType || 'Custom'}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                        
                                        <motion.button
                                            whileHover={{ scale: 1.1, color: '#ff6b6b' }}
                                            whileTap={{ scale: 0.9 }}
                                            style={deleteButtonStyle}
                                            onClick={(e) => deleteTree(tree._id, e)}
                                        >
                                            <FaTrash />
                                        </motion.button>
                                    </div>

                                    {/* Stats in either grid or list format */}
                                    {viewMode === 'grid' ? (
                                        <>
                                            <div style={cardStatsStyle}>
                                                <div style={statBadgeStyle}>
                                                    <span style={{ color: '#8a9a8a', fontSize: '11px' }}>📊 Nodes</span>
                                                    <span style={{ color: '#8bc34a', fontSize: '20px', fontWeight: 'bold' }}>
                                                        {tree.stats?.nodeCount || 0}
                                                    </span>
                                                </div>
                                                <div style={statBadgeStyle}>
                                                    <span style={{ color: '#8a9a8a', fontSize: '11px' }}>📏 Height</span>
                                                    <span style={{ color: '#8bc34a', fontSize: '20px', fontWeight: 'bold' }}>
                                                        {tree.stats?.height || 0}
                                                    </span>
                                                </div>
                                                <div style={statBadgeStyle}>
                                                    <span style={{ color: '#8a9a8a', fontSize: '11px' }}>🍃 Leaves</span>
                                                    <span style={{ color: '#8bc34a', fontSize: '20px', fontWeight: 'bold' }}>
                                                        {tree.stats?.leafCount || 0}
                                                    </span>
                                                </div>
                                            </div>

                                            <div style={badgesContainerStyle}>
                                                <TreeBadge 
                                                    label="BST" 
                                                    value={tree.stats?.isBST} 
                                                />
                                                <TreeBadge 
                                                    label="AVL" 
                                                    value={tree.stats?.isAVL} 
                                                />
                                                <TreeBadge 
                                                    label="Perfect" 
                                                    value={tree.stats?.isPerfect} 
                                                />
                                            </div>

                                            <div style={cardFooterStyle}>
                                                <span style={{ color: '#8a9a8a', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                    <FaCalendarAlt size={10} /> {formatDate(tree.createdAt)}
                                                </span>
                                                {tree.stats?.nodeCount > 0 ? (
                                                    <span style={{ 
                                                        color: tree.stats.isBST ? '#8bc34a' : '#ff6b6b', 
                                                        fontSize: '12px',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        gap: '4px'
                                                    }}>
                                                        {tree.stats.isBST ? <FaCheckCircle /> : <FaTimesCircle />}
                                                        {tree.stats.isBST ? 'Valid BST' : 'Not BST'}
                                                    </span>
                                                ) : (
                                                    <span style={{ color: '#8a9a8a', fontSize: '12px', fontStyle: 'italic' }}>
                                                        Empty tree
                                                    </span>
                                                )}
                                            </div>
                                        </>
                                    ) : (
                                        <div style={listStatsStyle}>
                                            <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
                                                <div style={{ display: 'flex', gap: '15px' }}>
                                                    <StatPill icon="📊" value={tree.stats?.nodeCount || 0} label="Nodes" />
                                                    <StatPill icon="📏" value={tree.stats?.height || 0} label="Height" />
                                                    <StatPill icon="🍃" value={tree.stats?.leafCount || 0} label="Leaves" />
                                                </div>
                                                <div style={{ display: 'flex', gap: '8px' }}>
                                                    <TreeBadgeCompact label="BST" value={tree.stats?.isBST} />
                                                    <TreeBadgeCompact label="AVL" value={tree.stats?.isAVL} />
                                                    <TreeBadgeCompact label="Perfect" value={tree.stats?.isPerfect} />
                                                </div>
                                                <span style={{ color: '#8a9a8a', fontSize: '12px', marginLeft: 'auto' }}>
                                                    <FaCalendarAlt size={10} /> {formatDate(tree.createdAt)}
                                                </span>
                                            </div>
                                        </div>
                                    )}
                                </motion.div>
                            ))
                        )}
                    </motion.div>
                </AnimatePresence>

                {/* Advanced Analytics Dashboard */}
                {trees.length > 0 && (
                    <motion.div
                        initial={{ y: 20, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        transition={{ delay: 0.5 }}
                        style={advancedDashboardStyle}
                    >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
                            <FaChartPie color="#8bc34a" size={24} />
                            <h3 style={{ color: '#8bc34a', margin: 0 }}>Advanced Analytics</h3>
                        </div>
                        <div style={advancedStatsGridStyle}>
                            <AdvancedStatCard
                                title="BST Success Rate"
                                value={stats.totalTrees > 0 ? Math.round((stats.bstCount / stats.totalTrees) * 100) : 0}
                                unit="%"
                                icon={<FaCheckCircle />}
                                color="#8bc34a"
                                trend="+5%"
                            />
                            <AdvancedStatCard
                                title="AVL Success Rate"
                                value={stats.totalTrees > 0 ? Math.round((stats.avlCount / stats.totalTrees) * 100) : 0}
                                unit="%"
                                icon={<BiGitBranch />}
                                color="#4caf50"
                                trend="+3%"
                            />
                            <AdvancedStatCard
                                title="Perfect Trees"
                                value={stats.perfectCount}
                                icon={<GiTreeGrowth />}
                                color="#ffd700"
                                subtitle={`${stats.totalTrees > 0 ? Math.round((stats.perfectCount / stats.totalTrees) * 100) : 0}% of total`}
                            />
                            <AdvancedStatCard
                                title="Average Density"
                                value={stats.avgNodesPerTree}
                                icon={<FaRegChartBar />}
                                color="#ff9800"
                                subtitle="nodes per tree"
                            />
                        </div>
                    </motion.div>
                )}
            </div>
        </motion.div>
    );
}

// ==========================================
// HELPER COMPONENTS
// ==========================================
const StatCard = ({ icon, label, value, trend, color, unit = '' }) => (
    <motion.div 
        className="stat-card"
        whileHover={{ scale: 1.02 }}
        style={statCardStyle}
    >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
            <span style={{ color, fontSize: '24px' }}>{icon}</span>
            <span style={{ color: '#8a9a8a', fontSize: '13px' }}>{label}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px' }}>
            <span style={{ color: 'white', fontSize: '32px', fontWeight: 'bold' }}>
                {value}{unit}
            </span>
            {trend && (
                <span style={{ color: '#4caf50', fontSize: '14px' }}>{trend}</span>
            )}
        </div>
    </motion.div>
);

const AdvancedStatCard = ({ title, value, unit = '', icon, color, trend, subtitle }) => (
    <motion.div
        whileHover={{ scale: 1.02, y: -2 }}
        style={advancedStatCardStyle}
    >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <span style={{ color: '#8a9a8a', fontSize: '14px' }}>{title}</span>
            <span style={{ color, fontSize: '20px' }}>{icon}</span>
        </div>
        <div style={{ fontSize: '36px', fontWeight: 'bold', color: 'white', marginBottom: '5px' }}>
            {value}{unit}
        </div>
        {trend && <div style={{ color: '#4caf50', fontSize: '13px' }}>{trend}</div>}
        {subtitle && <div style={{ color: '#8a9a8a', fontSize: '12px' }}>{subtitle}</div>}
    </motion.div>
);

const TreeBadge = ({ label, value }) => (
    <motion.span
        whileHover={{ scale: 1.05 }}
        style={{
            padding: '6px 12px',
            borderRadius: '20px',
            fontSize: '12px',
            fontWeight: '600',
            background: value ? 'linear-gradient(135deg, #1a3a1a, #0a2a0a)' : 'linear-gradient(135deg, #2a1a1a, #1a0a0a)',
            color: value ? '#8bc34a' : '#ff6b6b',
            border: `1px solid ${value ? '#8bc34a' : '#ff6b6b'}`,
            opacity: value ? 1 : 0.7,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px'
        }}
    >
        {value ? '✓' : '✗'} {label}
    </motion.span>
);

const TreeBadgeCompact = ({ label, value }) => (
    <span style={{
        padding: '4px 8px',
        borderRadius: '12px',
        fontSize: '11px',
        fontWeight: '600',
        background: value ? '#1a3a1a' : '#2a1a1a',
        color: value ? '#8bc34a' : '#ff6b6b',
        border: `1px solid ${value ? '#8bc34a' : '#ff6b6b'}`,
    }}>
        {label}
    </span>
);

const StatPill = ({ icon, value, label }) => (
    <span style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        background: '#0a1a0a',
        padding: '4px 12px',
        borderRadius: '20px',
        border: '1px solid #2a4a2a'
    }}>
        <span style={{ fontSize: '14px' }}>{icon}</span>
        <span style={{ color: '#8bc34a', fontWeight: 'bold' }}>{value}</span>
        <span style={{ color: '#8a9a8a', fontSize: '11px' }}>{label}</span>
    </span>
);

// ==========================================
// STYLES
// ==========================================
const appStyle = {
    minHeight: '100vh',
    background: 'radial-gradient(circle at 20% 20%, #1a3a1a, #0a150a)',
    padding: '24px'
};

const containerStyle = {
    maxWidth: '1600px',
    margin: '0 auto'
};

const headerStyle = {
    background: 'rgba(20, 40, 20, 0.8)',
    backdropFilter: 'blur(20px)',
    WebkitBackdropFilter: 'blur(20px)',
    border: '1px solid rgba(139, 195, 74, 0.3)',
    borderRadius: '30px',
    padding: '25px 35px',
    marginBottom: '25px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    boxShadow: '0 20px 40px rgba(0, 0, 0, 0.4), 0 0 0 1px rgba(139, 195, 74, 0.1) inset'
};

const actionButtonStyle = {
    background: 'rgba(42, 74, 42, 0.5)',
    border: '1px solid #3a6a3a',
    color: '#d4e8d4',
    padding: '10px 20px',
    borderRadius: '40px',
    fontSize: '14px',
    fontWeight: '500',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    transition: 'all 0.2s ease'
};

const newTreeButtonStyle = {
    ...actionButtonStyle,
    background: 'linear-gradient(135deg, #2a5a2a, #1a3a1a)',
    border: '2px solid #8bc34a',
    padding: '12px 30px',
    fontSize: '16px',
    fontWeight: '600'
};

const statsDashboardStyle = {
    background: 'rgba(20, 35, 20, 0.7)',
    backdropFilter: 'blur(10px)',
    border: '1px solid #2a4a2a',
    borderRadius: '24px',
    padding: '25px',
    marginBottom: '25px'
};

const statsGridStyle = {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '20px'
};

const statCardStyle = {
    background: 'rgba(10, 20, 10, 0.6)',
    border: '1px solid #2a4a2a',
    borderRadius: '20px',
    padding: '20px',
    cursor: 'pointer'
};

const filtersBarStyle = {
    background: 'rgba(20, 35, 20, 0.7)',
    backdropFilter: 'blur(10px)',
    border: '1px solid #2a4a2a',
    borderRadius: '20px',
    padding: '15px 20px',
    marginBottom: '25px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '15px'
};

const searchBoxStyle = {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    background: 'rgba(10, 20, 10, 0.8)',
    border: '1px solid #2a4a2a',
    borderRadius: '40px',
    padding: '10px 20px',
    flex: 1,
    minWidth: '280px'
};

const searchInputStyle = {
    background: 'none',
    border: 'none',
    color: 'white',
    fontSize: '15px',
    width: '100%',
    outline: 'none',
    '::placeholder': {
        color: '#4a604a'
    }
};

const filterControlsStyle = {
    display: 'flex',
    gap: '12px',
    flexWrap: 'wrap',
    alignItems: 'center'
};

const filterGroupStyle = {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    background: 'rgba(10, 20, 10, 0.8)',
    border: '1px solid #2a4a2a',
    borderRadius: '40px',
    padding: '5px 15px'
};

const selectStyle = {
    background: 'none',
    border: 'none',
    color: 'white',
    padding: '8px',
    fontSize: '14px',
    cursor: 'pointer',
    outline: 'none'
};

const sortButtonStyle = {
    background: 'rgba(10, 20, 10, 0.8)',
    border: '1px solid #2a4a2a',
    borderRadius: '40px',
    color: '#8bc34a',
    padding: '10px 20px',
    fontSize: '14px',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    gap: '8px'
};

const viewToggleStyle = {
    display: 'flex',
    gap: '5px',
    background: 'rgba(10, 20, 10, 0.8)',
    border: '1px solid #2a4a2a',
    borderRadius: '40px',
    padding: '3px'
};

const viewButtonStyle = {
    background: 'transparent',
    border: 'none',
    color: '#8a9a8a',
    padding: '8px 12px',
    borderRadius: '30px',
    cursor: 'pointer',
    fontSize: '18px',
    transition: 'all 0.2s'
};

const errorStyle = {
    background: 'rgba(255, 100, 100, 0.15)',
    border: '1px solid #ff6b6b',
    borderRadius: '16px',
    padding: '16px 24px',
    marginBottom: '25px',
    color: '#ffaaaa',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    backdropFilter: 'blur(10px)'
};

const retryButtonStyle = {
    background: '#ff6b6b',
    color: 'white',
    border: 'none',
    padding: '8px 20px',
    borderRadius: '30px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: '500'
};

const gridStyle = {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))',
    gap: '25px',
    marginBottom: '30px'
};

const listStyle = {
    display: 'flex',
    flexDirection: 'column',
    gap: '15px',
    marginBottom: '30px'
};

const cardStyle = {
    background: 'linear-gradient(135deg, rgba(20, 35, 20, 0.95), rgba(10, 20, 10, 0.98))',
    backdropFilter: 'blur(10px)',
    border: '2px solid',
    borderRadius: '24px',
    padding: '25px',
    cursor: 'pointer',
    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
    boxShadow: '0 10px 30px rgba(0, 0, 0, 0.3)',
    position: 'relative'
};

const listCardStyle = {
    ...cardStyle,
    padding: '20px 25px'
};

const cardHeaderStyle = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: '20px'
};

const listCardHeaderStyle = {
    ...cardHeaderStyle,
    marginBottom: '10px'
};

const deleteButtonStyle = {
    background: 'none',
    border: 'none',
    fontSize: '18px',
    cursor: 'pointer',
    color: '#ff6b6b',
    padding: '8px',
    borderRadius: '50%',
    transition: 'all 0.2s',
    opacity: 0.7,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
};

const cardStatsStyle = {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr 1fr',
    gap: '12px',
    marginBottom: '20px'
};

const statBadgeStyle = {
    background: 'rgba(10, 20, 10, 0.8)',
    padding: '10px',
    borderRadius: '16px',
    textAlign: 'center',
    border: '1px solid #2a4a2a'
};

const badgesContainerStyle = {
    display: 'flex',
    gap: '8px',
    marginBottom: '20px',
    flexWrap: 'wrap'
};

const cardFooterStyle = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: '15px',
    borderTop: '1px solid #2a4a2a'
};

const listStatsStyle = {
    marginTop: '10px',
    paddingTop: '10px',
    borderTop: '1px solid #2a4a2a'
};

const emptyStateStyle = {
    gridColumn: '1 / -1',
    textAlign: 'center',
    padding: '100px 20px',
    background: 'rgba(20, 35, 20, 0.5)',
    backdropFilter: 'blur(10px)',
    border: '2px dashed #2a4a2a',
    borderRadius: '40px'
};

const clearFiltersButtonStyle = {
    background: 'linear-gradient(135deg, #2a5a2a, #1a3a1a)',
    color: '#d4e8d4',
    border: '2px solid #3a6a3a',
    padding: '12px 32px',
    borderRadius: '40px',
    fontSize: '16px',
    fontWeight: '600',
    cursor: 'pointer'
};

const advancedDashboardStyle = {
    background: 'rgba(20, 35, 20, 0.7)',
    backdropFilter: 'blur(10px)',
    border: '1px solid #2a4a2a',
    borderRadius: '24px',
    padding: '25px',
    marginTop: '30px'
};

const advancedStatsGridStyle = {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
    gap: '20px'
};

const advancedStatCardStyle = {
    background: 'rgba(10, 20, 10, 0.8)',
    border: '1px solid #2a4a2a',
    borderRadius: '20px',
    padding: '20px',
    cursor: 'pointer',
    transition: 'all 0.2s'
};

const loadingContainerStyle = {
    minHeight: '100vh',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'radial-gradient(circle at 20% 20%, #1a3a1a, #0a150a)'
};

const spinnerStyle = {
    width: '70px',
    height: '70px',
    border: '4px solid #1a3a1a',
    borderTopColor: '#8bc34a',
    borderRightColor: '#8bc34a',
    borderRadius: '50%'
};

const confirmPopupStyle = {
    background: 'linear-gradient(135deg, #1a2a1a, #0a1a0a)',
    border: '2px solid #ff6b6b',
    borderRadius: '24px',
    padding: '30px',
    maxWidth: '380px',
    textAlign: 'center',
    boxShadow: '0 30px 60px rgba(0,0,0,0.5)'
};

const popupButtonStyle = {
    color: 'white',
    border: 'none',
    padding: '12px 24px',
    borderRadius: '40px',
    cursor: 'pointer',
    fontSize: '15px',
    fontWeight: '600',
    flex: 1
};

export default TreeList;