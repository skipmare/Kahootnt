import { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./MyQuizzes.css";

export default function MyQuizzes() {
  const navigate = useNavigate();

  const [quizzes, setQuizzes] = useState([
    {
      id: 1,
      name: "JavaScript Basics",
      questions: [
        {
          question: "What is a closure?",
          options: ["Function inside function", "Loop", "Variable", "None"],
          answer: "Function inside function",
        },
      ],
    },
    {
      id: 2,
      name: "React Intermediate",
      questions: [],
    },
  ]);

  const [editingQuizId, setEditingQuizId] = useState(null);
  const [editingQuizData, setEditingQuizData] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");

  const handleEdit = (quizId) => {
    const quizToEdit = quizzes.find((q) => q.id === quizId);
    setEditingQuizId(quizId);
    setEditingQuizData({ ...quizToEdit }); // clone quiz for editing
  };

  const handleDelete = (quizId) => {
    setQuizzes((prev) => prev.filter((q) => q.id !== quizId));
  };

  const handleSave = () => {
    setQuizzes((prev) =>
      prev.map((quiz) =>
        quiz.id === editingQuizId ? editingQuizData : quiz
      )
    );
    setEditingQuizId(null);
    setEditingQuizData(null);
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

  return (
    <div className="quiz-container">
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
                    <span className="quiz-name">{quiz.name}</span>
                    <div className="quiz-actions">
                      <button
                        className="edit-btn"
                        onClick={() => handleEdit(quiz.id)}
                      >
                        ✏️ Edit
                      </button>
                      <button
                        className="delete-btn"
                        onClick={() => handleDelete(quiz.id)}
                      >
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

            {editingQuizData.questions.map((q, qIndex) => (
              <div key={qIndex} className="question-block">
                <textarea
                  placeholder={`Question ${qIndex + 1}`}
                  value={q.question}
                  onChange={(e) =>
                    handleChangeQuestion(qIndex, e.target.value)
                  }
                  className="question-input"
                />

                {q.options.map((option, optIndex) => (
                  <div key={optIndex} className="option-row">
                    <input
                      type="radio"
                      name={`correct-${qIndex}`}
                      checked={q.answer === option}
                      onChange={() =>
                        handleSetCorrectAnswer(qIndex, option)
                      }
                      className="option-radio"
                    />
                    <input
                      type="text"
                      placeholder={`Option ${optIndex + 1}`}
                      value={option}
                      onChange={(e) =>
                        handleChangeOption(qIndex, optIndex, e.target.value)
                      }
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
