import Header from './Header.jsx'
import React from 'react';
import {TextBox} from "./lognup.jsx";
import {Link, useNavigate} from 'react-router-dom';
import styles from "./Profile.module.css";

function Home() {
    const [showJoinMenu, setShowJoinMenu] = React.useState(false);
    const handleJoin = () => {
        setShowJoinMenu(true);
    };
    const navigate = useNavigate();
    const [joincode, setJoincode] = React.useState("");
    const thecoolerhandleJoin = () => {
        setShowJoinMenu(false);
        let code=`/join/${joincode}`
        navigate(code)
    };
    const handleCancel = () => {
        setShowJoinMenu(false);
        setJoincode("");
    };
    return (
    <div>
      <Header />
      <h1>Welcome to Kahootn't!</h1>
      <p>
      <Link to="/manager"><button>manage your quizzes</button></Link>   <button onClick={handleJoin}>join a quiz</button>   <Link to="/browse"><button>browse quizzes</button></Link>
          {showJoinMenu && (
              <div className={styles["popup"]}>
                  <TextBox query="code" text={joincode} setText={setJoincode} placeholder="code" />
                  <p><button onClick={handleCancel}>cancel</button> <button onClick={thecoolerhandleJoin}>join</button></p>
              </div>
          )}
      </p>
      <p>Go to <Link to="/links">the links page</Link></p>
    </div>
  );
}

export default Home;
