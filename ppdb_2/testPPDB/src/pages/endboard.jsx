import React, { useEffect, useState } from "react";
import "./endboard.css";

const Endboard = ({ players }) => {
  const [topPlayers, setTopPlayers] = useState([]);
  const [otherPlayers, setOtherPlayers] = useState([]);

  useEffect(() => {
    const sorted = [...players].sort((a, b) => b.score - a.score);
    setTopPlayers(sorted.slice(0, 3));
    setOtherPlayers(sorted.slice(3));
  }, [players]);

  return (
    <div>
<h2 className="podium-title">🏆 Podium 🏆</h2>
      <div className="podium-container">
        <div className="podium">
          {topPlayers.map((player, idx) => (
            <div
              key={player.name}
              className={`podium-slot ${["first", "second", "third"][idx]}`}
            >
              <div className="podium-rank">#{idx + 1}</div>
              <div className="podium-name">{player.name}</div>
              <div className="podium-score">{player.score} pts</div>
            </div>
          ))}
        </div>
      </div>

      <div className="endboard-container">
        <div className="endboard">
          {otherPlayers.map((player, index) => (
            <div key={player.name} className="endboard-item">
              <span className="position">#{index + 4}</span>
              <span className="name">{player.name}</span>
              <span className="score">{player.score} pts</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Endboard;
