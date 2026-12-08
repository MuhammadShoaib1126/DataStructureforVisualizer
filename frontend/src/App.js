import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import HomePage from './pages/HomePage';
import TreeList from './pages/TreeList';
import TreePage from './pages/TreePage';
import LinkedListList from './pages/LinkedListList';
import LinkedListDetail from './pages/LinkedListDetail';

function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<HomePage />} />
                
                {/* Tree routes */}
                <Route path="/trees" element={<TreeList />} />
                <Route path="/tree/new" element={<TreePage />} />
                <Route path="/tree/:id" element={<TreePage />} />
                
                {/* Linked List routes */}
                <Route path="/linkedlists" element={<LinkedListList />} />
                <Route path="/linkedlist/new" element={<LinkedListDetail />} />
                <Route path="/linkedlist/:id" element={<LinkedListDetail />} />
            </Routes>
        </BrowserRouter>
    );
}

export default App;