import React from "react";
import Header from "./Header";

import "./leaderboard.css";

const players = [
  { name: "Alice", score: 95 },
  { name: "Bob", score: 90 },
  { name: "Charlie", score: 85 },
  { name: "Dave", score: 80 },
  { name: "Eve", score: 75 }
];

const Leaderboard = () => {
  // Sort players by score in descending order
  const sortedPlayers = [...players].sort((a, b) => b.score - a.score);

  return (
      <div>
        <Header />
    <div className="leaderboard-container">
      <h2 className="leaderboard-title">🏆 Leaderboard 🏆</h2>
      <div className="leaderboard">
        {sortedPlayers.map((player, index) => (
          <div
            key={player.name}
            className={`leaderboard-item ${index === 0 ? "first" : index === 1 ? "second" : index === 2 ? "third" : ""}`}
          >
            <span className="position">#{index + 1}</span>
            <span className="name">{player.name}</span>
            <span className="score">{player.score} pts</span>
          </div>
        ))}
      </div>
    </div>
    </div>
  );
};

export default Leaderboard;
