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
  const [deletedQuestionIds, setDeletedQuestionIds] = useState([]);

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
  id: quiz.quiz_id || idx,
  name: quiz.quiz_name,
  isPublic: quiz.isPublic || false,
  questions: quiz.questions.map((q) => {
    const options = q.answers.map((a) => ({
      id: a.answer_id,
      text: a.answer_text,
    }));

    // Find the ID of the correct answer by matching text
    const correctAnswerId = options.find(
      (opt) => opt.text === q.correctAnswer
    )?.id;

    return {
      id: q.question_id,
      question: q.question_text,
      options,
      answerId: correctAnswerId,
    };
  }),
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
  setDeletedQuestionIds([]); // ✅ Clear deleted IDs when starting new edit
  setEditingQuizData({
    ...quizToEdit,
    isPublic: quizToEdit.isPublic || false,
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
  if (!editingQuizData.name.trim()) {
    alert("Quiz name cannot be empty.");
    return;
  }

  if (editingQuizData.questions.length === 0) {
    alert("Quiz must contain at least one question.");
    return;
  }

  for (let i = 0; i < editingQuizData.questions.length; i++) {
    const q = editingQuizData.questions[i];

    if (!q.question.trim()) {
      alert(`Question ${i + 1} cannot be empty.`);
      return;
    }

    for (let j = 0; j < q.options.length; j++) {
      if (!q.options[j].text.trim()) {
        alert(`All options for Question ${i + 1} must be filled.`);
        return;
      }
    }

    const optionTexts = q.options.map((opt) => opt.text.trim());
    const duplicateOptions = optionTexts.filter(
      (text, idx) => optionTexts.indexOf(text) !== idx
    );

    if (duplicateOptions.length > 0) {
      alert(`Question ${i + 1} has duplicate options.`);
      return;
    }

    if (!q.answerId) {
      alert(`Please select a correct answer for Question ${i + 1}.`);
      return;
    }

    if (!q.options.some((opt) => opt.id === q.answerId)) {
      alert(`Correct answer for Question ${i + 1} is not among options.`);
      return;
    }
  }

  const session_id = getCookieValue("session_id");

  if (!session_id) {
    alert("You must be logged in to save a quiz.");
    return;
  }

  try {
    const payload = {
      session_id,
      quiz_id: editingQuizId,
      quiz_name: editingQuizData.name,
      is_public: editingQuizData.isPublic,
      questions: editingQuizData.questions.map((q) => ({
        question_id: q.id,
        question_text: q.question,
        correct_answer_id: q.answerId,
        answers: q.options.map((opt) => ({
          answer_id: opt.id,
          answer_text: opt.text,
        })),
      })),
    };

    console.log("Submitting quiz payload:", payload);

    await axios.put("/api/update_quiz", payload);

    for (const questionId of deletedQuestionIds) {
      await axios.delete(`/api/delete_question/${questionId}`, {
        headers: {
          "Authorization": `Bearer ${session_id}`,
        },
      });
    }

    setDeletedQuestionIds([]);

    alert("Quiz updated successfully!");
    setEditingQuizId(null);
    setEditingQuizData(null);

    window.location.reload();
  } catch (error) {
    console.error("Failed to update quiz:", error);
    alert("Error saving the quiz. Please try again.");
  }
};





  const handleChangeQuestion = (index, value) => {
  const updatedQuestions = [...editingQuizData.questions];
  updatedQuestions[index].question = value;
  setEditingQuizData({ ...editingQuizData, questions: updatedQuestions });
};

const handleChangeOption = (qIndex, oIndex, value) => {
  const updatedQuestions = [...editingQuizData.questions];
  updatedQuestions[qIndex].options[oIndex].text = value;
  setEditingQuizData({ ...editingQuizData, questions: updatedQuestions });
};

const handleSetCorrectAnswer = (qIndex, answerId) => {
  const updatedQuestions = [...editingQuizData.questions];
  updatedQuestions[qIndex].answerId = answerId;
  setEditingQuizData({ ...editingQuizData, questions: updatedQuestions });
};

const handleRemoveQuestion = (qIndex) => {
  const questionToRemove = editingQuizData.questions[qIndex];

  // Track the ID if it exists (i.e., it's from the database)
  if (questionToRemove.id) {
    setDeletedQuestionIds((prev) => [...prev, questionToRemove.id]);
  }

  // Remove from current editing state
  const updatedQuestions = [...editingQuizData.questions];
  updatedQuestions.splice(qIndex, 1);

  setEditingQuizData({ ...editingQuizData, questions: updatedQuestions });
};

 const handleAddQuestion = () => {
  const newQuestionId = Date.now(); // Temp unique question ID
  const baseAnswerId = newQuestionId + 1;

  const newQuestion = {
    id: null, // Important: Let backend know it's a new question
    question: "",
    options: [
      { id: baseAnswerId + 0, text: "" },
      { id: baseAnswerId + 1, text: "" },
      { id: baseAnswerId + 2, text: "" },
      { id: baseAnswerId + 3, text: "" },
    ],
    answerId: null,
  };

  setEditingQuizData((prevData) => ({
    ...prevData,
    questions: [...prevData.questions, newQuestion],
  }));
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
                              checked={q.answerId === option.id}
                              onChange={() => handleSetCorrectAnswer(qIndex, option.id)}
                              className="option-radio"
                          />
                          <input
                              type="text"
                              placeholder={`Option ${optIndex + 1}`}
                              value={option.text}
                              onChange={(e) => handleChangeOption(qIndex, optIndex, e.target.value)}
                              className="option-input"
                          />

                        </div>
                    ))}
                    <button
                        onClick={() => handleRemoveQuestion(qIndex)} // Add the remove button functionality
                        className="remove-question-btn"
                    >
                      Remove
                    </button>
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
