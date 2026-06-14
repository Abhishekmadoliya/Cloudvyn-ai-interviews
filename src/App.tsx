import './index.css'
import { BrowserRouter, Routes, Route } from "react-router-dom"
import { InterviewPage } from "./pages/InterviewV2"
import { CollectContextPage } from "./pages/CollectContextPage"
import { Toaster } from "sonner"
import { PreInterviewSetupPage } from './pages/PreInterviewSetup'
import { CandidateInterviewPage } from './pages/CandidateInterview/CandidateInterview'
import SessionError from './pages/sessionError'


export function App() {


  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<CollectContextPage />} />
        <Route path="/interview/:interviewId" element={<InterviewPage />} />
        <Route path='/pre-interview-setup' element={<PreInterviewSetupPage />} />

        {/* real interview page */}
        <Route path='/interview/session/:sessionId' element={<CandidateInterviewPage />} />
        <Route path='/session/:sessionStatus' element={<SessionError />}></Route>
      </Routes>
      <Toaster position="top-right" />
    </BrowserRouter>
  )
}