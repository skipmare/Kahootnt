import React from "react";
import { useNavigate } from "react-router-dom";
import Header from "./Header";
import "./Manager.css"; // Import the CSS file

export default function Manager() {
  const navigate = useNavigate();

  return (
    <div>
      <Header />

      <main className="manager-container">
        <h1 className="manager-heading">Quiz Manager</h1>

        <div className="manager-buttons">
          <button onClick={() => navigate("/create-quiz")}>
            Create Quiz
          </button>

          <button onClick={() => navigate("/my-quizzes")}>
            Show My Quizzes
          </button>

          {/* <button onClick={() => navigate("/results")}>View Results</button> */}
        </div>

        <button onClick={() => navigate("/home")} className="home-button">
          🏠 Home
        </button>
      </main>
    </div>

  );
}
