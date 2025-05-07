import React, { useEffect } from 'react'
import './App.css'
import { BrowserRouter as Router, Routes, Route, Link, useNavigate } from 'react-router-dom';
import Home from './pages/home.jsx';
import Links from './pages/links.jsx'
import Header from './pages/Header.jsx'
import Host from './pages/host.jsx'
import { Login, Signup, Confirm } from './pages/lognup.jsx'
import Manager from './pages/manager.jsx'
import CreateQuiz from './pages/CreateQuiz.jsx'
import MyQuizzes from "./pages/MyQuizzes.jsx";
import BrowseQuizzes  from "./pages/BrowseQuizzes.jsx";
import Join from "./pages/join.jsx";
import Profile from "./pages/Profile.jsx";
import Leaderboard from "./pages/leaderboard.jsx";
import Endboard from "./pages/endboard.jsx";

function Redir({thelink}) {

const navigate = useNavigate();
const linkie=`${thelink}`
  useEffect(() => {
 const timer = setTimeout(() => {
      navigate(linkie);
    }, 0);

    return () => clearTimeout(timer);
  }, [navigate, thelink]);

  return (
    <div>
      <h2>Redirecting</h2>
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

function NotFound(){
    return(
        <div>
            <Header />
            <h1>this is not the page you're looking for</h1>
            <p>Go back to <Link to="/home"><button>the home page</button></Link></p>
        </div>
    );
}

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/home" element={<Home />} />
        <Route path="/" element={<Redir thelink="home" />} />
        <Route path="/login/*" element={<Login />} />
        <Route path="/signup/*" element={<Signup />} />
        <Route path="/host" element={<Empty />} />
        <Route path="/host/:code" element={<Host />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/profile/:username" element={<Profile />} />
        <Route path="/join/:code" element={<Join />} />
        <Route path="/confirm/:code" element={<Confirm />} />
        <Route path="/manager" element={<Manager />} />
        <Route path="/browse" element={<BrowseQuizzes />} />
        <Route path="/links" element={<Links />} />
        <Route path="*" element={<NotFound />} />
        <Route path="/create-quiz" element={<CreateQuiz />} />
        <Route path="/my-quizzes" element={<MyQuizzes />} />
        <Route path="/leaderboard" element={<Leaderboard />} />
        <Route path="/endboard" element={<Endboard />} />

      </Routes>
    </Router>
  );
}

export default App
