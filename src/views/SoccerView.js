// src/views/SoccerView.js

import React, { useState, useMemo, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useSubscription } from '../SubscriptionContext';

// --- Reusable Chart Component (This is not changed) ---
const SoccerBarChart = ({ title, stats, line, teamName }) => {
    if (!stats || stats.length === 0) {
        return (
            <div className="flex flex-col items-center p-4 rounded-lg bg-gray-900/50 h-full">
                <div className="text-center bg-gray-700 text-gray-400 rounded-md px-4 py-1 mb-4 w-full">
                    <span className="font-bold text-lg">No data for {teamName}</span>
                </div>
                <div className="w-full h-72 bg-gray-800 rounded-md flex items-center justify-center">
                    <p className="text-gray-500">Select a team with recent games.</p>
                </div>
            </div>
        );
    }
    const gamesOverLine = stats.filter(stat => stat > line).length;
    const hitRate = (gamesOverLine / stats.length) * 100;
    const chartMax = Math.max(...stats.map(s => s || 0), 5) * 1.2;
    const linePositionPercent = chartMax > 0 ? (line / chartMax) * 100 : 0;
    const axisLabels = [ { value: Math.round(chartMax), position: 100 }, { value: Math.round(chartMax / 2), position: 50 }, { value: 0, position: 0 } ];

    return (
        <div className="flex flex-col items-center p-4 rounded-lg bg-gray-900/50">
            <div className="text-center bg-blue-600/20 border border-blue-500 text-blue-300 rounded-md px-4 py-1 mb-4 w-full">
                <span className="font-bold text-lg">Acima da Linha: {hitRate.toFixed(0)}%</span>
                <span className="text-sm text-gray-400"> ({gamesOverLine}/{stats.length} Jogos)</span>
            </div>
            <div className="w-full h-72 bg-gray-800 rounded-md p-2 pl-8 pr-8 relative pb-9">
                <div className="absolute left-0 top-0 bottom-9 flex flex-col justify-between">
                    {axisLabels.map(label => ( <div key={label.value} className="relative -translate-y-1/2"> <span className="text-xs text-gray-500 absolute right-2 bottom-0">{label.value}</span> <div className="w-2 border-t border-gray-600"></div> </div> ))}
                </div>
                <div className="absolute right-0 top-0 bottom-9 flex flex-col justify-between">
                    {axisLabels.map(label => ( <div key={label.value} className="relative -translate-y-1/2"> <div className="w-2 border-t border-gray-600"></div> </div> ))}
                </div>
                {line <= chartMax && ( <div className="absolute w-full border-t-2 border-dashed border-blue-400" style={{ bottom: `calc(24px + ${linePositionPercent}%)`, transform: 'translateY(50%)', left: '0', right: '0', boxSizing: 'border-box' }}> <div className="absolute -top-3 right-1/2 translate-x-1/2 bg-gray-800 px-2 py-0.5 rounded-md text-base font-semibold text-blue-300">{line.toFixed(1)}</div> </div> )}
                {stats.map((stat, index) => {
                    const barHeightPercent = chartMax > 0 ? ((stat || 0) / chartMax) * 100 : 0;
                    const totalStats = stats.length;
                    const barSlotWidth = 100 / totalStats;
                    const barLeftPosition = index * barSlotWidth;
                    return ( <React.Fragment key={index}> <div title={`Jogo ${index + 1}: ${stat}`} className={`absolute rounded-t-sm transition-all duration-300 ${stat >= line ? 'bg-green-500' : 'bg-red-500'}`} style={{ bottom: '24px', left: `${barLeftPosition}%`, width: `${barSlotWidth}%`, height: `${barHeightPercent}%`, transform: 'scaleX(0.8)' }}></div> <span className="absolute text-base text-gray-400 text-center" style={{ bottom: '4px', left: `${barLeftPosition}%`, width: `${barSlotWidth}%` }}>{stat}</span> </React.Fragment> );
                })}
            </div>
        </div>
    );
};


