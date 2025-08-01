// src/App.js

import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { supabase } from './supabaseClient';
import { useSubscription } from './SubscriptionContext';

// --- Component Imports ---
import Sidebar from './Sidebar';
import { NbaView } from './views/NbaView';
import { SoccerView } from './views/SoccerView';
import { LoginView } from './views/LoginView';
import { ForgotPasswordView } from './views/ForgotPasswordView';
import { UpdatePasswordView } from './views/UpdatePasswordView';
import { SignUpView } from './views/SignUpView';
import { SubscriptionView } from './views/SubscriptionView'; // Import the new subscription view

function App() {
    // All hooks are called at the top level
    const [session, setSession] = useState(null);
    const [authLoading, setAuthLoading] = useState(true);
    const [playersData, setPlayersData] = useState([]);
    const [teams, setTeams] = useState(['All Teams']);
    const [nbaLoading, setNbaLoading] = useState(true);
    const [nbaError, setNbaError] = useState(null);
    const [soccerData, setSoccerData] = useState([]);
    const [soccerLoading, setSoccerLoading] = useState(true);
    const [soccerError, setSoccerError] = useState(null);
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const { setSubscription } = useSubscription();

    // --- Authentication Listener ---
    useEffect(() => {
        if (!supabase) return;

        supabase.auth.getSession().then(({ data: { session } }) => {
            setSession(session);
            setAuthLoading(false);
        });

        const { data: { subscription } } = supabase.auth.onAuthStateChange(
            (_event, session) => {
                setSession(session);
            }
        );
        
        return () => subscription.unsubscribe();
    }, []);

    // --- Subscription and Data Fetching Logic ---
    useEffect(() => {
        const fetchAllData = async () => {
            if (!session) return;

            // --- 1. Fetch Subscription Data ---
            setSubscription({ loading: true, status: null, sportsAccess: [] });
            try {
                const { data: subData, error: subError } = await supabase
                    .from('subscriptions')
                    .select('status, current_period_end')
                    .eq('user_id', session.user.id)
                    .single();

                if (subError && subError.code !== 'PGRST116') {
                    throw subError;
                }

                if (subData) {
                    const { data: accessData, error: accessError } = await supabase
                        .from('user_sport_access')
                        .select('sport_id')
                        .eq('user_id', session.user.id);
                    
                    if (accessError) throw accessError;

                    setSubscription({
                        status: subData.status,
                        sportsAccess: accessData.map(item => item.sport_id),
                        loading: false,
                    });

                } else {
                    setSubscription({
                        status: 'trialing',
                        sportsAccess: [],
                        loading: false,
                    });
                }
            } catch (error) {
                console.error("Error fetching subscription:", error);
                setSubscription({ loading: false, status: 'error', sportsAccess: [] });
            }


            // --- 2. Fetch Sports Statistics Data ---
            setNbaLoading(true);
            setSoccerLoading(true);
            try {
                const [nbaResponse, soccerResponse] = await Promise.all([
                    supabase.from('basketball_data').select('*'),
                    supabase.from('soccer_data').select('*')
                ]);

                if (nbaResponse.error) throw nbaResponse.error;
                if (nbaResponse.data) {
                    const teamSet = new Set();
                    const cleanedData = nbaResponse.data.map(player => {
                        if (!player.Player_ID) return null;
                        if (player.TeamAbbr) teamSet.add(player.TeamAbbr);
                        return {
                            ...player,
                            last_10_PTS: JSON.parse(player.last_10_PTS || '[]'),
                            last_10_REB: JSON.parse(player.last_10_REB || '[]'),
                            last_10_AST: JSON.parse(player.last_10_AST || '[]'),
                            last_10_FG3M: JSON.parse(player.last_10_FG3M || '[]'),
                        };
                    }).filter(Boolean);
                    setPlayersData(cleanedData);
                    setTeams(['All Teams', ...Array.from(teamSet).sort()]);
                }
                
                if (soccerResponse.error) throw soccerResponse.error;
                if (soccerResponse.data) {
                    setSoccerData(soccerResponse.data);
                }
            } catch (error) {
                console.error("Error fetching sports data:", error);
                setNbaError('Falha ao carregar dados da WNBA.');
                setSoccerError('Falha ao carregar dados de Futebol.');
            } finally {
                setNbaLoading(false);
                setSoccerLoading(false);
            }
        };

        fetchAllData();
    }, [session, setSubscription]);

    const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);

    if (!supabase) {
        return (
            <div className="min-h-screen bg-slate-900 text-white flex flex-col items-center justify-center p-8 text-center">
                <div className="bg-red-800 border-2 border-red-600 p-8 rounded-lg shadow-2xl max-w-lg">
                    <h1 className="text-3xl font-bold mb-4">Error: Supabase Configuration Missing</h1>
                    <p className="text-red-200">The Supabase client could not be initialized.</p>
                </div>
            </div>
        );
    }
    if (authLoading) {
        return <div className="min-h-screen bg-gray-900 flex items-center justify-center text-white">Loading...</div>;
    }
    if (!session) {
        return (
            <BrowserRouter>
                <Routes>
                    <Route path="/" element={<LoginView />} />
                    <Route path="/signup" element={<SignUpView />} />
                    <Route path="/forgot-password" element={<ForgotPasswordView />} />
                    <Route path="*" element={<Navigate to="/" />} />
                </Routes>
            </BrowserRouter>
        );
    } else {
        return (
            <BrowserRouter>
                <div className="min-h-screen bg-gray-900 text-white flex">
                    <Sidebar isOpen={isSidebarOpen} toggleSidebar={toggleSidebar} session={session} />
                    <button onClick={toggleSidebar} className={`fixed top-4 p-2 rounded-md bg-gray-700 text-white hover:bg-gray-600 focus:outline-none z-50 transition-all duration-300 ease-in-out ${isSidebarOpen ? 'left-64' : 'left-4'}`}>
                         <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16"></path></svg>
                    </button>
                    {isSidebarOpen && <div onClick={() => setIsSidebarOpen(false)} className="fixed inset-0 bg-black/50 z-20 md:hidden"></div>}
                    <main className={`flex-1 transition-all duration-300 ease-in-out ${isSidebarOpen ? 'md:ml-64' : 'ml-0'}`}>
                        <div className="p-4 pt-20 md:p-8">
                            <Routes>
                                <Route path="/" element={<Navigate to="/wnba" />} />
                                <Route path="/wnba" element={<NbaView playersData={playersData} teams={teams} loading={nbaLoading} error={nbaError} />} />
                                <Route path="/soccer/team-analytics" element={<SoccerView soccerData={soccerData} loading={soccerLoading} error={soccerError} />} />
                                <Route path="/update-password" element={<UpdatePasswordView />} />
                                {/* --- NEW ROUTE --- */}
                                <Route path="/subscribe" element={<SubscriptionView />} />
                                <Route path="*" element={<div className="text-center mt-20"><h1 className="text-4xl font-bold">404 - Page Not Found</h1></div>} />
                            </Routes>
                        </div>
                    </main>
                </div>
            </BrowserRouter>
        );
    }
}

export default App;
