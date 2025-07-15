import React, { useState } from 'react';
import phbStatsLogo from './assets/PHBStats_Logo_Placeholder.jpeg'; // Ensure this path is correct for your JPEG logo

// Data structure for your sidebar menu
const sidebarMenuData = [
  {
    id: 'basquete',
    label: 'Basquete',
    icon: '🏀', // Placeholder icon
    subItems: [
      {
        id: 'wnba',
        label: 'WNBA',
        type: 'league',
        subItems: [
          { id: 'wnba-player-props', label: 'Player Props', type: 'link', path: '/wnba/player-props' },
          { id: 'wnba-player-deep-dive', label: 'Player Deep Dive', type: 'link', path: '/wnba/player-deep-dive' },
          { id: 'wnba-team-analytics', label: 'Team Analytics', type: 'link', path: '/wnba/team-analytics' },
        ],
      },
      {
        id: 'nba',
        label: 'NBA',
        type: 'league',
        subItems: [
          { id: 'nba-player-props', label: 'Player Props', type: 'link', path: '/nba/player-props' },
          { id: 'nba-player-deep-dive', label: 'Player Deep Dive', type: 'link', path: '/nba/player-deep-dive' },
          { id: 'nba-team-analytics', label: 'Team Analytics', type: 'link', path: '/nba/team-analytics' },
        ],
      },
    ],
  },
  {
    id: 'mlb',
    label: 'MLB',
    icon: '⚾', // Placeholder icon
    subItems: [
      { id: 'mlb-player-props', label: 'Player Props', type: 'link', path: '/mlb/player-props' },
      { id: 'mlb-player-deep-dive', label: 'Player Deep Dive', type: 'link', path: '/mlb/player-deep-dive' },
      { id: 'mlb-team-analytics', label: 'Team Analytics', type: 'link', path: '/mlb/team-analytics' },
    ],
  },
  {
    id: 'nfl',
    label: 'NFL',
    icon: '🏈', // Placeholder icon
    subItems: [
      { id: 'nfl-player-props', label: 'Player Props', type: 'link', path: '/nfl/player-props' },
      { id: 'nfl-player-deep-dive', label: 'Player Deep Dive', type: 'link', path: '/nfl/player-deep-dive' },
      { id: 'nfl-team-analytics', label: 'Team Analytics', type: 'link', path: '/nfl/team-analytics' },
    ],
  },
  {
    id: 'futebol',
    label: 'Futebol',
    icon: '⚽', // Placeholder icon
    subItems: [
      {
        id: 'brasileirao-sa',
        label: 'Brasileirão Série A',
        type: 'league',
        subItems: [
          { id: 'bsa-player-props', label: 'Player Props', type: 'link', path: '/futebol/bsa/player-props' },
          { id: 'bsa-player-deep-dive', label: 'Player Deep Dive', type: 'link', path: '/futebol/bsa/player-deep-dive' },
          { id: 'bsa-team-analytics', label: 'Team Analytics', type: 'link', path: '/futebol/bsa/team-analytics' },
        ],
      },
      {
        id: 'brasileirao-sb',
        label: 'Brasileirão Série B',
        type: 'league',
        subItems: [
          { id: 'bsb-player-props', label: 'Player Props', type: 'link', path: '/futebol/bsb/player-props' },
          { id: 'bsb-player-deep-dive', label: 'Player Deep Dive', type: 'link', path: '/futebol/bsb/player-deep-dive' },
          { id: 'bsb-team-analytics', label: 'Team Analytics', type: 'link', path: '/futebol/bsb/team-analytics' },
        ],
      },
      {
        id: 'premier-league',
        label: 'Premier League',
        type: 'league',
        subItems: [
          { id: 'pl-player-props', label: 'Player Props', type: 'link', path: '/futebol/pl/player-props' },
          { id: 'pl-player-deep-dive', label: 'Player Deep Dive', type: 'link', path: '/futebol/pl/player-deep-dive' },
          { id: 'pl-team-analytics', label: 'Team Analytics', type: 'link', path: '/futebol/pl/team-analytics' },
        ],
      },
      {
        id: 'la-liga',
        label: 'La Liga',
        type: 'league',
        subItems: [
          { id: 'll-player-props', label: 'Player Props', type: 'link', path: '/futebol/ll/player-props' },
          { id: 'll-player-deep-dive', label: 'Player Deep Dive', type: 'link', path: '/futebol/ll/player-deep-dive' },
          { id: 'll-team-analytics', label: 'Team Analytics', type: 'link', path: '/futebol/ll/team-analytics' },
        ],
      },
      {
        id: 'serie-a',
        label: 'Serie A',
        type: 'league',
        subItems: [
          { id: 'sa-player-props', label: 'Player Props', type: 'link', path: '/futebol/sa/player-props' },
          { id: 'sa-player-deep-dive', label: 'Player Deep Dive', type: 'link', path: '/futebol/sa/player-deep-dive' },
          { id: 'sa-team-analytics', label: 'Team Analytics', type: 'link', path: '/futebol/sa/team-analytics' },
        ],
      },
      {
        id: 'bundesliga',
        label: 'Bundesliga',
        type: 'league',
        subItems: [
          { id: 'bl-player-props', label: 'Player Props', type: 'link', path: '/futebol/bl/player-props' },
          { id: 'bl-player-deep-dive', label: 'Player Deep Dive', type: 'link', path: '/futebol/bl/player-deep-dive' },
          { id: 'bl-team-analytics', label: 'Team Analytics', type: 'link', path: '/futebol/bl/team-analytics' },
        ],
      },
      {
        id: 'ligue-1',
        label: 'Ligue 1',
        type: 'league',
        subItems: [
          { id: 'l1-player-props', label: 'Player Props', type: 'link', path: '/futebol/l1/player-props' },
          { id: 'l1-player-deep-dive', label: 'Player Deep Dive', type: 'link', path: '/futebol/l1/player-deep-dive' },
          { id: 'l1-team-analytics', label: 'Team Analytics', type: 'link', path: '/futebol/l1/team-analytics' },
        ],
      },
      {
        id: 'eredivisie',
        label: 'Eredivisie',
        type: 'league',
        subItems: [
          { id: 'e-player-props', label: 'Player Props', type: 'link', path: '/futebol/e/player-props' },
          { id: 'e-player-deep-dive', label: 'Player Deep Dive', type: 'link', path: '/futebol/e/player-deep-dive' },
          { id: 'e-team-analytics', label: 'Team Analytics', type: 'link', path: '/futebol/e/team-analytics' },
        ],
      },
    ],
  },
];

