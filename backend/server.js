const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Connect to MongoDB
mongoose.connect('mongodb://127.0.0.1:27017/treevis')
.then(() => console.log('✅ MongoDB Connected'))
.catch(err => console.log('❌ MongoDB Error:', err));

// ==========================================
// SCHEMA WITH VALIDATION
// ==========================================

// Tree Schema (Parent Collection)
const treeSchema = new mongoose.Schema({
    name: { 
        type: String, 
        required: [true, 'Tree name is required'],
        unique: true,
        trim: true,
        minlength: [3, 'Tree name must be at least 3 characters']
    },
    description: { 
        type: String,
        maxlength: [500, 'Description too long']
    },
    treeType: {
        type: String,
        enum: ['BST', 'AVL', 'Binary', 'Complete', 'Perfect', 'Custom'],
        default: 'Custom'
    },
    nodes: { 
        type: Array, 
        default: [] 
    },
    stats: {
        nodeCount: { type: Number, default: 0 },
        leafCount: { type: Number, default: 0 },
        height: { type: Number, default: 0 },
        minValue: { type: Number, default: null },
        maxValue: { type: Number, default: null },
        diameter: { type: Number, default: 0 },
        isBST: { type: Boolean, default: false },
        isBalanced: { type: Boolean, default: false },
        isComplete: { type: Boolean, default: false },
        isFull: { type: Boolean, default: false },
        isPerfect: { type: Boolean, default: false },
        isAVL: { type: Boolean, default: false },
        isSymmetric: { type: Boolean, default: false },
        sumAll: { type: Number, default: 0 },
        average: { type: Number, default: 0 }
    },
    createdAt: { 
        type: Date, 
        default: Date.now,
        index: true
    },
    updatedAt: { 
        type: Date, 
        default: Date.now 
    }
});

// Node Schema (Child Collection)
const nodeSchema = new mongoose.Schema({
    treeId: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'Tree',
        required: [true, 'Tree ID is required'],
        index: true
    },
    value: { 
        type: Number, 
        required: [true, 'Node value is required'],
        min: [-10000, 'Value too low'],
        max: [10000, 'Value too high']
    },
    parentId: { 
        type: String, 
        default: null 
    },
    x: { 
        type: Number, 
        required: true,
        min: 0,
        max: 1000
    },
    y: { 
        type: Number, 
        required: true,
        min: 0,
        max: 800
    },
    color: { 
        type: String, 
        default: '#2a4a2a',
        match: [/^#[0-9A-Fa-f]{6}$/, 'Invalid color format']
    },
    level: { 
        type: Number,
        index: true
    }
}, { timestamps: true });

// Indexes for performance
nodeSchema.index({ treeId: 1, level: 1 });
nodeSchema.index({ treeId: 1, value: 1 });

const Tree = mongoose.model('Tree', treeSchema);
const Node = mongoose.model('Node', nodeSchema);

// ==========================================
// API ROUTES
// ==========================================

// ========== TREES ==========

