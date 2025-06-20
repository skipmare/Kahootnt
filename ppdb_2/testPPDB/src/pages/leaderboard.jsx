import React, { useEffect, useState } from "react";
import { Chart } from "react-google-charts";
import Header from "./Header";
import "./leaderboard.css";
import TriangleIcon from '../assets/triangle.svg?react';
import SquareIcon from '../assets/square.svg?react';
import CircleIcon from '../assets/circle.svg?react';
import PentagonIcon from '../assets/pentagon.svg?react';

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
    textPosition: 'none',
    textStyle: {
      bold: true,
      fontSize: 16,
    },
  },
  vAxis: {
    minValue: 0,
    format: '0',
    gridlines: {
      count: -1  // auto-fit to actual ticks
    },
    textStyle: {
      bold: true,
      fontSize: 16,
    },
  },
};


const Leaderboard = ({ players, correctAnswer, lb=true }) => {
  const sortedPlayers = [...players].sort((a, b) => b.score - a.score);
  const [answerStats, setAnswerStats] = React.useState([]);

  // Mapping from numbers to letters
  const numberToLetter = {
    0: "A",
    1: "B",
    2: "C",
    3: "D",
  };

  const colorMapping = {
    A: "red",
    B: "blue",
    C: "green",
    D: "goldenRod",
  };

  const iconMapping = {
    A: TriangleIcon,
    B: SquareIcon,
    C: PentagonIcon,
    D: CircleIcon
  };

  useEffect(() => {
    // Initialize answerStats with all options set to 0
    const initialStats = [
      ["Answer", "Responses", { role: "style" }],
      ["A", 0, colorMapping["A"]],
      ["B", 0, colorMapping["B"]],
      ["C", 0, colorMapping["C"]],
      ["D", 0, colorMapping["D"]],
    ];

    // Count the responses for each answer
    players.forEach((player) => {
      const answer = numberToLetter[player.answer];
      if (answer) {
        const index = initialStats.findIndex((stat) => stat[0] === answer);
        if (index !== -1) {
          initialStats[index][1] += 1;
        }
      }
    });

    setAnswerStats(initialStats);
  }, []);

  return (
    <div>
      <div className="dashboard-container" style={{padding: 0, margin: 0}}>
        {lb && (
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
        )}
        {!lb && (
            <div className="chart-container" style={{padding: 0}}>
              <h2 className="chart-title">📊 Answer Stats</h2>
              <div style={{
                  display: 'flex',
                  justifyContent: 'center'
                  }}>
              <Chart
                chartType="ColumnChart"
                width={window.innerWidth/2}
                height="450px"
                data={answerStats}
                options={chartOptions}
              />
              </div>
              <div style={{
                  display: 'flex',
                  justifyContent: 'center'
                  }}>
              <div style={{
                  display: 'flex',
                  justifyContent: 'space-evenly',
                  alignItems: 'center',
                  width: window.innerWidth*0.8/2,
                  marginTop: '-70px',
                  padding: '0 14%'
                 }}>
                {Object.entries(iconMapping).map(([key, iconUrl]) => (
                  <div key={key} style={{ textAlign: 'center' }}>
                    <img
                      src={iconUrl}
                      alt={`${key} icon`}
                      style={{ width: '40px', height: '40px' }}
                    />
                  </div>
                ))}
              </div>
              </div>
            </div>
        )}
      </div>
    </div>
  );
};

export default Leaderboard;