export function SoccerView({ soccerData, loading, error }) {
    const [leagues, setLeagues] = useState([]);
    const [homeTeam, setHomeTeam] = useState('');
    const [awayTeam, setAwayTeam] = useState('');
    const [statType, setStatType] = useState('cards');
    const [statScope, setStatScope] = useState('total');
    const [statPeriod, setStatPeriod] = useState('full');
    const [line, setLine] = useState(null);
    const [gameFilter, setGameFilter] = useState(5);
    const [locationFilter, setLocationFilter] = useState('geral');
    const [selectedLeague, setSelectedLeague] = useState('');

    // --- Get correct subscription status from global context ---
    const { subscription } = useSubscription();
    const SOCCER_SPORT_ID = '6520f2f9-0af2-4864-9415-0f8b010678e1';
    const hasPaidAccessForSoccer = subscription.sportsAccess.includes(SOCCER_SPORT_ID);

    useEffect(() => {
        if (soccerData.length > 0) {
            const uniqueLeagues = [...new Set(soccerData.map(match => match.league_name))].sort();
            setLeagues(uniqueLeagues);
            if (uniqueLeagues.length > 0) setSelectedLeague(uniqueLeagues[0]);
        }
    }, [soccerData]);
    
    const filteredTeams = useMemo(() => {
        if (!selectedLeague) return [];
        const teamsInLeague = soccerData.filter(match => match.league_name === selectedLeague).map(match => match.team_name);
        return [...new Set(teamsInLeague)].sort();
    }, [selectedLeague, soccerData]);

    useEffect(() => {
        if (filteredTeams.length > 0) {
            setHomeTeam(filteredTeams[0]);
            setAwayTeam(filteredTeams.length > 1 ? filteredTeams[1] : '');
        }
    }, [filteredTeams]);

    const sliderRange = useMemo(() => {
        switch (statType) {
            case 'goals': return { min: 0.5, max: 9.5, step: 0.5 };
            case 'corners': return { min: 0.5, max: 20.5, step: 0.5 };
            case 'shots_on_target': return { min: 0.5, max: 15.5, step: 0.5 };
            case 'shots_total': return { min: 0.5, max: 30.5, step: 0.5 };
            case 'cards': return { min: 0.5, max: 10.5, step: 0.5 };
            default: return { min: 0.5, max: 15.5, step: 0.5 };
        }
    }, [statType]);

    const chartData = useMemo(() => {
        const getTeamStats = (teamName, type) => {
            if (!teamName) return [];
            let teamGames = soccerData.filter(match => match.team_name === teamName && match.league_name === selectedLeague);
            if (locationFilter === 'casa/fora') {
                if (type === 'home') teamGames = teamGames.filter(match => match.is_home === 1);
                else teamGames = teamGames.filter(match => match.is_home === 0);
            }
            const sortedGames = teamGames.sort((a, b) => new Date(b.game_date) - new Date(a.game_date));
            const recentGames = sortedGames.slice(0, gameFilter);
            return recentGames.map(match => {
                let keyFor, keyAgainst;
                const periodSuffix = statPeriod === '1h' ? '_1h' : '_2h';
                const keyMapFor = { goals: 'goals_scored', corners: 'corners_for', shots_on_target: 'shots_on_target_for', shots_total: 'shots_total_for', cards: 'yellow_cards_for' };
                const keyMapAgainst = { goals: 'goals_conceded', corners: 'corners_against', shots_on_target: 'shots_on_target_against', shots_total: 'shots_total_against', cards: 'yellow_cards_against' };
                if (statPeriod === 'full' || (statType !== 'goals' && statType !== 'cards')) {
                    keyFor = keyMapFor[statType];
                    keyAgainst = keyMapAgainst[statType];
                } else {
                    keyFor = { goals: `goals${periodSuffix}_for`, cards: `yellow_cards${periodSuffix}_for` }[statType];
                    keyAgainst = { goals: `goals${periodSuffix}_against`, cards: `yellow_cards${periodSuffix}_against` }[statType];
                }
                const statFor = match[keyFor] || 0;
                const statAgainst = match[keyAgainst] || 0;
                if (statScope === 'for') return statFor;
                if (statScope === 'against') return statAgainst;
                return statFor + statAgainst;
            }).reverse();
        };
        return { home: getTeamStats(homeTeam, 'home'), away: getTeamStats(awayTeam, 'away') };
    }, [homeTeam, awayTeam, soccerData, gameFilter, locationFilter, statType, statScope, statPeriod, selectedLeague]);
    
    useEffect(() => {
        const allStats = [...chartData.home, ...chartData.away];
        if (allStats.length > 0) {
            const sum = allStats.reduce((a, b) => a + b, 0);
            const avg = sum / allStats.length;
            const defaultLine = Math.round(avg * 2) / 2;
            setLine(defaultLine);
        } else {
            setLine(2.5);
        }
    }, [chartData]);

    const statButtons = [
        { label: "Gols", value: "goals", trialAllowed: false },
        { label: "Cantos", value: "corners", trialAllowed: false },
        { label: "Finalizações", value: "shots_total", trialAllowed: false },
        { label: "Chutes ao Gol", value: "shots_on_target", trialAllowed: false },
        { label: "Cartões", value: "cards", trialAllowed: true },
    ];

    const FilterButton = ({ label, value, state, setState, disabled = false }) => (
        <button 
            onClick={() => !disabled && setState(value)} 
            className={`px-3 py-1.5 text-sm font-semibold rounded-md transition-colors ${
                state === value ? 'bg-blue-600 text-white' : 
                disabled ? 'text-gray-600 bg-gray-800 cursor-not-allowed' : 'text-gray-300 hover:bg-gray-700'
            }`}
            disabled={disabled}
        >
            {label}
        </button>
    );

    const showPeriodFilter = statType === 'goals' || statType === 'cards';

    if (loading || subscription.loading) return <div className="flex items-center justify-center text-xl text-white">Loading Soccer Data...</div>;
    if (error) return <div className="flex items-center justify-center text-red-500 p-8">{error}</div>;

    return (
        <div className="container mx-auto">
            {subscription.isTrial && (
                <div className="bg-sky-800/50 border border-sky-600 text-sky-200 p-4 rounded-lg mb-6 text-center">
                    <p className="font-semibold">Você está em um período de teste gratuito.</p>
                    <p className="text-sm">Assine agora para desbloquear todas as estatísticas e funcionalidades!</p>
                    <Link to="/subscribe" className="mt-2 inline-block bg-sky-500 text-white font-bold py-2 px-4 rounded-lg hover:bg-sky-600 transition-colors">
                        Fazer Upgrade
                    </Link>
                </div>
            )}
            <header className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8 mb-6">
                <div className="bg-gray-800 rounded-lg p-4 flex flex-col gap-6">
                    <h3 className="text-sm font-bold uppercase text-gray-400">MANDANTE</h3>
                    <div className="flex gap-6">
                        <select value={selectedLeague} onChange={(e) => setSelectedLeague(e.target.value)} className="w-full bg-gray-900 text-white border border-gray-700 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500">
                            {leagues.map(league => <option key={league} value={league}>{league}</option>)}
                        </select>
                        <select value={homeTeam} onChange={(e) => setHomeTeam(e.target.value)} className="w-full bg-gray-900 text-white border border-gray-700 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500">
                            {filteredTeams.map(team => <option key={`home-${team}`} value={team}>{team}</option>)}
                        </select>
                    </div>
                </div>
                <div className="bg-gray-800 rounded-lg p-4 flex flex-col gap-6">
                    <h3 className="text-sm font-bold uppercase text-gray-400">VISITANTE</h3>
                    <div className="flex gap-6">
                        <select value={selectedLeague} onChange={(e) => setSelectedLeague(e.target.value)} className="w-full bg-gray-900 text-white border border-gray-700 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500">
                            {leagues.map(league => <option key={league} value={league}>{league}</option>)}
                        </select>
                        <select value={awayTeam} onChange={(e) => setAwayTeam(e.target.value)} className="w-full bg-gray-900 text-white border border-gray-700 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500">
                            {filteredTeams.map(team => <option key={`away-${team}`} value={team}>{team}</option>)}
                        </select>
                    </div>
                </div>
            </header>

            <nav className="bg-gray-800 rounded-lg p-4 flex flex-col md:flex-row items-center justify-between gap-6 mb-6">
                <div className="flex items-center space-x-3 bg-gray-900 p-1 rounded-lg">
                    {statButtons.map(btn => {
                        // --- This is the new, correct logic for disabling buttons ---
                        const isAllowed = hasPaidAccessForSoccer || (subscription.isTrial && btn.trialAllowed);
                        return (
                           <FilterButton 
                                key={btn.value}
                                label={btn.label} 
                                value={btn.value} 
                                state={statType} 
                                setState={setStatType} 
                                disabled={!isAllowed}
                            />
                        )
                    })}
                </div>
                <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
                    <div className="flex items-center space-x-3 bg-gray-900 p-1 rounded-lg">
                        <FilterButton label="Últimos 5" value={5} state={gameFilter} setState={setGameFilter} />
                        <FilterButton label="Últimos 10" value={10} state={gameFilter} setState={setGameFilter} />
                    </div>
                    <div className="flex items-center space-x-3 bg-gray-900 p-1 rounded-lg">
                        <FilterButton label="Geral" value="geral" state={locationFilter} setState={setLocationFilter} />
                        <FilterButton label="Casa/Fora" value="casa/fora" state={locationFilter} setState={setLocationFilter} />
                    </div>
                    <div className="flex items-center space-x-3 bg-gray-900 p-1 rounded-lg">
                        <FilterButton label="Total" value="total" state={statScope} setState={setStatScope} />
                        <FilterButton label="Marcados" value="for" state={statScope} setState={setStatScope} />
                        <FilterButton label="Sofridos" value="against" state={statScope} setState={setStatScope} />
                    </div>
                    {showPeriodFilter && (
                        <div className="flex items-center space-x-3 bg-gray-900 p-1 rounded-lg">
                            <FilterButton label="Jogo Todo" value="full" state={statPeriod} setState={setStatPeriod} />
                            <FilterButton label="1º Tempo" value="1h" state={statPeriod} setState={setStatPeriod} />
                            <FilterButton label="2º Tempo" value="2h" state={statPeriod} setState={setStatPeriod} />
                        </div>
                    )}
                </div>
            </nav>

            <main className="bg-gray-800 rounded-lg p-6">
                <h2 className="text-2xl font-bold text-white mb-4">Análise: {statType.charAt(0).toUpperCase() + statType.slice(1).replace(/_/g, ' ')}</h2>
                <div className="bg-gray-900/50 rounded-lg p-4 mb-6 flex flex-col md:flex-row items-center gap-6">
                    <div className="flex items-center gap-3">
                        <label htmlFor="line-input" className="text-sm font-medium text-gray-400 shrink-0">Definir Linha:</label>
                        <input id="line-input" type="number" step={sliderRange.step} min={sliderRange.min} max={sliderRange.max} value={line === null ? '' : line} onChange={e => setLine(parseFloat(e.target.value) || 0)} className="bg-gray-900 text-white w-24 border border-gray-700 rounded-md px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500" />
                    </div>
                    <input type="range" min={sliderRange.min} max={sliderRange.max} step={sliderRange.step} value={line === null ? 0 : line} onChange={e => setLine(parseFloat(e.target.value))} className="w-full md:flex-1 h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer" />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {line !== null && <SoccerBarChart title="Mandante" stats={chartData.home} line={line} teamName={homeTeam} />}
                    {line !== null && <SoccerBarChart title="Visitante" stats={chartData.away} line={line} teamName={awayTeam} />}
                </div>
            </main>
        </div>
    );
};