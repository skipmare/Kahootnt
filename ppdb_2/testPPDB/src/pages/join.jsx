import React, { useState, useEffect } from 'react';
import {Link, useParams} from 'react-router-dom';
import Header from './Header.jsx';
import axios from "axios";


export default function Join() {
    const { code } = useParams();
    const [username, setUsername] = useState("User");
    const [id, setId] = useState(1);
    const [notStarted, setNotStarted] = useState(false);
    const [prequestion, setPrequestion] = useState(false);
    const [question, setQuestion] = useState(false);
    const [lb, setLb] = useState(false);
    const [podium, setPodium] = useState(false);
      const [players, setPlayers] = useState("next question");
      const [length, setLength] = useState(1);
  const [timeLeft, setTimeLeft] = useState(0);

    const [selected, setSelected] = useState("");
    const [selectedID, setSelectedID] = useState(-1);
    const [success, setSuccess] = useState("");
    const [noQuiz, setNoQuiz] = useState(false);
    const getCookieValue = (cookieName) => {
    return document.cookie
      .split("; ")
      .find((row) => row.startsWith(`${cookieName}=`))
      ?.split("=")[1];
  };
    const setAnswer=(answer)=>{
        setSelectedID(answer)
      if (answer === -1) {
          setSelected("")
      }
      else if (answer === 0) {
          setSelected("You've selected answer A")
      }
      else if (answer === 1) {
          setSelected("You've selected answer B")
      }
      else if (answer === 2) {
          setSelected("You've selected answer C")
      }
      else if (answer === 3) {
          setSelected("You've selected answer D")
      }
  }
  const selectAnswer =async(answer) => {
      const session_id = getCookieValue("session_id");
      if (!session_id) return;
      try {
          const selected_answer=answer
          const instance_id=code
          const quizData={session_id,selected_answer,instance_id}
            const response = await axios.post("/api/select_answer", quizData, {
                headers: {
                    "Content-Type": "application/json",
                },
            });
        setAnswer(answer);
      } catch (error) {
        console.error("Error adding player:", error);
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
            setAnswer(-1)
            setTimeLeft(Math.round(response.data.timeleft))
        } else if (status==="question") {
            setPrequestion(false)
            setQuestion(true)
            setNoQuiz(false)
            setTimeLeft(Math.round(response.data.timeleft))
        } else if (status==="midlb") {
            setQuestion(false)
            setNoQuiz(false)
            setLb(true)
            if (response.data.result==="correct"){
                setSuccess("You were right :) +1")
            }else if (response.data.result==="no answer"){
                setSuccess("You didn't select an answer :| +0")
            }else{
                setSuccess("You were wrong :( +0")
            }
        } else if (status==="endlb") {
            setLb(false)
            setNoQuiz(false)
            setPodium(true)
        }
      } catch (error) {
          setNoQuiz(true)
          setNotStarted(false)
          setPodium(false)
          setQuestion(false)
          setPrequestion(false)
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
                <h1>See your name on screen?</h1>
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
                <h1>Question {id}</h1>
                <p>starts in {timeLeft} seconds</p>
            </div>
        )}
        {question && (
            <div>
                <h1>Question {id}: {timeLeft} seconds left</h1>
                <p>
                    <button onClick={()=>{selectAnswer(0)}}>A</button>
                    <button onClick={()=>{selectAnswer(1)}}>B</button>
                </p>
                <p>
                    <button onClick={()=>{selectAnswer(2)}}>C</button>
                    <button onClick={()=>{selectAnswer(3)}}>D</button>
                </p>
                <p>{selected}</p>
            </div>
        )}
        {lb && (
            <h1>{success}</h1>
        )}
        {podium && (
            <div>
                <h1>Are you on the podium?</h1>
                <Link to="/home"><button>go home</button></Link>
            </div>
        )}
        {noQuiz && (
            <div>
            <h1>It seems like the quiz you've joined doesnt exist</h1>
            <button onClick={()=>{statusFunc()}}>reload</button>
            </div>
        )}
      </div>
    );
}
