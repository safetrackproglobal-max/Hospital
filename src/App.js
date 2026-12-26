import React from 'react';
import { BrowserRouter, Route, Switch } from 'react-router-dom';
import { ConfigProvider } from 'antd';
import { SessionProvider } from './lib/session';
import { AcceptInvite, ForgotPassword, Login, ResetPassword, Signup, VerifyEmail } from './pages/AuthPages';
import { Contact, Features, Landing, SecurityPublic, SolutionPage, SOLUTIONS } from './pages/PublicPages';
import AppArea from './pages/AppPages';
import SpeakUpPublic from './pages/SpeakUpPublic';

export default function App() {
  return (
    <ConfigProvider theme={{ token: { colorPrimary: '#0b5cab', borderRadius: 8, fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif' } }}>
      <BrowserRouter>
        <SessionProvider>
          <Switch>
            <Route exact path="/"><Landing /></Route>
            <Route path="/features"><Features /></Route>
            <Route path="/security"><SecurityPublic /></Route>
            <Route path="/contact"><Contact /></Route>
            <Route path="/speak-up/:token"><SpeakUpPublic /></Route>
            {Object.keys(SOLUTIONS).map((k) => <Route key={k} path={`/${k}`}><SolutionPage slug={k} /></Route>)}
            <Route path="/signup"><Signup /></Route>
            <Route path="/login"><Login /></Route>
            <Route path="/verify-email"><VerifyEmail /></Route>
            <Route path="/accept-invite"><AcceptInvite /></Route>
            <Route path="/forgot-password"><ForgotPassword /></Route>
            <Route path="/reset-password"><ResetPassword /></Route>
            <Route path="/app"><AppArea /></Route>
            <Route><Landing /></Route>
          </Switch>
        </SessionProvider>
      </BrowserRouter>
    </ConfigProvider>
  );
}
