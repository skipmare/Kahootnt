import Header from './Header.jsx'
import { Link, useNavigate, useLocation } from 'react-router-dom';
import React, { useState } from "react";
import axios from "axios";  // Import axios


export function TextBox({query, text, setText, placeholder }) {
  const handleChange = (event) => {
    setText(event.target.value);
  };

  return (
    <div>
      <label htmlFor="textbox">{query}: </label>
      <input
        type="text"
        placeholder={placeholder}
        id="textbox"
        value={text}
        onChange={handleChange}
      />
      <p> </p>
    </div>
  );
}
function PasswordBox({text, setText }){
    const [type, setType] = useState('password');
    const [buttext, setButtext] = useState('show');
    const handleToggle = () => {
        if (type==='password'){
            setType('text')
            setButtext('hide')
        } else {
            setType('password')
            setButtext('show')
        }
    }
    const whitespace = "   ";
    return (
     <p>
         <label htmlFor="textbox">Password: </label>
         <input
              type={type}
              placeholder="Password"
              value={text}
              onChange={(e) => setText(e.target.value)}
              autoComplete="current-password"
         />
         {whitespace}
         <button onClick={handleToggle} id="tiny">{buttext}</button>
     </p>
    );
}
async function makeSession({identifier, password}){
    console.log(identifier)
	let session_id = `${identifier}_${new Date().toLocaleString()}`;
	console.log(session_id);
	session_id=session_id.replace(/\//g,'');
	session_id=session_id.replace(/\ /g,'');
	session_id=session_id.replace(/,/g,'');
	session_id=session_id.replace(/:/g,'');
	console.log(session_id);

	const userData = { identifier, password, session_id }
    try {
    const response = await axios.post("http://localhost:5000/api/log_in", userData, {
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (response.status === 200) {
      console.log(response.data.message);
    } else {
      console.log(response.data.message);
      return response.data.message
    }
  } catch (error) {
    console.error("Error logging in:", error);
    return response.data.message
  }
    document.cookie = `session_id=${encodeURIComponent(session_id)}; expires=Thu, 23 Mar 2035 12:00:00 UTC; path=/`;
	return "success";
}
function getLink() {
    const location = useLocation();
    const currentPath = location.pathname;
    const thing = currentPath.slice(currentPath.search("/")+1)
    let thelink ='home';
    if(thing.length > 0){
        thelink=thing
    }
    if(thelink.search("/") > -1){
        thelink = thelink.slice(thelink.search("/")+1)
    }
    return thelink
}
export function Login() {
    const navigate=useNavigate();

  const thelink = getLink();
  const [nameormail, setNameormail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState("");

  const getCookieValue = (cookieName) => {
    return document.cookie.split('; ').find(row => row.startsWith(`${cookieName}=`))?.split('=')[1];
  };

  const url = `/${thelink}`;
  console.log(url)

 const handleLogin = async () => {
   let y = await makeSession({ identifier: nameormail, password: password });
   console.log(y)
   if(y === "success"){
       console.log(document.cookie);
       navigate(url)
   }else {
       setError(y);
   }
   let x = getCookieValue("session_id");
 }
  const sigurl=`/signup${url}`;
  return (
  <div>
    <div>
      <Header />
    </div>
    <section>
      <h1>Log in!</h1>
      <TextBox query="username or email" text={nameormail} setText={setNameormail} placeholder="Ka Hootn't" />
      <PasswordBox text={password} setText={setPassword} />
      <button onClick={handleLogin}>Log in!</button>
      <p>Don't have an account? <Link to={sigurl}><button>Sign up here!</button></Link></p>
    </section>
    </div>
  );
}
export function Signup() {
    const navigate=useNavigate();
      const thelink = getLink();

    const url = `/${thelink}`;
    console.log(url)
const [name, setName] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [error, setError] = React.useState("");
  const handleSignup = async ()=>{

      if (name.length < 4) {
          setError("Username must be at least 4 characters long!")
          return;
      }
      else if (name.length > 15) {
          setError("Username must be less than 15 characters long!")
          return;
      }
      else if (!email.includes("@")||!email.includes(".")){
          setError("Email must contain \"@\" and \".\"")
          return;
      }
      else if (password.length < 8) {
          setError("Password must be at least 8 characters long!")
          return;
      }
      else if (password.length > 20) {
          setError("Password must be less than 20 characters long!")
          return;
      }
      else if (!(password.includes("0")||password.includes("1")
      ||password.includes("2")||password.includes("3")
      ||password.includes("4")||password.includes("5")
      ||password.includes("6")||password.includes("7")
      ||password.includes("8")||password.includes("9"))) {
          setError("Password must contain a number!")
          return;
      }
      else if (password.includes(" ")) {
          setError("Password must not contain spaces!")
          return;
      }
      else if (password.includes(" ")) {
          setError("Password must not contain spaces!")
          return;
      }
      else if (!(password.includes("&")||password.includes("-")
      ||password.includes("!")||password.includes("{")
      ||password.includes("}")||password.includes("@")
      ||password.includes("/")||password.includes("\\")
      ||password.includes("(")||password.includes(")")
      ||password.includes("$")||password.includes("%")
      ||password.includes(".")||password.includes("\'"))) {
          setError("Password must one of the special characters: !, {, }, (, ), -, @, /, \\, ., &, $, %")
          return;
      }
    console.log(url)
    //backend linking, also log in
    const userData = { name, password, email }
    try {
    const response = await axios.post("http://localhost:5000/api/create_user", userData, {
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (response.status === 200) {
      console.log(response.data.message);
      let y = await makeSession({ identifier: name, password: password });
      if(y === "success"){
          console.log(document.cookie);
          navigate(url)
      }else {
          setError(y);
      }
    } else {
      console.error(response.data.message);
    }
  } catch (error) {
    if (error.response) {
        // The request was made and the server responded with a status code
        setError(error.response.data.message || error.response.statusText);
    } else if (error.request) {
        // The request was made but no response was received
        setError('No response received from server');
    } else {
        // Something happened in setting up the request
        setError(error.message);
    }
  }
  console.log(url)
  }
  const logurl=`/login${url}`;

  return (
  <div>
    <div>
      <Header />
    </div>
    <section>
      <h1>Sign up!</h1>
      <TextBox query="username" text={name} setText={setName} placeholder="Ka Hootn't" />
      <TextBox query="email" text={email} setText={setEmail} placeholder="kahoot@nt.com" />
      <PasswordBox text={password} setText={setPassword} />
      <button onClick={handleSignup}>Sign up!</button>
      <p>{error}</p>
      <p>Already have an account? <Link to={logurl}><button>Log in here!</button></Link></p>
    </section>
    </div>
  );
}
