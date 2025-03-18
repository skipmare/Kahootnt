import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import "./MyQuizzes.css";

export default function MyQuizzes() {
  const navigate = useNavigate();

  const [quizzes, setQuizzes] = useState([]);
  const [editingQuizId, setEditingQuizId] = useState(null);
  const [editingQuizData, setEditingQuizData] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");

  // Fetch quizzes from backend
  useEffect(() => {
    const fetchQuizzes = async () => {
      try {
        const response = await axios.get("http://localhost:5000/api/get_my_quizzes");
        const formattedQuizzes = response.data.map((quiz, idx) => ({
          id: quiz.id || idx,
          name: quiz.name,
          questions: quiz.questions.map((q) => ({
            question: q.question,
            options: q.answers,
            answer: q.correctAnswer,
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
    setEditingQuizData({ ...quizToEdit });
  };

const handleDelete = async (quizId) => {
  try {
    await axios.delete(`http://localhost:5000/api/delete_quiz/${quizId}`);
    setQuizzes((prev) => prev.filter((q) => q.id !== quizId));
  } catch (error) {
    console.error("Failed to delete quiz:", error);
    alert("There was an error deleting the quiz.");
  }
};


const handleSave = async () => {
  try {
    // Step 1: Create a new quiz with the updated data
    const createResponse = await axios.post("http://localhost:5000/api/create_quiz", {
      quizName: editingQuizData.name,
      questions: editingQuizData.questions.map((q) => ({
        question: q.question,
        options: q.options,
        answer: q.answer,
      })),
    });

    // Step 2: If quiz creation was successful, delete the current quiz
    if (createResponse.status === 200) {
      // Step 3: Delete the old quiz
      await axios.delete(`http://localhost:5000/api/delete_quiz/${editingQuizData.id}`);

      // Step 4: After the old quiz is deleted, refresh the page after 100ms
      setTimeout(() => {
        // Refresh the page after the state update and deletion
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
