import React, { useState, useEffect } from "react";
import {Link, useNavigate} from "react-router-dom"; // Import navigate hook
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
  const [collaborators, setCollaborators] = useState([]);
  const [collaboratorQuery, setCollaboratorQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);

useEffect(() => {
  const fetchUsers = async () => {
    if (!collaboratorQuery.trim()) return setSearchResults([]);

    try {
      const session_id = getCookieValue("session_id");
      const excludeIds = collaborators.map(c => c.user_id).join(","); // assuming collaborators is available

      const res = await axios.get(`/api/search_users`, {
        params: {
          query: collaboratorQuery,
          session_id,
          exclude_ids: excludeIds
        }
      });

      setSearchResults(res.data || []);
    } catch (err) {
      console.error("User search failed", err);
    }
  };

  fetchUsers();
}, [collaboratorQuery, collaborators]);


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

const getCounterClass = (current, max) =>
    current > max ? "char-counter exceeded" : "char-counter";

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

  const collaboratorsPayload = collaborators.map(u => ({
    user_id: u.user_id,
    role: u.role
  }));

  const quizData = {
    quizName,
    questions,
    isPublic,
    collaborators: collaboratorsPayload,
    session_id,
  };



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
        setCollaborators([]);
      } else {
        console.error(response.data.message);
      }
    } catch (error) {
      console.error("Error submitting quiz:", error);
    }
  };

  return (
    <div className="create-quiz-container">
      <div className="headwrapper">
        <Header />
      </div>
      <div className="create-quiz-card">
        {showForm && (
          <button onClick={createNewQuiz} className="create-quiz-btn">
            Create New Quiz
          </button>
        )}

        {!showForm && (

              <div className="quiz-form-animate">
              <h2 className="quiz-title">Create a Quiz</h2>
              <div style={{marginBottom: "1rem"}}>
                <div className="input-wrapper" style={{marginBottom: "1rem"}}>
                  <input
                      type="text"
                      maxLength={25}
                      placeholder="Enter Quiz Name"
                      value={quizName}
                      onChange={(e) => setQuizName(e.target.value)}
                      className="quiz-input"
                  />
                  <span className={getCounterClass(quizName.length, 25)}>
    {quizName.length}/25
  </span>
                </div>
              </div>


              <div className="privacy-toggle">
              <span style={{color: isPublic ? "rgba(255, 255, 255, 0.5)" : "#ff4747"}}>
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
                <span style={{color: isPublic ? "#646cff" : "rgba(255, 255, 255, 0.5)"}}>
                Public
              </span>
              </div>
<div className="create-question-scroll-container">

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
                </div>
              <button onClick={addQuestion} className="add-question-btn">
                + Add Question
              </button>
              <div className="collaborator-panel" style={{marginTop: "0.5rem"}}>
                <h4>Add Collaborators</h4>
                <input
                    type="text"
                    value={collaboratorQuery}
                    onChange={(e) => setCollaboratorQuery(e.target.value)}
                    placeholder="Search by username..."
                    className="collaborator-input"
                />
                {searchResults.length > 0 && (
                    <ul className="collab-results">
                      {searchResults.map((user) => (
                          <li
                              key={user.user_id}
                              onClick={() => {
                                if (!collaborators.find((c) => c.user_id === user.user_id)) {
                                  setCollaborators((prev) => [
                                    ...prev,
                                    { ...user, role: "viewer" } // 👈 Default role
                                  ]);
                                }
                                setCollaboratorQuery("");
                                setSearchResults([]);
                              }}

                          >
                            {user.username}
                          </li>
                      ))}
                    </ul>
                )}
                {collaborators.length > 0 && (
                    <div className="collab-added">
                      <ul>
                        {collaborators.map((user) => (
                            <li key={user.user_id} className="collab-user-row">
                              <Link
                                to="#"
                                onClick={(e) => {
                                  e.preventDefault();
                                  window.open(`/profile/${user.username}`, '_blank');
                                }}
                                style={{ color: 'inherit', textDecoration: 'none' }}
                              >
                                {user.username}
                              </Link>
                              <select
                                  value={user.role}
                                  onChange={(e) =>
                                      setCollaborators((prev) =>
                                          prev.map((u) =>
                                              u.user_id === user.user_id
                                                  ? {...u, role: e.target.value}
                                                  : u
                                          )
                                      )
                                  }
                                  className="role-select"
                              >
                                <option value="editor">Editor</option>
                                <option value="viewer">Viewer</option>
                              </select>
                              <button
                                  onClick={() =>
                                      setCollaborators((prev) =>
                                          prev.filter((c) => c.user_id !== user.user_id)
                                      )
                                  }
                              >
                                ✕
                              </button>
                            </li>
                        ))}
                      </ul>

                    </div>
                )}
              </div>

                {questions.length > 0 && (
                    <button onClick={handleSubmit} className="submit-btn">
                      Submit Quiz
                    </button>
                )}
              </div>
        )}
      </div>
      <button onClick={() => navigate("/my-quizzes")} className="go-back-btn">
        ⬅ Go Back
      </button>

      {submittedQuiz && (
          <div className="popup">
            <p>Quiz "{submittedQuiz}" submitted successfully!</p>
            <button onClick={() => {navigate("/my-quizzes")}}>Close</button>
          </div>
      )}
    </div>
  );
}

function QuestionInput({
                         qIndex,
                         question,
                         updateQuestion,
                         updateOption,
                         setCorrectAnswer,
                         removeQuestion,
                       }) {
  const getCounterClass = (current, max) =>
      current > max ? "char-counter exceeded" : "char-counter";

  return (
      <div className="question-block">
        <div className="input-wrapper" style={{marginBottom: "1rem"}}>
        <textarea
            maxLength={60}
            placeholder={`Question ${qIndex + 1}`}
            value={question.question}
            onChange={(e) => updateQuestion(qIndex, e.target.value)}
            className="question-input"
        />
          <span className={getCounterClass(question.question.length, 60)}>
          {question.question.length}/60
        </span>
        </div>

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
        onClick={() => removeQuestion(qIndex)}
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
  const getCounterClass = (current, max) =>
    current > max ? "char-counter exceeded" : "char-counter";

  return (
    <div className="option-wrapper" style={{ marginBottom: "0.75rem", position: "relative" }}>
      <div className="option-row">
        <input
          type="radio"
          name={`correct-${qIndex}`}
          checked={selectedAnswer === option}
          onChange={() => setCorrectAnswer(qIndex, option)}
          className="option-radio"
          style={{ marginRight: "8px", marginTop: "4px" }}
        />
        <div className="input-wrapper">
          <input
            type="text"
            maxLength={25}
            placeholder={`Option ${optIndex + 1}`}
            value={option}
            onChange={(e) => updateOption(qIndex, optIndex, e.target.value)}
            className="option-input"
          />
          <span className={getCounterClass(option.length, 25)}>
            {option.length}/25
          </span>
        </div>
      </div>
    </div>
  );
}


