// src/Sidebar.js

import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import phbStatsLogo from './assets/PHBStats_Logo_Placeholder.jpeg';
import { supabase } from './supabaseClient';

// The menu data is now restored and includes an 'isAvailable' flag.
const sidebarMenuData = [
    {
        id: 'basquete',
        label: 'Basquete',
        icon: '🏀',
        isAvailable: true, // This sport is available
        subItems: [
            {
                id: 'wnba',
                label: 'WNBA',
                isAvailable: true,
                subItems: [
                    { id: 'wnba-player-props', label: 'Player Props', path: '/wnba', isAvailable: true },
                    { id: 'wnba-player-deep-dive', label: 'Player Deep Dive', path: '#', isAvailable: false },
                    { id: 'wnba-team-analytics', label: 'Team Analytics', path: '#', isAvailable: false },
                ],
            },
            {
                id: 'nba',
                label: 'NBA',
                isAvailable: false, // This sub-category is not yet available
                subItems: [
                    { id: 'nba-player-props', label: 'Player Props', path: '#', isAvailable: false },
                    { id: 'nba-player-deep-dive', label: 'Player Deep Dive', path: '#', isAvailable: false },
                    { id: 'nba-team-analytics', label: 'Team Analytics', path: '#', isAvailable: false },
                ],
            },
        ],
    },
    {
        id: 'mlb',
        label: 'MLB',
        icon: '⚾',
        isAvailable: false, // This sport is not yet available
        subItems: [
            { id: 'mlb-player-props', label: 'Player Props', path: '#', isAvailable: false },
            { id: 'mlb-player-deep-dive', label: 'Player Deep Dive', path: '#', isAvailable: false },
            { id: 'mlb-team-analytics', label: 'Team Analytics', path: '#', isAvailable: false },
        ],
    },
    {
        id: 'nfl',
        label: 'NFL',
        icon: '🏈',
        isAvailable: false, // This sport is not yet available
        subItems: [
            { id: 'nfl-player-props', label: 'Player Props', path: '#', isAvailable: false },
            { id: 'nfl-player-deep-dive', label: 'Player Deep Dive', path: '#', isAvailable: false },
            { id: 'nfl-team-analytics', label: 'Team Analytics', path: '#', isAvailable: false },
        ],
    },
    {
        id: 'futebol',
        label: 'Futebol',
        icon: '⚽',
        isAvailable: true, // This sport is available
        subItems: [
            { id: 'futebol-team-analytics', label: 'Team Analytics', path: '/soccer/team-analytics', isAvailable: true },
        ],
    },
];

// MenuItem component is now updated to handle the 'isAvailable' flag
const MenuItem = ({ item, level = 0, openItems, handleToggle, toggleSidebar }) => {
    const location = useLocation();
    const hasSubItems = item.subItems && item.subItems.length > 0;
    const isExpanded = openItems.has(item.id);

    // --- Style definitions for available vs. unavailable items ---
    const availableClasses = level === 0 ? 'text-lg text-gray-300 hover:text-white' : 'text-md text-gray-400 hover:text-white';
    const unavailableClasses = level === 0 ? 'text-lg text-gray-600 cursor-not-allowed' : 'text-md text-gray-600 cursor-not-allowed';
    
    const itemClasses = item.isAvailable ? availableClasses : unavailableClasses;

    if (hasSubItems) {
        return (
            <li className={`mb-1 ${level > 0 ? 'ml-4' : ''}`}>
                <button
                    type="button"
                    onClick={() => item.isAvailable && handleToggle(item.id)}
                    className="flex items-center justify-between w-full p-2 rounded-md text-left"
                    disabled={!item.isAvailable}
                >
                    <span className={`flex items-center gap-3 ${itemClasses}`}>
                        {item.icon} {item.label}
                    </span>
                    <svg className={`w-3 h-3 transition-transform ${isExpanded ? 'rotate-90' : ''} ${item.isAvailable ? 'text-gray-400' : 'text-gray-600'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"></path></svg>
                </button>
                {isExpanded && (
                    <ul className="mt-1">
                        {item.subItems.map(subItem => (
                            <MenuItem key={subItem.id} item={subItem} level={level + 1} openItems={openItems} handleToggle={handleToggle} toggleSidebar={toggleSidebar} />
                        ))}
                    </ul>
                )}
            </li>
        );
    }

    const isActive = location.pathname === item.path;
    const linkClasses = `flex items-center gap-3 p-2 rounded-md text-md transition-colors ${
        isActive ? 'bg-blue-600 text-white' : 
        item.isAvailable ? 'text-gray-400 hover:text-white hover:bg-gray-700' : 'text-gray-600 cursor-not-allowed'
    }`;

    return (
        <li className="mb-1 ml-4">
            <Link
                to={item.isAvailable ? item.path : '#'}
                onClick={(e) => {
                    if (!item.isAvailable) {
                        e.preventDefault();
                    } else {
                        toggleSidebar();
                    }
                }}
                className={linkClasses}
            >
                {item.label}
            </Link>
        </li>
    );
};


// Main Sidebar Component
const Sidebar = ({ isOpen, toggleSidebar, session }) => {
    const [openItems, setOpenItems] = useState(new Set());

    const displayName = session?.user?.user_metadata?.display_name || 'Usuário';
    const firstName = displayName.split(' ')[0];
    const initial = firstName.charAt(0).toUpperCase();

    const handleToggle = (itemId) => {
        setOpenItems(prevOpenItems => {
            const newOpenItems = new Set(prevOpenItems);
            if (newOpenItems.has(itemId)) {
                newOpenItems.delete(itemId);
            } else {
                newOpenItems.add(itemId);
            }
            return newOpenItems;
        });
    };

    const handleLogout = async () => {
        await supabase.auth.signOut();
    };

    return (
        <div className={`fixed inset-y-0 left-0 transform ${isOpen ? 'translate-x-0' : '-translate-x-full'} bg-gray-800 w-64 p-4 transition-transform duration-300 ease-in-out z-30 shadow-lg flex flex-col`}>
            <div className="flex justify-start items-center mb-6">
                <div className="flex items-center gap-3">
                    <img src={phbStatsLogo} alt="PHBStats Logo" className="w-10 h-10 rounded-full" />
                    <span className="text-white text-xl font-semibold">PHBStats</span>
                </div>
            </div>

            <nav className="flex-1 overflow-y-auto">
                <ul>
                    {sidebarMenuData.map(item => (
                        <MenuItem key={item.id} item={item} openItems={openItems} handleToggle={handleToggle} toggleSidebar={toggleSidebar} />
                    ))}
                </ul>
            </nav>

            <div className="mt-auto pt-4 border-t border-gray-700">
                <div className="flex items-center gap-3 text-white mb-4">
                    <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center font-bold text-lg">
                        {initial}
                    </div>
                    <div>
                        <div className="font-semibold">{firstName}</div>
                        <div className="text-sm text-gray-400">Plano Pro</div>
                    </div>
                </div>
                <button onClick={handleLogout} className="w-full text-left p-2 rounded-md text-md text-gray-400 hover:text-white hover:bg-red-600/50 transition-colors flex items-center gap-3">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"></path></svg>
                    Sair
                </button>
            </div>
        </div>
    );
};

export default Sidebar;
