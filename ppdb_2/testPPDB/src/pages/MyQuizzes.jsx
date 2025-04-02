import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import "./MyQuizzes.css";
import Header from "./Header.jsx";
import random from "random";

export default function MyQuizzes() {
  const navigate = useNavigate();
  const [quizzes, setQuizzes] = useState([]);
  const [editingQuizId, setEditingQuizId] = useState(null);
  const [editingQuizData, setEditingQuizData] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");

  // Function to get session_id from cookies
  const getCookieValue = (cookieName) => {
    return document.cookie.split("; ")
      .find(row => row.startsWith(`${cookieName}=`))
      ?.split('=')[1];
  };

  // Fetch quizzes from backend
  useEffect(() => {
  const fetchQuizzes = async () => {
    const session_id = getCookieValue("session_id"); // Get session_id from cookies

    if (!session_id) {
      alert("You must be logged in to view your quizzes.");
      return;
    }

    try {
      const response = await axios.get(`/api/get_my_quizzes?session_id=${session_id}`);
      const formattedQuizzes = response.data.map((quiz, idx) => ({
        id: quiz.quiz_id || idx, // Update to match backend field names
        name: quiz.quiz_name,
        isPublic: quiz.isPublic || false,
        questions: quiz.questions.map((q) => ({
          question: q.question_text, // Update to match backend field names
          options: q.answers.map((a) => a.answer_text), // Answer options
          answer: q.correctAnswer, // Correct answer
        })),
      }));
      setQuizzes(formattedQuizzes);
    } catch (error) {
      console.error("Error fetching quizzes:", error);
    }
  };

  fetchQuizzes();
}, []);


  const handleEdit = (quizId) => {
    const quizToEdit = quizzes.find((q) => q.id === quizId);
    setEditingQuizId(quizId);
    setEditingQuizData({
      ...quizToEdit,
      isPublic: quizToEdit.isPublic || false // Ensure isPublic is set
    });
  };

  const handleDelete = async (quizId) => {
    const isConfirmed = window.confirm("Are you sure you want to delete this quiz?");
    if (!isConfirmed) return;

    const session_id = getCookieValue("session_id");

    if (!session_id) {
        alert("You must be logged in to delete a quiz.");
        return;
    }

    try {
        await axios.delete(`/api/delete_quiz/${quizId}`, {
            headers: {
                "Authorization": `Bearer ${session_id}`,
            },
        });
        setQuizzes((prev) => prev.filter((q) => q.id !== quizId));
    } catch (error) {
        console.error("Failed to delete quiz:", error);
        alert("There was an error deleting the quiz.");
    }
};


  const handleSave = async () => {
  // Step 1: Validate the quiz data
  if (!editingQuizData.name.trim()) {
    alert("Quiz name cannot be empty.");
    return;
  }

  for (let i = 0; i < editingQuizData.questions.length; i++) {
    const q = editingQuizData.questions[i];

    if (!q.question.trim()) {
      alert(`Question ${i + 1} cannot be empty.`);
      return;
    }

    for (let j = 0; j < q.options.length; j++) {
      if (!q.options[j].trim()) {
        alert(`All options for Question ${i + 1} must be filled.`);
        return;
      }
    }

    // Step 2: Check for duplicate options
    const optionCounts = q.options.reduce((acc, option) => {
      acc[option] = (acc[option] || 0) + 1;
      return acc;
    }, {});

    const duplicates = Object.keys(optionCounts).filter((option) => optionCounts[option] > 1);

    if (duplicates.length > 0) {
      alert(`Question ${i + 1} has duplicate options: ${duplicates.join(", ")}`);
      return;
    }

    // Step 3: Ensure there is a valid answer and it exists in the options
    if (!q.answer.trim()) {
      alert(`Please select a correct answer for Question ${i + 1}.`);
      return;
    }

    if (!q.options.includes(q.answer)) {
      alert(`The selected correct answer for Question ${i + 1} is invalid.`);
      return;
    }
  }

  // Step 4: Get the session ID to confirm the user is logged in
  const session_id = getCookieValue("session_id");

  if (!session_id) {
    alert("You must be logged in to save a quiz.");
    return;
  }

  // Step 5: Prepare the quiz data for submission
  const quizData = {
    quizName: editingQuizData.name,
    questions: editingQuizData.questions.map((q) => ({
      question: q.question,
      options: q.options,
      answer: q.answer,
    })),
    isPublic: editingQuizData.isPublic,
    session_id, // Include session_id
  };

  // Step 6: Make API request to save the quiz
  try {
    const createResponse = await axios.post("/api/create_quiz", quizData, {
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (createResponse.status === 200) {
      // Step 7: If the quiz is created successfully, delete the old quiz and refresh the page
      await axios.delete(`/api/delete_quiz/${editingQuizData.id}`, {
        headers: {
          "Authorization": `Bearer ${session_id}`,
        },
      });

      setTimeout(() => {
        window.location.reload();
      }, 100);

      alert("Quiz updated successfully.");
    }
  } catch (error) {
    console.error("Failed to update quiz:", error);
    alert("There was an error updating your quiz.");
  }
};



  const handleChangeQuestion = (index, value) => {
    const updatedQuestions = [...editingQuizData.questions];
    updatedQuestions[index].question = value;
    setEditingQuizData({ ...editingQuizData, questions: updatedQuestions });
  };

  const handleChangeOption = (qIndex, oIndex, value) => {
    const updatedQuestions = [...editingQuizData.questions];
    updatedQuestions[qIndex].options[oIndex] = value;
    setEditingQuizData({ ...editingQuizData, questions: updatedQuestions });
  };

  const handleSetCorrectAnswer = (qIndex, value) => {
    const updatedQuestions = [...editingQuizData.questions];
    updatedQuestions[qIndex].answer = value;
    setEditingQuizData({ ...editingQuizData, questions: updatedQuestions });
  };

  const handleAddQuestion = () => {
    const newQuestion = {
      question: "",
      options: ["", "", "", ""],
      answer: "",
    };
    setEditingQuizData({
      ...editingQuizData,
      questions: [...editingQuizData.questions, newQuestion],
    });
  };

  const handleQuizNameChange = (value) => {
    setEditingQuizData({ ...editingQuizData, name: value });
  };

  const filteredQuizzes = quizzes.filter((quiz) =>
    quiz.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleStartQuiz = (code) => {
    navigate(`/host/${code}`); // Navigate to the start quiz page with the selected quiz ID
  };

  return (
    <div className="quiz-container">
      <Header />
      <div className="quiz-card">
        <h2>My Quizzes</h2>

        {editingQuizId === null ? (
          <>
            <input
              type="text"
              placeholder="Search quizzes by name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="quiz-input"
            />

            <div className="quiz-list">
              {filteredQuizzes.length > 0 ? (
                filteredQuizzes.map((quiz) => (
                    <div className="quiz-item" key={quiz.id}>
                      <div className="quiz-info">
                        <span className="quiz-name">{quiz.name}</span>
                        <span
                            className="quiz-visibility-badge"
                            style={{
                              color: quiz.isPublic ? "#646cff" : "#ff4747",
                              background: quiz.isPublic ? "rgba(100, 108, 255, 0.1)" : "rgba(255, 71, 71, 0.1)"
                            }}
                        >
                          {quiz.isPublic ? "Public" : "Private"}
                        </span>
                      </div>
                      <div className="quiz-actions">
                        <button className="start-btn" onClick={() => handleStartQuiz(random.int(10000000, 99999999))}>
                          🚀 Start
                        </button>
                        <button className="edit-btn" onClick={() => handleEdit(quiz.id)}>
                          ✏️ Edit
                        </button>
                        <button className="delete-btn" onClick={() => handleDelete(quiz.id)}>
                          🗑️ Delete
                        </button>
                      </div>
                    </div>
                ))
              ) : (
                  <p>No quizzes found.</p>
              )}
            </div>
          </>
        ) : (
            <>
              <input
                  type="text"
                  value={editingQuizData.name}
                  onChange={(e) => handleQuizNameChange(e.target.value)}
                  className="quiz-input"
                  placeholder="Quiz name"
              />

              {/* Add Privacy Toggle */}
              <div className="privacy-toggle">
                <span style={{color: editingQuizData.isPublic ? "rgba(255, 255, 255, 0.5)" : "#ff4747"}}>
                  Private
                </span>
                <label className="switch">
                  <input
                    type="checkbox"
                    checked={editingQuizData.isPublic}
                    onChange={() => setEditingQuizData({
                      ...editingQuizData,
                      isPublic: !editingQuizData.isPublic
                    })}
                  />
                  <span className="slider"></span>
                </label>
                <span style={{color: editingQuizData.isPublic ? "#646cff" : "rgba(255, 255, 255, 0.5)"}}>
                  Public
                </span>
              </div>

              {editingQuizData.questions.map((q, qIndex) => (
                <div key={qIndex} className="question-block">
                  <textarea
                    placeholder={`Question ${qIndex + 1}`}
                    value={q.question}
                    onChange={(e) => handleChangeQuestion(qIndex, e.target.value)}
                    className="question-input"
                  />

                  {q.options.map((option, optIndex) => (
                    <div key={optIndex} className="option-row">
                      <input
                        type="radio"
                        name={`correct-${qIndex}`}
                        checked={q.answer === option}
                        onChange={() => handleSetCorrectAnswer(qIndex, option)}
                        className="option-radio"
                      />
                      <input
                        type="text"
                        placeholder={`Option ${optIndex + 1}`}
                        value={option}
                        onChange={(e) => handleChangeOption(qIndex, optIndex, e.target.value)}
                        className="option-input"
                      />
                    </div>
                  ))}
                </div>
              ))}

              <button onClick={handleAddQuestion} className="add-question-btn">
                + Add Question
              </button>

              <button onClick={handleSave} className="submit-btn">
                Save Quiz
              </button>
            </>
        )}
      </div>

      <button
        onClick={() => {
          if (editingQuizId !== null) {
            setEditingQuizId(null);
            setEditingQuizData(null);
          } else {
            navigate("/manager");
          }
        }}
        className="go-back-btn"
      >
        ⬅ Go Back
      </button>
    </div>
  );
}
