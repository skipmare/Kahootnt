import Header from './Header.jsx'
import React from 'react';
import { Link } from 'react-router-dom';

function Home() {
  return (
    <div>
      <Header />
      <h1>Welcome to Kahootn't!</h1>
      <p>
      <Link to="/manager"><button>manage your quizzes</button></Link>   <Link to="/join"><button>join a quiz</button></Link>   <Link to="/browse"><button>browse quizzes</button></Link>
      </p>
      <p>Go to <Link to="/links">the links page</Link></p>
    </div>
  );
}

export default Home;
