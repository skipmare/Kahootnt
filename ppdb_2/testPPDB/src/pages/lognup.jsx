import Header from './Header.jsx'
import { Link, useNavigate, useLocation } from 'react-router-dom';
import React, { useState } from "react";
import axios from "axios";  // Import axios
import './lognup.css';
import AnimatedBackground from '../AnimatedBackground'; // Import AnimatedBackground component (adjust path if needed)


export function TextBox({ query, text, setText, placeholder, onEnter, inputRef }) {
    const handleChange = (event) => {
        setText(event.target.value);
    };

    const handleKeyDown = (e) => {
        if (e.key === "Enter" && onEnter) {
            e.preventDefault();
            onEnter();
        }
    };

    return (
        <div>
            <label className="auth-label" htmlFor="textbox">{query}: </label>
            <input
                className="auth-input"
                type="text"
                placeholder={placeholder}
                id="textbox"
                value={text}
                ref={inputRef}
                onChange={handleChange}
                onKeyDown={handleKeyDown}
            />
        </div>
    );
}

function PasswordBox({
                         text,
                         setText,
                         isSignup,
                         conf,
                         setConf,
                         inputRef,
                         onEnter,
                         confirmInputRef,
                         onConfirmEnter
                     }) {
    const [type, setType] = useState("password");
    const [buttext, setButtext] = useState("show");
    const [criteria, setCriteria] = useState({
        length: false,
        number: false,
        special: false,
        noSpaces: true
    });
    const [isFocused, setIsFocused] = useState(false);

    const handleToggle = () => {
        setType((prev) => (prev === "password" ? "text" : "password"));
        setButtext((prev) => (prev === "show" ? "hide" : "show"));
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
    };

    const handleConfChange = (e) => {
        setConf(e.target.value);
    };

    const showCriteriaBox = () =>
        !(criteria.length && criteria.number && criteria.special && criteria.noSpaces);

    const handleFocus = () => setIsFocused(true);
    const handleBlur = () => setIsFocused(false);

    return (
        <div className="password-box-container">
            <label className="auth-label">Password:</label>
            <input
                className="auth-input"
                type={type}
                placeholder="Password"
                value={text}
                ref={inputRef}
                onChange={handleChange}
                onFocus={handleFocus}
                onBlur={handleBlur}
                autoComplete="current-password"
                onKeyDown={(e) => {
                    if (e.key === "Enter" && onEnter) {
                        e.preventDefault();
                        onEnter();
                    }
                }}
            />

            {isSignup && (
                <div>
                    <label className="auth-label">Confirm Password:</label>
                    <input
                        className="auth-input"
                        type={type}
                        placeholder="Confirm Password"
                        value={conf}
                        ref={confirmInputRef}
                        onChange={handleConfChange}
                        onFocus={handleFocus}
                        onBlur={handleBlur}
                        autoComplete="current-password"
                        onKeyDown={(e) => {
                            if (e.key === "Enter" && onConfirmEnter) {
                                e.preventDefault();
                                onConfirmEnter();
                            }
                        }}
                    />
                </div>
            )}

            <button onClick={handleToggle} className="auth-password-toggle-btn">
                {buttext}
            </button>

            {isSignup && isFocused && showCriteriaBox() && (
                <div className="password-criteria-box show">
                    <ul className="password-criteria">
                        <li className={criteria.length ? "green" : "red"}>8–20 characters</li>
                        <li className={criteria.number ? "green" : "red"}>Contains a number</li>
                        <li className={criteria.special ? "green" : "red"}>Contains a special character</li>
                        <li className={criteria.noSpaces ? "green" : "red"}>No spaces</li>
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
    session_id = session_id.replace(/\//g, '');
    session_id = session_id.replace(/\ /g, '');
    session_id = session_id.replace(/,/g, '');
    session_id = session_id.replace(/:/g, '');
    session_id=session_id.replace(/@/g,'');
    console.log(session_id);

    const userData = {identifier, password, session_id};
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
    const thing = currentPath.slice(currentPath.search("/") + 1)
    let thelink = 'home';
    if (thing.length > 0) {
        thelink = thing
    }
    if (thelink.search("/") > -1) {
        thelink = thelink.slice(thelink.search("/") + 1)
    }
    return thelink
}

export function Login() {
    const navigate = useNavigate();
    const thelink = getLink();
    const [nameormail, setNameormail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");

    const nameInputRef = React.useRef();
    const passwordInputRef = React.useRef();
    React.useEffect(() => {
      document.body.classList.add('no-scroll');

      return () => {
        document.body.classList.remove('no-scroll');
      };
    }, []);
    const handleLogin = async () => {
        let result = await makeSession({ identifier: nameormail, password });
        if (result === "success") {
            navigate(`/${thelink}`);
        } else {
            setError(result);
        }
    };

    const sigurl = `/signup/${thelink}`;

    return (
        <AnimatedBackground>
            <div className="content-container">
                <Header show={false}/>
                <section className="auth-section">
                    <h1>Log in!</h1>
                    <TextBox
                        query="username or email"
                        text={nameormail}
                        setText={setNameormail}
                        placeholder="Ka Hootn't"
                        inputRef={nameInputRef}
                        onEnter={() => passwordInputRef.current?.focus()}
                    />
                    <PasswordBox
                        text={password}
                        setText={setPassword}
                        inputRef={passwordInputRef}
                        onEnter={handleLogin}
                    />
                    <button className="auth-button" onClick={handleLogin}>Log in!</button>
                    {error && <p id="error" className="auth-error">{error}</p>}
                    <p>
                        Don't have an account?{" "}
                        <Link to={sigurl}><button className="auth-link-button">Sign up here!</button></Link>
                    </p>
                </section>
            </div>
        </AnimatedBackground>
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

    // Refs for focusing
    const nameRef = React.useRef();
    const emailRef = React.useRef();
    const passwordRef = React.useRef();
    const confirmRef = React.useRef();
    React.useEffect(() => {
      document.body.classList.add('no-scroll');

      return () => {
        document.body.classList.remove('no-scroll');
      };
    }, []);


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
        } else if (!/[!@#$%^&*(),.?\":{}|<>]/.test(password)) {
            setError("Password must contain a special character!");
            return;
        } else if (password !== conf) {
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
                const y = await makeSession({ identifier: name, password });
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
        <AnimatedBackground>
            <div className="content-container">
                <Header show={false}/>
                <section className="auth-section">
                    <h1>Sign up!</h1>
                    <TextBox
                        query="username"
                        text={name}
                        setText={setName}
                        placeholder="Ka Hootn't"
                        inputRef={nameRef}
                        onEnter={() => emailRef.current?.focus()}
                    />
                    <TextBox
                        query="email"
                        text={email}
                        setText={setEmail}
                        placeholder="kahoot@nt.com"
                        inputRef={emailRef}
                        onEnter={() => passwordRef.current?.focus()}
                    />
                    <PasswordBox
                        text={password}
                        setText={setPassword}
                        isSignup={true}
                        conf={conf}
                        setConf={setConf}
                        inputRef={passwordRef}
                        onEnter={() => confirmRef.current?.focus()}
                        confirmInputRef={confirmRef}
                        onConfirmEnter={handleSignup}
                    />
                    <button className="auth-button" onClick={handleSignup}>Sign up!</button>
                    {error && <p id="error" className="auth-error">{error}</p>}
                    <p>Already have an account? <Link to={logurl}><button className="auth-link-button">Log in here!</button></Link></p>
                </section>
            </div>
        </AnimatedBackground>
    );
}

export function Confirm() {
    return (
        <div>
            <Header show={false}/>
            <p>Confirm Page</p>
            <p>page is under construction!</p>
        </div>
    );
}