// Helper component for rendering nested menu items
const MenuItem = ({ item, level = 0, openItems, setOpenItems, toggleSidebar }) => {
  const isExpanded = openItems.has(item.id);
  const hasSubItems = item.subItems && item.subItems.length > 0;

  const handleToggle = (e) => {
    e.preventDefault(); // Prevent default link behavior for expandable items
    setOpenItems(prev => {
      const newSet = new Set(prev);
      if (newSet.has(item.id)) {
        newSet.delete(item.id);
      } else {
        newSet.add(item.id);
      }
      return newSet;
    });
  };

  const handleLinkClick = () => {
    // Optionally close sidebar when a link is clicked
    toggleSidebar();
    // In a real app, you'd use react-router-dom's <Link> or navigate() here
    // For now, it's just an anchor, so it will cause a full page reload if `path` is used.
    // window.location.href = item.path; // Or handle routing logic
  };


  return (
    <li className={`mb-${level === 0 ? '4' : '2'} ${level > 0 ? 'ml-4' : ''}`}>
      {hasSubItems ? (
        <a
          href="#" // Prevent actual navigation
          onClick={handleToggle}
          className="flex items-center justify-between text-gray-300 hover:text-white text-lg py-1 px-2 rounded-md transition duration-200"
        >
          <span className="flex items-center gap-2">
            {item.icon && <span className="text-xl">{item.icon}</span>}
            {item.label}
          </span>
          {hasSubItems && (
            <svg
              className={`w-4 h-4 transition-transform duration-200 ${isExpanded ? 'rotate-90' : ''}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"></path>
            </svg>
          )}
        </a>
      ) : (
        <a
          href={item.path || '#'} // Use actual path if available, or '#'
          onClick={handleLinkClick}
          className="block text-gray-300 hover:text-white text-md py-1 px-2 rounded-md transition duration-200"
        >
          {item.label}
        </a>
      )}

      {hasSubItems && isExpanded && (
        <ul className="mt-2 pl-2">
          {item.subItems.map(subItem => (
            <MenuItem
              key={subItem.id}
              item={subItem}
              level={level + 1}
              openItems={openItems}
              setOpenItems={setOpenItems}
              toggleSidebar={toggleSidebar}
            />
          ))}
        </ul>
      )}
    </li>
  );
};


const Sidebar = ({ isOpen, toggleSidebar }) => {
  // State to manage which top-level or sub-level menu items are open
  const [openItems, setOpenItems] = useState(new Set());

  return (
    <div
      className={`fixed inset-y-0 left-0 transform ${
        isOpen ? 'translate-x-0' : '-translate-x-full'
      } bg-gray-800 w-64 p-4 transition-transform duration-300 ease-in-out z-30 shadow-lg flex flex-col`}
    >
      {/* Sidebar Header (Logo/Title) - Removed the 'X' button here */}
      <div className="flex justify-start items-center mb-6"> {/* Changed justify-between to justify-start */}
        <div className="flex items-center gap-3">
          <img src={phbStatsLogo} alt="PHBStats Logo" className="w-10 h-10 rounded-full" />
          <span className="text-white text-xl font-semibold">PHBStats</span>
        </div>
        {/* The 'X' close button has been removed from here as the hamburger now toggles */}
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 overflow-y-auto pb-4 custom-scrollbar"> {/* Added flex-1 and overflow-y-auto */}
        <ul>
          {sidebarMenuData.map(item => (
            <MenuItem
              key={item.id}
              item={item}
              level={0}
              openItems={openItems}
              setOpenItems={setOpenItems}
              toggleSidebar={toggleSidebar}
            />
          ))}
        </ul>
      </nav>

      {/* User Profile Section at the bottom */}
      <div className="mt-auto pt-4 border-t border-gray-700">
        <div className="flex items-center gap-3 text-white">
          <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center font-bold text-lg">A</div>
          <div>
            <div className="font-semibold">Alex Morgan</div>
            <div className="text-sm text-gray-400">Plano All-Pro</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;