import React, { useState } from "react";
import { useNavigate } from "react-router-dom"; // Import navigate hook
import "./CreateQuiz.css"; // Import CSS styles
import axios from "axios";
import Header from "./Header.jsx";  // Import axios

export default function CreateQuiz() {
  const navigate = useNavigate(); // For navigating back
  const [showForm, setShowForm] = useState(false);
  const [quizName, setQuizName] = useState("");
  const [questions, setQuestions] = useState([]);
  const [submittedQuiz, setSubmittedQuiz] = useState(null);
  const [isPublic, setIsPublic] = useState(true); // Default to Public

  const createNewQuiz = () => {
    setQuizName("");
    setQuestions([]);
    setShowForm(true);
  };

  const addQuestion = () => {
    setQuestions((prevQuestions) => [
      ...prevQuestions,
      { question: "", options: ["", "", "", ""], answer: "" },
    ]);
  };

  const updateQuestion = (index, value) => {
    setQuestions((prevQuestions) =>
      prevQuestions.map((q, i) =>
        i === index ? { ...q, question: value } : q
      )
    );
  };

  const updateOption = (qIndex, optIndex, value) => {
    setQuestions((prevQuestions) =>
      prevQuestions.map((q, i) =>
        i === qIndex
          ? {
              ...q,
              options: q.options.map((opt, j) =>
                j === optIndex ? value : opt
              ),
            }
          : q
      )
    );
  };

  const setCorrectAnswer = (qIndex, value) => {
    setQuestions((prevQuestions) =>
      prevQuestions.map((q, i) =>
        i === qIndex ? { ...q, answer: value } : q
      )
    );
  };

  // Function to remove a question
  const removeQuestion = (qIndex) => {
    setQuestions((prevQuestions) =>
      prevQuestions.filter((_, index) => index !== qIndex)
    );
  };

  const getCookieValue = (cookieName) => {
    return document.cookie.split('; ')
      .find(row => row.startsWith(`${cookieName}=`))
      ?.split('=')[1];
  };

  const handleSubmit = async () => {
    if (!quizName.trim()) {
      alert("Quiz name cannot be empty.");
      return;
    }

    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];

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

      // Identify duplicate options
      const optionCounts = q.options.reduce((acc, option) => {
        acc[option] = (acc[option] || 0) + 1;
        return acc;
      }, {});

      const duplicates = Object.keys(optionCounts).filter((option) => optionCounts[option] > 1);

      if (duplicates.length > 0) {
        alert(`Question ${i + 1} has duplicate options: ${duplicates.join(", ")}`);
        return;
      }

      if (!q.answer.trim()) {
        alert(`Please select a correct answer for Question ${i + 1}.`);
        return;
      }

      if (!q.options.includes(q.answer)) {
        alert(`The selected correct answer for Question ${i + 1} is invalid.`);
        return;
      }
    }

    const session_id = getCookieValue("session_id");

    if (!session_id) {
      alert("You must be logged in to create a quiz.");
      return;
    }

    const quizData = { quizName, questions, isPublic, session_id };

    try {
      const response = await axios.post("/api/create_quiz", quizData, {
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (response.status === 200) {
        console.log(response.data.message);
        setSubmittedQuiz(quizName);
        setQuizName("");
        setQuestions([]);
        setShowForm(false);
      } else {
        console.error(response.data.message);
      }
    } catch (error) {
      console.error("Error submitting quiz:", error);
    }
  };

  return (
    <div className="quiz-container">
      <div className="headwrapper">
        <Header />
      </div>
      <div className="quiz-card">
        {!showForm && (
          <button onClick={createNewQuiz} className="create-quiz-btn">
            Create New Quiz
          </button>
        )}

        {showForm && (
          <>
            <h2 className="quiz-title">Create a Quiz</h2>
            <input
              type="text"
              placeholder="Enter Quiz Name"
              value={quizName}
              onChange={(e) => setQuizName(e.target.value)}
              className="quiz-input"
            />

            <div className="privacy-toggle">
              <span style={{ color: isPublic ? "rgba(255, 255, 255, 0.5)" : "#ff4747" }}>
                Private
              </span>
              <label className="switch">
                <input
                  type="checkbox"
                  checked={isPublic}
                  onChange={() => setIsPublic(!isPublic)}
                />
                <span className="slider"></span>
              </label>
              <span style={{ color: isPublic ? "#646cff" : "rgba(255, 255, 255, 0.5)" }}>
                Public
              </span>
            </div>

            {questions.map((q, qIndex) => (
              <QuestionInput
                key={qIndex}
                qIndex={qIndex}
                question={q}
                updateQuestion={updateQuestion}
                updateOption={updateOption}
                setCorrectAnswer={setCorrectAnswer}
                removeQuestion={removeQuestion} // Pass the remove function
              />
            ))}
            <button onClick={addQuestion} className="add-question-btn">
              + Add Question
            </button>
            {questions.length > 0 && (
              <button onClick={handleSubmit} className="submit-btn">
                Submit Quiz
              </button>
            )}
          </>
        )}
      </div>
      <button onClick={() => navigate("/manager")} className="go-back-btn">
        ⬅ Go Back
      </button>

      {submittedQuiz && (
        <div className="popup">
          <p>Quiz "{submittedQuiz}" submitted successfully!</p>
          <button onClick={() => setSubmittedQuiz(null)}>Close</button>
        </div>
      )}
    </div>
  );
}

// QuestionInput component
function QuestionInput({
  qIndex,
  question,
  updateQuestion,
  updateOption,
  setCorrectAnswer,
  removeQuestion, // Accept removeQuestion as a prop
}) {
  return (
    <div className="question-block">
      <textarea
        placeholder={`Question ${qIndex + 1}`}
        value={question.question}
        onChange={(e) => updateQuestion(qIndex, e.target.value)}
        className="question-input"
      />
      {question.options.map((option, optIndex) => (
        <OptionInput
          key={optIndex}
          qIndex={qIndex}
          optIndex={optIndex}
          option={option}
          selectedAnswer={question.answer}
          updateOption={updateOption}
          setCorrectAnswer={setCorrectAnswer}
        />
      ))}
      <button
        onClick={() => removeQuestion(qIndex)} // Add the remove button functionality
        className="remove-question-btn"
      >
        Remove
      </button>
    </div>
  );
}

// OptionInput component
function OptionInput({
  qIndex,
  optIndex,
  option,
  selectedAnswer,
  updateOption,
  setCorrectAnswer,
}) {
  return (
    <div className="option-row">
      <input
        type="radio"
        name={`correct-${qIndex}`} // Ensure each question has a unique name
        checked={selectedAnswer === option}
        onChange={() => setCorrectAnswer(qIndex, option)} // Update the answer when selected
        className="option-radio"
      />
      <input
        type="text"
        placeholder={`Option ${optIndex + 1}`}
        value={option}
        onChange={(e) => updateOption(qIndex, optIndex, e.target.value)}
        className="option-input"
      />
    </div>
  );
}
