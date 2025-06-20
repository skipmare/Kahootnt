import React, { useState, useEffect } from "react";
import { QRCode } from 'react-qrcode';
import { useNavigate, useParams, Link } from 'react-router-dom';
import axios from "axios";
import Header from './Header.jsx';
import Leaderboard from "./leaderboard.jsx";
import Endboard from "./endboard.jsx";
import "./host.css"
import "./bg2.css"
import TriangleIcon from '../assets/triangle.svg?react';
import SquareIcon from '../assets/square.svg?react';
import CircleIcon from '../assets/circle.svg?react';
import PentagonIcon from '../assets/pentagon.svg?react';
import TriangleClick from '../assets/triangle-clicked.svg?react';
import SquareClick from '../assets/square-clicked.svg?react';
import CircleClick from '../assets/circle-clicked.svg?react';
import PentagonClick from '../assets/pentagon-clicked.svg?react';

export default function Host() {
  const { code } = useParams();
  const url = `http://team9.ua-ppdb.me/join/${code}`;
  const [isQrCodeClicked, setIsQrCodeClicked] = useState(false);
  const [username, setUsername] = useState("User");
  const [id, setId] = useState(1);
  const [notStarted, setNotStarted] = useState(false);
  const [prequestion, setPrequestion] = useState(false);
  const [question, setQuestion] = useState(false);
  const [lb, setLb] = useState(false);
  const [data, setData] = useState(false);
  const [podium, setPodium] = useState(false);
  const [showSettingsMenu, setShowSettingsMenu] = useState(false);
  const [answer1, setAnswer1] = useState("answer 1");
  const [answer2, setAnswer2] = useState("answer 2");
  const [answer3, setAnswer3] = useState("answer 3");
  const [answer4, setAnswer4] = useState("answer 4");
  const [currentQText, setCurrentQText] = useState("question");
  const [correct, setCorrect] = useState("correct answer");
  const [correctID, setCorrectID] = useState(0);
  const [length, setLength] = useState(1);
  const [midLb, setMidLb] = useState([]);
  const [endLb, setEndLb] = useState([]);
  const [timeLeft, setTimeLeft] = useState(0);
  const [nextText, setNextText] = useState("leaderboard");
      const [players, setPlayers] = useState(["1", "9", "10"]);
      const [noQuiz, setNoQuiz] = useState(false);
      const [showLb, setShowLb] = useState(true);
      const [maxPlayers, setMaxPlayers] = useState(0);
      const [qtime, setQTime] = useState(0);
      const [pqtime, setPQTime] = useState(0);
  const navigate = useNavigate();
      const [pAmt, setPAmt] = useState(0);
      const [aAmt, setAAmt] = useState(0);
      let initialPop = true;

  const getCookieValue = (cookieName) => {
    return document.cookie
      .split("; ")
      .find((row) => row.startsWith(`${cookieName}=`))
      ?.split("=")[1];
  };
  const getIcon = (answer) => {
  if (correctID === answer) {
    switch (answer) {
      case 0:
        return TriangleClick;
      case 1:
        return SquareClick;
      case 2:
        return PentagonClick;
      case 3:
        return CircleClick;
      default:
        return null;
    }
  } else {
    switch (answer) {
      case 0:
        return TriangleIcon;
      case 1:
        return SquareIcon;
      case 2:
        return PentagonIcon;
      case 3:
        return CircleIcon;
      default:
        return null;
    }
  }
  }
  const handleCancel = ()=>{
      setShowSettingsMenu(false)
      }
  const updateSettings=async ()=>{
      try {
          const session_id = getCookieValue("session_id");
          if (!session_id) return;
          const instance_id=code
          const question_time=qtime
          const pre_question_time=pqtime
          const max_players=maxPlayers
          const quizData={session_id,instance_id,question_time,pre_question_time,max_players}
          const response = await axios.post("/api/instance_settings", quizData, {
              headers: {
                  "Content-Type": "application/json",
              },
          });
          if (response.status === 200) {
              handleCancel()
          }
      } catch (error){
          console.error("Error updating settings:", error);
      }
    }
    const statusFunc = async(advance)=>{
        const session_id = getCookieValue("session_id");
        if (!session_id) return;
        try {
        let response = await axios.get(
          `/api/get_status?session_id=${session_id}&code=${code}&isHost=true`
        );
        if (response.data.advance||advance) {
            try {
                const instance_id=code
                const quizData={session_id,instance_id}

            const advresp = await axios.post("/api/advance_quiz", quizData, {
                headers: {
                    "Content-Type": "application/json",
                },
            });
            if (advresp.status === 200) {
                response = await axios.get(
                `/api/get_status?session_id=${session_id}&code=${code}&isHost=true`
                );
            }
            } catch (error){
                console.error("Error advancing quiz:", error);
            }
        }
        const status=response.data.status
        if (status==="not started") {
            setNoQuiz(false)
          setNotStarted(true)
          setPodium(false)
          setQuestion(false)
          setPrequestion(false)
          setData(false)
          setLb(false)
            setLength(response.data.length)
            setPlayers(response.data.players)
            setPQTime(response.data.pqtime)
            setQTime(response.data.qtime)
            setMaxPlayers(response.data.mplayers)
        } else if (status==="prequestion") {
            setNoQuiz(false)
          setNotStarted(false)
          setPodium(false)
          setQuestion(false)
          setPrequestion(true)
          setData(false)
          setLb(false)
            setId(response.data.id)
            console.log(response.data)
            if (response.data.id===response.data.length){
                setNextText("podium")
                setShowLb(false)
            }
            setCurrentQText(response.data.question)
            setTimeLeft(Math.round(response.data.timeleft))
        } else if (status==="question") {
            setNoQuiz(false)
          setNotStarted(false)
          setPodium(false)
          setQuestion(true)
          setPrequestion(false)
          setData(false)
          setLb(false)
            setAnswer1(response.data.answers[0])
            setAnswer2(response.data.answers[1])
            setAnswer3(response.data.answers[2])
            setAnswer4(response.data.answers[3])
            setTimeLeft(Math.round(response.data.timeleft))
            setPAmt(response.data.players)
            setAAmt(response.data.answered)
        } else if (status==="question_data") {
            setNoQuiz(false)
          setNotStarted(false)
          setPodium(false)
          setQuestion(false)
          setPrequestion(false)
          setData(true)
          setLb(false)
            setCorrect(response.data.correct)
            setCorrectID(response.data.correctID)
            setMidLb(response.data.lb)
        } else if (status==="midlb") {
            setNoQuiz(false)
          setNotStarted(false)
          setPodium(false)
          setQuestion(false)
          setPrequestion(false)
          setData(false)
          setLb(true)
        } else if (status==="endlb") {
            setNoQuiz(false)
          setNotStarted(false)
          setPodium(true)
          setQuestion(false)
          setPrequestion(false)
          setData(false)
          setLb(false)
            setEndLb(response.data.lb)
        }
      } catch (error) {
        console.error("Error fetching status:", error);
        setNoQuiz(true)
          setNotStarted(false)
          setPodium(false)
          setQuestion(false)
          setPrequestion(false)
          setData(false)
          setLb(false)
      }
        }
    useEffect(() => {
        const handleBeforeUnload = () => {

          const makeApiCall = async () => {
            const session_id = getCookieValue("session_id");
              if (!session_id) return;
              try {
                  const response = await axios.delete(`/api/remove_instance?session_id=${session_id}&instance_id=${code}`);
              } catch (error){
                  console.error("Error removing instance:", error);
              }
          };

          makeApiCall();
          history.back()
        };


        window.addEventListener('popstate', handleBeforeUnload);
        window.addEventListener('beforeunload', handleBeforeUnload);
    window.history.pushState(null, null, window.location.href);

        return () => {
          window.removeEventListener('beforeunload', handleBeforeUnload);
          window.removeEventListener('popstate', handleBeforeUnload);
        };
      }, []);
    const removePlayer=async(player)=>{
        const session_id = getCookieValue("session_id");
        if (!session_id) return;
        try {
            const response = await axios.delete(`/api/remove_player?session_id=${session_id}&instance_id=${code}&username=${player}`);
        } catch (error){
            alert(error);
        }
    }
    const fetchUsername = async () => {
      const session_id = getCookieValue("session_id");
      if (!session_id) return;

      try {
        const response = await axios.get(
          `/api/get_username?session_id=${session_id}`
        );
        setUsername(response.data.username);
      } catch (error) {
        console.error("Error fetching status:", error);
      }
    };

    const handleQrCodeClick = () => {
        setIsQrCodeClicked(!isQrCodeClicked);
    }

    useEffect(() => {
        fetchUsername();
        statusFunc();
        const interval = setInterval(() => {
            if (noQuiz){
                console.log("quiz not found");
            }else if (podium||showSettingsMenu||data){
                console.log("no refresh right now");
            }else {
                statusFunc();
            }
        }, 1000);

        return () => clearInterval(interval);
    }, [noQuiz, podium, data, showSettingsMenu]);
const Spacer = ({ height = '50px' }) => (
  <div
    style={{
      visibility: 'hidden',
      height,
      width: '100%'
    }}
  />
);

  return (
      <div className="bg2-container">
          <Header show={noQuiz}/>
        {notStarted && (
            <div>
                <h1 style={{
                    position: 'fixed',
                    top: 0,
                    right: 0,
                    left: 0,
                    zIndex: 9998,
                    textAlign: 'center',
                    backgroundColor: 'RGB(70,23,143)',
                    display: 'flex',
                    flexDirection: 'row',
                    color: 'white',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto',
                    padding: '0 20px'
                }}>
                    {code}
                    <div style={{ marginTop: 10, marginLeft:20, cursor: "pointer"}}
                    onClick={handleQrCodeClick}>
                        <QRCode value={url} size={320} />
                    </div>
                </h1>

                {isQrCodeClicked && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100vw",
            height: "100vh",
            backgroundColor: "rgba(0, 0, 0, 0.8)",
            display: "flex",
            justifyContent: "center",
              alignItems: "center",
            zIndex: 9999,
          }}
          onClick={handleQrCodeClick}
        >
          <div
      style={{
          top: "10%",
        width: "80%",
        height: "80%",
        display: "flex",
        justifyContent: "center",
      }}
    >
      <QRCode value={url} size={Math.min(window.innerWidth, window.innerHeight) * 0.8} />
    </div>
        </div>
      )}
                <div style={{
                    display: 'flex',
                    marginTop: '0px',
                    padding: '0 40px',
                    justifyContent: 'center'
                }}>
                    <button onClick={()=>{setShowSettingsMenu(!showSettingsMenu)}}
                        style={{marginRight: 50, minWidth:150}}>settings</button>

                    <p id="code" style={{
                        fontSize: '30px',
                        fontWeight: 'bold',
                                    minWidth: window.innerWidth/3-50,
                        marginRight: 50
                    }}>
                        Welcome to {username}'s quiz!
                    </p>
                    <button onClick={() => statusFunc(true)}
                        style={{backgroundColor: 'green',color: 'white',minWidth:150}}>
                        start quiz
                    </button>
                </div>
                <button onClick={() => navigator.clipboard.writeText(url)}
                         style={{marginTop: 10, minWidth:150}}>
                        copy link
                </button>
                <Spacer />
                <p>Players: </p>
               <div style={{
                    marginTop: '20px',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(5, minmax(150px, 1fr))',
                    gap: '20px',
                    padding: '0px',
                    minWidth: window.innerWidth - 250,
                    textAlign: 'center'
                }}>
                    {players.length === 0 ? (
                        <p style={{
                            gridColumn: '1 / -1',
                            textAlign: 'center'
                        }}>
                            No players found
                        </p>
                    ) : (
                        players.map((player) => (
                            <div>
                            <button
                              style={{
                                padding: '10px',
                                minHeight: '40px'
                              }}
                            >
                                <button
                                  style={{
                                    outline: 'none',
                                  }}
                                  onMouseOver={(e) => {
                                    e.currentTarget.style.borderColor = 'white';
                                  }}
                                  onMouseOut={(e) => {
                                    e.currentTarget.style.borderColor = 'white';
                                  }}
                                  onClick={() => window.open('/profile/' + player, '_blank')}>
                                    {player}
                                </button>
                                <button onClick={()=>removePlayer(player)} style={{backgroundColor: 'red', color: 'white'}}><strong>X</strong></button>
                            </button>
                            </div>
                        ))
                    )}
                </div>
                {showSettingsMenu && (
                    <div className='popup' style={{marginTop: 50}}>
                        <h1>quiz settings</h1>
                        <p>
                            max players: {maxPlayers}
                            <div className="custom-slider-container">
                                <input
                                    type="range"
                                    min="1"
                                    max="50"
                                    value={maxPlayers}
                                    onChange={(e) => setMaxPlayers(parseInt(e.target.value))}
                                    className="custom-slider"
                                />
                            </div>
                        </p>
                        <p>
                            question time: {qtime}
                            <div className="custom-slider-container">
                                <input
                                    type="range"
                                    min="5"
                                    max="150"
                                    value={qtime}
                                    onChange={(e) => setQTime(parseInt(e.target.value))}
                                    className="custom-slider"
                                />
                            </div>
                        </p>
                        <p>
                            pre question time: {pqtime}
                            <div className="custom-slider-container">
                                <input
                                    type="range"
                                    min="1"
                                    max="10"
                                    value={pqtime}
                                    onChange={(e) => setPQTime(parseInt(e.target.value))}
                                    className="custom-slider"
                                />
                            </div>
                        </p>
                        <p>
                            <button onClick={handleCancel} style={{backgroundColor: 'red', padding: '1rem', marginRight: 20}}>cancel</button>
                            <button onClick={()=>{updateSettings()}} style={{backgroundColor: 'purple', padding: '1rem'}}>update</button>
                        </p>
                    </div>
                )}
            </div>
        )}
        {prequestion && (
            <div>
                <h1>Question {id}/{length}: {currentQText}</h1>
                <p>starts in {timeLeft} seconds</p>
            </div>
        )}
        {question && (
            <div style={{ margin: 0, padding: 0 }}>
                <h1>Question {id}: {currentQText}</h1>
                <div style={{
                    display: 'flex',
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    marginBottom: 20
                }}>
                    <button style={{
                        width: window.innerWidth/2,
                        height: window.innerHeight/3,
                        backgroundColor: 'red',
                        marginRight: 20,
                        color: 'white',
                        fontSize: '2rem',
                        fontWeight: 'bold',
                        display: 'flex',
                        justifyContent: 'center',
                        alignItems: 'center'
                        }}
                        >
                        <img src={TriangleIcon} style={{ width: '25%', height: '25%' }} />
                        {answer1}
                    </button>
                    <button style={{
                        width: window.innerWidth/2,
                        height: window.innerHeight/3,
                        backgroundColor: 'blue',
                        marginLeft: 20,
                        color: 'white',
                        fontSize: '2rem',
                        fontWeight: 'bold',
                        display: 'flex',
                        justifyContent: 'center',
                        alignItems: 'center'
                        }}
                        >
                        <img src={SquareIcon} style={{ width: '25%', height: '25%' }} />
                        {answer2}
                    </button>
                </div>
                <div style={{
                    display: 'flex',
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    marginTop: 20
                }}>
                    <button style={{
                        width: window.innerWidth/2,
                        height: window.innerHeight/3,
                        backgroundColor: 'green',
                        marginRight: 20,
                        color: 'white',
                        fontWeight: 'bold',
                        fontSize: '2rem',
                        display: 'flex',
                        justifyContent: 'center',
                        alignItems: 'center'
                        }}
                        >
                        <img src={PentagonIcon} style={{ width: '25%', height: '25%' }} />
                        {answer3}
                    </button>
                    <button style={{
                        width: window.innerWidth/2,
                        height: window.innerHeight/3,
                        backgroundColor: 'goldenRod',
                        marginLeft: 20,
                        color: 'white',
                        fontWeight: 'bold',
                        fontSize: '2rem',
                        display: 'flex',
                        justifyContent: 'center',
                        alignItems: 'center'
                        }}
                        >
                        <img src={CircleIcon} style={{ width: '25%', height: '25%' }} />
                        {answer4}
                    </button>
                </div>
                <p>{timeLeft} seconds left, {aAmt}/{pAmt} players answered</p>
                <p><button style={{marginLeft: 20}} onClick={()=>{statusFunc(true)}}>skip timer</button></p>
            </div>
        )}
        {data && (
            <div>
                <div className="leaderboard-section">
                <div style={{
                    display: 'flex',
                    flexDirection: 'row',
                    justifyContent: 'center',
                    marginBottom: 0,
                    marginLeft: 0,
                    padding: 0
                    }}>
                <h1 style={{paddingRight: 20}}>{currentQText}</h1>
                <button onClick={()=>{statusFunc(true)}}>{nextText}</button>
                </div>
                <Leaderboard players={midLb || []} correctAnswer={correct} lb={false}/>
                <div style={{
                    display: 'flex',
                    flexDirection: 'row',
                    justifyContent: 'center',
                    marginBottom: 10,
                    marginLeft: 0,
                    padding: 0
                }}>
                    <button style={{
                        width: window.innerWidth/2,
                        height: window.innerHeight/6,
                        backgroundColor: 'red',
                        marginRight: 20,
                        color: 'white',
                        fontWeight: 'bold',
                        fontSize: '2rem',
                        display: 'flex',
                        alignItems: 'center'
                        }}>
                            <img src={getIcon(0)} style={{ width: '50%', height: '50%' }} />{answer1}
                        </button>
                    <button style={{
                        width: window.innerWidth/2,
                        height: window.innerHeight/6,
                        backgroundColor: 'blue',
                        marginLeft: 20,
                        color: 'white',
                        fontWeight: 'bold',
                        fontSize: '2rem',
                        display: 'flex',
                        alignItems: 'center'
                        }}>
                            <img src={getIcon(1)} style={{ width: '50%', height: '50%' }} />{answer2}
                        </button>
                </div>
                <div style={{
                    display: 'flex',
                    flexDirection: 'row',
                    justifyContent: 'center',
                    marginTop: 20,
                    marginLeft: 0,
                    padding: 0
                }}>
                    <button style={{
                        width: window.innerWidth/2,
                        height: window.innerHeight/6,
                        backgroundColor: 'green',
                        marginRight: 20,
                        color: 'white',
                        fontWeight: 'bold',
                        fontSize: '2rem',
                        display: 'flex',
                        alignItems: 'center'
                        }}>
                            <img src={getIcon(2)} style={{ width: '50%', height: '50%' }} />{answer3}
                        </button>
                    <button style={{
                        width: window.innerWidth/2,
                        height: window.innerHeight/6,
                        backgroundColor: 'goldenRod',
                        marginLeft: 20,
                        color: 'white',
                        fontWeight: 'bold',
                        fontSize: '2rem',
                        display: 'flex',
                        alignItems: 'center'
                        }}>
                            <img src={getIcon(3)} style={{ width: '50%', height: '50%' }} />
                            {answer4}
                        </button>
                </div>
                </div>
            </div>
        )}
        {lb && (
            <div>
                <div className="leaderboard-section">
                <h1>Leaderboard for question {id}/{length}</h1>
                <Leaderboard players={midLb || []} correctAnswer={correct} lb={true}/>
                </div>
            <button onClick={()=>{statusFunc(true)}}>next question</button>
            </div>
        )}
        {podium && (
            <div>
            <Endboard players={endLb || []} />
            <Link to="/home"><button onClick={()=>{statusFunc(true)}}>end quiz</button></Link>
            </div>
        )}
        {noQuiz && (
            <div>
                <h1>You cannot host this quiz</h1>
                <button onClick={()=>{navigate("/home")}}>home</button>
            </div>
        )}
      </div>
  );
}
