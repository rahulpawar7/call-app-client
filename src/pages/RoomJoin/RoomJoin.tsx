import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import sockets from "../../constants/socket";
import "./RoomJoin.scss";

const RoomJoin = () => {
  const roomRef: React.MutableRefObject<any> = useRef();
  const userRef: React.MutableRefObject<any> = useRef();
  const [err, setErr] = useState(false);
  const [errMsg, setErrMsg] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    sockets.on("FE-error-user-exist", ({ error }) => {
      if (!error) {
        const roomName = roomRef?.current?.value;
        const userName = userRef?.current?.value;

        sessionStorage.setItem("user", userName);
        navigate(`/room/${roomName}`);
      } else {
        setErr(error);
        setErrMsg("User name already exist");
      }
    });
  }, [navigate]);

  const clickJoin = () => {
    const roomName = roomRef?.current?.value;
    const userName = userRef?.current?.value;

    if (!roomName || !userName) {
      setErr(true);
      setErrMsg("Enter Room Name or User Name");
    } else {
      console.log("userName", userName, roomName);
      sockets.emit("BE-check-user", { roomId: roomName, userName });
    }
  };

  return (
    <div className="main-container">
      <div className="container-row">
        <label htmlFor="roomName">Room Name</label>
        <input type="text" id="roomName" ref={roomRef} />
      </div>
      <div className="container-row">
        <label htmlFor="userName">User Name</label>
        <input type="text" id="userName" ref={userRef} />
      </div>
      <button onClick={() => clickJoin()} className="join-button">
        {" "}
        Join{" "}
      </button>
      {err ? <label className="error">{errMsg}</label> : null}
    </div>
  );
};

export default RoomJoin;
