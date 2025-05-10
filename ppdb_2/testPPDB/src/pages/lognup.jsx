import Header from './Header.jsx'
import { Link, useNavigate, useLocation, useParams } from 'react-router-dom';
import React, { useState, useEffect } from "react";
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
  onConfirmEnter,
  setShowResetMenu // ✅ Add this line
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

{!isSignup && (
    <p className="forgot-password" onClick={setShowResetMenu}>


        <u>Forgotten your password?</u>
    </p>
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

async function makeSession({identifier, password, code}) {
    console.log(identifier)

    const userData = {identifier, password, code};
    try {
        const response = await axios.post("/api/pre_log_in", userData, {
            headers: {
                "Content-Type": "application/json",
            },
        });

        if (response.status === 200) {
            console.log(response.data.message);
            document.cookie = `session_id=${encodeURIComponent(response.data.session_id)}; expires=Thu, 23 Mar 2035 12:00:00 UTC; path=/`;
            return "success";
        } else if (response.status === 201) {
            return "twofa"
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
    const [verif, setVerif] = useState(false);
    const [wait, setWait] = useState(false);
    const [code, setCode] = React.useState("");
    const [showResetMenu, setShowResetMenu] = useState(false)
    const [reset, setReset] = useState(false)
    const [resetWait, setResetWait] = useState(false)
    const [resetError, setResetError] = useState("")
const [resetUsername, setResetUsername] = useState("");
const [resetEmail, setResetEmail] = useState("");
const [verifyWait, setVerifyWait] = useState(false);
const [verifiedPair, setVerifiedPair] = useState(false);

    const nameInputRef = React.useRef();
    const passwordInputRef = React.useRef();
    React.useEffect(() => {
      document.body.classList.add('no-scroll');

      return () => {
        document.body.classList.remove('no-scroll');
      };
    }, []);
    const handleLogin = async () => {
        setWait(true)
        let result = await makeSession({ identifier: nameormail, password, code });
        if (result === "success") {
            navigate(`/${thelink}`);
        } else if (result === "twofa") {
            setVerif(true)
        } else {
            setError(result);
        }
        setWait(false)
    };
    const handleCancel = () => {
        setShowResetMenu(false);
        setReset(false)
    };
    const handleOpenResetMenu = () => {
    setShowResetMenu(true);
    setResetUsername("");
    setResetEmail("");
    setResetError("");
    setVerifiedPair(false);
    setReset(false);
};

    const handleReset = async() => {
        setResetWait(true)
        const userData = {identifier: nameormail};
        try {
        const response = await axios.post("/api/reset_password", userData, {
            headers: {
                "Content-Type": "application/json",
            },
        });

        if (response.status === 200) {
            setReset(true)
        } else {
            setResetError(response.data.message);
        }
    } catch (error) {
        if (error.response) {
            setResetError(error.response.data.message || error.response.statusText);
        } else if (error.request) {
            setResetError("No response received from server");
        } else {
            setResetError(error.message);
        }
    }
    setResetWait(false)
    }
    const sigurl = `/signup/${thelink}`;

    return (
        <AnimatedBackground>
            <div className="content-container">
                <Header show={false}/>
                <section className="auth-section">
                    <h1>Log in!</h1>
                    {verif && (
                        <div>
                            {wait && (
                                <p>awaiting server...</p>
                            )}
                            {!wait && (
                                <div>
                                    <p>please check your mailbox for the verification code</p>
                                    <TextBox
                                        query="code"
                                        text={code}
                                        setText={setCode}
                                        placeholder="000000"
                                        onEnter={handleLogin}
                                    />
                                    <button className="auth-button" onClick={handleLogin}>Verify!</button>
                                    {error && <p id="error" className="auth-error">{error}</p>}
                                </div>
                            )}
                        </div>
                    )}
                    {!verif && (
                        <div>
                            {wait && (
                                <p>awaiting server...</p>
                            )}
                            {!wait && (
                                <div>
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
    isSignup={false}
    setShowResetMenu={handleOpenResetMenu}
/>


                                    <button className="auth-button" onClick={handleLogin}>Log in!</button><p></p>
{showResetMenu && (
    <div className="popup-overlay">
        <div className="resetpw-popup">
            {reset ? (
                <>
                    <p style={{fontSize: "1.1rem", fontWeight: "500"}}>
                        Check your email for your new password!
                    </p>
                    <button className="resetpw-button" onClick={handleCancel}>OK</button>
                </>
            ) : resetWait || verifyWait ? (
                <p>awaiting server...</p>
            ) : (
                <div>
                    {!verifiedPair ? (
                        <>
                            <p>Enter your username and email:</p>
                            <TextBox query="username" text={resetUsername} setText={setResetUsername}
                                     placeholder="KaHootnt"/>
                            <TextBox query="email" text={resetEmail} setText={setResetEmail}
                                     placeholder="example@email.com"/>
                            {resetError && <p className="auth-error" style={{ marginBottom: "1rem" }}>{resetError}</p>}
                            <div style={{display: "flex", justifyContent: "center", gap: "1rem"}}>
                                <button
                                    className="resetpw-button"
                                    onClick={async () => {
                                        setVerifyWait(true);
                                        try {
                                            const res = await axios.post("/api/verify_user_email", {
                                                username: resetUsername,
                                                email: resetEmail,
                                            });
                                            if (res.status === 200) {
                                                setResetError("");
                                                setVerifiedPair(true);
                                            } else {
                                                setResetError(res.data.message);
                                            }

                                        } catch (e) {
                                            setResetError(e.response?.data?.message || "Verification failed.");
                                        }
                                        setVerifyWait(false);
                                    }}
                                >
                                    Next
                                </button>

                                <button className="resetpw-button" onClick={handleCancel}>Cancel</button>
                            </div>

                        </>
                    ) : (
                        <>
                            <p>Are you sure you want to reset the password for <b>{resetUsername}</b>?</p>
                            <button
                                className="resetpw-button"
                                style={{backgroundColor: "red"}}
                                onClick={async () => {
                                    setResetWait(true);
                                    try {
                                        const res = await axios.post("/api/reset_password", {
                                            identifier: resetUsername
                                        });
                                        if (res.status === 200) {
                                            setReset(true);
                                        } else {
                                            setResetError(res.data.message);
                                        }
                                    } catch (e) {
                                        setResetError(e.response?.data?.message || "Reset failed.");
                                    }
                                    setResetWait(false);
                                }}
                            >
                                Confirm
                            </button>
                            <button className="resetpw-button" style={{backgroundColor: '#0324a9'}}
                                    onClick={handleCancel}>
                                Cancel
                            </button>
                            {resetError && <p className="auth-error">{resetError}</p>}
                        </>
                    )}
                </div>
            )}
        </div>
    </div>
)}

                                    {error && <p id="error" className="auth-error" style={{marginTop: 5}}>{error}</p>}
                                    <p>
                                        Don't have an account?{" "}
                                        <Link to={sigurl}>
                                            <button className="auth-link-button">Sign up here!</button>
                                        </Link>
                                    </p>
                                </div>
                            )}
                        </div>
                    )}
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
    const [verif, setVerif] = React.useState(false);
    const [twofa, setTwoFA] = React.useState(false);
    const [code, setCode] = React.useState("");
    const [wait, setWait] = React.useState(false)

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
        } else if (!/[!"#$%&'()*+,-./:;<=>?@[\\\]^_`{|}~]/.test(password)) {
            setError("Password must contain a special character!");
            return;
        } else if (password !== conf) {
            setError("Password and Confirmation do not match!");
            return;
        }
        setWait(true)
        if(verif){
            try {
                const userData = { code };
                const response = await axios.post("/api/do_verification", userData, {
                    headers: {
                        "Content-Type": "application/json",
                    },
                });

                if (response.status === 201) {
                    document.cookie = `session_id=${encodeURIComponent(response.data.session_id)}; expires=Thu, 23 Mar 2035 12:00:00 UTC; path=/`;
                    navigate("/home")
                } else {
                    console.error(response.data.message);
                    setError(response.data.message)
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
            setWait(false)
            return;
        }
        const userData = { name, password, email, twofa };
        setWait(true)
        try {
            const response = await axios.post("/api/pre_create_user", userData, {
                headers: {
                    "Content-Type": "application/json",
                },
            });

            if (response.status === 200) {
                setVerif(true)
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
        setWait(false)
    };


    const logurl = `/login${url}`;

    return (
        <AnimatedBackground>
            <div className="content-container">
                <Header show={false}/>
                <section className="auth-section">
                    <h1>Sign up!</h1>
                    {verif && (
                        <div>
                            {wait && (
                                <p>awaiting server...</p>
                            )}
                            {!wait && (
                                <div>
                                    <p>please check your mailbox for the verification code</p>
                                    <TextBox
                                        query="code"
                                        text={code}
                                        setText={setCode}
                                        placeholder="000000"
                                        onEnter={handleSignup}
                                    />
                                    <button className="auth-button" onClick={handleSignup}>Verify!</button>
                                    {error && <p id="error" className="auth-error">{error}</p>}
                                 </div>
                            )}
                        </div>
                    )}
                    {!verif && (
                        <div>
                            {wait && (
                                <p>awaiting server...</p>
                            )}
                            {!wait && (
                                <div>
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
                                    <div className="privacy-toggle">
                                        <span style={{color: 'black'}}>2FA</span>
                                        <span style={{color: twofa ? "rgba(255, 255, 255, 0.5)" : "#ff4747"}}>
                                            disabled
                                        </span>
                                        <label className="switch">
                                            <input
                                                type="checkbox"
                                                checked={twofa}
                                                onChange={() => setTwoFA(!twofa)}
                                            />
                                            <span className="slider"></span>
                                        </label>
                                        <span style={{color: twofa ? "#646cff" : "rgba(255, 255, 255, 0.5)"}}>
                                            enabled
                                        </span>
                                    </div>
                                    <button className="auth-button" onClick={handleSignup}>Sign up!</button>
                                    {error && <p id="error" className="auth-error">{error}</p>}
                                    <p>Already have an account? <Link to={logurl}><button className="auth-link-button">Log in here!</button></Link></p>
                                </div>
                            )}
                        </div>
                    )}
                </section>
            </div>
        </AnimatedBackground>
    );
}

export function Confirm() {
    const [error, setError] = React.useState("");
    const [verif, setVerif] = React.useState(false);
    const code=useParams().code
    const verify =async() => {
      try {
            const userData = {code};
            const response = await axios.post("/api/do_verification", userData, {
                headers: {
                    "Content-Type": "application/json",
                },
            });

            if (response.status === 201) {
                document.cookie = `session_id=${encodeURIComponent(response.data.session_id)}; expires=Thu, 23 Mar 2035 12:00:00 UTC; path=/`;
                setError("verified successfully")
                setVerif(true)
            } else if (response.status === 200){
                setError("verified successfully")
                setVerif(true)
            }else{
                console.error(response.data.message);
                setError(response.data.message)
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
      }
    useEffect(() => {
        verify()
    }, []);
    return (
        <div>
            <Header show={false}/>
            <p>Confirm Page</p>
                        <p>{error}</p>
            {verif && (
                <Link to="/home">go home</Link>
            )}
        </div>
    );
}