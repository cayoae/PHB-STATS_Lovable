// src/Sidebar.js

import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import phbStatsLogo from './assets/PHBStats_Logo_Placeholder.jpeg';
import { supabase } from './supabaseClient';
import { useSubscription } from './SubscriptionContext';

const sidebarMenuData = [
    {
        id: 'basquete',
        label: 'Basquete',
        icon: '🏀',
        isAvailable: true,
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
                isAvailable: false,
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
        isAvailable: false,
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
        isAvailable: false,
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
        isAvailable: true,
        subItems: [
            { id: 'futebol-team-analytics', label: 'Team Analytics', path: '/soccer/team-analytics', isAvailable: true },
        ],
    },
];

const MenuItem = ({ item, level = 0, openItems, handleToggle, toggleSidebar }) => {
    const location = useLocation();
    const hasSubItems = item.subItems && item.subItems.length > 0;
    const isExpanded = openItems.has(item.id);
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
                    <span className={`flex items-center gap-3 ${itemClasses}`}>{item.icon} {item.label}</span>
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
            <Link to={item.isAvailable ? item.path : '#'} onClick={(e) => { if (!item.isAvailable) e.preventDefault(); else if (toggleSidebar) toggleSidebar(); }} className={linkClasses}>
                {item.label}
            </Link>
        </li>
    );
};

const Sidebar = ({ isOpen, toggleSidebar, session }) => {
    const [openItems, setOpenItems] = useState(new Set());
    const [isPortalLoading, setIsPortalLoading] = useState(false);
    const [isUserPanelVisible, setUserPanelVisible] = useState(false);
    const timerRef = useRef(null);
    const { subscription } = useSubscription();

    useEffect(() => {
        // Cleanup function to clear the timer if the component unmounts
        return () => clearTimeout(timerRef.current);
    }, []);

    const handlePanelMouseEnter = () => {
        clearTimeout(timerRef.current);
        setUserPanelVisible(true);
    };

    const handlePanelMouseLeave = () => {
        timerRef.current = setTimeout(() => {
            setUserPanelVisible(false);
        }, 300); // 300ms delay before closing
    };

    const getPlanName = () => {
        if (subscription.loading) return 'Carregando...';
        const sportCount = subscription.sportsAccess.length;
        if (sportCount > 0) {
            if (sportCount === 1) return 'Plano Foco';
            if (sportCount >= 2 && sportCount < 4) return 'Plano Estrategista';
            if (sportCount === 4) return 'Plano All-Pro';
        }
        if (subscription.isTrial) return 'Plano de Teste';
        return 'Nenhum plano';
    };

    const handleManageSubscription = async () => {
        setIsPortalLoading(true);
        try {
            const { data, error } = await supabase.functions.invoke('create-portal-link');
            if (error) throw error;
            window.location.href = data.url;
        } catch (error) {
            console.error("Error redirecting to portal:", error);
        } finally {
            setIsPortalLoading(false);
        }
    };

    const renewalDate = subscription.current_period_end
      ? new Date(subscription.current_period_end).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' })
      : null;

    const planName = getPlanName();
    const displayName = session?.user?.user_metadata?.display_name || 'Usuário';
    const firstName = displayName.split(' ')[0];
    const initial = firstName.charAt(0).toUpperCase();

    const handleToggle = (itemId) => { setOpenItems(prev => { const next = new Set(prev); next.has(itemId) ? next.delete(itemId) : next.add(itemId); return next; }); };
    const handleLogout = async () => { await supabase.auth.signOut(); };

    return (
        <div className={`fixed inset-y-0 left-0 transform ${isOpen ? 'translate-x-0' : '-translate-x-full'} bg-gray-800 w-64 p-4 transition-transform duration-300 ease-in-out z-30 shadow-lg flex flex-col`}>
            <div>
                <div className="flex justify-start items-center mb-6">
                    <div className="flex items-center gap-3">
                        <img src={phbStatsLogo} alt="PHBStats Logo" className="w-10 h-10 rounded-full" />
                        <span className="text-white text-xl font-semibold">PHBStats</span>
                    </div>
                </div>
                <nav className="flex-1 overflow-y-auto">
                    <ul>
                        {sidebarMenuData.map(item => ( <MenuItem key={item.id} item={item} openItems={openItems} handleToggle={handleToggle} toggleSidebar={toggleSidebar} /> ))}
                    </ul>
                </nav>
            </div>
            
            <div 
                className="mt-auto pt-4 border-t border-gray-700 relative"
                onMouseEnter={handlePanelMouseEnter}
                onMouseLeave={handlePanelMouseLeave}
            >
                <div 
                    className={`absolute bottom-full left-0 w-full mb-2 transition-opacity duration-200 ${
                        isUserPanelVisible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
                    }`}
                >
                    <div className="bg-slate-900 rounded-lg shadow-lg p-4 text-sm">
                        <div className="text-center mb-3">
                            <p className="font-semibold text-white">{planName}</p>
                            {renewalDate && <p className="text-slate-400 text-xs">Renova em: {renewalDate}</p>}
                        </div>
                        <button 
                           onClick={handleManageSubscription} 
                           disabled={isPortalLoading || subscription.sportsAccess.length === 0}
                           className="w-full block text-center bg-sky-500 text-white font-semibold py-2 px-4 rounded-md hover:bg-sky-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                           {isPortalLoading ? 'Aguarde...' : 'Gerenciar Assinatura'}
                        </button>
                    </div>
                </div>
                
                <div className="flex items-center gap-3 text-white mb-4 cursor-pointer">
                    <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center font-bold text-lg">{initial}</div>
                    <div>
                        <div className="font-semibold">{firstName}</div>
                        <div className="text-sm text-gray-400">{planName}</div>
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