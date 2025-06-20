import React, { useState, useEffect } from 'react';
import {useNavigate, Link, useParams} from 'react-router-dom';
import Header from './Header.jsx';
import "./bg2.css"
import axios from "axios";
import TriangleIcon from '../assets/triangle.svg?react';
import SquareIcon from '../assets/square.svg?react';
import CircleIcon from '../assets/circle.svg?react';
import PentagonIcon from '../assets/pentagon.svg?react';
import TrianleClick from '../assets/triangle-clicked.svg?react';
import SquareClick from '../assets/square-clicked.svg?react';
import CircleClick from '../assets/circle-clicked.svg?react';
import PentagonClick from '../assets/pentagon-clicked.svg?react';

export default function Join() {
    const { code } = useParams();
    const [username, setUsername] = useState("User");
    const [id, setId] = useState(1);
    const [notStarted, setNotStarted] = useState(false);
    const [prequestion, setPrequestion] = useState(false);
    const [question, setQuestion] = useState(false);
    const [lb, setLb] = useState(false);
    const [data, setData] = useState(false);
    const [podium, setPodium] = useState(false);
      const [players, setPlayers] = useState(["1","2","3","4","5","6","7","8"]);
      const [length, setLength] = useState(1);
  const [timeLeft, setTimeLeft] = useState(0);

    const [selected, setSelected] = useState("");
    const [selectedID, setSelectedID] = useState(-1);
    const [score, setScore] = useState(0);
    const [success, setSuccess] = useState("");
    const [noQuiz, setNoQuiz] = useState(false);
    const navigate = useNavigate();
    const getCookieValue = (cookieName) => {
    return document.cookie
      .split("; ")
      .find((row) => row.startsWith(`${cookieName}=`))
      ?.split("=")[1];
  };
    const setAnswer=(answer)=>{
        setSelectedID(answer)
  }
  const selectAnswer =async(answer) => {
      const session_id = getCookieValue("session_id");
      if (!session_id) return;
      try {
          const selected_answer = answer
          const instance_id = code
          const quizData = {session_id, selected_answer, instance_id}
          const response = await axios.post("/api/select_answer", quizData, {
              headers: {
                  "Content-Type": "application/json",
              },
          });
          setAnswer(answer);
      } catch (error) {
          console.error("Error adding player:", error);
      }
  };

      const getIcon = (answer) => {
  if (selectedID === answer) {
    switch (answer) {
      case 0:
        return TrianleClick;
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
  const statusFunc = async()=>{
        const session_id = getCookieValue("session_id");
        if (!session_id) return;
        try {
        const response = await axios.get(
          `/api/get_status?&session_id=${session_id}&code=${code}&isHost=false`
        );
    console.log("hi")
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
        } else if (status==="prequestion") {
            setNoQuiz(false)
          setNotStarted(false)
          setPodium(false)
          setQuestion(false)
          setPrequestion(true)
          setData(false)
          setLb(false)
            setId(response.data.id)
            setAnswer(-1)
            setTimeLeft(Math.max(0, Math.round(response.data.timeleft)))
        } else if (status==="question") {
            setNoQuiz(false)
          setNotStarted(false)
          setPodium(false)
          setQuestion(true)
          setPrequestion(false)
          setData(false)
          setLb(false)
            setTimeLeft(Math.max(0, Math.round(response.data.timeleft)))
        } else if (status==="question_data") {
            setNoQuiz(false)
          setNotStarted(false)
          setPodium(false)
          setQuestion(false)
          setPrequestion(false)
          setData(true)
          setLb(false)
            if (response.data.result==="correct"){
                setSuccess("You were right :)")
            }else if (response.data.result==="incorrect"){
                setSuccess("You were wrong :(")
            }else{
                setSuccess("You didn't select an answer :|")
            }
            setScore(Math.round(response.data.score))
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
        }
      } catch (error) {
          setNoQuiz(true)
          setNotStarted(false)
          setPodium(false)
          setQuestion(false)
          setPrequestion(false)
          setData(false)
          setLb(false)
              console.log("failed")

        console.error("Error fetching status:", error);
      }
        }
    const addPlayer=async()=>{
        const session_id = getCookieValue("session_id");
      if (!session_id) return;
      try {
          const instance_id=code
          const quizData={session_id,instance_id}
            const response = await axios.post("/api/add_player", quizData, {
                headers: {
                    "Content-Type": "application/json",
                },
            });
      } catch (error){
          console.error("Error adding player:", error);
      }
        }
    useEffect(() => {
        addPlayer()
    }, []);
     useEffect(() => {
        const interval = setInterval(() => {
            if (noQuiz){
                console.log("quiz not found");
            }else if (podium){
                console.log("no refresh on final podium");
            }else {
                statusFunc();
            }
        }, 1000);

        return () => clearInterval(interval);
    }, [noQuiz, podium]);

    useEffect(() => {
        const handleBeforeUnload = () => {

          const makeApiCall = async () => {
            const session_id = getCookieValue("session_id");
              if (!session_id) return;
              try {
                  const response = await axios.delete(`/api/remove_player?session_id=${session_id}&instance_id=${code}`);
              } catch (error){
                  console.error("Error removing player:", error);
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
    return (
        <div className="bg2-container">
        <Header show={noQuiz}/>
        {notStarted && (
            <div>
                <h1>See your name on screen?</h1>
                <p>Players: </p>
                <div style={{
                    marginTop: '40px',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
                    gap: '20px',
                    padding: '20px',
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
                            <button
                              onClick={() => window.open('/profile/' + player, '_blank')}
                              style={{
                                padding: '10px',
                                minHeight: '40px'
                            }}
                            >
                              {player}
                            </button>
                        ))
                    )}
                </div>
            </div>
        )}
        {prequestion && (
            <div>
                <h1>Question {id}</h1>
                <p>starts in {timeLeft} seconds</p>
            </div>
        )}
        {question && (
            <div style={{ margin: 0, padding: 0 }}>
                <h1 style={{margin: 0, padding: 5}}>Question {id}: {timeLeft} seconds left</h1>
                <div style={{
                    display: 'flex',
                    flexDirection: 'row',
                    justifyContent: 'center',
                    marginBottom: 10,
                    marginLeft: 0,
                    padding: 0
                }}>
                    <button style={{
                        width: window.innerWidth/2-40,
                        height: window.innerHeight/3,
                        backgroundColor: 'red',
                        marginRight: 20,
                        display: 'flex',
                        justifyContent: 'center',
                        alignItems: 'center'
                        }}
                        onClick={()=>{selectAnswer(0)}}>
                            <img src={getIcon(0)} style={{ width: '50%', height: '50%' }} />
                        </button>
                    <button style={{
                        width: window.innerWidth/2-40,
                        height: window.innerHeight/3,
                        backgroundColor: 'blue',
                        marginLeft: 20,
                        display: 'flex',
                        justifyContent: 'center',
                        alignItems: 'center'
                        }}
                        onClick={()=>{selectAnswer(1)}}>
                            <img src={getIcon(1)} style={{ width: '50%', height: '50%' }} />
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
                        width: window.innerWidth/2-40,
                        height: window.innerHeight/3,
                        backgroundColor: 'green',
                        marginRight: 20,
                        display: 'flex',
                        justifyContent: 'center',
                        alignItems: 'center'
                        }}
                        onClick={()=>{selectAnswer(2)}}>
                            <img src={getIcon(2)} style={{ width: '50%', height: '50%' }} />
                        </button>
                    <button style={{
                        width: window.innerWidth/2-40,
                        height: window.innerHeight/3,
                        backgroundColor: 'goldenRod',
                        marginLeft: 20,
                        display: 'flex',
                        justifyContent: 'center',
                        alignItems: 'center'
                        }}
                        onClick={()=>{selectAnswer(3)}}>
                            <img src={getIcon(3)} style={{ width: '50%', height: '50%' }} />
                        </button>
                </div>
                <p style={{padding: 3, margin: 0}}>{selected}</p>
            </div>
        )}
        {(data || lb) && (
            <div style={{ textAlign: 'center' }}>
            <h1>{success}</h1>
            <h1>+{score}</h1>
                </div>
        )}
        {podium && (
            <div>
                <h1>Are you on the podium?</h1>
                <Link to="/home"><button>go home</button></Link>
            </div>
        )}
        {noQuiz && (
            <div>
            <h1>You cannot join this quiz</h1>
            <button onClick={()=>{navigate("/home")}}>home</button>
            </div>
        )}
      </div>
    );
}
