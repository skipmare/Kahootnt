import React, { useState, useEffect, useRef } from "react";
import {useNavigate, useParams} from "react-router-dom";
import axios from "axios";  // Import axios
import random from "random";  // Import random
import "./BrowseQuizzes.css";
import Header from "./Header.jsx";

const BrowseQuizzes = () => {
  const navigate = useNavigate();
  const [quizzes, setQuizzes] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedQuiz, setSelectedQuiz] = useState(null); // Track the selected quiz
  const [favorites, setFavorites] = useState({}); // Track favorited quizzes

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

    axios
        .get(`/api/get_favorites?session_id=${session_id}`, {
        })
        .then((response) => {
            const favoritesMap = {};
            if (response.data && Array.isArray(response.data)) {
                response.data.forEach(favorite => {
                    // Map the quiz ID from the response
                    favoritesMap[favorite.quiz.id] = true;
                });
            }
            setFavorites(favoritesMap);
        })
        .catch((error) => {
            console.error("Error fetching favorites:", error);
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

  const scrollContainerRef = useRef(null);

useEffect(() => {
  if (scrollContainerRef.current) {
    scrollContainerRef.current.scrollTop = 0; // Reset scroll to top
  }
}, [selectedQuiz]);

  const handleGoBack = () => {
    setSelectedQuiz(null); // Reset to quiz list view
  };

  const handleGoHome = () => {
    navigate("/home"); // Navigate to the home page (adjust the path as necessary)
  };

  const handleStartQuiz = async(code,quiz_id) => {
      const max_players=30
      const question_time=20
      const session_id = getCookieValue("session_id");
      const pre_question_time=3
      const quizData={
          session_id,
          quiz_id,
          code,
          max_players,
          question_time,
          pre_question_time
          }
      try {
            const response = await axios.post("/api/create_instance", quizData, {
                headers: {
                    "Content-Type": "application/json",
                },
            });
            if (response.status === 200) {
                navigate(`/host/${code}`); // Navigate to the start quiz page with the selected quiz ID
            }
      } catch (error){
          console.error("Error creating instance:", error);
      }
  };

  return (
    <div className="quiz-container">
      <Header />
      {selectedQuiz ? (
        // Display the selected quiz's details
        <div className="quiz-card">
          <h2>{selectedQuiz.name}</h2>
          <p className="quiz-creator">Created by {selectedQuiz.creator || "idk"}</p>
            <div className="question-scroll-container" ref={scrollContainerRef}>

          <div className="questions">
            {selectedQuiz.questions.map((question, index) => (
                <div className="question-block" key={index}>
                    <div className="question-title">
                        <h3>Question {index + 1}: {question.text}</h3>
                    </div>
                    <ul className="answer-list">
                        {question.answers.map((answer, i) => (
  <li key={i} className="answer-item">{answer.answer_text}</li>
))}

                    </ul>
                    <p className="correct-answer">Correct Answer: {question.correctAnswer}</p>
                </div>

            ))}
          </div>
            </div>
  const handleToggleFavorite = async(quiz_id) => {
      const session_id = getCookieValue("session_id");
      const data = {
          session_id,
          quiz_id
      }

      // Optimistically update the UI
      setFavorites(prevFavorites => {
          const newFavorites = { ...prevFavorites };
          newFavorites[quiz_id] = !newFavorites[quiz_id];
          return newFavorites;
      });

      try {
          // Call API to add favorite (the API handles both adding and removing)
          const response = await axios.post("/api/add_favorite", data, {
              headers: {
                  "Content-Type": "application/json",
              },
          });

          if (response.status === 200) {
              console.log("Successfully updated favorite status");
          } else if (response.status === 400) {
              if (response.data.success === true) {
                  // This means it was successfully removed (based on your API implementation)
                  console.log("Successfully removed from favorites");
              } else {
                  // This is for the case where there are already 5 favorites
                  console.error(response.data.message);
                  // Show a notification to the user about the 5 favorites limit
                  alert(response.data.message);

                  // Revert the optimistic update
                  setFavorites(prevFavorites => {
                      const newFavorites = { ...prevFavorites };
                      newFavorites[quiz_id] = !newFavorites[quiz_id];
                      return newFavorites;
                  });
              }
          }
      } catch (error) {
          console.error("Error updating favorite:", error);

          // If the request failed entirely, revert the optimistic update
          setFavorites(prevFavorites => {
              const newFavorites = { ...prevFavorites };
              newFavorites[quiz_id] = !newFavorites[quiz_id];
              return newFavorites;
          });

          // Check if it's the 5 favorites limit error
          if (error.response && error.response.data && error.response.data.message) {
              alert(error.response.data.message);
          }
      }
  };

    return (
        <div className="quiz-container">
            <Header />
            {selectedQuiz ? (
                // Display the selected quiz's details
                <div className="quiz-card">
                    <h2>{selectedQuiz.name}</h2>
                    <p className="quiz-creator">Created by {selectedQuiz.creator || "idk"}</p>
                    <div className="question-scroll-container" ref={scrollContainerRef}>
                        <div className="questions">
                            {selectedQuiz.questions.map((question, index) => (
                                <div className="question-block" key={index}>
                                    <div className="question-title">
                                        <h3>Question {index + 1}: {question.text}</h3>
                                    </div>
                                    <ul className="answer-list">
                                        {question.answers.map((answer, i) => (
                                            <li key={i} className="answer-item">{answer}</li>
                                        ))}
                                    </ul>
                                    <p className="correct-answer">Correct Answer: {question.correctAnswer}</p>
                                </div>
                            ))}
                        </div>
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
                    <p>No quizzes found.</p>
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
                                    onClick={() => handleStartQuiz(random.int(10000000, 99999999), quiz.id)}>
                              🚀 Start
                            </button>
                          </div>
                        </div>

                    ))
                )}
              </div>
            </div>
            </div>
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
                                            <button
                                                className={`favorite-btn ${favorites[quiz.id] ? 'favorited' : ''}`}
                                                onClick={() => handleToggleFavorite(quiz.id)}
                                                aria-label={favorites[quiz.id] ? "Remove from favorites" : "Add to favorites"}
                                            >
                                                ★
                                            </button>
                                            <button className="view-questions-btn" onClick={() => handleViewQuestions(quiz.id)}>
                                                View Questions
                                            </button>
                                            <button
                                                className="start-btn"
                                                onClick={() => handleStartQuiz(random.int(10000000, 99999999), quiz.id)}
                                            >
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
