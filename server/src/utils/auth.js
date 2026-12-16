import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';

export const hashPassword = (plain) => bcrypt.hashSync(plain, 10);
export const checkPassword = (plain, hash) => bcrypt.compareSync(plain, hash);
export const signToken = (user) =>
  jwt.sign({ id: user.id, username: user.username }, config.jwtSecret, { expiresIn: config.jwtExpires });
