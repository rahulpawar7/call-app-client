import React from "react";
import { Route, Routes } from "react-router-dom";
import RoomJoin from "../pages/RoomJoin/RoomJoin";
import Room from "../pages/Room/Room";

const RoutesPage = () => {
  return (
    <Routes>
      <Route path="/" element={<RoomJoin />} />
      <Route path="/room/:roomId" element={<Room />} />
    </Routes>
  );
};

export default RoutesPage;
