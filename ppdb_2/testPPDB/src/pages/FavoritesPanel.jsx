import React, {useState, useEffect, useRef} from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import random from "random";
import "./FavoritesPanel.css";

const FavoritesPanel = () => {
    const navigate = useNavigate();
    const [allQuizzes, setAllQuizzes] = useState([]); // Keep all initial quizzes
    const [favoritedQuizzes, setFavoritedQuizzes] = useState([]); // Track currently favorited quiz IDs
    const [selectedQuiz, setSelectedQuiz] = useState(null); // Track the selected quiz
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
                setAllQuizzes(response.data); // Store all initial quizzes

                // Initially, all fetched quizzes are favorited
                const favoritedIds = response.data.map(quiz => quiz.id);
                setFavoritedQuizzes(favoritedIds);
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

    const scrollContainerRef = useRef(null);

    useEffect(() => {
        if (scrollContainerRef.current) {
            scrollContainerRef.current.scrollTop = 0;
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
                navigate(`/host/${code}`);
            }
        } catch (error){
            console.error("Error creating instance:", error);
        }
    };

    const handleToggleFavorite = async(quiz_id) => {
        const session_id = getCookieValue("session_id");
        const qz_id = quiz_id;
        const data = {
            session_id,
            qz_id
        }

        const isCurrentlyFavorited = favoritedQuizzes.includes(quiz_id);

        if (isCurrentlyFavorited) {
            // Remove from favorites
            setFavoritedQuizzes(prev => {
                const newFavorites = prev.filter(id => id !== quiz_id);
                return newFavorites;
            });
        } else {
            // Add to favorites
            setFavoritedQuizzes(prev => {
                const newFavorites = [...prev, quiz_id];
                return newFavorites;
            });
        }

        try {
            // Call API to add favorite (the API handles both adding and removing)
            const response = await axios.post("/api/add_favorite", data, {
                headers: {
                    "Content-Type": "application/json",
                },
            });

            if (response.status === 200) {
                console.log("Successfully updated favorite status");
            }
        } catch (error) {

            // Check if this is actually a successful removal (400 with success: true)
            if (error.response?.status === 400) {
                if (error.response?.data?.success === true) {
                    console.log("Successfully removed from favorites (400 with success: true)");
                    return;
                } else {
                    console.error(error.response.data.message);
                    alert(error.response.data.message);

                    if (isCurrentlyFavorited) {
                        // Add it back to favorites
                        setFavoritedQuizzes(prev => [...prev, quiz_id]);
                    } else {
                        // Remove it from favorites
                        setFavoritedQuizzes(prev => prev.filter(id => id !== quiz_id));
                    }
                    return;
                }
            }

            if (isCurrentlyFavorited) {
                // Add it back to favorites
                setFavoritedQuizzes(prev => [...prev, quiz_id]);
            } else {
                // Remove it from favorites
                setFavoritedQuizzes(prev => prev.filter(id => id !== quiz_id));
            }

            if (error.response && error.response.data && error.response.data.message) {
                console.error("API Error:", error.response.data.message);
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
                        <button type="button" onClick={() => setSelectedQuiz(null)}>Back to favorites</button>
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
                            {allQuizzes.length === 0 ? (
                                <p>No quizzes found</p>
                            ) : (
                                allQuizzes.map((quiz) => (
                                    <div className="quiz-item" key={quiz.id}>
                                        <div className="quiz-content">
                                            <button
                                                type="button"
                                                className="quiz-name"
                                                onClick={() => setSelectedQuiz(quiz)}
                                            >
                                                {quiz.name}
                                            </button>
                                            <div className="quiz-buttons">
                                                <button
                                                    className={`favorite-btn ${favoritedQuizzes.includes(quiz.id) ? 'favorited' : ''}`}
                                                    onClick={() => handleToggleFavorite(quiz.id)}
                                                    aria-label={favoritedQuizzes.includes(quiz.id) ? "Remove from favorites" : "Add to favorites"}
                                                >
                                                    {favoritedQuizzes.includes(quiz.id) ? '★' : '☆'}
                                                </button>
                                                <button
                                                    className="start-btn"
                                                    onClick={() => handleStartQuiz(random.int(10000000, 99999999), quiz.id)}
                                                >
                                                    🚀 Start
                                                </button>
                                            </div>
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
