// src/views/NbaView.js

import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import phbStatsLogo from '../assets/PHBStats_Logo_Placeholder.jpeg';
import { useSubscription } from '../SubscriptionContext';

/* ---------- Child components (No changes needed) ---------- */
const StatBarChart = ({ stats, line }) => {
    if (line === null || isNaN(line)) {
        return (
            <div className="w-full bg-gray-800 p-4 rounded-lg mt-2 h-72 flex items-center justify-center text-gray-500 text-lg">
                Enter a valid line to see chart.
            </div>
        );
    }

    const chartMax = Math.max(...stats, line, 5) * 1.1;
    const linePct = (line / chartMax) * 100;

    return (
        <div className="w-full bg-gray-800 p-4 rounded-lg mt-2 h-72 relative pb-8">
            {stats.map((stat, i) => {
                const slot = 100 / stats.length;
                const barLeft = i * slot;
                const barHeight = (stat / chartMax) * 100;

                return (
                    <React.Fragment key={i}>
                        <div
                            className={`absolute rounded-t-sm transition-all duration-300 ${
                                stat >= line ? 'bg-green-500' : 'bg-red-500'
                            }`}
                            style={{
                                bottom: '24px',
                                left: `${barLeft}%`,
                                width: `${slot}%`,
                                height: `${barHeight}%`,
                                transform: 'scaleX(0.8)',
                            }}
                        />
                        <span
                            className="absolute text-xs text-gray-400 text-center"
                            style={{
                                bottom: '4px',
                                left: `${barLeft}%`,
                                width: `${slot}%`,
                            }}
                        >
                            {stat}
                        </span>
                    </React.Fragment>
                );
            })}
            <div
                className="absolute w-full border-t-2 border-dashed border-blue-400"
                style={{
                    bottom: `calc(24px + ${linePct}%)`,
                    transform: 'translateY(50%)',
                    left: '0.5rem',
                    right: '0.5rem',
                    boxSizing: 'border-box',
                }}
            >
                <span className="absolute right-0 -top-3 text-xs text-blue-300 bg-gray-900 px-1 rounded">
                    Line: {line.toFixed(1)}
                </span>
            </div>
        </div>
    );
};

const CompactStatView = ({ stats, line }) => (
    <div className="w-full bg-gray-800 p-4 rounded-lg mt-2">
        <div className="flex justify-center flex-wrap gap-2">
            {stats.map((stat, i) => (
                <div
                    key={i}
                    className={`w-10 h-10 flex items-center justify-center rounded-md font-bold text-white text-sm ${
                        stat > line ? 'bg-green-600' : 'bg-red-600'
                    }`}
                    title={`Game ${i + 1}: ${stat}`}
                >
                    {stat}
                </div>
            ))}
        </div>
        <p className="text-center text-xs text-blue-300 mt-3">Line: {line}</p>
    </div>
);


