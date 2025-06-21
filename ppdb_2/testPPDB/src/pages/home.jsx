import React from 'react';
import Header from './Header.jsx';
import { TextBox } from "./lognup.jsx";
import { Link, useNavigate } from 'react-router-dom';
import styles from "./home.module.css";
import FriendSidebar from './FriendSidebar.jsx';
import FavoritesPanel from './FavoritesPanel';

function Home() {
    const [showJoinMenu, setShowJoinMenu] = React.useState(false);
    const [joincode, setJoincode] = React.useState("");
    const [isMobile, setIsMobile] = React.useState(false);
    const navigate = useNavigate();

    // Get session ID once and use for both sidebars
    const sessionId = React.useMemo(() => {
        return document.cookie
            .split("; ")
            .find((c) => c.startsWith("session_id="))
            ?.split("=")[1];
    }, []);

    React.useEffect(() => {
        const checkIsMobile = () => {
            setIsMobile(window.innerWidth <= 768); // You can adjust this breakpoint
        };

        checkIsMobile();

        window.addEventListener('resize', checkIsMobile);

        return () => window.removeEventListener('resize', checkIsMobile);
    }, []);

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
        <div className={styles.homeContainer}>


            <div className={styles.mainContent}>
              <Header show={true} hideSpacer={isMobile} />
                <h1>Welcome to Kahootn't!</h1>
                <div className={styles["button-container"]}>
                    <Link to="/my-quizzes">
                        <button className={`${styles.button} ${styles.manageButton}`}>
                            manage your quizzes
                        </button>
                    </Link>
                    <button
                        className={`${styles.button} ${styles.joinButton}`}
                        onClick={handleJoin}
                    >
                        join a quiz
                    </button>
                    <Link to="/browse">
                        <button className={`${styles.button} ${styles.browseButton}`}>
                            browse quizzes
                        </button>
                    </Link>
                </div>

                {showJoinMenu && (
                    <div className={styles.popup}>
                        <TextBox
                            query="code"
                            text={joincode}
                            setText={setJoincode}
                            placeholder="code"
                        />
                        <p>
                            <button
                                className={styles["cancel-button"]}
                                onClick={handleCancel}
                            >
                                cancel
                            </button>
                            <button
                                className={styles["join-button"]}
                                onClick={thecoolerhandleJoin}
                            >
                                join
                            </button>
                        </p>
                    </div>
                )}
            </div>

            <FriendSidebar sessionId={sessionId} />
            <FavoritesPanel sessionId={sessionId} />
        </div>
    );
}

export default Home;
