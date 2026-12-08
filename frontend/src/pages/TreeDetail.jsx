import React, { useState, useEffect, useCallback, useMemo } from 'react';
import axios from 'axios';
import { toast, Toaster } from 'react-hot-toast';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';

function TreeDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const isNewTree = id === 'new';

    // ==========================================
    // STATE VARIABLES
    // ==========================================
    const [treeName, setTreeName] = useState('');
    const [treeType, setTreeType] = useState('Custom');
    const [treeDescription, setTreeDescription] = useState('');
    const [arrayInput, setArrayInput] = useState('');
    const [sentinel, setSentinel] = useState('null');
    const [nodes, setNodes] = useState([]);
    const [loading, setLoading] = useState(!isNewTree);
    const [saving, setSaving] = useState(false);
    const [selectedNode, setSelectedNode] = useState(null);
    const [highlightedNodes, setHighlightedNodes] = useState([]);
    const [history, setHistory] = useState([]);
    const [historyIndex, setHistoryIndex] = useState(-1);
    const [activeTab, setActiveTab] = useState('stats');
    const [aggregationData, setAggregationData] = useState(null);
    const [aggregationLoading, setAggregationLoading] = useState(false);
    const [filterValue, setFilterValue] = useState('');
    const [filterLevel, setFilterLevel] = useState('');
    const [isDragging, setIsDragging] = useState(false);
    const [dragNodeId, setDragNodeId] = useState(null);
    const [zoom, setZoom] = useState(1);
    const [error, setError] = useState(null);
    const [pendingChanges, setPendingChanges] = useState(false);
    const [lastSaved, setLastSaved] = useState(null);
    const [autoSave, setAutoSave] = useState(false);
    const [showGrid, setShowGrid] = useState(true);
    const [showCoordinates, setShowCoordinates] = useState(false);

    // ==========================================
    // TREE STATS
    // ==========================================
    const [stats, setStats] = useState({
        nodeCount: 0,
        leafCount: 0,
        height: 0,
        minValue: null,
        maxValue: null,
        diameter: 0,
        isBST: false,
        isBalanced: false,
        isComplete: false,
        isFull: false,
        isPerfect: false,
        isAVL: false,
        isSymmetric: false,
        sumAll: 0,
        average: 0
    });

    // ==========================================
    // MEMOIZED VALUES
    // ==========================================
    const rootNode = useMemo(() => nodes.find(n => n.parentId === null), [nodes]);

    // ==========================================
    // LOAD TREE
    // ==========================================
    useEffect(() => {
        if (!isNewTree) {
            loadTree();
            loadAggregationData();
        }
    }, [id]);

    const loadTree = async () => {
        try {
            setLoading(true);
            const response = await axios.get(`http://localhost:5000/api/trees/${id}`);
            setTreeName(response.data.name);
            setTreeType(response.data.treeType || 'Custom');
            setTreeDescription(response.data.description || '');
            setNodes(response.data.nodes || []);
            if (response.data.stats) {
                setStats(response.data.stats);
            }
            setError(null);
            setLastSaved(new Date());
        } catch (error) {
            setError('Failed to load tree');
            toast.error('Failed to load tree');
            navigate('/');
        } finally {
            setLoading(false);
        }
    };

    const loadAggregationData = async () => {
        setAggregationLoading(true);
        try {
            const response = await axios.get(`http://localhost:5000/api/aggregation/level-distribution/${id}`);
            const data = Array.isArray(response.data) ? response.data : (response.data ? [response.data] : []);
            setAggregationData(data);
        } catch (error) {
            console.error('Failed to load aggregation data', error);
            setAggregationData([]);
        } finally {
            setAggregationLoading(false);
        }
    };

    // ==========================================
    // UNDO/REDO
    // ==========================================
    const saveToHistory = useCallback((newNodes) => {
        setHistory(prev => {
            const newHistory = prev.slice(0, historyIndex + 1);
            newHistory.push(newNodes);
            return newHistory;
        });
        setHistoryIndex(prev => prev + 1);
        setPendingChanges(true);
    }, [historyIndex]);

    const undo = useCallback(() => {
        if (historyIndex > 0) {
            setHistoryIndex(prev => prev - 1);
            setNodes(history[historyIndex - 1]);
            showResultPopup('↩️ Undo', 'Operation undone successfully', 'info');
        }
    }, [historyIndex, history]);

    const redo = useCallback(() => {
        if (historyIndex < history.length - 1) {
            setHistoryIndex(prev => prev + 1);
            setNodes(history[historyIndex + 1]);
            showResultPopup('↪️ Redo', 'Operation redone successfully', 'info');
        }
    }, [historyIndex, history]);

    // Auto-save effect
    useEffect(() => {
        if (autoSave && pendingChanges && !isNewTree) {
            const timer = setTimeout(() => {
                saveTree();
            }, 3000);
            return () => clearTimeout(timer);
        }
    }, [nodes, autoSave, pendingChanges]);

    // Keyboard shortcuts
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.ctrlKey && e.key === 'z') {
                e.preventDefault();
                undo();
            }
            if (e.ctrlKey && e.key === 'y') {
                e.preventDefault();
                redo();
            }
            if (e.key === 'Delete' && selectedNode) {
                deleteSelectedNode();
            }
            if (e.key === 'Escape') {
                setSelectedNode(null);
                setHighlightedNodes([]);
            }
            if (e.ctrlKey && e.key === 's') {
                e.preventDefault();
                saveTree();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [undo, redo, selectedNode]);

    // ==========================================
    // TREE ANALYSIS
    // ==========================================
    const calculateStats = useCallback((currentNodes) => {
        if (!currentNodes || currentNodes.length === 0) {
            setStats({
                nodeCount: 0,
                leafCount: 0,
                height: 0,
                minValue: null,
                maxValue: null,
                diameter: 0,
                isBST: true,
                isBalanced: true,
                isComplete: true,
                isFull: true,
                isPerfect: true,
                isAVL: true,
                isSymmetric: true,
                sumAll: 0,
                average: 0
            });
            return;
        }

        const nodeCount = currentNodes.length;
        const leafCount = currentNodes.filter(n => !currentNodes.some(c => c.parentId === n.id)).length;
        const root = currentNodes.find(n => n.parentId === null);
        
        // Calculate height using BFS
        let height = 0;
        if (root) {
            const queue = [{ nodeId: root.id, level: 1 }];
            const visited = new Set();
            while (queue.length > 0) {
                const { nodeId, level } = queue.shift();
                if (visited.has(nodeId)) continue;
                visited.add(nodeId);
                height = Math.max(height, level);
                const children = currentNodes.filter(n => n.parentId === nodeId);
                children.forEach(child => {
                    if (!visited.has(child.id)) {
                        queue.push({ nodeId: child.id, level: level + 1 });
                    }
                });
            }
        }
        
        const values = currentNodes.map(n => n.value);
        const minValue = Math.min(...values);
        const maxValue = Math.max(...values);
        const sumAll = values.reduce((a, b) => a + b, 0);
        const average = Math.round((sumAll / nodeCount) * 100) / 100;
        
        // Simple BST check
        const isBST = (() => {
            if (!root) return true;
            const stack = [{ nodeId: root.id, min: -Infinity, max: Infinity }];
            while (stack.length > 0) {
                const { nodeId, min, max } = stack.pop();
                const node = currentNodes.find(n => n.id === nodeId);
                if (!node) continue;
                if (node.value <= min || node.value >= max) return false;
                const children = currentNodes.filter(n => n.parentId === nodeId);
                const leftChild = children.find(c => c.value < node.value);
                const rightChild = children.find(c => c.value > node.value);
                if (leftChild) stack.push({ nodeId: leftChild.id, min, max: node.value });
                if (rightChild) stack.push({ nodeId: rightChild.id, min: node.value, max });
            }
            return true;
        })();

        setStats({
            nodeCount,
            leafCount,
            height,
            minValue,
            maxValue,
            diameter: 0,
            isBST,
            isBalanced: false,
            isComplete: false,
            isFull: false,
            isPerfect: false,
            isAVL: false,
            isSymmetric: false,
            sumAll,
            average
        });
    }, []);

    useEffect(() => {
        calculateStats(nodes);
    }, [nodes, calculateStats]);

    // ==========================================
    // FILTERING FUNCTIONS
    // ==========================================
    const getFilteredNodes = useCallback(() => {
        let filtered = [...nodes];
        if (filterValue) {
            const val = parseInt(filterValue);
            if (!isNaN(val)) filtered = filtered.filter(node => node.value === val);
        }
        if (filterLevel) {
            const level = parseInt(filterLevel);
            if (!isNaN(level)) {
                filtered = filtered.filter(node => {
                    let nodeLevel = 0;
                    let current = node;
                    while (current && current.parentId !== null) {
                        nodeLevel++;
                        current = nodes.find(n => n.id === current.parentId);
                        if (!current) break;
                    }
                    return nodeLevel === level;
                });
            }
        }
        return filtered;
    }, [nodes, filterValue, filterLevel]);

    const filteredNodes = useMemo(() => getFilteredNodes(), [getFilteredNodes]);

    // ==========================================
    // POPUP RESULT DISPLAY
    // ==========================================
    const showResultPopup = (title, message, type = 'info') => {
        const colors = {
            success: { border: '#8bc34a', bg: '#1a2a1a', icon: '✅' },
            error: { border: '#ff6b6b', bg: '#2a1a1a', icon: '❌' },
            info: { border: '#4a90e2', bg: '#1a1a2a', icon: 'ℹ️' },
            warning: { border: '#ffd700', bg: '#2a2a1a', icon: '⚠️' }
        };
        
        toast.custom((t) => (
            <motion.div
                initial={{ opacity: 0, y: -20, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                style={{
                    background: colors[type]?.bg || '#1a2a1a',
                    border: `2px solid ${colors[type]?.border || '#8bc34a'}`,
                    borderRadius: '20px',
                    padding: '25px',
                    maxWidth: '450px',
                    width: '100%',
                    boxShadow: '0 25px 50px rgba(0,0,0,0.5)',
                    backdropFilter: 'blur(10px)',
                }}
            >
                <div style={{ display: 'flex', alignItems: 'center', gap: '15px', marginBottom: '15px' }}>
                    <span style={{ fontSize: '32px' }}>{colors[type]?.icon}</span>
                    <h3 style={{ color: colors[type]?.border, margin: 0, fontSize: '22px' }}>{title}</h3>
                </div>
                <div style={{ 
                    color: '#e0e0e0', fontSize: '15px', lineHeight: '1.7',
                    background: 'rgba(0,0,0,0.3)', padding: '18px', borderRadius: '14px',
                    marginBottom: '20px', maxHeight: '300px', overflowY: 'auto',
                    whiteSpace: 'pre-wrap', border: '1px solid rgba(255,255,255,0.1)'
                }}>
                    {message}
                </div>
                <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => toast.dismiss(t.id)}
                    style={{
                        background: colors[type]?.border,
                        color: '#1a1a1a',
                        border: 'none',
                        padding: '14px 24px',
                        borderRadius: '12px',
                        cursor: 'pointer',
                        width: '100%',
                        fontSize: '16px',
                        fontWeight: '600',
                    }}
                >
                    Close
                </motion.button>
            </motion.div>
        ), { duration: 8000, position: 'top-center' });
    };

    // ==========================================
    // BUILD TREE FROM ARRAY
    // ==========================================
    const buildTree = () => {
        if (!arrayInput.trim()) {
            showResultPopup('⚠️ Error', 'Please enter an array', 'error');
            return;
        }

        try {
            const cleanInput = arrayInput.replace(/[\[\]]/g, '').trim();
            if (!cleanInput) {
                showResultPopup('⚠️ Error', 'Array cannot be empty', 'error');
                return;
            }
            
            const items = cleanInput.split(',').map(item => item.trim());
            const values = [];
            
            for (let i = 0; i < items.length; i++) {
                const item = items[i];
                if (item === sentinel) {
                    values.push(null);
                } else {
                    const num = Number(item);
                    if (isNaN(num)) {
                        showResultPopup('⚠️ Error', `Invalid number at position ${i}: "${item}"`, 'error');
                        return;
                    }
                    values.push(num);
                }
            }

            const newNodes = [];
            const startX = 400;
            const nodeMap = new Map();

            for (let i = 0; i < values.length; i++) {
                if (values[i] !== null) {
                    const level = Math.floor(Math.log2(i + 1));
                    const position = i + 1 - Math.pow(2, level);
                    const totalInLevel = Math.pow(2, level);
                    
                    const x = startX + (position - totalInLevel / 2 + 0.5) * 100;
                    const y = 50 + level * 80;
                    
                    let parentId = null;
                    if (i > 0) {
                        const parentIndex = Math.floor((i - 1) / 2);
                        if (values[parentIndex] !== null) parentId = parentIndex;
                    }

                    const node = {
                        id: i,
                        value: values[i],
                        x: Math.max(50, Math.min(750, x)),
                        y: Math.max(30, Math.min(500, y)),
                        parentId: parentId,
                        level: level,
                    };
                    newNodes.push(node);
                    nodeMap.set(i, node);
                }
            }

            // Validate parent-child relationships
            for (const node of newNodes) {
                if (node.parentId !== null && !nodeMap.has(node.parentId)) {
                    showResultPopup('⚠️ Error', 'Invalid tree structure: parent not found', 'error');
                    return;
                }
            }

            setNodes(newNodes);
            saveToHistory(newNodes);
            showResultPopup('✅ Success', `Tree built with ${newNodes.length} nodes`, 'success');

        } catch (error) {
            showResultPopup('❌ Error', 'Failed to build tree: ' + error.message, 'error');
        }
    };

    // ==========================================
    // DRAG AND DROP
    // ==========================================
    const handleDragStart = (e, nodeId) => {
        e.preventDefault();
        setIsDragging(true);
        setDragNodeId(nodeId);
    };

    const handleDrag = useCallback((e) => {
        if (!isDragging || !dragNodeId) return;
        const canvas = document.querySelector('.tree-canvas');
        if (!canvas) return;
        
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left - 25;
        const y = e.clientY - rect.top - 25;
        
        const constrainedX = Math.max(20, Math.min(rect.width - 70, x));
        const constrainedY = Math.max(20, Math.min(rect.height - 70, y));
        
        setNodes(prev => prev.map(node =>
            node.id === dragNodeId ? { ...node, x: constrainedX, y: constrainedY } : node
        ));
    }, [isDragging, dragNodeId]);

    const handleDragEnd = useCallback(() => {
        if (isDragging && dragNodeId) {
            saveToHistory(nodes);
            setIsDragging(false);
            setDragNodeId(null);
        }
    }, [isDragging, dragNodeId, nodes, saveToHistory]);

    useEffect(() => {
        if (isDragging) {
            window.addEventListener('mousemove', handleDrag);
            window.addEventListener('mouseup', handleDragEnd);
            return () => {
                window.removeEventListener('mousemove', handleDrag);
                window.removeEventListener('mouseup', handleDragEnd);
            };
        }
    }, [isDragging, handleDrag, handleDragEnd]);

    // ==========================================
    // TRAVERSALS
    // ==========================================
    const inorderTraversal = () => {
        if (nodes.length === 0) {
            showResultPopup('⚠️ Warning', 'Tree is empty', 'warning');
            return;
        }

        const result = [];
        const traverse = (nodeId) => {
            const node = nodes.find(n => n.id === nodeId);
            if (!node) return;
            const children = nodes.filter(n => n.parentId === nodeId).sort((a, b) => a.id - b.id);
            if (children[0]) traverse(children[0].id);
            result.push(node.value);
            if (children[1]) traverse(children[1].id);
        };

        if (rootNode) {
            traverse(rootNode.id);
            showResultPopup('🔄 Inorder Traversal', result.join(' → '), 'info');
        }
    };

    const preorderTraversal = () => {
        if (nodes.length === 0) {
            showResultPopup('⚠️ Warning', 'Tree is empty', 'warning');
            return;
        }

        const result = [];
        const traverse = (nodeId) => {
            const node = nodes.find(n => n.id === nodeId);
            if (!node) return;
            result.push(node.value);
            const children = nodes.filter(n => n.parentId === nodeId).sort((a, b) => a.id - b.id);
            if (children[0]) traverse(children[0].id);
            if (children[1]) traverse(children[1].id);
        };

        if (rootNode) {
            traverse(rootNode.id);
            showResultPopup('🔄 Preorder Traversal', result.join(' → '), 'info');
        }
    };

    const postorderTraversal = () => {
        if (nodes.length === 0) {
            showResultPopup('⚠️ Warning', 'Tree is empty', 'warning');
            return;
        }

        const result = [];
        const traverse = (nodeId) => {
            const node = nodes.find(n => n.id === nodeId);
            if (!node) return;
            const children = nodes.filter(n => n.parentId === nodeId).sort((a, b) => a.id - b.id);
            if (children[0]) traverse(children[0].id);
            if (children[1]) traverse(children[1].id);
            result.push(node.value);
        };

        if (rootNode) {
            traverse(rootNode.id);
            showResultPopup('🔄 Postorder Traversal', result.join(' → '), 'info');
        }
    };

    const levelOrderTraversal = () => {
        if (nodes.length === 0) {
            showResultPopup('⚠️ Warning', 'Tree is empty', 'warning');
            return;
        }

        const result = [];
        const queue = [rootNode];
        
        while (queue.length > 0) {
            const node = queue.shift();
            if (!node) continue;
            result.push(node.value);
            const children = nodes.filter(n => n.parentId === node.id).sort((a, b) => a.id - b.id);
            children.forEach(child => queue.push(child));
        }

        showResultPopup('🔄 Level Order Traversal', result.join(' → '), 'info');
    };

    // ==========================================
    // RELATIONSHIP FEATURES
    // ==========================================
    const findAncestors = () => {
        if (!selectedNode) {
            showResultPopup('⚠️ Warning', 'Select a node first', 'warning');
            return;
        }

        const node = nodes.find(n => n.id === selectedNode);
        if (!node) return;

        const ancestors = [];
        let current = node;
        
        while (current && current.parentId !== null) {
            const parent = nodes.find(n => n.id === current.parentId);
            if (parent) {
                ancestors.push(parent);
                current = parent;
            } else break;
        }

        if (ancestors.length === 0) {
            showResultPopup('👆 Ancestors', `Node ${node.value} is root (no ancestors)`, 'info');
        } else {
            setHighlightedNodes(ancestors.map(a => a.id));
            showResultPopup('👆 Ancestors', 
                `Ancestors of node ${node.value}:\n` +
                ancestors.map((a, i) => `• Level ${i+1}: ${a.value}`).join('\n'), 'success');
        }
    };

    const findDescendants = () => {
        if (!selectedNode) {
            showResultPopup('⚠️ Warning', 'Select a node first', 'warning');
            return;
        }

        const node = nodes.find(n => n.id === selectedNode);
        if (!node) return;

        const descendants = [];
        const queue = [node.id];
        const visited = new Set();
        
        while (queue.length > 0) {
            const currentId = queue.shift();
            if (visited.has(currentId)) continue;
            visited.add(currentId);
            
            const children = nodes.filter(n => n.parentId === currentId);
            children.forEach(child => {
                if (!visited.has(child.id)) {
                    descendants.push(child);
                    queue.push(child.id);
                }
            });
        }

        if (descendants.length === 0) {
            showResultPopup('👇 Descendants', `Node ${node.value} has no descendants (leaf node)`, 'info');
        } else {
            setHighlightedNodes(descendants.map(d => d.id));
            showResultPopup('👇 Descendants', 
                `Node ${node.value} has ${descendants.length} descendants:\n` +
                descendants.map(d => `• Node ${d.value}`).join('\n'), 'success');
        }
    };

    const findSiblings = () => {
        if (!selectedNode) {
            showResultPopup('⚠️ Warning', 'Select a node first', 'warning');
            return;
        }

        const node = nodes.find(n => n.id === selectedNode);
        if (!node) return;

        if (!node.parentId) {
            showResultPopup('👥 Siblings', `Node ${node.value} is root (no siblings)`, 'info');
            return;
        }

        const siblings = nodes.filter(n => n.parentId === node.parentId && n.id !== node.id);

        if (siblings.length === 0) {
            showResultPopup('👥 Siblings', `Node ${node.value} has no siblings`, 'info');
        } else {
            setHighlightedNodes(siblings.map(s => s.id));
            showResultPopup('👥 Siblings', 
                `Node ${node.value} has ${siblings.length} siblings:\n` +
                siblings.map(s => `• Node ${s.value}`).join('\n'), 'success');
        }
    };

    const findCousins = () => {
        if (!selectedNode) {
            showResultPopup('⚠️ Warning', 'Select a node first', 'warning');
            return;
        }

        const node = nodes.find(n => n.id === selectedNode);
        if (!node) return;

        // Find node's level and parent
        let nodeLevel = 0;
        let nodeParent = node.parentId;
        let current = node;
        
        while (current && current.parentId !== null) {
            nodeLevel++;
            current = nodes.find(n => n.id === current.parentId);
            if (current) nodeParent = current.id;
        }

        // Find all nodes at same level with different parent
        const cousins = nodes.filter(n => {
            if (n.id === node.id) return false;
            
            let level = 0;
            let curr = n;
            while (curr && curr.parentId !== null) {
                level++;
                curr = nodes.find(n2 => n2.id === curr.parentId);
            }
            
            return level === nodeLevel && curr?.id !== nodeParent;
        });

        if (cousins.length === 0) {
            showResultPopup('👥 Cousins', `Node ${node.value} has no cousins`, 'info');
        } else {
            setHighlightedNodes(cousins.map(c => c.id));
            showResultPopup('👥 Cousins', 
                `Node ${node.value} has ${cousins.length} cousins:\n` +
                cousins.map(c => `• Node ${c.value}`).join('\n'), 'success');
        }
    };

    // ==========================================
    // SUBTREE PROBLEMS
    // ==========================================
    const findLargestBST = () => {
        if (nodes.length === 0) {
            showResultPopup('⚠️ Warning', 'Tree is empty', 'warning');
            return;
        }

        let largestBST = [];
        let maxSize = 0;

        const checkSubtree = (nodeId) => {
            const node = nodes.find(n => n.id === nodeId);
            if (!node) return { isBST: true, size: 0, nodes: [] };

            const children = nodes.filter(n => n.parentId === nodeId);
            const left = children.find(c => c.value < node.value);
            const right = children.find(c => c.value > node.value);

            const leftResult = left ? checkSubtree(left.id) : { isBST: true, size: 0, nodes: [] };
            const rightResult = right ? checkSubtree(right.id) : { isBST: true, size: 0, nodes: [] };

            const isBST = leftResult.isBST && rightResult.isBST && 
                         (left ? left.value < node.value : true) &&
                         (right ? right.value > node.value : true);

            const size = 1 + leftResult.size + rightResult.size;
            const subtreeNodes = [node, ...leftResult.nodes, ...rightResult.nodes];

            if (isBST && size > maxSize) {
                maxSize = size;
                largestBST = subtreeNodes;
            }

            return { isBST, size, nodes: subtreeNodes };
        };

        if (rootNode) {
            checkSubtree(rootNode.id);
            setHighlightedNodes(largestBST.map(n => n.id));
            showResultPopup('🔍 Largest BST Subtree', 
                `Found BST subtree with ${maxSize} nodes\n\nHighlighted in gold`, 'success');
        }
    };

    const findLCA = () => {
        if (nodes.length < 2) {
            showResultPopup('⚠️ Warning', 'Need at least 2 nodes', 'warning');
            return;
        }

        toast((t) => (
            <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                style={popupStyle}
            >
                <h3 style={{ color: '#8bc34a', marginBottom: '20px' }}>🔍 Find Lowest Common Ancestor</h3>
                <input id="val1" type="number" placeholder="First node value" style={popupInputStyle} />
                <input id="val2" type="number" placeholder="Second node value" style={{ ...popupInputStyle, marginTop: '10px' }} />
                <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
                    <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => {
                            const val1 = document.getElementById('val1').value;
                            const val2 = document.getElementById('val2').value;
                            
                            if (!val1 || !val2) {
                                toast.error('Enter both values');
                                return;
                            }
                            
                            const node1 = nodes.find(n => n.value === parseInt(val1));
                            const node2 = nodes.find(n => n.value === parseInt(val2));
                            
                            if (!node1 || !node2) {
                                toast.error('Values not found');
                                return;
                            }
                            
                            const getPath = (node) => {
                                const path = [];
                                let current = node;
                                while (current) {
                                    path.push(current.id);
                                    current = nodes.find(n => n.id === current.parentId);
                                }
                                return path;
                            };

                            const path1 = getPath(node1);
                            const path2 = getPath(node2);
                            
                            let lca = null;
                            for (let id of path1) {
                                if (path2.includes(id)) {
                                    lca = nodes.find(n => n.id === id);
                                    break;
                                }
                            }

                            if (lca) {
                                setHighlightedNodes([node1.id, node2.id, lca.id]);
                                toast.dismiss(t.id);
                                showResultPopup('🔍 LCA Found', 
                                    `LCA of ${node1.value} and ${node2.value} is ${lca.value}`, 'success');
                            }
                        }}
                        style={popupButtonStyle}
                    >
                        Find LCA
                    </motion.button>
                    <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => toast.dismiss(t.id)}
                        style={{ ...popupButtonStyle, background: '#4a2a2a' }}
                    >
                        Cancel
                    </motion.button>
                </div>
            </motion.div>
        ), { duration: 10000 });
    };

    const findMaxDepth = () => {
        if (nodes.length === 0) {
            showResultPopup('⚠️ Warning', 'Tree is empty', 'warning');
            return;
        }
        showResultPopup('📏 Maximum Depth', `Tree height: ${stats.height}`, 'info');
    };

    const findMinDepth = () => {
        if (nodes.length === 0) {
            showResultPopup('⚠️ Warning', 'Tree is empty', 'warning');
            return;
        }
        
        const leaves = nodes.filter(n => !nodes.some(c => c.parentId === n.id));
        const depths = leaves.map(leaf => {
            let depth = 1;
            let current = leaf;
            while (current && current.parentId !== null) {
                depth++;
                current = nodes.find(n => n.id === current.parentId);
            }
            return depth;
        });
        const minDepth = Math.min(...depths);
        
        showResultPopup('📏 Minimum Depth', `Shortest path to leaf: ${minDepth}`, 'info');
    };

    const findDiameter = () => {
        if (nodes.length === 0) {
            showResultPopup('⚠️ Warning', 'Tree is empty', 'warning');
            return;
        }
        showResultPopup('📐 Diameter', `Longest path between nodes: ${stats.diameter}`, 'info');
    };

    const countLeafNodes = () => {
        showResultPopup('🍃 Leaf Nodes', `Total leaf nodes: ${stats.leafCount}`, 'info');
    };

    // ==========================================
    // NODE OPERATIONS
    // ==========================================
    const addRoot = () => {
        if (nodes.length > 0) {
            showResultPopup('⚠️ Warning', 'Tree already has a root. Delete existing nodes first.', 'warning');
            return;
        }

        toast((t) => (
            <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                style={popupStyle}
            >
                <h3 style={{ color: '#8bc34a', marginBottom: '20px' }}>🌳 Add Root Node</h3>
                <input id="rootValue" type="number" placeholder="Enter value" style={popupInputStyle} autoFocus />
                <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
                    <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => {
                            const input = document.getElementById('rootValue');
                            const value = input.value;
                            
                            if (!value) {
                                toast.error('Please enter a value');
                                return;
                            }
                            
                            const numValue = parseInt(value);
                            if (isNaN(numValue)) {
                                toast.error('Invalid number');
                                return;
                            }
                            
                            const newNode = {
                                id: Date.now(),
                                value: numValue,
                                x: 400,
                                y: 50,
                                parentId: null,
                                level: 0,
                            };
                            
                            setNodes([newNode]);
                            saveToHistory([newNode]);
                            toast.dismiss(t.id);
                            showResultPopup('✅ Success', `Root node with value ${numValue} created`, 'success');
                        }}
                        style={popupButtonStyle}
                    >
                        Add Root
                    </motion.button>
                    <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => toast.dismiss(t.id)}
                        style={{ ...popupButtonStyle, background: '#4a2a2a' }}
                    >
                        Cancel
                    </motion.button>
                </div>
            </motion.div>
        ), { duration: 10000 });
    };

    const addChild = () => {
        if (!selectedNode) {
            showResultPopup('⚠️ Warning', 'Select a parent node first', 'warning');
            return;
        }

        const parent = nodes.find(n => n.id === selectedNode);
        
        toast((t) => (
            <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                style={popupStyle}
            >
                <h3 style={{ color: '#8bc34a', marginBottom: '20px' }}>
                    ➕ Add Child to Node {parent.value}
                </h3>
                <input id="childValue" type="number" placeholder="Enter value" style={popupInputStyle} autoFocus />
                <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
                    <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => {
                            const input = document.getElementById('childValue');
                            const value = input.value;
                            
                            if (!value) {
                                toast.error('Please enter a value');
                                return;
                            }
                            
                            const numValue = parseInt(value);
                            if (isNaN(numValue)) {
                                toast.error('Invalid number');
                                return;
                            }
                            
                            let parentLevel = 0;
                            let current = parent;
                            while (current && current.parentId !== null) {
                                parentLevel++;
                                current = nodes.find(n => n.id === current.parentId);
                            }
                            
                            const newNode = {
                                id: Date.now(),
                                value: numValue,
                                x: parent.x + (Math.random() * 100 - 50),
                                y: parent.y + 80,
                                parentId: selectedNode,
                                level: parentLevel + 1,
                            };
                            
                            setNodes(prev => [...prev, newNode]);
                            saveToHistory([...nodes, newNode]);
                            toast.dismiss(t.id);
                            showResultPopup('✅ Success', `Child with value ${numValue} added`, 'success');
                        }}
                        style={popupButtonStyle}
                    >
                        Add Child
                    </motion.button>
                    <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => toast.dismiss(t.id)}
                        style={{ ...popupButtonStyle, background: '#4a2a2a' }}
                    >
                        Cancel
                    </motion.button>
                </div>
            </motion.div>
        ), { duration: 10000 });
    };

    const editSelectedNode = () => {
        if (!selectedNode) {
            showResultPopup('⚠️ Warning', 'Select a node to edit', 'warning');
            return;
        }

        const node = nodes.find(n => n.id === selectedNode);
        
        toast((t) => (
            <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                style={popupStyle}
            >
                <h3 style={{ color: '#8bc34a', marginBottom: '20px' }}>
                    ✎ Edit Node {node.value}
                </h3>
                <input id="editValue" type="number" defaultValue={node.value} style={popupInputStyle} autoFocus />
                <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
                    <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => {
                            const input = document.getElementById('editValue');
                            const value = input.value;
                            const numValue = parseInt(value);
                            
                            if (isNaN(numValue)) {
                                toast.error('Invalid number');
                                return;
                            }
                            
                            setNodes(prev => prev.map(n => 
                                n.id === selectedNode ? { ...n, value: numValue } : n
                            ));
                            saveToHistory(nodes);
                            toast.dismiss(t.id);
                            showResultPopup('✅ Success', `Node updated to ${numValue}`, 'success');
                        }}
                        style={popupButtonStyle}
                    >
                        Update
                    </motion.button>
                    <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => toast.dismiss(t.id)}
                        style={{ ...popupButtonStyle, background: '#4a2a2a' }}
                    >
                        Cancel
                    </motion.button>
                </div>
            </motion.div>
        ), { duration: 10000 });
    };

    const deleteSelectedNode = () => {
        if (!selectedNode) {
            showResultPopup('⚠️ Warning', 'Select a node to delete', 'warning');
            return;
        }

        const node = nodes.find(n => n.id === selectedNode);
        
        toast((t) => (
            <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                style={{ ...popupStyle, border: '2px solid #ff6b6b' }}
            >
                <h3 style={{ color: '#ff6b6b', marginBottom: '20px' }}>
                    🗑️ Delete Node {node.value}?
                </h3>
                <p style={{ color: '#ffaaaa', marginBottom: '20px', textAlign: 'center' }}>
                    This will delete all its children too!
                </p>
                <div style={{ display: 'flex', gap: '10px' }}>
                    <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => {
                            const nodesToDelete = new Set();
                            const findDescendants = (id) => {
                                if (nodesToDelete.has(id)) return;
                                nodesToDelete.add(id);
                                nodes.forEach(node => {
                                    if (node.parentId === id) findDescendants(node.id);
                                });
                            };
                            
                            findDescendants(selectedNode);
                            setNodes(prev => prev.filter(node => !nodesToDelete.has(node.id)));
                            saveToHistory(nodes);
                            setSelectedNode(null);
                            toast.dismiss(t.id);
                            showResultPopup('✅ Success', `Node and ${nodesToDelete.size - 1} children deleted`, 'success');
                        }}
                        style={{ ...popupButtonStyle, background: '#ff6b6b', flex: 2 }}
                    >
                        Yes, Delete
                    </motion.button>
                    <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => toast.dismiss(t.id)}
                        style={{ ...popupButtonStyle, background: '#2a4a2a', flex: 1 }}
                    >
                        Cancel
                    </motion.button>
                </div>
            </motion.div>
        ), { duration: 10000 });
    };

    // ==========================================
    // TREE CONVERSIONS
    // ==========================================
    const convertToBST = () => {
        if (nodes.length === 0) {
            showResultPopup('⚠️ Warning', 'Tree is empty', 'warning');
            return;
        }
        
        const values = nodes.map(n => n.value).sort((a, b) => a - b);
        
        const inorder = [];
        const traverse = (nodeId) => {
            const node = nodes.find(n => n.id === nodeId);
            if (!node) return;
            const children = nodes.filter(n => n.parentId === nodeId).sort((a, b) => a.value - b.value);
            if (children[0]) traverse(children[0].id);
            inorder.push(node);
            if (children[1]) traverse(children[1].id);
        };
        
        if (rootNode) {
            traverse(rootNode.id);
            const newNodes = nodes.map(node => ({...node}));
            inorder.forEach((node, index) => {
                const target = newNodes.find(n => n.id === node.id);
                if (target) target.value = values[index];
            });
            setNodes(newNodes);
            saveToHistory(newNodes);
            showResultPopup('🔄 Converted to BST', 'Tree structure preserved, values rearranged', 'success');
        }
    };

    const convertToBalanced = () => {
        if (nodes.length === 0) {
            showResultPopup('⚠️ Warning', 'Tree is empty', 'warning');
            return;
        }
        
        const values = nodes.map(n => n.value).sort((a, b) => a - b);
        
        const buildBalanced = (start, end, level = 0, offset = 0) => {
            if (start > end) return [];
            const mid = Math.floor((start + end) / 2);
            const x = 400 + offset * 80;
            const y = 50 + level * 80;
            const node = {
                id: Date.now() + mid,
                value: values[mid],
                x: Math.max(50, Math.min(750, x)),
                y: Math.max(30, Math.min(500, y)),
                parentId: null,
                level: level,
            };
            const leftNodes = buildBalanced(start, mid - 1, level + 1, offset - 1);
            const rightNodes = buildBalanced(mid + 1, end, level + 1, offset + 1);
            leftNodes.forEach(n => n.parentId = node.id);
            rightNodes.forEach(n => n.parentId = node.id);
            return [node, ...leftNodes, ...rightNodes];
        };

        const newNodes = buildBalanced(0, values.length - 1);
        setNodes(newNodes);
        saveToHistory(newNodes);
        showResultPopup('⚖️ Tree Balanced', 'Tree rebuilt as balanced BST', 'success');
    };

    const convertToMirror = () => {
        if (nodes.length === 0) {
            showResultPopup('⚠️ Warning', 'Tree is empty', 'warning');
            return;
        }
        
        const newNodes = nodes.map(node => ({ ...node, x: 800 - node.x }));
        setNodes(newNodes);
        saveToHistory(newNodes);
        showResultPopup('🪞 Tree Mirrored', 'Tree flipped horizontally', 'success');
    };

    // ==========================================
    // FILTER APPLY
    // ==========================================
    const applyFilter = () => {
        const count = filteredNodes.length;
        if (count === nodes.length) {
            showResultPopup('🔍 Filter', 'No nodes match the filter criteria', 'info');
        } else {
            showResultPopup('🔍 Filter', `Showing ${count} of ${nodes.length} nodes`, 'success');
        }
    };

    const clearFilter = () => {
        setFilterValue('');
        setFilterLevel('');
        showResultPopup('✨ Filter Cleared', 'Showing all nodes', 'success');
    };

    // ==========================================
    // SAVE TREE
    // ==========================================
    const saveTree = async () => {
        if (!treeName) {
            showResultPopup('⚠️ Error', 'Please enter a tree name', 'error');
            return;
        }

        if (treeName.length < 3) {
            showResultPopup('⚠️ Error', 'Tree name must be at least 3 characters', 'error');
            return;
        }

        setSaving(true);
        try {
            const treeData = {
                name: treeName,
                description: treeDescription,
                treeType: treeType,
                nodes: nodes,
                stats: stats
            };

            if (isNewTree) {
                const response = await axios.post('http://localhost:5000/api/trees', treeData);
                showResultPopup('✅ Success', 'Tree created successfully!', 'success');
                setPendingChanges(false);
                setLastSaved(new Date());
                setTimeout(() => {
                    window.location.href = `/tree/${response.data._id}`;
                }, 1500);
            } else {
                await axios.put(`http://localhost:5000/api/trees/${id}`, treeData);
                showResultPopup('✅ Success', 'Tree updated successfully!', 'success');
                setPendingChanges(false);
                setLastSaved(new Date());
            }
        } catch (error) {
            showResultPopup('❌ Error', error.response?.data?.error || 'Failed to save tree', 'error');
        } finally {
            setSaving(false);
        }
    };

    // ==========================================
    // CLEAR HIGHLIGHT
    // ==========================================
    const clearHighlight = () => {
        setHighlightedNodes([]);
        showResultPopup('✨ Highlights Cleared', 'All node highlights removed', 'success');
    };

    // ==========================================
    // LOAD AGGREGATION DATA
    // ==========================================
    const loadTreeStats = async () => {
        try {
            const response = await axios.get('http://localhost:5000/api/aggregation/tree-stats');
            const data = Array.isArray(response.data) ? response.data : (response.data ? [response.data] : []);
            if (!data || data.length === 0) {
                setAggregationData([]);
                showResultPopup('📊 Global Statistics', 'No trees available', 'info');
                return;
            }

            // helper to compute height from nodes if backend didn't provide it
            const computeHeightFromNodes = (nodes) => {
                if (!Array.isArray(nodes) || nodes.length === 0) return 0;
                const childrenMap = new Map();
                nodes.forEach(n => {
                    childrenMap.set(n.id, nodes.filter(c => c.parentId === n.id).map(c => c.id));
                });

                const root = nodes.find(n => n.parentId === null) || nodes[0];

                const height = (id) => {
                    const children = childrenMap.get(id) || [];
                    if (children.length === 0) return 1;
                    return 1 + Math.max(...children.map(cId => height(cId)));
                };

                return height(root.id);
            };

            setAggregationData(data);

            const statsText = data.map(stat => {
                const treeName = stat.treeName || stat.name || 'Unnamed Tree';
                const nodeCount = stat.nodeCount ?? (stat.nodes ? stat.nodes.length : 0);
                let height = stat.height ?? stat.stats?.height ?? null;
                if ((height === null || height === undefined) && stat.nodes) {
                    try {
                        height = computeHeightFromNodes(stat.nodes);
                    } catch (e) {
                        height = '-';
                    }
                }

                const heightText = (height === null || height === undefined) ? '-' : height;
                return `${treeName}: ${nodeCount} nodes, height ${heightText}`;
            }).join('\n');

            showResultPopup('📊 Global Statistics', statsText || 'No data available', 'info');
        } catch (error) {
            const message = error.response?.data?.error || error.message || 'Failed to load aggregation data';
            setAggregationData([]);
            showResultPopup('❌ Error', message, 'error');
        }
    };

    // ==========================================
    // ZOOM CONTROLS
    // ==========================================
    const zoomIn = () => setZoom(prev => Math.min(prev + 0.1, 2));
    const zoomOut = () => setZoom(prev => Math.max(prev - 0.1, 0.5));
    const resetZoom = () => setZoom(1);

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
                    Loading tree...
                </motion.p>
            </motion.div>
        );
    }

    if (error) {
        return (
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                style={{
                    minHeight: '100vh',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: '#0a1f0a',
                    color: '#ff6b6b'
                }}
            >
                <motion.div
                    animate={{ scale: [1, 1.1, 1] }}
                    transition={{ duration: 2, repeat: Infinity }}
                    style={{ fontSize: '80px', marginBottom: '20px' }}
                >
                    😢
                </motion.div>
                <h2 style={{ marginBottom: '20px' }}>Error Loading Tree</h2>
                <p style={{ margin: '20px 0', color: '#8a9a8a' }}>{error}</p>
                <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => navigate('/')}
                    style={buttonStyle}
                >
                    ← Go Back
                </motion.button>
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
                @keyframes spin { to { transform: rotate(360deg); } }
                @keyframes pulse {
                    0% { box-shadow: 0 0 0 0 rgba(139, 195, 74, 0.4); }
                    70% { box-shadow: 0 0 0 15px rgba(139, 195, 74, 0); }
                    100% { box-shadow: 0 0 0 0 rgba(139, 195, 74, 0); }
                }
                .node {
                    transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
                    cursor: pointer;
                    user-select: none;
                }
                .node:hover {
                    transform: scale(1.15);
                    filter: drop-shadow(0 0 15px rgba(139, 195, 74, 0.6));
                    z-index: 20;
                }
                .node.selected {
                    border-color: #ffd700 !important;
                    filter: drop-shadow(0 0 20px #ffd700);
                    transform: scale(1.15);
                    animation: pulse 2s infinite;
                }
                .node.highlighted {
                    border-color: #ffd700 !important;
                    filter: drop-shadow(0 0 15px #ffd700);
                }
                .node.dragging {
                    opacity: 0.8;
                    transform: scale(1.2);
                    filter: drop-shadow(0 0 25px #8bc34a);
                    z-index: 100;
                }
            `}</style>

            <div style={containerStyle}>
                {/* Header */}
                <motion.div 
                    initial={{ y: -20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    style={headerStyle}
                >
                    <div style={{ display: 'flex', gap: '15px', alignItems: 'center' }}>
                        <motion.button
                            whileHover={{ scale: 1.05, x: -2 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => navigate('/')} 
                            style={backButtonStyle}
                        >
                            ← Back
                        </motion.button>
                        <div>
                            <h2 style={{ color: '#8bc34a', margin: 0, display: 'flex', alignItems: 'center', gap: '10px' }}>
                                {isNewTree ? 'Create New Tree' : treeName}
                                {pendingChanges && (
                                    <motion.span
                                        animate={{ opacity: [1, 0.5, 1] }}
                                        transition={{ duration: 2, repeat: Infinity }}
                                        style={{ fontSize: '14px', color: '#ffd700' }}
                                    >
                                        ●
                                    </motion.span>
                                )}
                            </h2>
                            {lastSaved && !isNewTree && (
                                <span style={{ color: '#8a9a8a', fontSize: '12px' }}>
                                    Last saved: {lastSaved.toLocaleTimeString()}
                                </span>
                            )}
                        </div>
                    </div>
                    
                    <div style={{ display: 'flex', gap: '8px' }}>
                        <ToolbarButton 
                            onClick={undo} 
                            disabled={historyIndex <= 0}
                            icon="↩️"
                            tooltip="Undo (Ctrl+Z)"
                        />
                        <ToolbarButton 
                            onClick={redo} 
                            disabled={historyIndex >= history.length - 1}
                            icon="↪️"
                            tooltip="Redo (Ctrl+Y)"
                        />
                        <ToolbarButton 
                            onClick={clearHighlight} 
                            icon="✨"
                            tooltip="Clear Highlights"
                        />
                        <ToolbarButton 
                            onClick={zoomIn} 
                            icon="🔍+"
                            tooltip="Zoom In"
                        />
                        <ToolbarButton 
                            onClick={zoomOut} 
                            icon="🔍-"
                            tooltip="Zoom Out"
                        />
                        <ToolbarButton 
                            onClick={resetZoom} 
                            icon="⟲"
                            tooltip="Reset Zoom"
                        />
                        <ToolbarButton 
                            onClick={loadTreeStats} 
                            icon="📊"
                            tooltip="Global Statistics"
                        />
                        <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={saveTree} 
                            disabled={saving} 
                            style={{
                                ...buttonStyle,
                                background: saving ? '#1a2a1a' : 'linear-gradient(135deg, #2a5a2a, #1a3a1a)',
                                padding: '8px 24px',
                                fontWeight: '600',
                                opacity: saving ? 0.5 : 1,
                                cursor: saving ? 'not-allowed' : 'pointer',
                                border: '2px solid #8bc34a'
                            }}
                        >
                            💾 {saving ? 'Saving...' : 'Save Tree'}
                        </motion.button>
                    </div>
                </motion.div>

                {/* Tabs */}
                <motion.div 
                    initial={{ y: -20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.1 }}
                    style={tabContainerStyle}
                >
                    {[
                        { id: 'stats', icon: '📊', label: 'Statistics' },
                        { id: 'traversal', icon: '🔄', label: 'Traversals' },
                        { id: 'problems', icon: '🔍', label: 'Problems' },
                        { id: 'relationships', icon: '👥', label: 'Relationships' },
                        { id: 'convert', icon: '🔄', label: 'Convert' },
                        { id: 'filter', icon: '🔍', label: 'Filter' },
                        { id: 'analytics', icon: '📈', label: 'Analytics' }
                    ].map(tab => (
                        <motion.button
                            key={tab.id}
                            whileHover={{ scale: 1.05, y: -2 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => setActiveTab(tab.id)}
                            style={activeTab === tab.id ? activeTabStyle : tabStyle}
                        >
                            {tab.icon} {tab.label}
                        </motion.button>
                    ))}
                </motion.div>

                {/* Main Content */}
                <div style={mainContentStyle}>
                    {/* Left Panel */}
                    <motion.div 
                        initial={{ x: -20, opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        transition={{ delay: 0.2 }}
                        style={leftPanelStyle}
                    >
                        {/* Tree Info */}
                        <div style={sectionStyle}>
                            <h4 style={sectionTitleStyle}>📋 Tree Information</h4>
                            
                            <div style={inputGroupStyle}>
                                <label style={labelStyle}>Tree Name *</label>
                                <input 
                                    type="text" 
                                    value={treeName} 
                                    onChange={(e) => setTreeName(e.target.value)} 
                                    placeholder="My Tree" 
                                    style={inputStyle} 
                                />
                                {treeName.length > 0 && treeName.length < 3 && (
                                    <small style={{ color: '#ff6b6b' }}>Minimum 3 characters</small>
                                )}
                            </div>

                            <div style={inputGroupStyle}>
                                <label style={labelStyle}>Tree Type</label>
                                <select 
                                    value={treeType} 
                                    onChange={(e) => setTreeType(e.target.value)}
                                    style={inputStyle}
                                >
                                    <option value="Custom">Custom</option>
                                    <option value="BST">BST</option>
                                    <option value="AVL">AVL</option>
                                    <option value="Binary">Binary</option>
                                    <option value="Complete">Complete</option>
                                    <option value="Perfect">Perfect</option>
                                </select>
                            </div>

                            <div style={inputGroupStyle}>
                                <label style={labelStyle}>Description</label>
                                <textarea 
                                    value={treeDescription} 
                                    onChange={(e) => setTreeDescription(e.target.value)} 
                                    placeholder="Tree description (optional)"
                                    style={{ ...inputStyle, minHeight: '80px' }}
                                    maxLength={500}
                                />
                                <small style={{ color: '#8a9a8a' }}>
                                    {treeDescription.length}/500 characters
                                </small>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '10px' }}>
                                <label style={{ display: 'flex', alignItems: 'center', gap: '5px', cursor: 'pointer' }}>
                                    <input
                                        type="checkbox"
                                        checked={autoSave}
                                        onChange={(e) => setAutoSave(e.target.checked)}
                                        style={{ accentColor: '#8bc34a' }}
                                    />
                                    <span style={{ color: '#8a9a8a', fontSize: '13px' }}>Auto-save</span>
                                </label>
                                <label style={{ display: 'flex', alignItems: 'center', gap: '5px', cursor: 'pointer' }}>
                                    <input
                                        type="checkbox"
                                        checked={showGrid}
                                        onChange={(e) => setShowGrid(e.target.checked)}
                                        style={{ accentColor: '#8bc34a' }}
                                    />
                                    <span style={{ color: '#8a9a8a', fontSize: '13px' }}>Show Grid</span>
                                </label>
                                <label style={{ display: 'flex', alignItems: 'center', gap: '5px', cursor: 'pointer' }}>
                                    <input
                                        type="checkbox"
                                        checked={showCoordinates}
                                        onChange={(e) => setShowCoordinates(e.target.checked)}
                                        style={{ accentColor: '#8bc34a' }}
                                    />
                                    <span style={{ color: '#8a9a8a', fontSize: '13px' }}>Show Coordinates</span>
                                </label>
                            </div>
                        </div>

                        {/* Array Input */}
                        <div style={sectionStyle}>
                            <h4 style={sectionTitleStyle}>📥 Build from Array</h4>
                            
                            <div style={inputGroupStyle}>
                                <label style={labelStyle}>Array (level order)</label>
                                <input 
                                    type="text" 
                                    value={arrayInput} 
                                    onChange={(e) => setArrayInput(e.target.value)} 
                                    placeholder="3,9,20,null,null,15,7" 
                                    style={inputStyle} 
                                />
                            </div>

                            <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                                <div style={{ flex: 1 }}>
                                    <label style={labelStyle}>Sentinel</label>
                                    <input 
                                        type="text" 
                                        value={sentinel} 
                                        onChange={(e) => setSentinel(e.target.value)} 
                                        placeholder="null" 
                                        style={{ ...inputStyle, width: '100%' }} 
                                    />
                                </div>
                                <motion.button
                                    whileHover={{ scale: 1.02 }}
                                    whileTap={{ scale: 0.98 }}
                                    onClick={buildTree} 
                                    style={{
                                        ...buttonStyle,
                                        marginTop: '20px',
                                        padding: '10px 20px',
                                        background: 'linear-gradient(135deg, #2a5a2a, #1a3a1a)'
                                    }}
                                >
                                    Build Tree
                                </motion.button>
                            </div>
                        </div>

                        {/* Manual Operations */}
                        <div style={sectionStyle}>
                            <h4 style={sectionTitleStyle}>🛠️ Manual Operations</h4>
                            
                            <div style={grid2Style}>
                                <ActionButton 
                                    onClick={addRoot} 
                                    icon="🌳"
                                    label="Add Root"
                                    disabled={false}
                                />
                                <ActionButton 
                                    onClick={addChild} 
                                    icon="➕"
                                    label="Add Child"
                                    disabled={!selectedNode}
                                />
                                <ActionButton 
                                    onClick={editSelectedNode} 
                                    icon="✎"
                                    label="Edit Node"
                                    disabled={!selectedNode}
                                />
                                <ActionButton 
                                    onClick={deleteSelectedNode} 
                                    icon="🗑️"
                                    label="Delete Node"
                                    disabled={!selectedNode}
                                />
                            </div>

                            <AnimatePresence>
                                {selectedNode && (
                                    <motion.div
                                        initial={{ opacity: 0, y: -10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: -10 }}
                                        style={selectedInfoStyle}
                                    >
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <span>
                                                Selected: <strong>{nodes.find(n => n.id === selectedNode)?.value}</strong>
                                            </span>
                                            <small style={{ color: '#8a9a8a' }}>ID: {selectedNode}</small>
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>

                        {/* Tab Content */}
                        <AnimatePresence mode="wait">
                            <motion.div
                                key={activeTab}
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: 20 }}
                                transition={{ duration: 0.2 }}
                            >
                                {activeTab === 'stats' && (
                                    <div style={sectionStyle}>
                                        <h4 style={sectionTitleStyle}>📊 Tree Statistics</h4>
                                        
                                        <div style={statsGridStyle}>
                                            <StatCard icon="📊" label="Nodes" value={stats.nodeCount} />
                                            <StatCard icon="🍃" label="Leaves" value={stats.leafCount} />
                                            <StatCard icon="📏" label="Height" value={stats.height} />
                                            <StatCard icon="📐" label="Diameter" value={stats.diameter} />
                                            <StatCard icon="⬇️" label="Min" value={stats.minValue} />
                                            <StatCard icon="⬆️" label="Max" value={stats.maxValue} />
                                            <StatCard icon="➕" label="Sum" value={stats.sumAll} />
                                            <StatCard icon="⚖️" label="Avg" value={stats.average} />
                                        </div>

                                        <div style={{ marginTop: '20px' }}>
                                            <h5 style={{ color: '#8bc34a', marginBottom: '15px' }}>Tree Properties</h5>
                                            <div style={badgeGridStyle}>
                                                <PropertyBadge label="BST" value={stats.isBST} />
                                                <PropertyBadge label="AVL" value={stats.isAVL} />
                                                <PropertyBadge label="Balanced" value={stats.isBalanced} />
                                                <PropertyBadge label="Complete" value={stats.isComplete} />
                                                <PropertyBadge label="Full" value={stats.isFull} />
                                                <PropertyBadge label="Perfect" value={stats.isPerfect} />
                                                <PropertyBadge label="Symmetric" value={stats.isSymmetric} />
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {activeTab === 'traversal' && (
                                    <div style={sectionStyle}>
                                        <h4 style={sectionTitleStyle}>🔄 Tree Traversals</h4>
                                        
                                        <div style={grid2Style}>
                                            <TraversalCard 
                                                onClick={inorderTraversal}
                                                icon="🌿"
                                                label="Inorder"
                                                description="Left → Root → Right"
                                            />
                                            <TraversalCard 
                                                onClick={preorderTraversal}
                                                icon="🌱"
                                                label="Preorder"
                                                description="Root → Left → Right"
                                            />
                                            <TraversalCard 
                                                onClick={postorderTraversal}
                                                icon="🍃"
                                                label="Postorder"
                                                description="Left → Right → Root"
                                            />
                                            <TraversalCard 
                                                onClick={levelOrderTraversal}
                                                icon="📊"
                                                label="Level Order"
                                                description="Breadth-first"
                                            />
                                        </div>
                                    </div>
                                )}

                                {activeTab === 'problems' && (
                                    <div style={sectionStyle}>
                                        <h4 style={sectionTitleStyle}>🔍 Tree Problems</h4>
                                        
                                        <div style={grid2Style}>
                                            <ProblemCard 
                                                onClick={findLargestBST}
                                                icon="🌲"
                                                label="Largest BST"
                                                description="Find biggest BST subtree"
                                            />
                                            <ProblemCard 
                                                onClick={findLCA}
                                                icon="👪"
                                                label="LCA"
                                                description="Lowest Common Ancestor"
                                            />
                                            <ProblemCard 
                                                onClick={findMaxDepth}
                                                icon="📏"
                                                label="Max Depth"
                                                description="Tree height"
                                            />
                                            <ProblemCard 
                                                onClick={findMinDepth}
                                                icon="📐"
                                                label="Min Depth"
                                                description="Shortest path to leaf"
                                            />
                                            <ProblemCard 
                                                onClick={findDiameter}
                                                icon="🔄"
                                                label="Diameter"
                                                description="Longest path"
                                            />
                                            <ProblemCard 
                                                onClick={countLeafNodes}
                                                icon="🍃"
                                                label="Count Leaves"
                                                description="Number of leaf nodes"
                                            />
                                        </div>
                                    </div>
                                )}

                                {activeTab === 'relationships' && (
                                    <div style={sectionStyle}>
                                        <h4 style={sectionTitleStyle}>👥 Node Relationships</h4>
                                        <p style={{ color: '#8a9a8a', fontSize: '13px', marginBottom: '15px' }}>
                                            Select a node first to see its relationships
                                        </p>
                                        
                                        <div style={grid2Style}>
                                            <RelationshipCard 
                                                onClick={findAncestors}
                                                icon="👆"
                                                label="Ancestors"
                                                description="Parent, grandparent, etc."
                                                disabled={!selectedNode}
                                            />
                                            <RelationshipCard 
                                                onClick={findDescendants}
                                                icon="👇"
                                                label="Descendants"
                                                description="Children, grandchildren"
                                                disabled={!selectedNode}
                                            />
                                            <RelationshipCard 
                                                onClick={findSiblings}
                                                icon="👥"
                                                label="Siblings"
                                                description="Same parent"
                                                disabled={!selectedNode}
                                            />
                                            <RelationshipCard 
                                                onClick={findCousins}
                                                icon="👪"
                                                label="Cousins"
                                                description="Same level, diff parent"
                                                disabled={!selectedNode}
                                            />
                                        </div>
                                    </div>
                                )}

                                {activeTab === 'convert' && (
                                    <div style={sectionStyle}>
                                        <h4 style={sectionTitleStyle}>🔄 Convert Tree</h4>
                                        
                                        <div style={grid2Style}>
                                            <ConversionCard 
                                                onClick={convertToBST}
                                                icon="🌲"
                                                label="To BST"
                                                description="Preserve structure, rearrange values"
                                            />
                                            <ConversionCard 
                                                onClick={convertToBalanced}
                                                icon="⚖️"
                                                label="To Balanced"
                                                description="Rebuild as balanced BST"
                                            />
                                            <ConversionCard 
                                                onClick={convertToMirror}
                                                icon="🪞"
                                                label="To Mirror"
                                                description="Flip horizontally"
                                            />
                                        </div>
                                    </div>
                                )}

                                {activeTab === 'filter' && (
                                    <div style={sectionStyle}>
                                        <h4 style={sectionTitleStyle}>🔍 Filter Nodes</h4>
                                        
                                        <div style={inputGroupStyle}>
                                            <label style={labelStyle}>Filter by Value</label>
                                            <input 
                                                type="number" 
                                                value={filterValue} 
                                                onChange={(e) => setFilterValue(e.target.value)}
                                                placeholder="Enter value"
                                                style={inputStyle}
                                            />
                                        </div>

                                        <div style={inputGroupStyle}>
                                            <label style={labelStyle}>Filter by Level</label>
                                            <input 
                                                type="number" 
                                                value={filterLevel} 
                                                onChange={(e) => setFilterLevel(e.target.value)}
                                                placeholder="Enter level (0 = root)"
                                                style={inputStyle}
                                                min="0"
                                            />
                                        </div>

                                        <div style={grid2Style}>
                                            <motion.button
                                                whileHover={{ scale: 1.02 }}
                                                whileTap={{ scale: 0.98 }}
                                                onClick={applyFilter}
                                                style={buttonStyle}
                                            >
                                                Apply Filter
                                            </motion.button>
                                            <motion.button
                                                whileHover={{ scale: 1.02 }}
                                                whileTap={{ scale: 0.98 }}
                                                onClick={clearFilter}
                                                style={buttonStyle}
                                            >
                                                Clear Filter
                                            </motion.button>
                                        </div>

                                        <div style={noteStyle}>
                                            👁️ Showing {filteredNodes.length} of {nodes.length} nodes
                                        </div>
                                    </div>
                                )}

                                {activeTab === 'analytics' && (
                                    <div style={sectionStyle}>
                                        <h4 style={sectionTitleStyle}>📈 Level Analytics</h4>

                                        {nodes.length === 0 ? (
                                            <p style={{ color: '#8a9a8a', textAlign: 'center' }}>
                                                No nodes yet. Add some nodes to see level distribution
                                            </p>
                                        ) : aggregationLoading ? (
                                            <div style={{ display: 'flex', justifyContent: 'center', padding: '20px' }}>
                                                <div style={spinnerStyle} />
                                            </div>
                                        ) : (!aggregationData || aggregationData.length === 0) ? (
                                            <p style={{ color: '#8a9a8a', textAlign: 'center' }}>
                                                No analytics data. Click 📊 button in header to load analytics
                                            </p>
                                        ) : (
                                            <div>
                                                {aggregationData.map((level, index) => {
                                                    const count = Number(level.count ?? 0);
                                                    const avg = (level.avgValue !== undefined && level.avgValue !== null) ? Number(level.avgValue) : null;
                                                    const values = Array.isArray(level.values) ? level.values : [];
                                                    const total = stats.nodeCount || nodes.length || 1;
                                                    const percent = total > 0 ? Math.round((count / total) * 100) : 0;

                                                    return (
                                                        <motion.div
                                                            key={index}
                                                            initial={{ opacity: 0, x: -20 }}
                                                            animate={{ opacity: 1, x: 0 }}
                                                            transition={{ delay: index * 0.06 }}
                                                            style={analyticsItemStyle}
                                                        >
                                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                                <span style={{ color: '#8bc34a', fontWeight: '600' }}>
                                                                    Level {level._id}
                                                                </span>
                                                                <span style={{ color: 'white', fontWeight: 'bold' }}>
                                                                    {count} nodes
                                                                </span>
                                                            </div>
                                                            <div style={{ fontSize: '12px', color: '#8a9a8a', marginTop: '5px' }}>
                                                                Avg: {avg !== null ? avg.toFixed(2) : '-'} | Values: {values.join(', ') || '-'}
                                                            </div>
                                                            <div style={progressBarStyle}>
                                                                <motion.div
                                                                    initial={{ width: 0 }}
                                                                    animate={{ width: `${percent}%` }}
                                                                    transition={{ duration: 0.8, delay: index * 0.06 }}
                                                                    style={{
                                                                        height: '100%',
                                                                        background: 'linear-gradient(90deg, #8bc34a, #4caf50)',
                                                                        borderRadius: '4px'
                                                                    }}
                                                                />
                                                            </div>
                                                        </motion.div>
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </motion.div>
                        </AnimatePresence>
                    </motion.div>

                    {/* Canvas */}
                    <motion.div 
                        initial={{ x: 20, opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        transition={{ delay: 0.2 }}
                        style={canvasPanelStyle}
                    >
                        <div style={{
                            ...canvasStyle,
                            transform: `scale(${zoom})`,
                            transformOrigin: 'top left',
                            width: `${100 / zoom}%`,
                            height: `${100 / zoom}%`,
                            backgroundImage: showGrid ? `
                                linear-gradient(rgba(139, 195, 74, 0.1) 1px, transparent 1px),
                                linear-gradient(90deg, rgba(139, 195, 74, 0.1) 1px, transparent 1px)
                            ` : 'none',
                            backgroundSize: '50px 50px'
                        }}>
                            {/* SVG Lines */}
                            <svg style={svgStyle}>
                                {filteredNodes.map(node => {
                                    if (node.parentId !== null) {
                                        const parent = filteredNodes.find(n => n.id === node.parentId);
                                        if (parent) {
                                            const isHighlighted = highlightedNodes.includes(node.id) || 
                                                                highlightedNodes.includes(parent.id);
                                            return (
                                                <motion.line
                                                    key={`line-${node.id}`}
                                                    initial={{ pathLength: 0, opacity: 0 }}
                                                    animate={{ pathLength: 1, opacity: 1 }}
                                                    transition={{ duration: 0.5 }}
                                                    x1={parent.x + 25}
                                                    y1={parent.y + 25}
                                                    x2={node.x + 25}
                                                    y2={node.y + 25}
                                                    stroke={isHighlighted ? '#ffd700' : '#3a5a3a'}
                                                    strokeWidth={isHighlighted ? '3' : '2'}
                                                    style={{ 
                                                        transition: 'stroke 0.3s ease',
                                                        filter: isHighlighted ? 'drop-shadow(0 0 5px #ffd700)' : 'none'
                                                    }}
                                                />
                                            );
                                        }
                                    }
                                    return null;
                                })}
                            </svg>

                            {/* Nodes */}
                            {filteredNodes.map((node, index) => {
                                const isSelected = selectedNode === node.id;
                                const isHighlighted = highlightedNodes.includes(node.id);
                                const isDragging = dragNodeId === node.id;
                                
                                return (
                                    <motion.div
                                        key={node.id}
                                        initial={{ scale: 0, opacity: 0 }}
                                        animate={{ scale: 1, opacity: 1 }}
                                        transition={{ delay: index * 0.02, duration: 0.3 }}
                                        className={`node ${isSelected ? 'selected' : ''} ${isHighlighted ? 'highlighted' : ''} ${isDragging ? 'dragging' : ''}`}
                                        style={{
                                            position: 'absolute',
                                            left: node.x,
                                            top: node.y,
                                            width: '50px',
                                            height: '50px',
                                            background: node.parentId === null 
                                                ? 'radial-gradient(circle at 30% 30%, #4caf50, #1a3a1a)' 
                                                : 'radial-gradient(circle at 30% 30%, #8bc34a, #1a3a1a)',
                                            border: isSelected || isHighlighted 
                                                ? '3px solid #ffd700' 
                                                : '2px solid #8bc34a',
                                            borderRadius: '50%',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            color: 'white',
                                            fontWeight: 'bold',
                                            fontSize: '16px',
                                            boxShadow: isHighlighted 
                                                ? '0 0 20px #ffd700, 0 4px 8px rgba(0,0,0,0.3)' 
                                                : '0 4px 8px rgba(0,0,0,0.3)',
                                            cursor: isDragging ? 'grabbing' : 'grab',
                                            zIndex: isDragging ? 100 : isSelected ? 50 : 10,
                                        }}
                                        onClick={() => setSelectedNode(node.id)}
                                        onDoubleClick={() => editSelectedNode()}
                                        onMouseDown={(e) => handleDragStart(e, node.id)}
                                        whileHover={{ scale: 1.15 }}
                                        whileTap={{ scale: 0.95 }}
                                        title={`Value: ${node.value}\nLevel: ${node.level || 0}\nParent: ${node.parentId !== null ? 'Yes' : 'Root'}`}
                                    >
                                        {showCoordinates ? (
                                            <div style={{ fontSize: '10px', textAlign: 'center' }}>
                                                {node.value}<br/>
                                                <span style={{ fontSize: '8px' }}>({Math.round(node.x)},{Math.round(node.y)})</span>
                                            </div>
                                        ) : (
                                            node.value
                                        )}
                                    </motion.div>
                                );
                            })}

                            {nodes.length === 0 && (
                                <motion.div
                                    initial={{ opacity: 0, scale: 0.5 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    transition={{ duration: 0.5 }}
                                    style={emptyStateStyle}
                                >
                                    <motion.div
                                        animate={{ 
                                            y: [0, -10, 0],
                                            rotate: [0, 5, -5, 0]
                                        }}
                                        transition={{ duration: 4, repeat: Infinity }}
                                        style={{ fontSize: '80px', marginBottom: '20px' }}
                                    >
                                        🌳
                                    </motion.div>
                                    <h3 style={{ color: '#4a6a4a', marginBottom: '10px' }}>No Tree Yet</h3>
                                    <p style={{ color: '#6a8a6a' }}>Enter an array and click Build</p>
                                    <p style={{ color: '#6a8a6a', fontSize: '14px', marginTop: '10px' }}>
                                        or use manual operations to add nodes
                                    </p>
                                </motion.div>
                            )}
                        </div>
                        
                        <div style={instructionsStyle}>
                            <span>👆 Click to select</span>
                            <span>•</span>
                            <span>✏️ Double-click to edit</span>
                            <span>•</span>
                            <span>🖱️ Drag to move</span>
                            <span>•</span>
                            <span>⌨️ Ctrl+Z undo | Ctrl+Y redo</span>
                            <span>•</span>
                            <span>🔍 Zoom: {(zoom * 100).toFixed(0)}%</span>
                        </div>
                    </motion.div>
                </div>
            </div>
        </motion.div>
    );
}

// ==========================================
// HELPER COMPONENTS
// ==========================================
const ToolbarButton = ({ onClick, disabled, icon, tooltip }) => (
    <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={onClick}
        disabled={disabled}
        style={{
            ...buttonStyle,
            opacity: disabled ? 0.3 : 1,
            cursor: disabled ? 'not-allowed' : 'pointer',
            padding: '8px 12px',
            fontSize: '18px'
        }}
        title={tooltip}
    >
        {icon}
    </motion.button>
);

const ActionButton = ({ onClick, icon, label, disabled }) => (
    <motion.button
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        onClick={onClick}
        disabled={disabled}
        style={{
            ...buttonStyle,
            opacity: disabled ? 0.3 : 1,
            cursor: disabled ? 'not-allowed' : 'pointer',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            padding: '12px',
            background: disabled ? '#1a1a1a' : 'linear-gradient(135deg, #1a3a1a, #0a1a0a)'
        }}
    >
        <span style={{ fontSize: '24px', marginBottom: '5px' }}>{icon}</span>
        <span>{label}</span>
    </motion.button>
);

const StatCard = ({ icon, label, value }) => (
    <motion.div
        whileHover={{ scale: 1.02 }}
        style={statItemStyle}
    >
        <div style={{ color: '#8a9a8a', fontSize: '12px', marginBottom: '4px' }}>
            {icon} {label}
        </div>
        <div style={{ color: '#8bc34a', fontSize: '20px', fontWeight: 'bold' }}>
            {value ?? '-'}
        </div>
    </motion.div>
);

const PropertyBadge = ({ label, value }) => (
    <motion.div
        whileHover={{ scale: 1.05 }}
        style={{
            padding: '6px 10px',
            borderRadius: '20px',
            fontSize: '12px',
            fontWeight: '600',
            textAlign: 'center',
            background: value ? '#1a3a1a' : '#2a1a1a',
            color: value ? '#8bc34a' : '#ff6b6b',
            border: `1px solid ${value ? '#8bc34a' : '#ff6b6b'}`,
            cursor: 'default'
        }}
    >
        {label}: {value ? '✓' : '✗'}
    </motion.div>
);

const TraversalCard = ({ onClick, icon, label, description }) => (
    <motion.button
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        onClick={onClick}
        style={{
            ...buttonStyle,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            padding: '15px 10px',
            background: 'linear-gradient(135deg, #1a3a1a, #0a1a0a)',
            height: '100px'
        }}
    >
        <span style={{ fontSize: '28px', marginBottom: '5px' }}>{icon}</span>
        <span style={{ fontWeight: '600' }}>{label}</span>
        <span style={{ fontSize: '11px', color: '#8a9a8a', marginTop: '5px' }}>{description}</span>
    </motion.button>
);

const ProblemCard = ({ onClick, icon, label, description }) => (
    <motion.button
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        onClick={onClick}
        style={{
            ...buttonStyle,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            padding: '15px 10px',
            height: '100px'
        }}
    >
        <span style={{ fontSize: '28px', marginBottom: '5px' }}>{icon}</span>
        <span style={{ fontWeight: '600' }}>{label}</span>
        <span style={{ fontSize: '11px', color: '#8a9a8a', marginTop: '5px' }}>{description}</span>
    </motion.button>
);

const RelationshipCard = ({ onClick, icon, label, description, disabled }) => (
    <motion.button
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        onClick={onClick}
        disabled={disabled}
        style={{
            ...buttonStyle,
            opacity: disabled ? 0.3 : 1,
            cursor: disabled ? 'not-allowed' : 'pointer',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            padding: '15px 10px',
            background: disabled ? '#1a1a1a' : 'linear-gradient(135deg, #1a3a1a, #0a1a0a)',
            height: '100px'
        }}
    >
        <span style={{ fontSize: '28px', marginBottom: '5px' }}>{icon}</span>
        <span style={{ fontWeight: '600' }}>{label}</span>
        <span style={{ fontSize: '11px', color: '#8a9a8a', marginTop: '5px' }}>{description}</span>
    </motion.button>
);

const ConversionCard = ({ onClick, icon, label, description }) => (
    <motion.button
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        onClick={onClick}
        style={{
            ...buttonStyle,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            padding: '15px 10px',
            height: '100px'
        }}
    >
        <span style={{ fontSize: '28px', marginBottom: '5px' }}>{icon}</span>
        <span style={{ fontWeight: '600' }}>{label}</span>
        <span style={{ fontSize: '11px', color: '#8a9a8a', marginTop: '5px' }}>{description}</span>
    </motion.button>
);

// ==========================================
// STYLES
// ==========================================
const appStyle = {
    minHeight: '100vh',
    background: 'radial-gradient(circle at 20% 20%, #1a3a1a, #0a150a)',
    padding: '20px'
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
    borderRadius: '16px',
    padding: '15px 25px',
    marginBottom: '20px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    boxShadow: '0 20px 40px rgba(0, 0, 0, 0.4)'
};

const backButtonStyle = {
    background: '#2a4a2a',
    border: 'none',
    color: 'white',
    padding: '8px 20px',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: '500'
};

const buttonStyle = {
    background: '#2a4a2a',
    border: 'none',
    color: 'white',
    padding: '10px 15px',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: '500',
    transition: 'all 0.2s ease'
};

const tabContainerStyle = {
    display: 'flex',
    gap: '8px',
    marginBottom: '20px',
    flexWrap: 'wrap'
};

const tabStyle = {
    background: '#1a2a1a',
    border: '1px solid #2a4a2a',
    color: '#a5d6a5',
    padding: '10px 18px',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: '500'
};

const activeTabStyle = {
    ...tabStyle,
    background: '#2a4a2a',
    color: 'white',
    borderColor: '#8bc34a',
    boxShadow: '0 0 15px rgba(139, 195, 74, 0.3)'
};

const mainContentStyle = {
    display: 'grid',
    gridTemplateColumns: '420px 1fr',
    gap: '20px'
};

const leftPanelStyle = {
    background: 'rgba(20, 35, 20, 0.8)',
    backdropFilter: 'blur(10px)',
    border: '1px solid #2a4a2a',
    borderRadius: '16px',
    padding: '20px',
    maxHeight: 'calc(100vh - 200px)',
    overflowY: 'auto',
    boxShadow: '0 8px 20px rgba(0,0,0,0.3)'
};

const sectionStyle = {
    marginBottom: '25px',
    padding: '15px',
    background: 'rgba(0,0,0,0.2)',
    borderRadius: '12px'
};

const sectionTitleStyle = {
    color: '#8bc34a',
    marginBottom: '15px',
    fontSize: '16px',
    fontWeight: '600',
    borderBottom: '1px solid #2a4a2a',
    paddingBottom: '8px'
};

const inputGroupStyle = {
    marginBottom: '15px'
};

const labelStyle = {
    color: '#a5d6a5',
    display: 'block',
    marginBottom: '5px',
    fontSize: '13px',
    fontWeight: '500'
};

const inputStyle = {
    width: '100%',
    padding: '10px 12px',
    background: '#0a1a0a',
    border: '1px solid #2a4a2a',
    borderRadius: '8px',
    color: 'white',
    fontSize: '14px'
};

const grid2Style = {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '10px'
};

const selectedInfoStyle = {
    marginTop: '10px',
    padding: '12px',
    background: '#1a3a1a',
    borderRadius: '8px',
    fontSize: '14px',
    color: 'white',
    border: '1px solid #8bc34a'
};

const statsGridStyle = {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '10px',
    marginBottom: '15px'
};

const statItemStyle = {
    background: '#0a1a0a',
    padding: '12px',
    borderRadius: '8px',
    border: '1px solid #2a4a2a',
    cursor: 'pointer'
};

const badgeGridStyle = {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '8px'
};

const noteStyle = {
    fontSize: '12px',
    color: '#8a9a8a',
    marginTop: '15px',
    padding: '10px',
    background: '#0a1a0a',
    borderRadius: '6px',
    textAlign: 'center'
};

const canvasPanelStyle = {
    background: 'rgba(20, 35, 20, 0.8)',
    backdropFilter: 'blur(10px)',
    border: '1px solid #2a4a2a',
    borderRadius: '16px',
    padding: '20px',
    minHeight: '700px',
    boxShadow: '0 8px 20px rgba(0,0,0,0.3)'
};

const canvasStyle = {
    position: 'relative',
    height: '600px',
    background: '#0a150a',
    borderRadius: '12px',
    overflow: 'hidden',
    border: '1px solid #2a4a2a',
    boxShadow: 'inset 0 0 30px rgba(0,0,0,0.5)'
};

const svgStyle = {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    pointerEvents: 'none'
};

const emptyStateStyle = {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    textAlign: 'center',
    color: '#4a6a4a'
};

const instructionsStyle = {
    marginTop: '15px',
    padding: '12px',
    background: '#0a1a0a',
    borderRadius: '8px',
    fontSize: '13px',
    color: '#8a9a8a',
    textAlign: 'center',
    border: '1px solid #2a4a2a'
};

const loadingContainerStyle = {
    minHeight: '100vh',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    background: '#0a1f0a'
};

const spinnerStyle = {
    width: '60px',
    height: '60px',
    border: '4px solid #1a3a1a',
    borderTopColor: '#8bc34a',
    borderRadius: '50%'
};

const progressBarStyle = {
    width: '100%',
    height: '6px',
    background: '#1a2a1a',
    borderRadius: '4px',
    marginTop: '8px',
    overflow: 'hidden'
};

const analyticsItemStyle = {
    marginBottom: '15px',
    padding: '10px',
    background: '#0a1a0a',
    borderRadius: '8px',
    border: '1px solid #2a4a2a'
};

// Popup styles
const popupStyle = {
    background: '#1a2a1a',
    color: 'white',
    border: '2px solid #2a5a2a',
    borderRadius: '12px',
    padding: '25px',
    maxWidth: '400px',
    boxShadow: '0 20px 40px rgba(0,0,0,0.5)'
};

const popupInputStyle = {
    width: '100%',
    padding: '12px',
    margin: '5px 0',
    background: '#0a1a0a',
    border: '1px solid #2a4a2a',
    borderRadius: '8px',
    color: 'white',
    fontSize: '14px'
};

const popupButtonStyle = {
    background: '#2a5a2a',
    color: 'white',
    border: 'none',
    padding: '10px 20px',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: '500',
    flex: 1
};

export default TreeDetail;