import React from "react";
import { Chart } from "react-google-charts";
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


const chartOptions = {
  backgroundColor: "transparent",
  legend: { position: "none" },
  hAxis: {
    textStyle: {
      bold: true,
      fontSize: 16,
    },
  },
  vAxis: {
    minValue: 0,
    textStyle: {
      bold: true,
      fontSize: 16,
    },
  },
};


const Leaderboard = ({ players, correctAnswer }) => {
  const sortedPlayers = [...players].sort((a, b) => b.score - a.score);

  const responseCounts = players.reduce((acc, player) => {
    if (player.answer) {
        acc[player.answer] = (acc[player.answer] || 0) + 1;
      }
      return acc;
    },
    { A: 0, B: 0, C: 0, D: 0 }
  );

  const answerStats = [
  ["Answer", "Responses", {role: "style"}],
  ["A", responseCounts.A, "red"],
  ["B", responseCounts.B, "blue"],
  ["C", responseCounts.C, "green"],
  ["D", responseCounts.D, "yellow"],
];

  return (
    <div>
      <div className="dashboard-container">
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

        <div className="chart-container">
          <h2 className="chart-title">📊 Answer Stats</h2>
          <Chart
            chartType="ColumnChart"
            width="100%"
            height="450px"
            data={answerStats}
            options={chartOptions}
          />
          <h2 className={"correct-answer-title"}>Correct Answer: {correctAnswer}</h2>
        </div>
      </div>
    </div>
  );
};

export default Leaderboard;
