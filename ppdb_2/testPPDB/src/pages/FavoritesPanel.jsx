import React, {useState, useEffect, useRef} from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import random from "random";
import "./FavoritesPanel.css";

// Props include sessionId for consistency with FriendSidebar

const FavoritesPanel = ({ sessionId }) => {
    const navigate = useNavigate();
    const [quizzes, setQuizzes] = useState([]);
    const [selectedQuiz, setSelectedQuiz] = useState(null); // Track the selected quiz
    const [favorites, setFavorites] = useState({}); // Track favorited quizzes
    const [isCollapsed, setIsCollapsed] = useState(false);

    useEffect(() => {
        // Get session_id from cookies
        const session_id = getCookieValue("session_id");

        if (!session_id) {
            console.error("Session ID is missing");
            return;
        }

        // Pass session_id as a query parameter
        axios
            .get(`/api/get_favorites?session_id=${session_id}`)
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
        <div className={`favorites-panel ${isCollapsed ? 'collapsed' : ''}`}>
            <div className="collapse-toggle" onClick={() => setIsCollapsed(!isCollapsed)}>
                {isCollapsed ? '→' : '←'}
            </div>
            <div className="favorites-card">
                <h2>My Favorites</h2>

                { selectedQuiz ? (
                    // View selected quiz details
                    <div className="quiz-details">
                        <h3>{selectedQuiz.name}</h3>
                        <p className="quiz-creator">Created by {selectedQuiz.creator || "Unknown"}</p>

                        <div className="questions-list">
                            {selectedQuiz.questions && selectedQuiz.questions.map((question, index) => (
                                <div className="question-item" key={index}>
                                    <p className="question-text">Q{index + 1}: {question.text}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                ) : (
                    // List of favorites
                    <div className="quiz-list-container">
                        <div className="quiz-list">
                            {quizzes.length === 0 ? (
                                <p>No quizzes found</p>
                            ) : (
                                quizzes.map((quiz) => (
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
                )}
            </div>
        </div>
    );
};

export default FavoritesPanel;