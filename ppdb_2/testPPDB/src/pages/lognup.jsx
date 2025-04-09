import Header from './Header.jsx'
import { Link, useNavigate, useLocation } from 'react-router-dom';
import React, { useState } from "react";
import axios from "axios";  // Import axios
import './lognup.css';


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
function PasswordBox({ text, setText, isSignup, conf, setConf }) {
    const [type, setType] = useState("password");
    const [buttext, setButtext] = useState("show");
    const [criteria, setCriteria] = useState({
        length: false,
        number: false,
        special: false,
        noSpaces: true
    });
    const [isFocused, setIsFocused] = useState(false); // Track focus state

    const handleToggle = () => {
        if (type === "password") {
            setType("text");
            setButtext("hide");
        } else {
            setType("password");
            setButtext("show");
        }
    };

    const handleChange = (e) => {
        const value = e.target.value;
        setText(value);
        setCriteria({
            length: value.length >= 8 && value.length <= 20,
            number: /[0-9]/.test(value),
            special: /[!@#$%^&*()_+\-={};':"\\|,.<>?/]/.test(value),
            noSpaces: !/\s/.test(value)
        });

        // Show criteria box when typing starts and it's a signup
        if (isSignup && value.length > 0) {
            setShowCriteria(true);
        }
    };

    const handleFocus = () => {
        setIsFocused(true); // Field is focused
        if (isSignup) {
            setShowCriteria(true); // Show criteria when focused if it's a signup
        }
    };

    const handleBlur = () => {
        setIsFocused(false); // Field lost focus
        if (isSignup) {
            setShowCriteria(false); // Hide criteria when focus is lost
        }
    };

    const handleConfChange = (event) => {
        setConf(event.target.value);
    };

    const showCriteriaBox = () => {
        return !(criteria.length && criteria.number && criteria.special && criteria.noSpaces);
    };

    return (
        <div className="password-box-container">
            <label htmlFor="textbox">Password: </label>
            <input
                type={type}
                placeholder="Password"
                value={text}
                onChange={handleChange}
                onFocus={handleFocus} // Track focus
                onBlur={handleBlur} // Track blur
                autoComplete="current-password"
            />
            {isSignup && (
                <div>
                    <label htmlFor="textbox">Confirm Password: </label>
                    <input
                        type={type}
                        placeholder="Password"
                        value={conf}
                        onChange={handleConfChange}
                        onFocus={handleFocus} // Track focus
                        onBlur={handleBlur} // Track blur
                        autoComplete="current-password"
                    />
                </div>
            )}
            <button onClick={handleToggle} className="password-toggle-btn">
                {buttext}
            </button>

            {/* Floating Box - Show only if focused and criteria are not fully met */}
            {isSignup && isFocused && showCriteriaBox() && (
                <div className="password-criteria-box show">
                    <ul className="password-criteria">
                        <li className={criteria.length ? "green" : "red"}>
                            8-20 characters
                        </li>
                        <li className={criteria.number ? "green" : "red"}>
                            Contains a number
                        </li>
                        <li className={criteria.special ? "green" : "red"}>
                            Contains a special character
                        </li>
                        <li className={criteria.noSpaces ? "green" : "red"}>
                            No spaces
                        </li>
                    </ul>
                </div>
            )}
        </div>
    );
}
async function makeSession({identifier, password}) {
    console.log(identifier)
    let session_id = `${identifier}_${new Date().toLocaleString()}`;
    console.log(session_id);
    session_id=session_id.replace(/\//g,'');
    session_id=session_id.replace(/\ /g,'');
    session_id=session_id.replace(/,/g,'');
    session_id=session_id.replace(/:/g,'');
    session_id=session_id.replace(/@/g,'');
    console.log(session_id);

    const userData = { identifier, password, session_id };
    try {
        const response = await axios.post("/api/log_in", userData, {
            headers: {
                "Content-Type": "application/json",
            },
        });

        if (response.status === 200) {
            console.log(response.data.message);
            document.cookie = `session_id=${encodeURIComponent(session_id)}; expires=Thu, 23 Mar 2035 12:00:00 UTC; path=/`;
            return "success";
        } else {
            console.log(response.data.message);
            return "Mismatch of username/email and password";
        }
    } catch (error) {
            if (error.response) {
                console.error(error.response.data.message || error.response.statusText);
                return (error.response.data.message || error.response.statusText);
            } else if (error.request) {
                console.error("No response received from server");
                return ("No response received from server");
            } else {
                console.error(error.message);
                return (error.message);
            }
        }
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
    const navigate = useNavigate();

    const thelink = getLink();
    const [nameormail, setNameormail] = React.useState("");
    const [password, setPassword] = React.useState("");
    const [error, setError] = React.useState("");  // Error message state

    const getCookieValue = (cookieName) => {
        return document.cookie.split('; ').find(row => row.startsWith(`${cookieName}=`))?.split('=')[1];
    };

    const url = `/${thelink}`;
    console.log(url)

    const handleLogin = async () => {
        let result = await makeSession({ identifier: nameormail, password: password });
        console.log(result);
        if(result === "success") {
            console.log(document.cookie);
            navigate(url);  // Navigate to the next page after successful login
        } else {
            setError(result);  // Show error message if login fails
        }
    }

    const sigurl = `/signup${url}`;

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
                {error && <p id="error">{error}</p>} {/* Display error message if login fails */}
                <p>Don't have an account? <Link to={sigurl}><button>Sign up here!</button></Link></p>
            </section>
        </div>
    );
}
export function Signup() {
    const navigate = useNavigate();
    const [name, setName] = React.useState("");
    const [password, setPassword] = React.useState("");
    const [conf, setConf] = React.useState("");
    const [email, setEmail] = React.useState("");
    const [error, setError] = React.useState("");
    const thelink = getLink();
    const url = `/${thelink}`;

    const handleSignup = async () => {
        if (name.length < 4) {
            setError("Username must be at least 4 characters long!");
            return;
        } else if (name.length > 15) {
            setError("Username must be less than 15 characters long!");
            return;
        } else if (!email.includes("@") || !email.includes(".")) {
            setError("Email must contain \"@\" and \".\"");
            return;
        } else if (password.length < 8) {
            setError("Password must be at least 8 characters long!");
            return;
        } else if (password.length > 20) {
            setError("Password must be less than 20 characters long!");
            return;
        } else if (!/[0-9]/.test(password)) {
            setError("Password must contain a number!");
            return;
        } else if (password.includes(" ")) {
            setError("Password must not contain spaces!");
            return;
        } else if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
            setError("Password must contain a special character!");
            return;
        } else if (password!=conf){
            setError("Password and Confirmation do not match!");
            return;
        }

        const userData = { name, password, email };
        try {
            const response = await axios.post("/api/create_user", userData, {
                headers: {
                    "Content-Type": "application/json",
                },
            });

            if (response.status === 200) {
                console.log(response.data.message);
                let y = await makeSession({ identifier: name, password });
                if (y === "success") {
                    navigate(url);
                } else {
                    setError(y);
                }
            } else {
                console.error(response.data.message);
            }
        } catch (error) {
            if (error.response) {
                setError(error.response.data.message || error.response.statusText);
            } else if (error.request) {
                setError("No response received from server");
            } else {
                setError(error.message);
            }
        }
    };

    const logurl = `/login${url}`;

    return (
        <div>
            <Header />
            <section>
                <h1>Sign up!</h1>
                <TextBox query="username" text={name} setText={setName} placeholder="Ka Hootn't" />
                <TextBox query="email" text={email} setText={setEmail} placeholder="kahoot@nt.com" />
                {/* Pass isSignup={true} here */}
                <PasswordBox text={password} setText={setPassword} isSignup={true} conf={conf} setConf={setConf} />
                <button onClick={handleSignup}>Sign up!</button>
                {error && <p id="error">{error}</p>} {/* Display error message if login fails */}
                <p>Already have an account? <Link to={logurl}><button>Log in here!</button></Link></p>
            </section>
        </div>
    );
}

export function Confirm() {
    return (
        <div>
            <Header />
            <p>Confirm Page</p>
            <p>page is under construction!</p>
        </div>
        );
    }
