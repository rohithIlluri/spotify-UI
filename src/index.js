import React from 'react';
import ReactDOM from 'react-dom';
import './theme.css';
import './index.css';
import App from './App';
import { BrowserRouter as Router } from 'react-router-dom';
import reportWebVitals from './reportWebVitals';
import { DataLayer } from "./DataLayer";
import { intialState } from './reducer';
import reducer from "./reducer";

ReactDOM.render(
  <React.StrictMode>
    <Router>
      <DataLayer intialState={intialState}
       reducer={reducer} >
        <App />
      </DataLayer>
    </Router>
  </React.StrictMode>,
  document.getElementById('root')
);

// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
reportWebVitals();
