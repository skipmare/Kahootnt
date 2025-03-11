import { useState, useEffect } from 'react'
import reactLogo from './assets/react.svg'
import viteLogo from './assets/react.svg'
import kalogo from './assets/favicon.ico'
import './App.css'
import { BrowserRouter as Router, Routes, Route, Link, useNavigate } from 'react-router-dom';
import Home from './home.jsx';
import Links from './links.jsx'
import Header from './Header.jsx'
import Manager from './manager.jsx'
import CreateQuiz from './createquiz.jsx'
import MyQuizzes from "./MyQuizzes.jsx";
import BrowseQuizzes  from "./BrowseQuizzes.jsx";


function RedirectPage() {
  const navigate = useNavigate();

  useEffect(() => {
    // Redirect to "/home" after 2 seconds
    setTimeout(() => {
      navigate('/links');
    }, 2000);
  }, [navigate]);

  return (
    <div>
      <h2>Redirecting to links for this demo</h2>
    </div>
  );
}
export function Start() {
  return (
    <div>
    <div>
      <Header />
    </div>
      <h1>Welcome to the empty Home Page!</h1>
      {/* <p>Go to <Link to="/home">the real home page</Link></p> */}
      <RedirectPage />
    </div>
  );
}

function Empty() {
  return (
    <div>
      <div>
      <Header />
    </div>
      <h1>check back soon!</h1>
      <p>Go back to <Link to="/links">links</Link></p>
    </div>
  );
}

function Button() {
  const [buttonText, setButtonText] = useState("LOG IN!");
  const changeText = (text) => setButtonText(text);
  return (
    <button onClick={() => { changeText("You are logged in!")}}>
      {buttonText}
    </button>
  );
}

function LinkButton({buttonText},link) {
  let navigate = useNavigate();
  const changeText = (text) => setButtonText(text);
  return (
    <button onClick={() => { navigate(link)}}>
      {buttonText}
    </button>
  );
}
function TextBox({query}) {
  const [text, setText] = useState('');
  const handleChange = (event) => {
    setText(event.target.value);  // Update state with the new input value
  };

  return (
    <div>
      <label htmlFor="textbox">{query}:</label>
      <input 
        type="text" 
        id="textbox" 
        value={text} 
        onChange={handleChange} 
      />
      <p> </p>
      {/*<p>Your {query}: {text}</p>*/}  {/* Display the current input value */}
    </div>
  );
}
export function Login() {
  return (
  <div>
    <div>
      <Header />
    </div>
    <section>
      <h1>Log in!</h1>
      <TextBox query="username"/>
      <TextBox query="password"/>
      <button>Log in!</button>
      <p>Don't have an account? <Link to="/signup"><button>Sign up here!</button></Link></p>
    </section>
    </div>
  );
}
export function Signup() {
  return (
  <div>
    <div>
      <Header />
    </div>
    <section>
      <h1>Sign up!</h1>
      <TextBox query="username"/>
      <TextBox query="password"/>
      <button>Sign up!</button>
      <p>Already have an account? <Link to="/login"><button>Log in here!</button></Link></p>
    </section>
    </div>
  );
}
function App() {
  return (
    <Router>
      <Routes>
        <Route path="/home" element={<Home />} />
        <Route path="/" element={<Start />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/host" element={<Empty />} />
        <Route path="/profile" element={<Empty />} />
        <Route path="/join" element={<Empty />} />
        <Route path="/manager" element={<Manager />} />
        <Route path="/browse" element={<Empty />} />
        <Route path="/links" element={<Links />} />
        <Route path="/create-quiz" element={<CreateQuiz />} />
        <Route path="/my-quizzes" element={<MyQuizzes />} />
        <Route path={"/Browse-Quiz"} element={<BrowseQuizzes />} />
      </Routes>
    </Router>
  );
}

export default App