// GET all trees (for list page)
app.get('/api/trees', async (req, res) => {
    try {
        const { sortBy = 'createdAt', order = 'desc', type, search } = req.query;
        
        let filter = {};
        if (type && type !== 'all') filter.treeType = type;
        if (search) filter.name = { $regex: search, $options: 'i' };
        
        const sortOrder = order === 'desc' ? -1 : 1;
        let sort = {};
        
        if (sortBy === 'nodeCount') {
            sort['stats.nodeCount'] = sortOrder;
        } else if (sortBy === 'height') {
            sort['stats.height'] = sortOrder;
        } else {
            sort[sortBy] = sortOrder;
        }
        
        const trees = await Tree.find(filter).sort(sort);
        res.json(trees);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// GET single tree
app.get('/api/trees/:id', async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ error: 'Invalid tree ID format' });
        }
        
        const tree = await Tree.findById(req.params.id);
        if (!tree) return res.status(404).json({ error: 'Tree not found' });
        res.json(tree);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// CREATE new tree
app.post('/api/trees', async (req, res) => {
    try {
        // Check for duplicate name
        if (req.body.name) {
            const existing = await Tree.findOne({ name: req.body.name });
            if (existing) {
                return res.status(400).json({ error: 'Tree name already exists' });
            }
        }

        const tree = new Tree({
            name: req.body.name || 'Untitled Tree',
            description: req.body.description || '',
            treeType: req.body.treeType || 'Custom',
            nodes: req.body.nodes || [],
            stats: req.body.stats || {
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
            }
        });
        
        await tree.save();
        res.status(201).json(tree);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

// UPDATE tree
app.put('/api/trees/:id', async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ error: 'Invalid tree ID format' });
        }

        // Check for duplicate name (excluding current tree)
        if (req.body.name) {
            const existing = await Tree.findOne({ 
                name: req.body.name,
                _id: { $ne: req.params.id }
            });
            if (existing) {
                return res.status(400).json({ error: 'Tree name already exists' });
            }
        }

        const tree = await Tree.findByIdAndUpdate(
            req.params.id,
            {
                name: req.body.name,
                description: req.body.description,
                treeType: req.body.treeType,
                nodes: req.body.nodes,
                stats: req.body.stats,
                updatedAt: Date.now()
            },
            { new: true, runValidators: true }
        );
        
        if (!tree) return res.status(404).json({ error: 'Tree not found' });
        res.json(tree);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

// DELETE tree
app.delete('/api/trees/:id', async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ error: 'Invalid tree ID format' });
        }

        const tree = await Tree.findByIdAndDelete(req.params.id);
        if (!tree) return res.status(404).json({ error: 'Tree not found' });
        
        // Also delete any associated nodes
        await Node.deleteMany({ treeId: req.params.id });
        
        res.json({ message: 'Tree deleted successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ========== NODES (Optional separate storage) ==========

// CREATE Node
app.post('/api/nodes', async (req, res) => {
    try {
        const node = new Node(req.body);
        await node.save();
        res.status(201).json(node);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

// GET nodes for a tree
app.get('/api/nodes', async (req, res) => {
    try {
        const { treeId, level, minValue, maxValue, sortBy = 'value' } = req.query;
        
        let filter = {};
        if (treeId) {
            if (!mongoose.Types.ObjectId.isValid(treeId)) {
                return res.status(400).json({ error: 'Invalid tree ID format' });
            }
            filter.treeId = treeId;
        }
        
        if (level) filter.level = parseInt(level);
        
        if (minValue || maxValue) {
            filter.value = {};
            if (minValue) filter.value.$gte = parseInt(minValue);
            if (maxValue) filter.value.$lte = parseInt(maxValue);
        }
        
        let sort = {};
        sort[sortBy] = 1;
        
        const nodes = await Node.find(filter).sort(sort);
        res.json(nodes);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// UPDATE node
app.put('/api/nodes/:id', async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ error: 'Invalid node ID format' });
        }

        const node = await Node.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );
        
        if (!node) return res.status(404).json({ error: 'Node not found' });
        res.json(node);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

// DELETE node
app.delete('/api/nodes/:id', async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ error: 'Invalid node ID format' });
        }

        const node = await Node.findByIdAndDelete(req.params.id);
        if (!node) return res.status(404).json({ error: 'Node not found' });
        
        res.json({ message: 'Node deleted successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ==========================================
// AGGREGATION PIPELINES
// ==========================================

// HEALTH CHECK ENDPOINT
app.get('/api/health', (req, res) => {
    res.json({ 
        status: 'ok', 
        message: 'Server is running',
        timestamp: new Date().toISOString(),
        mongodb: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
    });
});

// 1. Get tree statistics with node counts
app.get('/api/aggregation/tree-stats', async (req, res) => {
    try {
        const stats = await Tree.aggregate([
            {
                $project: {
                    name: 1,
                    treeType: 1,
                    createdAt: 1,
                    nodeCount: { $size: { $ifNull: ['$nodes', []] } },
                    leafCount: { $ifNull: ['$stats.leafCount', 0] },
                    height: { $ifNull: ['$stats.height', 0] },
                    isBST: { $ifNull: ['$stats.isBST', false] },
                    isAVL: { $ifNull: ['$stats.isAVL', false] }
                }
            },
            {
                $match: {
                    nodeCount: { $gt: 0 }
                }
            },
            {
                $sort: { nodeCount: -1 }
            },
            {
                $limit: 20
            }
        ]);
        
        res.json(stats);
    } catch (error) {
        console.error('Tree stats error:', error);
        res.status(500).json({ error: error.message });
    }
});

// 2. Get level-wise distribution from nodes array
app.get('/api/aggregation/level-distribution/:treeId', async (req, res) => {
    try {
        const { treeId } = req.params;
        
        // Validate ID
        if (!mongoose.Types.ObjectId.isValid(treeId)) {
            return res.status(400).json({ error: 'Invalid tree ID format' });
        }

        const tree = await Tree.findById(treeId);
        if (!tree) {
            return res.status(404).json({ error: 'Tree not found' });
        }

        // If no nodes, return empty array
        if (!tree.nodes || tree.nodes.length === 0) {
            return res.json([]);
        }

        // Calculate level for each node
        const levelMap = new Map();
        
        // Helper function to calculate level
        const calculateLevel = (nodeId, allNodes) => {
            let level = 0;
            let currentId = nodeId;
            const visited = new Set();
            
            while (currentId !== null) {
                if (visited.has(currentId)) break;
                visited.add(currentId);
                
                const currentNode = allNodes.find(n => n.id === currentId);
                if (!currentNode || currentNode.parentId === null) break;
                
                level++;
                currentId = currentNode.parentId;
            }
            return level;
        };

        // Process each node
        tree.nodes.forEach(node => {
            const level = calculateLevel(node.id, tree.nodes);
            
            if (!levelMap.has(level)) {
                levelMap.set(level, {
                    count: 0,
                    values: [],
                    sum: 0
                });
            }
            
            const levelData = levelMap.get(level);
            levelData.count++;
            levelData.values.push(node.value);
            levelData.sum += node.value;
        });

        // Convert to array and calculate averages
        const distribution = Array.from(levelMap.entries())
            .map(([level, data]) => ({
                _id: level,
                count: data.count,
                values: data.values,
                avgValue: Number((data.sum / data.count).toFixed(2))
            }))
            .sort((a, b) => a._id - b._id);

        res.json(distribution);
    } catch (error) {
        console.error('Level distribution error:', error);
        res.status(500).json({ error: error.message });
    }
});

// 3. Get summary statistics for dashboard
app.get('/api/aggregation/summary', async (req, res) => {
    try {
        const summary = await Tree.aggregate([
            {
                $group: {
                    _id: null,
                    totalTrees: { $sum: 1 },
                    totalNodes: { $sum: { $size: { $ifNull: ['$nodes', []] } } },
                    avgNodesPerTree: { $avg: { $size: { $ifNull: ['$nodes', []] } } },
                    maxNodesInTree: { $max: { $size: { $ifNull: ['$nodes', []] } } },
                    treeTypes: { $addToSet: '$treeType' },
                    bstCount: {
                        $sum: { $cond: [{ $ifNull: ['$stats.isBST', false] }, 1, 0] }
                    },
                    avlCount: {
                        $sum: { $cond: [{ $ifNull: ['$stats.isAVL', false] }, 1, 0] }
                    }
                }
            },
            {
                $project: {
                    _id: 0,
                    totalTrees: 1,
                    totalNodes: 1,
                    avgNodesPerTree: { $round: ['$avgNodesPerTree', 2] },
                    maxNodesInTree: 1,
                    treeTypes: 1,
                    bstCount: 1,
                    avlCount: 1
                }
            }
        ]);
        
        res.json(summary[0] || { 
            totalTrees: 0, 
            totalNodes: 0,
            bstCount: 0,
            avlCount: 0,
            treeTypes: []
        });
    } catch (error) {
        console.error('Summary error:', error);
        res.status(500).json({ error: error.message });
    }
});

// 4. Find trees by node count range
app.get('/api/aggregation/trees-by-size', async (req, res) => {
    try {
        const { min = 0, max = 1000 } = req.query;
        
        const trees = await Tree.aggregate([
            {
                $project: {
                    name: 1,
                    treeType: 1,
                    createdAt: 1,
                    nodeCount: { $size: { $ifNull: ['$nodes', []] } }
                }
            },
            {
                $match: {
                    nodeCount: { 
                        $gte: parseInt(min), 
                        $lte: parseInt(max) 
                    }
                }
            },
            {
                $sort: { nodeCount: -1 }
            }
        ]);
        
        res.json(trees);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// 5. Get node value distribution for a tree
app.get('/api/aggregation/value-distribution/:treeId', async (req, res) => {
    try {
        const { treeId } = req.params;
        
        if (!mongoose.Types.ObjectId.isValid(treeId)) {
            return res.status(400).json({ error: 'Invalid tree ID format' });
        }

        const tree = await Tree.findById(treeId);
        if (!tree) {
            return res.status(404).json({ error: 'Tree not found' });
        }

        if (!tree.nodes || tree.nodes.length === 0) {
            return res.json({});
        }

        const ranges = {
            '0-10': 0,
            '11-20': 0,
            '21-30': 0,
            '31-40': 0,
            '41-50': 0,
            '51-100': 0,
            '100+': 0
        };

        tree.nodes.forEach(node => {
            const val = node.value;
            if (val <= 10) ranges['0-10']++;
            else if (val <= 20) ranges['11-20']++;
            else if (val <= 30) ranges['21-30']++;
            else if (val <= 40) ranges['31-40']++;
            else if (val <= 50) ranges['41-50']++;
            else if (val <= 100) ranges['51-100']++;
            else ranges['100+']++;
        });

        res.json(ranges);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// 6. Get tree type statistics
app.get('/api/aggregation/type-stats', async (req, res) => {
    try {
        const stats = await Tree.aggregate([
            {
                $group: {
                    _id: { $ifNull: ['$treeType', 'Custom'] },
                    count: { $sum: 1 },
                    avgNodes: { $avg: { $size: { $ifNull: ['$nodes', []] } } },
                    totalNodes: { $sum: { $size: { $ifNull: ['$nodes', []] } } }
                }
            },
            {
                $project: {
                    type: '$_id',
                    count: 1,
                    avgNodes: { $round: ['$avgNodes', 2] },
                    totalNodes: 1
                }
            },
            {
                $sort: { count: -1 }
            }
        ]);
        
        res.json(stats);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// 7. Test endpoint
app.get('/api/test', (req, res) => {
    res.json({ 
        message: 'API is working!',
        timestamp: new Date().toISOString(),
        endpoints: [
            '/api/trees',
            '/api/trees/:id',
            '/api/aggregation/tree-stats',
            '/api/aggregation/level-distribution/:treeId',
            '/api/aggregation/summary',
            '/api/health'
        ]
    });
});

// ==========================================
// ERROR HANDLING (NO '*' ROUTE!)
// ==========================================

// Remove the problematic '*' route and use this instead:
app.use((req, res) => {
    res.status(404).json({ error: 'Route not found. Check /api/test for available endpoints' });
});

const PORT = 5000;
app.listen(PORT, () => {
    console.log(`✅ Server running on port ${PORT}`);
    console.log(`📊 Test endpoint: http://localhost:${PORT}/api/test`);
    console.log(`🌳 API ready at http://localhost:${PORT}/api/trees`);
}); 