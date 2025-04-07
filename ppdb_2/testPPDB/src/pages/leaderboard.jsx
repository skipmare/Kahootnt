import React from "react";
import Header from "./Header";

import "./leaderboard.css";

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
