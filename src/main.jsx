import React from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/jost/latin-400.css";
import "@fontsource/jost/latin-500.css";
import "@fontsource/bodoni-moda/latin-500-italic.css";
import "@fontsource/nothing-you-could-do/latin-400.css";
import "@fontsource/six-caps/latin-400.css";
import "@fontsource/bagel-fat-one/latin-400.css";
import "@fontsource/limelight/latin-400.css";
import "@fontsource/unifrakturcook/latin-700.css";
import "@fontsource/vt323/latin-400.css";
import "./styles.css";
import App from "./App.jsx";

/* If something breaks, say so instead of showing a blank page. */
class Safety extends React.Component {
  state = { broke: false };
  static getDerivedStateFromError() { return { broke: true }; }
  render() {
    if (!this.state.broke) return this.props.children;
    return <main className="oops"><h1>Something broke</h1><p>Sorry about that. Your photos never left this device.</p><button type="button" className="btn solid" onClick={() => location.reload()}>Start again</button></main>;
  }
}
createRoot(document.getElementById("root")).render(<Safety><App /></Safety>);
