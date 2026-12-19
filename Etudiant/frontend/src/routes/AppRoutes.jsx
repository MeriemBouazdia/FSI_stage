import React,{useMemo} from 'react';
import StudentDashboard from '../pages/student/StudentDashboard';
import {createStudentApi} from '../services/studentApi';
export default function AppRoutes({authLoading,currentUser,t,lang,darkMode,setDarkMode,onLogout}) {
 const api=useMemo(()=>createStudentApi(currentUser),[currentUser]);
 if(authLoading||!currentUser)return <div className="student-loading-box" role="status">Vérification de la session...</div>;
 return <StudentDashboard user={currentUser} t={t} lang={lang} darkMode={darkMode} onToggleDarkMode={()=>setDarkMode(v=>!v)} onLogout={onLogout} api={api}/>;
}
