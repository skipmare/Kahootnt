import React, { useEffect } from "react";
import Header from "./Header";
import axios from "axios";
import {useNavigate, useParams} from "react-router-dom";
import styles from "./Profile.module.css";
import {} from "./Header.jsx";

export default function Profile() {
      const [showDeleteConfirmation, setShowDeleteConfirmation] = React.useState(false);
      const [showResetConfirmation, setShowResetConfirmation] = React.useState(false);
      const [isEditing, setIsEditing] = React.useState(false);
      const [passwordError, setPasswordError] = React.useState("");
      const [emailError, setEmailError] = React.useState("");
      const [usernameError, setUsernameError] = React.useState("");
      const navigate = useNavigate();
      const [keepQuizzes, setKeepQuizzes] = React.useState(false);  // state to track the checkbox
      let {username} = useParams();
      const [ownProfile, setOwnProfile] = React.useState(false);
      const [twofa, setTwoFA] = React.useState(false);
      const [invites, setInvites] = React.useState(0);
      const [userSettings, setUserSettings] = React.useState({
          invites: 0,
          twofa: false
      })
      const [userStats, setUserStats] = React.useState({
          username: "",
          email: "",
          gamesPlayed: 0,
          gamesWon: 0,
          winRate: "0%",
          correctAnswers: 0
      });

      const [editableInfo, setEditableInfo] = React.useState({
          username: userStats.username,
          email: userStats.email,
          currentPassword: "",
          password: "",
          confirmPassword: ""
        });

    const leftArrow=()=>{
        if(invites===0){return;}
        else if(invites===1){
            setInvites(0)
        }else if(invites===2){
            setInvites(1)
        }
    }
    const rightArrow=()=>{
        if(invites===2){return;}
        else if(invites===1){
            setInvites(2)
        }else if(invites===0){
            setInvites(1)
        }
    }
      const getCookieValue = (cookieName) => {
    return document.cookie
      .split("; ")
      .find((row) => row.startsWith(`${cookieName}=`))
      ?.split("=")[1];
  };

  //   useEffect(() => {
  //   // redirect to profile page if no username is provided
  //   const performRedirect = async () => {
  //     if (!username) {
  //       const session_id = getCookieValue("session_id");
  //       if (!session_id) {
  //         navigate('/login');
  //         return;
  //       }
  //       try {
  //         const user_response = await axios.get(`/api/get_user?session_id=${session_id}`);
  //         if (user_response.status === 200) {
  //           navigate('/profile/' + user_response.data.username, { replace: true });
  //         }
  //       } catch (error) {
  //         console.error("Error fetching user data for redirect:", error);
  //       }
  //     }
  //   };
  //   performRedirect();
  // }, [navigate, username]); // Rerun if navigate function changes or if username param changes

      useEffect(() => {
        const updateHeaderHeight = () => {
          const header = document.querySelector('header');
          if (header) {
            const height = header.offsetHeight;
            document.documentElement.style.setProperty('--header-height', `${height}px`);
          }
        };

        updateHeaderHeight();
        window.addEventListener('resize', updateHeaderHeight);

        return () => window.removeEventListener('resize', updateHeaderHeight);
      }, []);

      useEffect(() => {
        // Fetch user data from the backend
        const fetchUserData = async () => {

         const session_id = getCookieValue("session_id");
         if (!session_id) {
           navigate('/login');
           return;
         }
         if (!username) {
           setOwnProfile(true);
           try {
             const user_response = await axios.get(`/api/get_user?session_id=${session_id}`);
             if (user_response.status === 200) {
               username = user_response.data.username;
             }
           } catch (error) {
             console.error("Error fetching username", error);
             return;
           }
         } else {
            setOwnProfile(false);
         }

         try {
            const response = await axios.get(`/api/get_statistics?username=${username}`);
            const data = response.data;
            const response2 = await axios.get(`/api/get_user?session_id=${session_id}`);
            const data2 = response2.data;
            const response3 = await axios.get(`/api/get_settings?session_id=${session_id}`);
            const data3 = response3.data;
            if (response.status === 200 && response2.status === 200) {
              setUserStats({
                username: data2.username,
                email: data2.email,
                gamesPlayed: data.quizzes_played,
                gamesWon: data.quizzes_won,
                winRate: data.quizzes_played === 0 ? "0%" : (data.quizzes_won / data.quizzes_played * 100).toFixed(2) + "%",
                correctAnswers: data.correct_answers,
              });

              setEditableInfo({
                  username: data2.username,
                  email: data2.email,
                  currentPassword: "",
                  password: "",
                  confirmPassword: ""
                });

              setTwoFA(data3.twofa)
              setInvites(data3.invites)
              if(data3.invites===0){setInviteText("noone")}
              if(data3.invites===0){setInviteText("friends")}
              if(data3.invites===0){setInviteText("everyone")}
              setUserSettings({
                  invites: data3.invites,
                  twofa: data3.twofa
              })
            } else {
              console.error("Failed to fetch user data:", data.message);
            }
          } catch (error) {
            console.error("Error fetching user data:", error);
          }
        };

        fetchUserData();
      }, [navigate, username]);

      const handleLeave = () => {
        window.close()
      };

      const handleDeleteAccount = () => {
        setShowDeleteConfirmation(true);
      };

      const confirmDelete = async () => {
  const session_id = getCookieValue("session_id");
  if (!session_id) return;

  try {
    let response;
    if (keepQuizzes) {
      // If keeping quizzes, make an additional API call to keep the quizzes before deleting
      response = await axios.delete(`/api/keep_quizzes_delete?session_id=${session_id}`);
      if (response.status === 200) {
        console.log("Quizzes retained and account deleted");
      }
    } else {
      response = await axios.delete(`/api/delete_user?session_id=${session_id}`);
      if (response.status === 200) {
        console.log("Account deleted");
      }
    }

    // Navigate to login after account deletion
    navigate("/login");

  } catch (error) {
    console.error("Error during account deletion:", error);
  }

  setShowDeleteConfirmation(false);
};


      const handleEdit = () => {
        console.log("Editing profile");
        setIsEditing(true);
      };

      const handleInputChange = (field, value) => {
        setEditableInfo({
          ...editableInfo,
          [field]: value
        });
      };

      const cancelEdit = () => {
        console.log("Cancel edit");
        setIsEditing(false);
        setEditableInfo({
          username: userStats.username,
          email: userStats.email,
          password: "",
          confirmPassword: ""
        })
        setPasswordError("");
        setEmailError("");
        setUsernameError("");
        setInvites(userSettings.invites)
        setTwoFA(userSettings.twofa)
      };

      const handleSave = async () => {
  if (!validateUsername(editableInfo.username)) return;
  if (!validateEmail(editableInfo.email)) return;
  if (!validatePassword(editableInfo.password, editableInfo.confirmPassword)) return;

  // If user is changing password, validate current password
  if (editableInfo.password.length > 0) {
    if (!editableInfo.currentPassword) {
      setPasswordError("Please enter your current password to set a new one.");
      return;
    }

    const session_id = getCookieValue("session_id");

    try {
      const checkResponse = await axios.get(
        `/api/check_current_password?session_id=${session_id}&password=${editableInfo.currentPassword}`
      );

      if (checkResponse.status !== 200) {
        setPasswordError("Current password is incorrect.");
        return;
      }
    } catch (err) {
      console.error("Password verification failed:", err);
      setPasswordError("Failed to verify current password.");
      return;
    }
  }

  // Reset errors and prepare data
  setEditableInfo(prevInfo => ({
    ...prevInfo,
    password: "",
    confirmPassword: ""
  }));
  setPasswordError("");
  setEmailError("");

  const session_id = getCookieValue("session_id");
  if (!session_id) return;

  try {
    // Check if the username already exists (excluding current)
    const usernameCheckResponse = await axios.get(
      `/api/check_username?username=${editableInfo.username}&session_id=${session_id}`
    );
    if (usernameCheckResponse.status === 200 && usernameCheckResponse.data.exists) {
      alert("This username is already taken. Please choose another one.");
      return;
    }

    // ✅ Check if the email already exists (excluding current)
    const emailCheckResponse = await axios.get(
      `/api/check_email?email=${editableInfo.email}&session_id=${session_id}`
    );
    if (emailCheckResponse.status === 200 && emailCheckResponse.data.exists) {
      alert("This email is already in use. Please choose another one.");
      return;
    }

    // Proceed to update
    const response = await axios.put(`/api/update_user?session_id=${session_id}`, {
      username: editableInfo.username,
      email: editableInfo.email,
      password: editableInfo.password || undefined,
      twofa: twofa,
      invites: invites
    });

    if (response.status === 200) {
      setUserStats(prevStats => ({
        ...prevStats,
        username: editableInfo.username,
        email: editableInfo.email,
      }));
      localStorage.setItem('cachedName', editableInfo.username);
      if (editableInfo.password) {
        console.log("Password updated");
      }
      console.log("Profile updated:", editableInfo);
    } else {
      console.error("Failed to update user:", response.data.message);
    }
  } catch (error) {
    console.error("Error during profile update:", error);
  }

  setIsEditing(false);
};





      const handleResetStats = () => {
        setShowResetConfirmation(true);
      };

      const confirmReset = async () => { /* ask for current password, also with editing password */

        const session_id = getCookieValue("session_id");
        if (!session_id) return;

        const resetStatsCheckResponse = await axios.post(
          `/api/reset_statistics/${session_id}`
        );

        if (resetStatsCheckResponse.status !== 200) {
          console.error("Failed to reset statistics:", resetStatsCheckResponse.data.message);
          return;
        }

        setUserStats(prevStats => ({
          ...prevStats,
          gamesPlayed: 0,
          gamesWon: 0,
          winRate: "0%",
          correctAnswers: 0
        }));

        console.log("Statistics reset successfully");

        setShowResetConfirmation(false);
      };

      const validateUsername = (username) => {
        if (username.length < 4) {
          setUsernameError("Username must be at least 4 characters long!")
          return false;
        }
        else if (username.length > 15) {
          setUsernameError("Username must be less than 15 characters long!")
          return false;
        }
        else {
          setUsernameError("")
          return true;
        }
      }

      const validateEmail = (email) => {
        if (!email.includes("@")||!email.includes(".")){
          setEmailError("Email must contain \"@\" and \".\"")
          return false;
        } else {
          setEmailError("")
          return true;
        }
      };

      const validatePassword = (password, confirmPassword) => {
        if (password.length === 0) {
          setPasswordError("")
          return true;
        }
        else if (password.length < 8) {
          setPasswordError("Password must be at least 8 characters long!")
          return false;
        }
        else if (password.length > 20) {
          setPasswordError("Password must be less than 20 characters long!")
          return false;
        }
        else if (!(password.includes("0")||password.includes("1")
          ||password.includes("2")||password.includes("3")
          ||password.includes("4")||password.includes("5")
          ||password.includes("6")||password.includes("7")
          ||password.includes("8")||password.includes("9"))) {
            setPasswordError("Password must contain a number!")
            return false;
        }
        else if (password.includes(" ")) {
          setPasswordError("Password must not contain spaces!")
          return false ;
        }
        else if (!(password.includes("&")||password.includes("-")
          ||password.includes("!")||password.includes("{")
          ||password.includes("}")||password.includes("@")
          ||password.includes("/")||password.includes("\\")
          ||password.includes("(")||password.includes(")")
          ||password.includes("$")||password.includes("%")
          ||password.includes(".")||password.includes("\'"))) {
          setPasswordError("Password must one of the special characters: !, {, }, (, ), -, @, /, \\, ., &, $, %")
          return false;
        }
        else if (password !== confirmPassword) {
          setPasswordError("Passwords don't match!")
          return false;
        }
        else {
          setPasswordError("")
          return true;
        }
      }
  const larry="<"
  const rarry=">"
      return (
  <div className={styles.profilePageWrapper}>

    {ownProfile? (
      <Header show={true} hideSpacer={true} />
    ) : (
      <Header show={false} hideSpacer={true} />
    )}

    <main className={styles["profile-container"]}>
      {ownProfile ? (
        <h1 className={styles["profile-heading"]}>Hello {userStats.username}!</h1>
      ) : (
        <h1 className={styles["profile-heading"]}>{username}'s profile!</h1>
      )}
      <div className={styles["boxes-container"]}>
        {ownProfile? (
          <div className={styles["settings-box"]}>
            <h2>Settings</h2>

            <div className={styles["settings-list"]}>
              {/* Username */}
              <div className={styles["settings-item"]}>
                <span className={styles["settings-label"]}>Username</span>
                {isEditing ? (
                  <input
                    type="text"
                    value={editableInfo.username}
                    onChange={(e) => handleInputChange("username", e.target.value)}
                    className={styles["settings-value"]}
                  />
                ) : (
                  <span className={styles["settings-value"]}>{userStats.username}</span>
                )}
              </div>
              {isEditing && usernameError && (
                <div className={styles["settings-item"]} style={{ color: "red" }}>
                  {usernameError}
                </div>
              )}

              {/* Email */}
              <div className={styles["settings-item"]}>
                <span className={styles["settings-label"]}>Email</span>
                {isEditing ? (
                  <input
                    type="email"
                    value={editableInfo.email}
                    onChange={(e) => handleInputChange("email", e.target.value)}
                    className={styles["settings-value"]}
                  />
                ) : (
                  <span className={styles["settings-value"]}>{userStats.email}</span>
                )}
              </div>
              {isEditing && emailError && (
                <div className={styles["settings-item"]} style={{ color: "red" }}>
                  {emailError}
                </div>
              )}

              {/* Current Password */}
              <div className={styles["settings-item"]}>
                <span className={styles["settings-label"]}>Password</span>
                {isEditing ? (
                  <input
                    type="password"
                    value={editableInfo.currentPassword}
                    onChange={(e) => handleInputChange("currentPassword", e.target.value)}
                    placeholder="Enter current password"
                    className={styles["settings-value"]}
                  />
                ) : (
                  <span className={styles["settings-value"]}>●●●●●●●●●●●●●●●</span>
                )}
              </div>

                {/* New Password */}
              {isEditing && (
                <div className={styles["settings-item"]}>
                  <span className={styles["settings-label"]}>New Password</span>
                  <input
                    type="password"
                    value={editableInfo.password}
                    onChange={(e) => handleInputChange("password", e.target.value)}
                    placeholder="New password"
                    className={styles["settings-value"]}
                  />
                </div>
              )}

              {/* Confirm Password */}
              {isEditing && (
                <div className={styles["settings-item"]}>
                  <span className={styles["settings-label"]}>Confirm New Password</span>
                  <input
                    type="password"
                    value={editableInfo.confirmPassword}
                    onChange={(e) => handleInputChange("confirmPassword", e.target.value)}
                    placeholder="Confirm new password"
                    className={styles["settings-value"]}
                  />
                </div>
              )}

              {/* Password Error */}
              {isEditing && passwordError && (
                <div className={styles["settings-item"]} style={{ color: "red" }}>
                  {passwordError}
                </div>
              )}

              {/* 2FA */}
              <div className={styles["settings-item"]}>
                <span className={styles["settings-label"]}>2FA</span>
                {isEditing ? (
                    <div className={styles["toggle"]}>
                        <label className="switch">
                            <input
                                type="checkbox"
                                checked={twofa}
                                onChange={() => setTwoFA(!twofa)}
                            />
                            <span className="slider"></span>
                        </label>
                    </div>
                ) : (
                  <span className={styles["settings-value"]}>{twofa ? (<span>enabled</span>):(<span>disabled</span>)}</span>
                )}
              </div>

              {/* colalb invites */}
              <div className={styles["settings-item"]}>
                <span className={styles["settings-label"]}>get collab invites from </span>
                {isEditing && invites===0 && (
                    <button style={{backgroundColor: "grey", padding: "0.4em 0.8em"}}>{larry}</button>
                )}
                {isEditing && invites!==0 && (
                    <button style={{padding: "0.4em 0.8em"}} onClick={leftArrow} >{larry}</button>
                )}
                {invites===0 && (<span>noone</span>)}
                {invites===1 && (<span>friends</span>)}
                {invites===2 && (<span>everyone</span>)}
                {isEditing && invites===2 && (
                    <button style={{backgroundColor: "grey", padding: "0.4em 0.8em"}}>{rarry}</button>
                )}
                {isEditing && invites!==2 && (
                    <button style={{padding: "0.4em 0.8em"}} onClick={rightArrow} >{rarry}</button>
                )}
              </div>
            </div>

            {!isEditing ? (
              <button
                className={`${styles["button"]} ${styles["yellow-btn"]}`}
                onClick={handleEdit}
              >
                ✏️ Edit
              </button>
            ) : (
              <div className={styles["edit-buttons"]}>
                <button
                  className={`${styles["button"]} ${styles["green-btn"]}`}
                  onClick={handleSave}
                >
                  ✅ Save
                </button>
                <button
                  className={`${styles["button"]} ${styles["blue-btn"]}`}
                  onClick={cancelEdit}
                >
                  ❌ Cancel
                </button>
              </div>
            )}
          </div>
        ): null}

        {/* Stats Box */}
        <div className={styles["stats-box"]}>
          <h2>Stats</h2>
          <div className={styles["stats-grid"]}>
            <div className={styles["stat-item"]}>
              <span className={styles["stat-label"]}>Games Played</span>
              <span className={styles["stat-value"]}>{userStats.gamesPlayed}</span>
            </div>
            <div className={styles["stat-item"]}>
              <span className={styles["stat-label"]}>Games Won</span>
              <span className={styles["stat-value"]}>{userStats.gamesWon}</span>
            </div>
            <div className={styles["stat-item"]}>
              <span className={styles["stat-label"]}>Win Rate</span>
              <span className={styles["stat-value"]}>{userStats.winRate}</span>
            </div>
            <div className={styles["stat-item"]}>
              <span className={styles["stat-label"]}>Correct Answers</span>
              <span className={styles["stat-value"]}>{userStats.correctAnswers}</span>
            </div>
          </div>
          {ownProfile ? (
            <button
              onClick={handleResetStats}
              className={`${styles["button"]} ${styles["red-btn"]}`}
            >
              🗑️ Reset Stats
            </button>
            ): null}
        </div>
      </div>

      {/* Delete Account and Leave button */}
      {ownProfile ? (
        <button
          onClick={handleDeleteAccount}
          className={`${styles["button"]} ${styles["red-btn"]}`}
        >
          🗑️ Delete Account
        </button>
      ) : (
        <button
          onClick={handleLeave}
          className={`${styles["button"]} ${styles["red-btn"]}`}
        >
          🚪 Leave
        </button>
      )}

      {/* Delete Confirmation Popup */}
      {showDeleteConfirmation && (
  <div className={styles["popup"]}>
    <p>Are you sure you want to delete your account? This action cannot be undone.</p>

    <label className={styles["checkbox-label"]}>
      <input
        type="checkbox"
        checked={keepQuizzes}
        onChange={(e) => setKeepQuizzes(e.target.checked)}
      />
      Keep created quizzes
    </label>

    <div className={styles["popup-buttons"]}>
      <button
        className={`${styles["button"]} ${styles["red-btn"]}`}
        onClick={confirmDelete}
      >
        Yes, Delete
      </button>
      <button
        className={styles["button"]}
        onClick={() => setShowDeleteConfirmation(false)}
      >
        Cancel
      </button>
    </div>
  </div>
)}



      {/* Reset Stats Confirmation Popup */}
      {showResetConfirmation && (
        <div className={styles["popup"]}>
          <p>Are you sure you want to reset your statistics? This action cannot be undone.</p>
          <button className={`${styles["button"]} ${styles["red-btn"]}`} onClick={confirmReset}>
            Yes, Reset
          </button>
          <button className={styles.button} onClick={() => setShowResetConfirmation(false)}>
            Cancel
          </button>
        </div>
      )}
    </main>
  </div>
);
}
