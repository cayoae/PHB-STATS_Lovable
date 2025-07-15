import React, { useState, useEffect, useMemo } from 'react';
import logoImage from './assets/Logo.jpeg'; // Make sure you have this import for the logo
import Sidebar from './Sidebar'; // Import the Sidebar component

// NOTE: No changes are needed in the child components.
const StatBarChart = ({ stats, line }) => {
  if (line === null || isNaN(line)) {
    return <div className="w-full bg-gray-800 p-4 rounded-lg mt-2 h-48 flex items-center justify-center text-gray-500">Enter a valid line to see chart.</div>;
  }

  const dataMax = Math.max(...stats, 0);
  const chartMax = Math.max(dataMax * 1.1, 10);
  const linePositionPercent = chartMax > 0 ? (line / chartMax) * 100 : 0;

  return (
    <div className="w-full bg-gray-800 p-2 rounded-lg mt-2 h-48 relative pb-6">
      {stats.map((stat, index) => {
        const barHeightPercent = chartMax > 0 ? (stat / chartMax) * 100 : 0;
        const totalStats = stats.length;
        const barSlotWidth = 100 / totalStats;
        const barLeftPosition = index * barSlotWidth;

        return (
          <React.Fragment key={index}>
            <div
              className={`absolute rounded-t-sm transition-all duration-300 ${stat >= line ? 'bg-green-500' : 'bg-red-500'}`}
              style={{
                bottom: '24px',
                left: `${barLeftPosition}%`,
                width: `${barSlotWidth}%`,
                height: `${barHeightPercent}%`,
                transform: 'scaleX(0.8)'
              }}
            ></div>
            <span
              className="absolute text-xs text-gray-400 text-center"
              style={{
                bottom: '4px',
                left: `${barLeftPosition}%`,
                width: `${barSlotWidth}%`,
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
          bottom: `calc(24px + ${linePositionPercent}%)`,
          transform: 'translateY(50%)',
          left: '0.5rem',
          right: '0.5rem',
          boxSizing: 'border-box'
        }}
      >
        <span className="absolute right-0 -top-3 text-xs text-blue-300 bg-gray-900 px-1 rounded">
          Line: {line.toFixed(1)}
        </span>
      </div>
    </div>
  );
};

const CompactStatView = ({ stats, line }) => {
  return (
    <div className="w-full bg-gray-800 p-4 rounded-lg mt-2">
      <div className="flex justify-center flex-wrap gap-2">
        {stats.map((stat, index) => (
          <div
            key={index}
            className={`w-10 h-10 flex items-center justify-center rounded-md font-bold text-white text-sm ${stat > line ? 'bg-green-600' : 'bg-red-600'}`}
            title={`Game ${index + 1}: ${stat}`}
          >
            {stat}
          </div>
        ))}
      </div>
      <p className="text-center text-xs text-blue-300 mt-3">Line: {line}</p>
    </div>
  );
};


function App() {
  const [playersData, setPlayersData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [expandedPlayerIds, setExpandedPlayerIds] = useState(new Set());
  const [isSidebarOpen, setIsSidebarOpen] = useState(false); // New state for sidebar

  const toggleSidebar = () => { // Function to toggle sidebar state
    setIsSidebarOpen(!isSidebarOpen);
  };

  const [manualLines, setManualLines] = useState({});
  const [teams, setTeams] = useState(['All Teams']);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTeam, setSelectedTeam] = useState('All Teams');
  const [statType, setStatType] = useState('PTS');
  const [gameFilter, setGameFilter] = useState(10);
  const [viewMode, setViewMode] = useState('chart');

  const TEAM_STYLES = {
    'ATL': { background: 'bg-[#C8102E]', text: 'text-white', border: 'border-transparent' },
    'CHI': { background: 'bg-[#418FDE]', text: 'text-white', border: 'border-transparent' },
    'CONN': { background: 'bg-[#F15524]', text: 'text-black', border: 'border-transparent' },
    'IND': { background: 'bg-[#002D62]', text: 'text-white', border: 'border-white/50' },
    'NY':  { background: 'bg-[#00A391]', text: 'text-white', border: 'border-transparent' },
    'WSH': { background: 'bg-[#002B5C]', text: 'text-white', border: 'border-white/50' },
    'DAL': { background: 'bg-[#87CEEB]', text: 'text-black', border: 'border-transparent' },
    'GS':  { background: 'bg-[#FDB927]', text: 'text-black', border: 'border-transparent' },
    'LV':  { background: 'bg-[#000000]', text: 'text-white', border: 'border-white/50' },
    'LA':  { background: 'bg-[#702F8A]', text: 'text-white', border: 'border-transparent' },
    'MIN': { background: 'bg-[#005083]', text: 'text-white', border: 'border-white/50' },
    'PHX': { background: 'bg-[#E56020]', text: 'text-white', border: 'border-transparent' },
    'SEA': { background: 'bg-[#007A33]', text: 'text-white', border: 'border-white/50' },
  };
  const DEFAULT_TEAM_STYLE = { background: 'bg-gray-600', text: 'text-white', border: 'border-transparent' };

  const STAT_TYPES = [
    { key: 'PTS', label: 'Points' },
    { key: 'REB', label: 'Rebounds' },
    { key: 'AST', label: 'Assists' },
    { key: 'FG3M', label: '3-Pointers' }
  ];

  useEffect(() => {
    const fetchData = () => {
      const dataFilePath = '/nba_processed_player_data.csv';
      window.Papa.parse(dataFilePath, {
        download: true,
        header: true,
        dynamicTyping: true,
        complete: (results) => {
          const teamSet = new Set();
          const cleanedData = results.data.map(player => {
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
          setLoading(false);
        },
        error: (err) => {
          setError('Failed to load or parse player data.');
          setLoading(false);
          console.error("PapaParse Error:", err);
        }
      });
    };
    fetchData();
  }, []);

  const sortedPlayers = useMemo(() => {
    if (!playersData.length) return [];
    const filteredData = playersData
      .filter(p => selectedTeam === 'All Teams' || p.TeamAbbr === selectedTeam)
      .filter(p => p.PlayerName.toLowerCase().includes(searchTerm.toLowerCase()));
    const playersWithHitRate = filteredData.map(player => {
      const originalLine = player[`line_${statType}`];
      const manualLine = manualLines[player.Player_ID];
      const line = typeof manualLine === 'number' && !isNaN(manualLine) ? manualLine : originalLine;
      const statsHistory = player[`last_10_${statType}`];
      if (line === null || !statsHistory || statsHistory.length === 0) {
        return { ...player, hitRate: -1 };
      }
      const relevantGames = statsHistory.slice(-gameFilter);
      const gamesOverLine = relevantGames.filter(stat => stat > line).length;
      const hitRate = relevantGames.length > 0 ? (gamesOverLine / relevantGames.length) * 100 : 0;
      return { ...player, hitRate };
    });
    return playersWithHitRate.sort((a, b) => b.hitRate - a.hitRate);
  }, [playersData, statType, gameFilter, searchTerm, selectedTeam, manualLines]);

  const handlePlayerClick = (playerId) => {
    setExpandedPlayerIds(prevIds => {
      const newIds = new Set(prevIds);
      if (newIds.has(playerId)) {
        newIds.delete(playerId);
      } else {
        newIds.add(playerId);
      }
      return newIds;
    });
  };

  const handleManualLineChange = (playerId, value) => {
    const newLines = { ...manualLines };
    if (value === '') {
      delete newLines[playerId];
      setManualLines(newLines);
    } else {
      setManualLines({
        ...manualLines,
        [playerId]: parseFloat(value)
      });
    }
  };

  if (loading) {
    return <div className="min-h-screen bg-gray-900 flex items-center justify-center text-xl text-white">Loading Player Data...</div>;
  }
  if (error) {
    return <div className="min-h-screen bg-gray-900 flex items-center justify-center text-red-500 p-8">{error}</div>;
  }

  // Define sidebar width for calculations
  const sidebarWidth = 64; // w-64 in Tailwind is 16rem = 256px.

  return (
    // Outermost div for the entire application layout (sidebar + main content)
    <div className="min-h-screen bg-gray-900 text-white flex">
      {/* Hamburger button to open the sidebar, fixed positioning relative to viewport */}
      <button
        onClick={toggleSidebar}
        // Conditionally apply left margin and a small right margin for spacing
        className={`fixed top-4 p-2 rounded-md bg-gray-700 text-white focus:outline-none transition-all duration-300 ease-in-out z-50 ${
          isSidebarOpen ? `left-${sidebarWidth} mr-4` : 'left-4' // Added mr-4 for spacing
        }`}
      >
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16"></path>
        </svg>
      </button>

      {/* Sidebar component */}
      <Sidebar isOpen={isSidebarOpen} toggleSidebar={toggleSidebar} />

      {/* Main content area, shifts based on sidebar state */}
      <div className={`flex-1 transition-all duration-300 ease-in-out ${isSidebarOpen ? `ml-${sidebarWidth}` : 'ml-0'}`}>
        {/* Container for your existing content, centered */}
        <div className="max-w-4xl mx-auto p-4 md:p-8">

          {/* This logo and description might be moved to the sidebar if they are navigational */}
          <div className="flex flex-col items-center text-center gap-y-6 mb-8">
            <img src={logoImage} alt="PHBStats Logo" className="w-48 rounded-full" />
            <p className="text-gray-400">Find trends in player performance vs. their simulated lines.</p>
            {/* The search and team filter might also move to the sidebar eventually */}
            <div className="w-full bg-gray-800 p-4 rounded-lg flex flex-col md:flex-row gap-4">
              <input type="text" placeholder="Search by player name..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full md:w-1/2 bg-gray-900 text-white placeholder-gray-500 border border-gray-700 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
              <select value={selectedTeam} onChange={(e) => setSelectedTeam(e.target.value)} className="w-full md:w-1/2 bg-gray-900 text-white border border-gray-700 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500">
                {teams.map(team => <option key={team} value={team}>{team}</option>)}
              </select>
            </div>
          </div>

          <div className="bg-gray-800 p-4 rounded-lg mb-8 flex flex-wrap items-center justify-center md:justify-between gap-4">
            <div className="flex items-center space-x-2 bg-gray-900 p-1 rounded-lg">
              <span className="text-sm font-medium text-gray-400 pl-2">STAT:</span>
              {STAT_TYPES.map(type => (
                <button key={type.key} onClick={() => setStatType(type.key)} className={`px-3 py-1.5 text-xs md:text-sm font-semibold rounded-md transition ${statType === type.key ? 'bg-blue-600 text-white' : 'text-gray-300 hover:bg-gray-700'}`}>
                  {type.label}
                </button>
              ))}
            </div>
            <div className="flex items-center space-x-2 bg-gray-900 p-1 rounded-lg">
              <span className="text-sm font-medium text-gray-400 pl-2">HISTORY:</span>
              {[10, 5].map(num => (
                <button key={num} onClick={() => setGameFilter(num)} className={`px-3 py-1.5 text-xs md:text-sm font-semibold rounded-md transition ${gameFilter === num ? 'bg-blue-600 text-white' : 'text-gray-300 hover:bg-gray-700'}`}>
                  Last {num}
                </button>
              ))}
            </div>
            <div className="flex items-center space-x-2 bg-gray-900 p-1 rounded-lg">
              <span className="text-sm font-medium text-gray-400 pl-2">VIEW:</span>
              <button onClick={() => setViewMode('chart')} className={`px-3 py-1.5 text-xs md:text-sm font-semibold rounded-md transition ${viewMode === 'chart' ? 'bg-blue-600 text-white' : 'text-gray-300 hover:bg-gray-700'}`}>
                Chart
              </button>
              <button onClick={() => setViewMode('compact')} className={`px-3 py-1.5 text-xs md:text-sm font-semibold rounded-md transition ${viewMode === 'compact' ? 'bg-blue-600 text-white' : 'text-gray-300 hover:bg-gray-700'}`}>
                Compact
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {/* --- UPDATED HEADER GRID LAYOUT --- */}
            <div className="grid grid-cols-3 gap-4 px-4 py-2 text-xs md:text-sm font-semibold text-gray-400 border-b border-gray-700">
              <div className="col-span-1">PLAYER</div>
              <div className="text-center col-span-1">LINE</div>
              <div className="text-right col-span-1">HIT RATE</div>
            </div>
            {sortedPlayers.map(player => {
              const isExpanded = expandedPlayerIds.has(player.Player_ID);
              const originalLine = player[`line_${statType}`];
              const manualLine = manualLines[player.Player_ID];
              const currentLine = typeof manualLine === 'number' && !isNaN(manualLine) ? manualLine : originalLine;
              const statsHistory = player[`last_10_${statType}`] || [];
              const relevantGames = statsHistory.slice(-gameFilter);
              const sliderMin = relevantGames.length > 0 ? Math.max(0, Math.floor(Math.min(...relevantGames, currentLine) - 5)) : 0;
              const sliderMax = relevantGames.length > 0 ? Math.ceil(Math.max(...relevantGames, currentLine) + 5) : 50;

              const teamStyle = TEAM_STYLES[player.TeamAbbr] || DEFAULT_TEAM_STYLE;

              const nameParts = player.PlayerName.split(' ');
              const firstName = nameParts[0];
              const lastName = nameParts.slice(1).join(' ');

              return (
                <div key={player.Player_ID} className="bg-gray-800 rounded-lg shadow-md transition hover:bg-gray-700">
                  {/* --- UPDATED PLAYER ROW GRID LAYOUT --- */}
                  <div className="grid grid-cols-3 gap-4 items-center p-4 cursor-pointer" onClick={() => handlePlayerClick(player.Player_ID)}>

                    <div className="col-span-1">
                      <div className="font-semibold text-white leading-tight">{firstName}</div>
                      <div className="flex items-center gap-2 mt-1">
                        {lastName && <div className="text-sm text-gray-300 leading-tight">{lastName}</div>}
                        {player.TeamAbbr && (
                          <span className={
                            `text-xs font-semibold px-1.5 py-0.5 rounded-md border
                            ${teamStyle.background} ${teamStyle.text} ${teamStyle.border}`
                          }>
                            {player.TeamAbbr}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="text-center font-mono text-lg text-blue-400 col-span-1">
                      {currentLine !== null ? currentLine.toFixed(1) : 'N/A'}
                    </div>
                    <div className="text-right font-semibold text-lg col-span-1">
                      {player.hitRate >= 0 ? (<span className={player.hitRate >= 50 ? 'text-green-400' : 'text-red-400'}>{player.hitRate.toFixed(0)}%</span>) : (<span className="text-gray-500">N/A</span>)}
                    </div>
                  </div>
                  {isExpanded && (
                    <div className="px-4 pb-4 relative">

                      <div className="mb-4">
                        <div className="flex flex-wrap items-center justify-between gap-y-2 gap-x-4">
                          <div className="flex items-center gap-2">
                            <label htmlFor={`line-input-${player.Player_ID}`} className="text-sm font-medium text-gray-400 shrink-0">Override Line:</label>
                            <input
                              id={`line-input-${player.Player_ID}`}
                              type="number"
                              step="0.5"
                              placeholder="e.g. 25.5"
                              value={manualLines[player.Player_ID] ?? ''}
                              onChange={(e) => handleManualLineChange(player.Player_ID, e.target.value)}
                              onClick={(e) => e.stopPropagation()}
                              className="bg-gray-900 text-white w-24 border border-gray-700 rounded-md px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                          </div>
                          <input
                            type="range"
                            min={sliderMin}
                            max={sliderMax}
                            step="0.5"
                            value={currentLine ?? 0}
                            onChange={(e) => handleManualLineChange(player.Player_ID, e.target.value)}
                            onClick={(e) => e.stopPropagation()}
                            className="custom-slider w-full md:flex-1"
                          />
                        </div>
                      </div>

                      {viewMode === 'chart' ? (
                        <StatBarChart stats={relevantGames} line={currentLine} />
                      ) : (
                        <CompactStatView stats={relevantGames} line={currentLine} />
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;