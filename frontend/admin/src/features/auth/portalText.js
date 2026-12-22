import {useEffect,useState} from "react";
export const strings={
 fr:{login:"Connexion",email:"E-mail",password:"Mot de passe",submit:"Se connecter",wait:"Veuillez patienter…",register:"Inscription étudiant",name:"Nom et prénom",number:"Matricule",level:"Niveau",department:"Département",choose:"Sélectionnez un département",create:"Créer mon compte",home:"Accueil",title:"Gestion des stages universitaires",desc:"Une plateforme unique pour les étudiants, encadrants, responsables et administrateurs.",error:"Connexion impossible. Vérifiez vos identifiants."},
 en:{login:"Sign in",email:"Email",password:"Password",submit:"Sign in",wait:"Please wait…",register:"Student registration",name:"Full name",number:"Student number",level:"Degree level",department:"Department",choose:"Select a department",create:"Create my account",home:"Home",title:"University internship management",desc:"One platform for students, supervisors, coordinators and administrators.",error:"Unable to sign in. Check your credentials."},
 ar:{login:"تسجيل الدخول",email:"البريد الإلكتروني",password:"كلمة المرور",submit:"دخول",wait:"يرجى الانتظار…",register:"تسجيل طالب",name:"الاسم الكامل",number:"رقم التسجيل",level:"المستوى",department:"القسم",choose:"اختر القسم",create:"إنشاء الحساب",home:"الرئيسية",title:"إدارة التربصات الجامعية",desc:"منصة موحدة للطلبة والمؤطرين والمسؤولين والإدارة.",error:"تعذر تسجيل الدخول. تحقق من بياناتك."}
};
export function usePortalPreferences(){
 const [lang,setLang]=useState(()=>strings[localStorage.getItem("appLang")]?localStorage.getItem("appLang"):"fr");
 const [dark,setDark]=useState(()=>localStorage.getItem("appDarkMode")==="true");
 useEffect(()=>{localStorage.setItem("appLang",lang); localStorage.setItem("appDarkMode",String(dark));document.documentElement.lang=lang;document.documentElement.dir=lang==="ar"?"rtl":"ltr";document.documentElement.dataset.theme=dark?"dark":"light";},[lang,dark]);
 return {lang,setLang,dark,setDark,t:strings[lang]};
}
