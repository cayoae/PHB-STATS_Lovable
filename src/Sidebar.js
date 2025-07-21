// src/Sidebar.js

import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import phbStatsLogo from './assets/PHBStats_Logo_Placeholder.jpeg';

// The data structure remains the same as the last step.
const sidebarMenuData = [
  {
    id: 'basquete',
    label: 'Basquete',
    icon: '🏀',
    subItems: [
      {
        id: 'wnba',
        label: 'WNBA',
        subItems: [
          { id: 'wnba-player-props', label: 'Player Props', path: '/wnba' }, 
          { id: 'wnba-player-deep-dive', label: 'Player Deep Dive', path: '#' },
          { id: 'wnba-team-analytics', label: 'Team Analytics', path: '#' },
        ],
      },
      {
        id: 'nba',
        label: 'NBA',
        subItems: [
          { id: 'nba-player-props', label: 'Player Props', path: '#' }, 
          { id: 'nba-player-deep-dive', label: 'Player Deep Dive', path: '#' },
          { id: 'nba-team-analytics', label: 'Team Analytics', path: '#' },
        ],
      },
    ],
  },
  {
    id: 'mlb',
    label: 'MLB',
    icon: '⚾',
    subItems: [
      { id: 'mlb-player-props', label: 'Player Props', path: '#' },
      { id: 'mlb-player-deep-dive', label: 'Player Deep Dive', path: '#' },
      { id: 'mlb-team-analytics', label: 'Team Analytics', path: '#' },
    ],
  },
  {
    id: 'nfl',
    label: 'NFL',
    icon: '🏈',
    subItems: [
      { id: 'nfl-player-props', label: 'Player Props', path: '#' },
      { id: 'nfl-player-deep-dive', label: 'Player Deep Dive', path: '#' },
      { id: 'nfl-team-analytics', label: 'Team Analytics', path: '#' },
    ],
  },
  {
    id: 'futebol',
    label: 'Futebol',
    icon: '⚽',
    subItems: [
      { id: 'futebol-team-analytics', label: 'Team Analytics', path: '/soccer/team-analytics' },
    ],
  },
];


// UPDATED: The MenuItem component is now simpler. It receives the state and toggle function from its parent.
const MenuItem = ({ item, level = 0, openItems, handleToggle, toggleSidebar }) => {
    const location = useLocation();
    const hasSubItems = item.subItems && item.subItems.length > 0;
    
    // An item is expanded if its ID is in the `openItems` Set.
    const isExpanded = openItems.has(item.id);

    // If it's a menu with sub-items, its job is to toggle its own state.
    if (hasSubItems) {
        return (
            <li className={`mb-1 ${level > 0 ? 'ml-4' : ''}`}>
                <a
                    href="#"
                    onClick={(e) => {
                        e.preventDefault();
                        handleToggle(item.id); // Call the parent's toggle function
                    }}
                    className="flex items-center justify-between p-2 rounded-md"
                >
                    <span className={`flex items-center gap-3 ${level === 0 ? 'text-lg text-gray-300 hover:text-white' : 'text-md text-gray-400 hover:text-white'}`}>
                        {item.icon} {item.label}
                    </span>
                    <svg className={`w-3 h-3 text-gray-400 transition-transform ${isExpanded ? 'rotate-90' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"></path></svg>
                </a>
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
    
    // This is a final, clickable navigation link.
    const isActive = location.pathname === item.path;
    return (
        <li className="mb-1 ml-4">
            <Link
                to={item.path || '#'}
                onClick={item.path === '#' ? (e) => e.preventDefault() : toggleSidebar}
                className={`flex items-center gap-3 p-2 rounded-md text-md transition-colors ${isActive ? 'bg-blue-600 text-white' : 'text-gray-400 hover:text-white hover:bg-gray-700'} ${item.path === '#' ? 'cursor-not-allowed opacity-60' : ''}`}
            >
                {item.label}
            </Link>
        </li>
    );
};


// Main Sidebar Component
const Sidebar = ({ isOpen, toggleSidebar }) => {
  // UPDATED: The state for open items is now managed here, in the parent component.
  // It starts as an empty Set, so everything is closed by default.
  const [openItems, setOpenItems] = useState(new Set());

  // UPDATED: This function handles the logic for opening and closing items.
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

  return (
    <div
      className={`fixed inset-y-0 left-0 transform ${
        isOpen ? 'translate-x-0' : '-translate-x-full'
      } bg-gray-800 w-64 p-4 transition-transform duration-300 ease-in-out z-30 shadow-lg flex flex-col`}
    >
      <div className="flex justify-start items-center mb-6">
        <div className="flex items-center gap-3">
          <img src={phbStatsLogo} alt="PHBStats Logo" className="w-10 h-10 rounded-full" />
          <span className="text-white text-xl font-semibold">PHBStats</span>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto">
        <ul>
          {sidebarMenuData.map(item => (
            <MenuItem
              key={item.id}
              item={item}
              openItems={openItems}
              handleToggle={handleToggle}
              toggleSidebar={toggleSidebar}
            />
          ))}
        </ul>
      </nav>

      <div className="mt-auto pt-4 border-t border-gray-700">
        <div className="flex items-center gap-3 text-white">
          <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center font-bold text-lg">P</div>
          <div>
            <div className="font-semibold">PHB-Master</div>
            <div className="text-sm text-gray-400">Plano Pro</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;