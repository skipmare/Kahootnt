import Header from './Header.jsx'
import { Link, useParams } from 'react-router-dom';
import { useState } from 'react';

// TextBox Component
function TextBox({query}) {
  const [text, setText] = useState('');
  const handleChange = (event) => {
    setText(event.target.value);  // Update state with the new input value
  };

  return (
    <div className="input-container">
      <label htmlFor="textbox" className="input-label">{query}:</label>
      <input
        type="text"
        id="textbox"
        value={text}
        onChange={handleChange}
        className="quiz-input"
      />
    </div>
  );
}

// Login Component
export function Login() {
  const { thelink } = useParams();
  const url = `/${thelink}`;
  return (
    <div className="auth-container">
      <Header />
      <section className="auth-section">
        <h1 className="auth-title">Log in!</h1>
        <TextBox query="username"/>
        <TextBox query="password"/>
        <Link to={url}><button className="submit-btn">Log in!</button></Link>
        <p>Don't have an account? <Link to="/signup"><button className="submit-btn">Sign up here!</button></Link></p>
      </section>
    </div>
  );
}

// Signup Component
export function Signup() {
  const { thelink } = useParams();
  const url = `/${thelink}`;
  return (
    <div className="auth-container">
      <Header />
      <section className="auth-section">
        <h1 className="auth-title">Sign up!</h1>
        <TextBox query="username"/>
        <TextBox query="password"/>
        <Link to={url}><button className="submit-btn">Sign up!</button></Link>
        <p>Already have an account? <Link to="/login"><button className="submit-btn">Log in here!</button></Link></p>
      </section>
    </div>
  );
}
