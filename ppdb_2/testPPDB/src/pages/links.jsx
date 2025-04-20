import React from 'react';
import Header from './Header.jsx'
import { Link } from 'react-router-dom';
function Links() {
  return (
    <div>
    <div>
      <Header />
    </div>
      <h1>Welcome to the link page!</h1>
      <p>Go to <Link to="/">page redirects to home</Link></p>
      <p>Go to <Link to="/home">the real home page</Link></p>
      <p>Go to <Link to="/login/links">the login page</Link></p>
      <p>Go to <Link to="/signup/links">the signup page</Link></p>
      <p>Go to <Link to="/host">unused host page</Link></p>
      <p>Go to <Link to="/host/testppdb">example of a host page</Link></p>
      <p>Go to <Link to="/profile">the profile page</Link></p>
      <p>Go to <Link to="/join">the join page</Link></p>
      <p>Go to <Link to="/join/example">example joined page</Link></p>
      <p>Go to <Link to="/manager">the manage quizzes page</Link></p>
      <p>Go to <Link to="/browse">the browse quizzes page</Link></p>
      <p>Go to <Link to="/links">this page</Link></p>
      <p>Go to <Link to="/leaderboard">leaderboard</Link></p>
        <p>Go to <Link to="/endboard">endboard</Link></p>
    </div>
  );
}

export default Links;
