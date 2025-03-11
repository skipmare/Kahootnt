import { useState } from "react";
import { useNavigate } from "react-router-dom"; // Import navigate hook
import "./CreateQuiz.css"; // Import CSS styles

export default function CreateQuiz() {
  const navigate = useNavigate(); // For navigating back
  const [showForm, setShowForm] = useState(false);
  const [quizName, setQuizName] = useState("");
  const [questions, setQuestions] = useState([]);
  const [submittedQuiz, setSubmittedQuiz] = useState(null);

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

  const handleSubmit = () => {
    if (!quizName.trim()) {
      alert("Quiz name cannot be empty.");
      return;
    }

    const quizData = { quizName, questions };
    console.log("Quiz Data Submitted:", quizData);

    setSubmittedQuiz(quizName);
    setQuizName("");
    setQuestions([]);
    setShowForm(false);
  };

  return (
      <div className="quiz-container">
          {/* Go Back Button */}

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

                      <button onClick={addQuestion} className="add-question-btn">
                          + Add Question
                      </button>

                      {questions.map((q, qIndex) => (
                          <QuestionInput
                              key={qIndex}
                              qIndex={qIndex}
                              question={q}
                              updateQuestion={updateQuestion}
                              updateOption={updateOption}
                              setCorrectAnswer={setCorrectAnswer}
                          />
                      ))}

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
        name={`correct-${qIndex}`}
        checked={selectedAnswer === option}
        onChange={() => setCorrectAnswer(qIndex, option)}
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
