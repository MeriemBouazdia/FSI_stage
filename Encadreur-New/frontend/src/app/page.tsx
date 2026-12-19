"use client";
import {useEffect} from "react";
import {getSession,goToWorkspace,goToLogin} from "../../../../shared/auth-client.mjs";
export default function WorkspaceEntry(){useEffect(()=>{getSession().then(goToWorkspace).catch(goToLogin)},[]);return null;}
