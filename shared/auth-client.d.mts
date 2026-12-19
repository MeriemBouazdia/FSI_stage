export interface User { id:number; nom:string; email:string; role:string; dbRole:string; [key:string]:unknown }
export function destination(user:User|null):string;
export function authRequest(path:string,method?:string,body?:unknown):Promise<any>;
export function getSession():Promise<User>;
export function login(email:string,password:string):Promise<{user:User}>;
export function register(data:unknown):Promise<{user:User}>;
export function logout():Promise<void>;
export function changePassword(current:string,next:string):Promise<unknown>;
export function goToWorkspace(user:User|null):void;
export function goToLogin():void;
