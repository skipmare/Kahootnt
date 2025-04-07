import React, { useEffect, useState } from "react";
import Header from "./Header";

import "./endboard.css";

const players = [
  { name: "Alice", score: 95 },
  { name: "Bob", score: 90 },
  { name: "Charlie", score: 85 },
  { name: "Dave", score: 80 },
  { name: "Eve", score: 75 },
  { name: "Frank", score: 70 },
  { name: "Grace", score: 65 },
  { name: "Heidi", score: 60 },
  { name: "Ivan", score: 55 },
  { name: "Judy", score: 50 },
  { name: "Mallory", score: 45 },
  { name: "Niaj", score: 40 },
  { name: "Olivia", score: 35 },
  { name: "Peggy", score: 30 },
  { name: "Rupert", score: 25 },
    { name: "Sybil", score: 20 },
    { name: "Trent", score: 15 },
    { name: "Victor", score: 10 },
    { name: "Walter", score: 5 },
    { name: "Xena", score: 0 },
];

const Endboard = () => {
  const [topPlayers, setTopPlayers] = useState([]);
  const [otherPlayers, setOtherPlayers] = useState([]);

  useEffect(() => {
    const sorted = [...players].sort((a, b) => b.score - a.score);
    setTopPlayers(sorted.slice(0, 3));
    setOtherPlayers(sorted.slice(3));
  }, []);

  return (
    <div>
      <Header />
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