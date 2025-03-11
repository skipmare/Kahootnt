import Header from './Header.jsx'
import { Link, useParams } from 'react-router-dom';
import { useState } from 'react'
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
  const { thelink } = useParams();
  const url = `/${thelink}`;
  return (
  <div>
    <div>
      <Header />
    </div>
    <section>
      <h1>Log in!</h1>
      <TextBox query="username"/>
      <TextBox query="password"/>
      <Link to={url}><button>Log in!</button></Link>
      <p>Don't have an account? <Link to="/signup"><button>Sign up here!</button></Link></p>
    </section>
    </div>
  );
}
export function Signup() {
  const { thelink } = useParams();
  const url = `/${thelink}`;
  return (
  <div>
    <div>
      <Header />
    </div>
    <section>
      <h1>Sign up!</h1>
      <TextBox query="username"/>
      <TextBox query="password"/>
      <Link to={url}><button>Sign up!</button></Link>
      <p>Already have an account? <Link to="/login"><button>Log in here!</button></Link></p>
    </section>
    </div>
  );
}
