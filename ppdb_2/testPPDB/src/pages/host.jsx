import React, { useState, useEffect } from "react";
import { QRCode } from 'react-qrcode';
import { useParams, Link } from 'react-router-dom';
import axios from "axios";
import Header from './Header.jsx';
import Leaderboard from "./leaderboard.jsx";
import Endboard from "./endboard.jsx";

export default function Host() {
  const { code } = useParams();
  const url = `http://team9.ua-ppdb.me/join/${code}`;
  const [username, setUsername] = useState("User");
  const [id, setId] = useState(1);
  const [notStarted, setNotStarted] = useState(false);
  const [prequestion, setPrequestion] = useState(false);
  const [question, setQuestion] = useState(false);
  const [lb, setLb] = useState(false);
  const [podium, setPodium] = useState(false);
  const [answer1, setAnswer1] = useState("answer 1");
  const [answer2, setAnswer2] = useState("answer 2");
  const [answer3, setAnswer3] = useState("answer 3");
  const [answer4, setAnswer4] = useState("answer 4");
  const [currentQText, setCurrentQText] = useState("question");
  const [correct, setCorrect] = useState("correct answer");
  const [length, setLength] = useState(1);
  const [midLb, setMidLb] = useState([]);
  const [endLb, setEndLb] = useState([]);
  const [timeLeft, setTimeLeft] = useState(0);
  const [nextText, setNextText] = useState("next question");
  const [players, setPlayers] = useState("next question");
      const [noQuiz, setNoQuiz] = useState(false);
      const [showLb, setShowLb] = useState(true);


  const getCookieValue = (cookieName) => {
    return document.cookie
      .split("; ")
      .find((row) => row.startsWith(`${cookieName}=`))
      ?.split("=")[1];
  };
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
            setNotStarted(true)
            setNoQuiz(false)
            setLength(response.data.length)
            setPlayers(response.data.players)
        } else if (status==="prequestion") {
            setNotStarted(false)
            setLb(false)
            setNoQuiz(false)
            setPrequestion(true)
            setId(response.data.id)
            console.log(response.data)
            if (response.data.id===response.data.length){
                setNextText("podium")
                setShowLb(false)
            }
            setCurrentQText(response.data.question)
            setTimeLeft(Math.round(response.data.timeleft))
        } else if (status==="question") {
            setPrequestion(false)
            setQuestion(true)
            setNoQuiz(false)
            setAnswer1(response.data.answers[0])
            setAnswer2(response.data.answers[1])
            setAnswer3(response.data.answers[2])
            setAnswer4(response.data.answers[3])
            setTimeLeft(Math.round(response.data.timeleft))
        } else if (status==="midlb") {
            setQuestion(false)
            setNoQuiz(false)
            setLb(true)
            setCorrect(response.data.correct)
            setMidLb(response.data.lb)
        } else if (status==="endlb") {
            setLb(false)
            setPodium(true)
            setNoQuiz(false)
            setEndLb(response.data.lb)
        }
      } catch (error) {
        console.error("Error fetching status:", error);
        setNoQuiz(true)
          setNotStarted(false)
          setPodium(false)
          setQuestion(false)
          setPrequestion(false)
          setLb(false)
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

    useEffect(() => {
        fetchUsername();
        statusFunc();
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

  return (
      <div>
        <Header show={noQuiz}/>
        {notStarted && (
            <div>
                <h1>Welcome to {username}'s quiz!</h1>
                <p>scan this or enter with the code below!</p>
                <QRCode value={url} size={256} />
                <p id="code">{code}</p>
                <button onClick={()=>{navigator.clipboard.writeText(url)}}>copy link</button>
                <button onClick={()=>{statusFunc(true)}}>start quiz</button>
                <p>Players: </p>
                {players.length === 0 ? (
                    <p>No players found</p>
                ) : (
                    players.map((player) => (
                        <button>{player}</button>
                    ))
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
            <div>
                <h1>Question {id}: {currentQText}</h1>
                <p>
                    <button>{answer1}</button>
                    <button>{answer2}</button>
                </p>
                <p>
                    <button>{answer3}</button>
                    <button>{answer4}</button>
                </p>
                <p>{timeLeft} seconds left</p>
                <button onClick={()=>{statusFunc(true)}}>skip timer</button>
            </div>
        )}
        {lb && (
            <div>
                <div className="leaderboard-section">
                <h1>Leaderboard for question {id}/{length}</h1>
                <Leaderboard players={midLb || []} correctAnswer={correct} lb={showLb}/>
                </div>
            <button onClick={()=>{statusFunc(true)}}>{nextText}</button>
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
                <h1>It seems like the quiz you're hosting doesnt exist</h1>
                <button onClick={()=>{statusFunc(true)}}>reload</button>
            </div>
        )}
      </div>
  );
}
