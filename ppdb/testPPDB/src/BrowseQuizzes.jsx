import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "./BrowseQuizzes.css";

const BrowseQuizzes = () => {
  const navigate = useNavigate();
  const [quizzes, setQuizzes] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedQuiz, setSelectedQuiz] = useState(null); // Track the selected quiz

  useEffect(() => {
    // Mock quiz data
    const mockQuizzes = [
      {
        id: 1,
        name: "General Knowledge Quiz",
        questions: [
          {
            name: "Capital of France",
            question: "What is the capital of France?",
            answers: ["Paris", "London", "Berlin", "Madrid"],
            correctAnswer: "Paris",
          },
          {
            name: "Simple Math",
            question: "What is 2 + 2?",
            answers: ["3", "4", "5", "6"],
            correctAnswer: "4",
          },
        ],
      },
      {
        id: 2,
        name: "Math Quiz",
        questions: [
          {
            name: "Multiplication",
            question: "What is 3 * 3?",
            answers: ["6", "7", "8", "9"],
            correctAnswer: "9",
          },
          {
            name: "Division",
            question: "What is 12 / 4?",
            answers: ["2", "3", "4", "5"],
            correctAnswer: "3",
          },
        ],
      },
    ];

    setQuizzes(mockQuizzes);
  }, []);

  const filteredQuizzes = quizzes.filter((quiz) =>
    quiz.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleSearchChange = (event) => {
    setSearchQuery(event.target.value);
  };

  const handleViewQuestions = (quizId) => {
    const quiz = quizzes.find((q) => q.id === quizId);
    setSelectedQuiz(quiz); // Set the selected quiz for viewing questions
  };

  const handleGoBack = () => {
    setSelectedQuiz(null); // Reset to quiz list view
  };

  const handleGoHome = () => {
    navigate("/home"); // Navigate to the home page (adjust the path as necessary)
  };

  return (
    <div className="quiz-container">
      {selectedQuiz ? (
        // Display the selected quiz's details
        <div className="quiz-card">
          <h2>{selectedQuiz.name}</h2>
          <div className="questions">
            {selectedQuiz.questions.map((question, index) => (
              <div key={index} className="question-block">
                <div className="question-title">
                  <h3>Question {index + 1}: {question.question}</h3>
                </div>
                <ul className="answer-list">
                  {question.answers.map((answer, i) => (
                    <li key={i} className="answer-item">{answer}</li>
                  ))}
                </ul>
                <p><strong>Correct Answer:</strong> {question.correctAnswer}</p>
              </div>
            ))}
          </div>

          {/* Go Back Button */}
          <button onClick={handleGoBack} className="go-back-btn">
            ⬅ Go Back
          </button>
        </div>
      ) : (
        // Display the quiz list
        <div className="quiz-card">
          <h2>Browse Quizzes</h2>

          {/* Search Bar */}
          <input
            type="text"
            placeholder="Search quizzes by name..."
            value={searchQuery}
            onChange={handleSearchChange}
            className="quiz-input"
          />

          <div className="quiz-list">
            {filteredQuizzes.length === 0 ? (
              <p>No quizzes found</p>
            ) : (
              filteredQuizzes.map((quiz) => (
                <div className="quiz-item" key={quiz.id}>
                  <span className="quiz-name">{quiz.name}</span>
                  <div className="quiz-actions">
                    <button
                      className="view-questions-btn"
                      onClick={() => handleViewQuestions(quiz.id)}
                    >
                      View Questions
                    </button>
                    <button
                      className="start-quiz-btn"
                      onClick={() => console.log(`Starting quiz: ${quiz.name}`)}
                    >
                      Start Quiz
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Home Button */}
      <div className="home-btn-container">
        <button onClick={handleGoHome} className="go-home-btn">
          🏠 Go Home
        </button>
      </div>
    </div>
  );
};

export default BrowseQuizzes;
