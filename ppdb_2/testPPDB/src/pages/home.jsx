import Header from './Header.jsx'
import React from 'react';
import { TextBox } from "./lognup.jsx";
import { Link, useNavigate } from 'react-router-dom';
import styles from "./home.module.css";

function Home() {
    const [showJoinMenu, setShowJoinMenu] = React.useState(false);
    const [joincode, setJoincode] = React.useState("");
    const navigate = useNavigate();

    const handleJoin = () => {
        setShowJoinMenu(true);
    };
    const thecoolerhandleJoin = () => {
        setShowJoinMenu(false);
        let code = `/join/${joincode}`;
        navigate(code);
    };
    const handleCancel = () => {
        setShowJoinMenu(false);
        setJoincode("");
    };

    return (
        <div>
            <Header />
            <h1>Welcome to Kahootn't!</h1>
            <div className={styles["button-container"]}>
                <Link to="/my-quizzes"><button className={styles.button}>manage your quizzes</button></Link>
                <button className={styles.button} onClick={handleJoin}>join a quiz</button>
                <Link to="/browse"><button className={styles.button}>browse quizzes</button></Link>
            </div>
            {showJoinMenu && (
                <div className={styles.popup}>
                    <TextBox query="code" text={joincode} setText={setJoincode} placeholder="code" />
                    <p>
                        <button className={styles["cancel-button"]} onClick={handleCancel}>cancel</button>
                        <button className={styles["join-button"]} onClick={thecoolerhandleJoin}>join</button>
                    </p>
                </div>
            )}
            <p>Go to <Link to="/links">the links page</Link></p>
        </div>
    );
}

export default Home;