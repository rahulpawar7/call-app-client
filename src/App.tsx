import { BrowserRouter } from "react-router-dom";
import "./App.css";
import Routes from "./routes/RoutesPage";
import 'webrtc-adapter'; // Import adapter.js for cross-browser support

const App = () => {
  return (
    <BrowserRouter>
      <div className="app-container">
        <Routes />
      </div>
    </BrowserRouter>
  );
}

export default App;
