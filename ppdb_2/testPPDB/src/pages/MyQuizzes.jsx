import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import "./MyQuizzes.css";
import Header from "./Header.jsx";
import random from "random";

export default function MyQuizzes() {
  const navigate = useNavigate();
  const [quizzes, setQuizzes] = useState([]);
  const [invites, setInvites] = useState([]);
  const [editingQuizId, setEditingQuizId] = useState(null);
  const [editingQuizData, setEditingQuizData] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [deletedQuestionIds, setDeletedQuestionIds] = useState([]);
  const [collaborators, setCollaborators] = useState([]);
  const [collaboratorQuery, setCollaboratorQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [collaboratingQuizzes] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [currentQuizId, setCurrrentQuizId] = useState(0);
  const [showInvites, setShowInvites] = useState(false);

useEffect(() => {
  const fetchCurrentUser = async () => {
    const session_id = getCookieValue("session_id");
    if (!session_id) return;

    try {
      const res = await axios.get(`/api/get_user?session_id=${session_id}`);
      setCurrentUser(res.data);
    } catch (err) {
      console.error("Failed to fetch current user:", err);
    }
  };

  fetchCurrentUser();
}, []);
const collabInvites=async()=>{
    const session_id = getCookieValue('session_id');
    if (!session_id) return false;
    try {
      const res = await axios.get(`/api/get_invites?session_id=${session_id}`);
      setInvites(res.data.invites);
      console.log(res.data.invites)
      setShowInvites(true)
    } catch (err) {
      console.error("Failed to fetch invites:", err);
    }
}

const accept=async(code)=>{
    try {
          const session_id = getCookieValue("session_id");
          if (!session_id) return;
          const quizData={session_id,code}
          const response = await axios.post("/api/do_verification", quizData, {
              headers: {
                  "Content-Type": "application/json",
              },
          });
          if (response.status === 200) {
              location.reload();
          }
      } catch (error){
          console.error("Error accepting collab:", error);
      }
}

const reject=async(code)=>{
    const session_id = getCookieValue('session_id');
    if (!session_id) return false;
    try {
          const response = await axios.delete(`/api/reject_invite?session_id=${session_id}&code=${code}`);
          collabInvites()
      } catch (error){
          console.error("Error rejecting instance:", error);
      }
}

useEffect(() => {
  if (editingQuizId === null || !currentUser) return;

  const interval = setInterval(async () => {
    try {
      const session_id = getCookieValue("session_id");
      const res = await axios.get("/api/check_collab_permissions", {
        params: {
          session_id,
          quiz_id: editingQuizId,
        },
      });

      const data = res.data;
      /*console.log("[check_collab_permissions] Frontend received:", data);*/

      if (!data.has_access) {
        setEditingQuizId(null);
        setEditingQuizData(null);
        window.location.reload();
        return;
      }

      if (data.role !== editingQuizData.role) {
        setEditingQuizData(prev => ({
          ...prev,
          isReadOnly: data.role === "viewer",
          role: data.role
        }));

        setCollaborators(prev =>
          prev.map(collab =>
            collab.user_id === currentUser.user_id
              ? { ...collab, role: data.role }
              : collab
          )
        );
      }
    } catch (err) {
      console.error("Failed to check permissions", err);
    }
    try {
    const response = await axios.get(`/api/get_collaborators?quiz_id=${currentQuizId}`);
    setCollaborators(response.data || []);
  } catch (err) {
    console.error("Failed to fetch collaborators:", err);
    setCollaborators([]);
  }
  }, 1000);

  return () => clearInterval(interval);
}, [editingQuizId, editingQuizData, currentUser]); // ⬅️ include currentUser!


const getCounterClass = (current, max) =>
  current > max ? "char-counter exceeded" : "char-counter";

  // Function to get session_id from cookies
  const getCookieValue = (cookieName) => {
    return document.cookie.split("; ")
        .find(row => row.startsWith(`${cookieName}=`))
        ?.split('=')[1];
  };

  useEffect(() => {
  const fetchAllQuizzes = async () => {
    const session_id = getCookieValue("session_id");
    if (!session_id) return;

    try {
      const [ownedRes, collabRes] = await Promise.all([
        axios.get(`/api/get_my_quizzes?session_id=${session_id}`),
        axios.get(`/api/get_collaborating_quizzes?session_id=${session_id}`)
      ]);

      const formatQuiz = (quiz, isCollaborator = false) => ({
  id: quiz.quiz_id,
  name: quiz.quiz_name,
  isPublic: quiz.isPublic || false,
  isCollaborator,
  role: quiz.role || null, // <-- ADD THIS LINE
  questions: quiz.questions.map((q) => {
    const options = q.answers.map((a) => ({
      id: a.answer_id,
      text: a.answer_text,
    }));

    const correctAnswerId = options.find(opt => opt.text === q.correctAnswer)?.id;

    return {
      id: q.question_id,
      question: q.question_text,
      options,
      answerId: correctAnswerId,
    };
  }),
});


      const allQuizzes = [
        ...ownedRes.data.map((q) => formatQuiz(q, false)),
        ...collabRes.data.map((q) => formatQuiz(q, true)),
      ];

      setQuizzes(allQuizzes);
    } catch (err) {
      console.error("Error fetching quizzes:", err);
    }
  };

  fetchAllQuizzes();
}, []);


  useEffect(() => {
  const fetchUsers = async () => {
    if (!collaboratorQuery.trim()) return setSearchResults([]);

    try {
      const session_id = getCookieValue("session_id");

      const res = await axios.get(
        `/api/search_users?query=${encodeURIComponent(collaboratorQuery)}&session_id=${encodeURIComponent(session_id)}&quiz_id=${editingQuizId}`
      );

      setSearchResults(res.data || []);
    } catch (err) {
      console.error("User search failed", err);
    }
  };

  const timeout = setTimeout(fetchUsers, 300); // debounce
  return () => clearTimeout(timeout);
}, [collaboratorQuery, editingQuizId]); // 👈 Added editingQuizId to dependencies


const handleEdit = async (quizId) => {
  window.scrollTo({ top: 0, behavior: "instant" });
  const quizToEdit = quizzes.find((q) => q.id === quizId);
  if (!quizToEdit) return;

  const isReadOnly = quizToEdit.role === "viewer"; // 👈 Add this

  setEditingQuizId(quizId);
  setDeletedQuestionIds([]);
  setEditingQuizData({
    ...quizToEdit,
    isPublic: quizToEdit.isPublic || false,
    isReadOnly,
    role: quizToEdit.role || null,
  });
  setCurrrentQuizId(quizId)

  try {
    const response = await axios.get(`/api/get_collaborators?quiz_id=${quizId}`);
    setCollaborators(response.data || []);
  } catch (err) {
    console.error("Failed to fetch collaborators:", err);
    setCollaborators([]);
  }
};

const isDisabled = editingQuizData?.isReadOnly;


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
    setEditingQuizData({...editingQuizData, questions: updatedQuestions});
  };

  const handleChangeOption = (qIndex, oIndex, value) => {
    const updatedQuestions = [...editingQuizData.questions];
    updatedQuestions[qIndex].options[oIndex].text = value;
    setEditingQuizData({...editingQuizData, questions: updatedQuestions});
  };

  const handleSetCorrectAnswer = (qIndex, answerId) => {
    const updatedQuestions = [...editingQuizData.questions];
    updatedQuestions[qIndex].answerId = answerId;
    setEditingQuizData({...editingQuizData, questions: updatedQuestions});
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

    setEditingQuizData({...editingQuizData, questions: updatedQuestions});
  };

  const handleAddQuestion = () => {
    const newQuestionId = Date.now(); // Temp unique question ID
    const baseAnswerId = newQuestionId + 1;

    const newQuestion = {
      id: null, // Important: Let backend know it's a new question
      question: "",
      options: [
        {id: baseAnswerId + 0, text: ""},
        {id: baseAnswerId + 1, text: ""},
        {id: baseAnswerId + 2, text: ""},
        {id: baseAnswerId + 3, text: ""},
      ],
      answerId: null,
    };

    setEditingQuizData((prevData) => ({
      ...prevData,
      questions: [...prevData.questions, newQuestion],
    }));
  };

  const handleQuizNameChange = (value) => {
    setEditingQuizData({...editingQuizData, name: value});
  };

  const filteredQuizzes = quizzes.filter((quiz) =>
      quiz.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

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
if (collaborators?.length && currentUser) {
  collaborators.forEach((user) => {
    console.log(`[Remove Button] user_id=${user.user_id} | currentUser=${currentUser.user_id}`);
  });
}

  return (
      <div className="quiz-container">
        <Header/>

        {editingQuizId === null ? (
            <>
              {/* Your Own Quizzes */}
              <div className="quiz-card">
                <div style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center", /* better than flex-start */
                  paddingRight: "10px",
                  marginBottom: "1rem",
                  position: "relative"
                }}>
                  <h2 style={{margin: 0}}>My Quizzes</h2>

                  {/* Tooltip container */}
                  <div className="tooltip-container">
                    <button
                        onClick={collabInvites}
                        className="create-quiz-button"
                        style={{
                          marginTop: "2px", /* slight downward nudge for perfect centering */
                        }}
                    >
                      📧
                    </button>
                    <span className="tooltip-text">View Collab Invites</span>
                  </div>

                  {/* Tooltip container */}
                  <div className="tooltip-container">
                    <button
                        onClick={() => navigate("/create-quiz")}
                        className="create-quiz-button"
                        style={{
                          marginTop: "2px", /* slight downward nudge for perfect centering */
                        }}
                    >
                      +
                    </button>
                    <span className="tooltip-text">Create New Quiz</span>
                  </div>
                </div>


                <input
                    type="text"
                    placeholder="Search quizzes by name..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="quiz-input"
                />
                <div className="quiz-list-container">
                  <div className="quiz-list">
                    {filteredQuizzes.length > 0 ? (
                        filteredQuizzes.map((quiz) => (
                            <div className="quiz-item" key={quiz.id}>
                              <div className="quiz-info">
                                <span className="quiz-name">{quiz.name}</span>
                                <div className="quiz-badges">
                                  {quiz.isCollaborator && <span className="badge-collab">Collab</span>}
                                  <span
                                      className="quiz-visibility-badge"
                                      style={{
                                        color: quiz.isPublic ? "#646cff" : "#ff4747",
                                        background: quiz.isPublic
                                            ? "rgba(100, 108, 255, 0.1)"
                                            : "rgba(255, 71, 71, 0.1)",
                                      }}
                                  >
      {quiz.isPublic ? "Public" : "Private"}
    </span>
                                </div>
                              </div>


                              <div className="quiz-actions">
                                {!quiz.isCollaborator && (
                                    <button
                                        className="delete-btn"
                                        onClick={() => handleDelete(quiz.id)}
                                    >
                                      🗑️ Delete
                                    </button>
                                )}
                                <button
                                    className="edit-btn"
                                    onClick={() => handleEdit(quiz.id)}
                                >
                                  ✏️ Edit
                                </button>
                                <button
                                    className="start-btn"
                                    onClick={() =>
                                        handleStartQuiz(random.int(10000000, 99999999), quiz.id)
                                    }
                                >
                                  🚀 Start
                                </button>

                              </div>
                            </div>
                        ))
                    ) : (
                        <p>No quizzes found.</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Collaborator Quizzes (if any) */}
              {collaboratingQuizzes.length > 0 && (
                  <div className="quiz-card">
                    <h2>Collaborating On</h2>
                    <div className="quiz-list">
                      {collaboratingQuizzes.map((quiz) => (
                          <div className="quiz-item" key={quiz.id}>
                            <span className="quiz-name">
  {quiz.name}
                              {quiz.isCollaborator && (
                                  <span className="badge-collab" title="You're a collaborator">
      Collab
    </span>
                              )}
</span>

                              <div className="quiz-actions">
                                <button
                                    className="edit-btn"
                                    onClick={() => handleEdit(quiz.id)}
                                >
                                  ✏️ Edit
                                </button>
                                <button
                                    className="start-btn"
                                    onClick={() =>
                                        handleStartQuiz(random.int(10000000, 99999999))
                                    }
                                >
                                  🚀 Start
                                </button>
                                {/* No delete for collaborators */}
                              </div>
                            </div>
                        ))}
                      </div>
                    </div>
                )}
              </>
              ) : (
              <div className="edit-section-wrapper">
              {/* LEFT: quiz-card as quiz editor */}
              <div className="quiz-card quiz-edit-panel">
                <h2>Edit Quiz</h2>
                <div className="input-wrapper" style={{marginBottom: "1rem"}}>
                  <input
                      disabled={isDisabled}

                      type="text"
                      maxLength={25}
                      value={editingQuizData.name}
                      onChange={(e) => handleQuizNameChange(e.target.value)}
                      className="quiz-input"
                      placeholder="Quiz name"
                  />
                  <span className={getCounterClass(editingQuizData.name.length, 25)}>
    {editingQuizData.name.length}/25
  </span>
                </div>


                <div className="privacy-toggle">
            <span
                style={{
                  color: editingQuizData.isPublic
                      ? "rgba(255, 255, 255, 0.5)"
                      : "#ff4747",
                }}
            >
              Private
            </span>
                  <label className="switch">
                    <input
                        disabled={isDisabled}
                        type="checkbox"
                        checked={editingQuizData.isPublic}
                        onChange={() =>
                            setEditingQuizData((prev) => ({
                              ...prev,
                              isPublic: !prev.isPublic,
                            }))
                        }
                    />
                    <span className="slider"></span>
                  </label>
                  <span
                      style={{
                        color: editingQuizData.isPublic
                            ? "#646cff"
                            : "rgba(255, 255, 255, 0.5)",
                      }}
                  >
              Public
            </span>
                </div>
                <div className="question-scroller">
                {editingQuizData.questions.map((q, qIndex) => (

                    <div key={qIndex} className="question-block">
                      <div className="input-wrapper" style={{marginBottom: "1rem"}}>
  <textarea
        disabled={isDisabled}
      maxLength={60}
      placeholder={`Question ${qIndex + 1}`}
      value={q.question}
      onChange={(e) => handleChangeQuestion(qIndex, e.target.value)}
      className="question-input"
  />
                        <span className={getCounterClass(q.question.length, 60)}>
    {q.question.length}/60
  </span>
                      </div>


                      {q.options.map((option, optIndex) => (
                          <div key={optIndex} className="option-row">
                            <input
                                disabled={isDisabled}
                                type="radio"
                                name={`correct-${qIndex}`}
                                checked={q.answerId === option.id}
                                onChange={() => handleSetCorrectAnswer(qIndex, option.id)}
                                className="option-radio"
                            />
                            <div className="input-wrapper">
                              <input
                                    disabled={isDisabled}
                                  type="text"
                                  maxLength={25}
                                  placeholder={`Option ${optIndex + 1}`}
                                  value={option.text}
                                  onChange={(e) =>
                                      handleChangeOption(qIndex, optIndex, e.target.value)
                                  }
                                  className="option-input"
                              />
                              <span className={getCounterClass(option.text.length, 25)}>
    {option.text.length}/25
  </span>
                            </div>

                          </div>
                      ))}

                      <button
                            disabled={isDisabled}
                          onClick={() => handleRemoveQuestion(qIndex)}
                          className="remove-question-btn"
                      >
                        Remove
                      </button>
                    </div>

                ))}
                </div>
                <button onClick={handleAddQuestion} className="add-question-btn" disabled={isDisabled}>
                  + Add Question
                </button>

                <button onClick={handleSave} className="submit-btn" disabled={isDisabled}>
                  Save Quiz
                </button>
              </div>

              {/* RIGHT: floating beside quiz-card */}

              <div className="collaborator-panel ">
                <h4>Collaborators</h4>
                <input
                    disabled={isDisabled}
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
                              onClick={async () => {
                                const session_id = getCookieValue("session_id");

                                try {
                                  await axios.post("/api/add_collaborators", {
                                    quiz_id: editingQuizId,
                                    user_ids: [user.user_id],
                                    session_id,
                                  });

                                  setCollaboratorQuery("");
                                  setSearchResults([]);

                                  setTimeout(() => {
                                    const lastChip = document.querySelector(".collab-added ul li:last-child");
                                    if (lastChip) {
                                      lastChip.scrollIntoView({behavior: "smooth", block: "nearest"});
                                    }
                                  }, 100);
                                } catch (error) {
                                  console.error("Failed to add collaborator:", error);
                                  alert("Could not add collaborator. Please try again.");
                                }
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
                            console.log(user),
                            <li key={user.user_id} id={`collab-${user.user_id}`} className="collab-user-row">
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
                              {user.role=="invited" && (
                                  <span style={{color: "grey"}}>invitation pending</span>
                              )}
                              {user.role!="invited" && (
                                  <div>
                                      <select
                                      disabled={isDisabled}
                                      value={user.role}
                                      onChange={async (e) => {
                                        const newRole = e.target.value;
                                        const session_id = getCookieValue("session_id");

                                        try {
                                          await axios.post("/api/update_collaborator_role", {
                                            quiz_id: editingQuizId,
                                            user_id: user.user_id,
                                            role: newRole,
                                            session_id,
                                          });

                                          setCollaborators((prev) =>
                                              prev.map((u) =>
                                                  u.user_id === user.user_id ? {...u, role: newRole} : u
                                              )
                                          );
                                        } catch (err) {
                                          console.error("Failed to update role:", err);
                                          alert("Could not update collaborator role. Please try again.");
                                        }
                                      }}
                                      className="role-select"
                                  >

                                    <option value="viewer">Viewer</option>
                                    <option value="editor">Editor</option>

                                  </select>


                                      <button


                                            disabled={isDisabled && !(currentUser?.user_id === user.user_id)}

                                          onClick={async () => {
                                            const session_id = getCookieValue("session_id");
                                            try {
                                              await axios.post("/api/remove_collaborator", {
                                                session_id,
                                                collaborator_id: user.user_id,
                                                quiz_id: editingQuizId,
                                              });

                                              if (currentUser && user.user_id === currentUser.user_id) {
                                                window.location.reload(); // you removed yourself
                                              } else {
                                                const liEl = document.getElementById(`collab-${user.user_id}`);
                                                if (liEl) {
                                                  liEl.classList.add("removing");
                                                  setTimeout(() => {
                                                    setCollaborators((prev) =>
                                                        prev.filter((c) => c.user_id !== user.user_id)
                                                    );
                                                  }, 250);
                                                } else {
                                                  setCollaborators((prev) =>
                                                      prev.filter((c) => c.user_id !== user.user_id)
                                                  );
                                                }
                                              }
                                            } catch (err) {
                                              console.error("Failed to remove collaborator:", err);
                                              alert("Could not remove collaborator. Try again.");
                                            }
                                          }}
                                          className="remove-collaborator-btn"
                                          title={
                                            currentUser?.user_id === user.user_id
                                                ? "Remove yourself"
                                                : "Remove collaborator"
                                          }
                                      >
                                        ✕
                                      </button>
                                  </div>
                              )}



                            </li>

                        ))}
                      </ul>
                    </div>
                )}
              </div>
              </div>

        )}

        <button
            onClick={() => {
              if (editingQuizId !== null) {
                setEditingQuizId(null);
                setEditingQuizData(null);

              } else {
                navigate("/home");
              }
            }}
            className="go-back-btn"
        >
          ⬅ Go Back
        </button>
        {showInvites && (
            <div className='popup'>
                <h1>invites<button onClick={()=>{setShowInvites(false)}}>close</button></h1>
                {invites.length > 0 ? (
                        invites.map((invite) => (
                            <div className="quiz-item" key={invite.code}>
                              <div className="quiz-info">
                                <span className="quiz-name">{invite.quiz_name}</span>
                                <span className="quiz-name">owner: {invite.quiz_owner}</span>
                                <span className="quiz-name">sender: {invite.sender}</span>
                                <span className="quiz-name">role: {invite.role}</span>
                              </div>


                              <div className="quiz-actions">
                                <button
                                    className="edit-btn"
                                    onClick={() => accept(invite.code)}
                                >
                                  ✅ accept
                                </button>
                                <button
                                    className="start-btn"
                                    onClick={() =>
                                        reject(invite.code)
                                    }
                                >
                                  ❌ reject
                                </button>

                              </div>
                            </div>
                        ))
                    ) : (
                        <p>No invites found.</p>
                    )}
            </div>
        )}
      </div>
  );

}