/* ---------- Main view ---------- */
export function NbaView({ playersData, teams, loading, error }) {
    /* UI state */
    const [expanded, setExpanded] = useState(new Set());
    const [manualLines, setManual] = useState({});
    const [searchTerm, setSearch] = useState('');
    const [selectedTeam, setTeam] = useState('All Teams');
    const [statType, setStatType] = useState('REB'); // Default to 'REB' for trial
    const [gameFilter, setGameFilter] = useState(10);
    const [viewMode, setView] = useState('chart');

    const { subscription } = useSubscription();
    const isTrial = subscription.status === 'trialing';
    // --- FIX: Correctly check for basketball sportId from your database ---
    const hasPaidAccess = subscription.status === 'active' && subscription.sportsAccess.includes('1d0a9601-859b-4f9d-941b-bc0f3f1839ce');

    /* constants */
    const STAT_TYPES = [
        { key: 'PTS', label: 'Points', isTrialAllowed: false },
        { key: 'REB', label: 'Rebounds', isTrialAllowed: true },
        { key: 'AST', label: 'Assists', isTrialAllowed: false },
        { key: 'FG3M', label: '3-Pointers', isTrialAllowed: false },
    ];

    const TEAM_STYLES = { ATL: { background: 'bg-[#C8102E]', text: 'text-white', border: 'border-transparent' }, CHI: { background: 'bg-[#418FDE]', text: 'text-white', border: 'border-transparent' }, CONN: { background: 'bg-[#F15524]', text: 'text-black', border: 'border-transparent' }, IND: { background: 'bg-[#002D62]', text: 'text-white', border: 'border-white/50' }, NY: { background: 'bg-[#00A391]', text: 'text-white', border: 'border-transparent' }, WSH: { background: 'bg-[#002B5C]', text: 'text-white', border: 'border-white/50' }, DAL: { background: 'bg-[#87CEEB]', text: 'text-black', border: 'border-transparent' }, GS: { background: 'bg-[#FDB927]', text: 'text-black', border: 'border-transparent' }, LV: { background: 'bg-black', text: 'text-white', border: 'border-white/50' }, LA: { background: 'bg-[#702F8A]', text: 'text-white', border: 'border-transparent' }, MIN: { background: 'bg-[#005083]', text: 'text-white', border: 'border-white/50' }, PHX: { background: 'bg-[#E56020]', text: 'text-white', border: 'border-transparent' }, SEA: { background: 'bg-[#007A33]', text: 'text-white', border: 'border-white/50' }, };
    const DEFAULT_STYLE = { background: 'bg-gray-600', text: 'text-white', border: 'border-transparent' };

    const sorted = useMemo(() => {
        if (!playersData.length) return [];
        const filtered = playersData.filter(p => selectedTeam === 'All Teams' || p.TeamAbbr === selectedTeam).filter(p => p.PlayerName.toLowerCase().includes(searchTerm.toLowerCase()));
        
        const withHit = filtered.map(player => {
            const originalLine = player[`line_${statType}`];
            const manualLine = manualLines[player.Player_ID];
            // --- FIX: Safely handle potentially missing line data ---
            const line = (typeof manualLine === 'number' && !isNaN(manualLine)) ? manualLine : (originalLine ?? null);

            if (line === null || isNaN(line) || line === 0) {
                return { ...player, hitRate: -1 };
            }
            const stats = player[`last_10_${statType}`] || [];
            const recentGames = stats.slice(-gameFilter);
            const overLine = recentGames.filter(v => v > line).length;
            const hitRate = recentGames.length ? (overLine / recentGames.length) * 100 : -1;
            return { ...player, hitRate };
        });
        return withHit.sort((a, b) => b.hitRate - a.hitRate);
    }, [playersData, selectedTeam, searchTerm, statType, gameFilter, manualLines]);

    const togglePlayer = id => setExpanded(prev => { const next = new Set(prev); next.has(id) ? next.delete(id) : next.add(id); return next; });
    const updateLine = (id, value) => setManual(prev => value === '' ? Object.fromEntries(Object.entries(prev).filter(([k]) => k !== String(id))) : { ...prev, [id]: parseFloat(value) });

    if (loading || subscription.loading) return <div className="flex items-center justify-center text-xl">Loading player data…</div>;
    if (error) return <div className="flex items-center justify-center text-red-500 p-8">{error}</div>;

    return (
        <div className="max-w-4xl mx-auto p-4 md:p-8">
            <header className="flex flex-col items-center text-center gap-4 mb-8">
                <img src={phbStatsLogo} alt="PHBStats logo" className="w-48 h-48 rounded-full" />
                <h1 className="text-3xl md:text-4xl font-bold">WNBA Player Props</h1>
                <p className="text-gray-400">Find trends in player performance vs. their simulated lines.</p>
            </header>

            {isTrial && (
                <div className="bg-sky-800/50 border border-sky-600 text-sky-200 p-4 rounded-lg mb-8 text-center">
                    <p className="font-semibold">Você está em um período de teste gratuito.</p>
                    <p className="text-sm">Assine agora para desbloquear todas as estatísticas e funcionalidades!</p>
                    <Link to="/subscribe" className="mt-2 inline-block bg-sky-500 text-white font-bold py-2 px-4 rounded-lg hover:bg-sky-600 transition-colors">
                        Fazer Upgrade
                    </Link>
                </div>
            )}

            <div className="bg-gray-800 p-4 rounded-lg mb-4 flex flex-col md:flex-row gap-4">
                <input type="text" placeholder="Search by player name…" value={searchTerm} onChange={e => setSearch(e.target.value)} className="w-full md:w-1/2 bg-gray-900 text-white placeholder-gray-500 border border-gray-700 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
                <select value={selectedTeam} onChange={e => setTeam(e.target.value)} className="w-full md:w-1/2 bg-gray-900 text-white border border-gray-700 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500">
                    {teams.map(t => (<option key={t} value={t}>{t}</option>))}
                </select>
            </div>

            <div className="bg-gray-800 p-4 rounded-lg mb-8 flex flex-wrap items-center justify-center md:justify-between gap-4">
                <div className="flex items-center space-x-2 bg-gray-900 p-1 rounded-lg">
                    <span className="text-sm font-medium text-gray-400 pl-2">STAT:</span>
                    {STAT_TYPES.map(t => {
                        const isAllowed = hasPaidAccess || (isTrial && t.isTrialAllowed);
                        const buttonClasses = `px-3 py-1.5 text-xs md:text-sm font-semibold rounded-md transition ${
                            statType === t.key ? 'bg-blue-600 text-white' : 
                            isAllowed ? 'text-gray-300 hover:bg-gray-700' : 'text-gray-600 bg-gray-800 cursor-not-allowed'
                        }`;
                        return (
                            <button key={t.key} onClick={() => isAllowed && setStatType(t.key)} className={buttonClasses} disabled={!isAllowed}>
                                {t.label}
                            </button>
                        );
                    })}
                </div>
                <div className="flex items-center space-x-2 bg-gray-900 p-1 rounded-lg">
                    <span className="text-sm font-medium text-gray-400 pl-2">HISTORY:</span>
                    {[10, 5].map(n => (<button key={n} onClick={() => setGameFilter(n)} className={`px-3 py-1.5 text-xs md:text-sm font-semibold rounded-md transition ${gameFilter === n ? 'bg-blue-600 text-white' : 'text-gray-300 hover:bg-gray-700'}`}>Last {n}</button>))}
                </div>
                <div className="flex items-center space-x-2 bg-gray-900 p-1 rounded-lg">
                    <span className="text-sm font-medium text-gray-400 pl-2">VIEW:</span>
                    {['chart', 'compact'].map(v => (<button key={v} onClick={() => setView(v)} className={`px-3 py-1.5 text-xs md:text-sm font-semibold rounded-md transition ${viewMode === v ? 'bg-blue-600 text-white' : 'text-gray-300 hover:bg-gray-700'}`}>{v === 'chart' ? 'Chart' : 'Compact'}</button>))}
                </div>
            </div>

            <div className="grid grid-cols-3 gap-4 px-4 py-2 text-xs md:text-sm font-semibold text-gray-400 border-b border-gray-700">
                <div>PLAYER</div>
                <div className="text-center">LINE</div>
                <div className="text-right">HIT RATE</div>
            </div>

            <div className="space-y-4">
                {sorted.map(player => {
                    const isOpen = expanded.has(player.Player_ID);
                    const original = player[`line_${statType}`];
                    const manual = manualLines[player.Player_ID];
                    // --- FIX: Safely handle potentially missing line data ---
                    const line = (typeof manual === 'number' && !isNaN(manual)) ? manual : (original ?? null);
                    
                    const stats = (player[`last_10_${statType}`] || []).slice(-gameFilter);
                    const isLineValid = line !== null && !isNaN(line);
                    const sliderMin = isLineValid ? Math.max(0, Math.floor(Math.min(...stats, line) - 5)) : 0;
                    const sliderMax = isLineValid ? Math.ceil(Math.max(...stats, line) + 5) : 10;
                    const style = TEAM_STYLES[player.TeamAbbr] || DEFAULT_STYLE;
                    const [first, ...rest] = player.PlayerName.split(' ');
                    const lastName = rest.join(' ');
                    return (
                        <div key={player.Player_ID} className="bg-gray-800 rounded-lg shadow-md transition hover:bg-gray-700">
                            <div className="grid grid-cols-3 gap-4 items-center p-4 cursor-pointer" onClick={() => togglePlayer(player.Player_ID)}>
                                <div>
                                    <div className="font-semibold text-white leading-tight">{first}</div>
                                    <div className="flex items-center gap-2 mt-1">
                                        {lastName && <span className="text-xs text-gray-300 leading-tight">{lastName}</span>}
                                        <span className={`text-xs font-semibold px-2 py-0.5 rounded-md border ${style.background} ${style.text} ${style.border}`}>{player.TeamAbbr}</span>
                                    </div>
                                </div>
                                <div className="text-center font-mono text-lg text-blue-400">{isLineValid ? line.toFixed(1) : 'N/A'}</div>
                                <div className="text-right font-semibold text-lg">
                                    {player.hitRate >= 0 ? (<span className={player.hitRate >= 50 ? 'text-green-400' : 'text-red-400'}>{player.hitRate.toFixed(0)}%</span>) : (<span className="text-gray-500">N/A</span>)}
                                </div>
                            </div>
                            {isOpen && (
                                <div className="px-4 pb-4 relative">
                                    <div className="mb-4">
                                        <div className="flex flex-wrap items-center justify-between gap-y-2 gap-x-4">
                                            <div className="flex items-center gap-2">
                                                <label htmlFor={`line-input-${player.Player_ID}`} className="text-sm font-medium text-gray-400 shrink-0">Override Line:</label>
                                                <input id={`line-input-${player.Player_ID}`} type="number" step="0.5" placeholder="e.g. 25.5" value={manualLines[player.Player_ID] ?? ''} onChange={e => updateLine(player.Player_ID, e.target.value)} onClick={e => e.stopPropagation()} className="bg-gray-900 text-white w-24 border border-gray-700 rounded-md px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500" />
                                            </div>
                                            <input type="range" min={sliderMin} max={sliderMax} step="0.5" value={line ?? 0} onChange={e => updateLine(player.Player_ID, e.target.value)} onClick={e => e.stopPropagation()} className="custom-slider w-full md:flex-1" />
                                        </div>
                                    </div>
                                    {viewMode === 'chart' ? (<StatBarChart stats={stats} line={line} />) : (<CompactStatView stats={stats} line={line} />)}
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}