import bcrypt from 'bcryptjs';
import { getDb } from '../db/index.js';
import { HttpError } from '../middleware/errors.js';
import { signToken } from '../middleware/auth.js';
function credentials(body,register) {
  const email=typeof body?.email==='string'?body.email.trim().toLowerCase():'';
  const password=body?.password;
  const name=typeof body?.name==='string'?body.name.trim():'';
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>150||typeof password!=='string'||Buffer.byteLength(password)>72||password.length<1)
    throw new HttpError(400,'Enter a valid email and password.');
  if(register&&(name.length<2||name.length>60||password.length<8)) throw new HttpError(400,'Name: 2–60 characters. Password: at least 8 characters.');
  return {email,password,name};
}
export async function register(req,res) {
  const {email,password,name}=credentials(req.body,true);
  const db=await getDb();
  const hash=await bcrypt.hash(password,10);
  const {rows}=await db.query('INSERT INTO users(name,email,password_hash) VALUES($1,$2,$3) RETURNING id,name,email',[name,email,hash]);
  res.status(201).json({user:rows[0],token:signToken(rows[0])});
}
export async function login(req,res) {
  const {email,password}=credentials(req.body,false);
  const db=await getDb();
  const {rows}=await db.query('SELECT id,name,email,password_hash FROM users WHERE email=$1',[email]);
  const row=rows[0];
  if(!row||!await bcrypt.compare(password,row.password_hash)) throw new HttpError(401,'Incorrect email or password.');
  const {id,name}=row;
  const user={id,name,email};
  res.json({user,token:signToken(user)});
}
export async function me(req,res) {
  const {rows}=await (await getDb()).query('SELECT id,name,email FROM users WHERE id=$1',[req.userId]);
  if(!rows[0]) throw new HttpError(401,'Account not found.');
  res.json(rows[0]);
}
