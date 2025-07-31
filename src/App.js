// src/App.js

import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
// Papa.parse is no longer needed, so we can remove it.
// import Papa from 'papaparse'; 
import { supabase } from './supabaseClient';

// --- Component Imports ---
import Sidebar from './Sidebar';
import { NbaView } from './views/NbaView';
import { SoccerView } from './views/SoccerView';
import { LoginView } from './views/LoginView';
import { ForgotPasswordView } from './views/ForgotPasswordView';
import { UpdatePasswordView } from './views/UpdatePasswordView';
import { SignUpView } from './views/SignUpView';

function App() {
    // All hooks are now called at the top level, unconditionally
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

    const toggleSidebar = () => {
        setIsSidebarOpen(!isSidebarOpen);
    };

    // --- UPDATED: Data Fetching from Supabase ---
    useEffect(() => {
        // Don't fetch data if the user is not logged in
        if (!session) return;

        const fetchData = async () => {
            // Set loading states to true when we begin fetching
            setNbaLoading(true);
            setSoccerLoading(true);

            try {
                // Fetch both datasets concurrently for better performance
                const [nbaResponse, soccerResponse] = await Promise.all([
                    supabase.from('basketball_data').select('*'),
                    supabase.from('soccer_data').select('*')
                ]);

                // --- Process Basketball Data ---
                if (nbaResponse.error) throw nbaResponse.error;
                if (nbaResponse.data) {
                    const teamSet = new Set();
                    // The data processing is the same as before, since the text columns
                    // from Supabase still need to be parsed into JSON arrays.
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
                
                // --- Process Soccer Data ---
                if (soccerResponse.error) throw soccerResponse.error;
                if (soccerResponse.data) {
                    setSoccerData(soccerResponse.data);
                }

            } catch (error) {
                console.error("Error fetching data:", error);
                setNbaError('Falha ao carregar dados da WNBA do banco de dados.');
                setSoccerError('Falha ao carregar dados de Futebol do banco de dados.');
            } finally {
                // Set loading states to false once done
                setNbaLoading(false);
                setSoccerLoading(false);
            }
        };

        fetchData();

    }, [session]); // This effect runs whenever the user session changes

    // --- The rest of the component remains the same ---

    if (!supabase) {
        return (
            <div className="min-h-screen bg-slate-900 text-white flex flex-col items-center justify-center p-8 text-center">
                <div className="bg-red-800 border-2 border-red-600 p-8 rounded-lg shadow-2xl max-w-lg">
                    <h1 className="text-3xl font-bold mb-4">Error: Supabase Configuration Missing</h1>
                    <p className="text-red-200">The Supabase client could not be initialized.</p>
                    <div className="bg-slate-800 p-4 rounded-lg mt-6 text-left text-sm">
                        <p className="font-semibold text-white">Please check the following:</p>
                        <ul className="list-disc list-inside mt-2 text-slate-300 space-y-1">
                            <li>Ensure you have a file named <code className="bg-black px-1.5 py-0.5 rounded">.env</code> in the project's root directory.</li>
                            <li>The <code className="bg-black px-1.5 py-0.5 rounded">.env</code> file must contain your Supabase URL and Key.</li>
                            <li>You must restart the development server after creating or editing the <code className="bg-black px-1.5 py-0.5 rounded">.env</code> file.</li>
                        </ul>
                    </div>
                </div>
            </div>
        );
    }

    if (authLoading) {
        return (
            <div className="min-h-screen bg-gray-900 flex items-center justify-center text-white">
                Loading...
            </div>
        );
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
