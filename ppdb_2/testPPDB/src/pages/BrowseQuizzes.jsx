import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";  // Import axios
import random from "random";  // Import random
import "./BrowseQuizzes.css";
import Header from "./Header.jsx";

const BrowseQuizzes = () => {
  const navigate = useNavigate();
  const [quizzes, setQuizzes] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedQuiz, setSelectedQuiz] = useState(null); // Track the selected quiz

  useEffect(() => {
    // Get session_id from cookies
    const session_id = getCookieValue("session_id");

    if (!session_id) {
      console.error("Session ID is missing");
      return;
    }

    // Pass session_id as a query parameter
    axios
      .get(`/api/get_Browse_Quizzes?session_id=${session_id}`)
      .then((response) => {
        console.log("Fetched Quizzes:", response.data);
        setQuizzes(response.data);
      })
      .catch((error) => {
        console.error("Error fetching quizzes:", error);
      });
  }, []);

  const getCookieValue = (cookieName) => {
    return document.cookie.split('; ')
      .find(row => row.startsWith(`${cookieName}=`))
      ?.split('=')[1];
  };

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

  const handleStartQuiz = (code) => {
    navigate(`/host/${code}`); // Navigate to the start quiz page with the selected quiz ID
  };

  return (
    <div className="quiz-container">
      <Header />
      {selectedQuiz ? (
        // Display the selected quiz's details
        <div className="quiz-card">
          <h2>{selectedQuiz.name}</h2>
          <p className="quiz-creator">Created by {selectedQuiz.creator || "idk"}</p>
          <div className="questions">
            {selectedQuiz.questions.map((question, index) => (
                <div key={index} className="question-block">
                  <div className="question-title">
                    <h3>Question {index + 1}: {question.text}</h3>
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
            <div className="quiz-list-container">

              <div className="quiz-list">
                {filteredQuizzes.length === 0 ? (
                    <p>No quizzes found</p>
                ) : (
                    filteredQuizzes.map((quiz) => (
                        <div className="quiz-item" key={quiz.id}>
                          <div className="quiz-left">
                            <span className="quiz-name">{quiz.name}</span>
                            <p className="quiz-creator">Created by {quiz.creator || "idk"}</p>
                          </div>
                          <div className="quiz-right">
                            <button className="view-questions-btn" onClick={() => handleViewQuestions(quiz.id)}>
                              View Questions
                            </button>
                            <button className="start-btn"
                                    onClick={() => handleStartQuiz(random.int(10000000, 99999999))}>
                              🚀 Start
                            </button>
                          </div>
                        </div>

                    ))
                )}
              </div>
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
