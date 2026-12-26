import jwt from 'jsonwebtoken';
import { randomBytes } from 'node:crypto';
import { HttpError } from './errors.js';
const secret = process.env.JWT_SECRET || (process.env.NODE_ENV==='production' ? '' : randomBytes(32).toString('hex'));
if(!secret || (process.env.NODE_ENV==='production' && secret.length<32)) throw new Error('Set a strong JWT_SECRET (at least 32 characters).');
export function signToken(user) {
  return jwt.sign({sub:String(user.id)},secret,{expiresIn:'2h',algorithm:'HS256'});
}
export function optionalAuth(req,res,next) {
  const header=req.get('Authorization');
  if(!header) return next();
  try {
    if(!header.startsWith('Bearer ')) throw new Error('Invalid header');
    req.userId=Number(jwt.verify(header.slice(7),secret,{algorithms:['HS256']}).sub);
    if(!Number.isInteger(req.userId) || req.userId<1) throw new Error('Invalid subject');
    next();
  } catch { next(new HttpError(401,'Session expired or invalid. Please sign in again.')); }
}
export function requireAuth(req,res,next) {
  if(!req.userId) return next(new HttpError(401,'Please sign in first.'));
  next();
}
