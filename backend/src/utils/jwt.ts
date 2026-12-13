import jwt, { type SignOptions } from 'jsonwebtoken';
import { env } from '../config/env';
import { USER_ROLES, type UserRole } from '../constants';

const JWT_ALGORITHM = 'HS256';
const JWT_ISSUER = 'insthink-api';
const JWT_AUDIENCE = 'insthink-web';

export interface JwtPayload {
  id: string;
  role: UserRole;
}

export const signToken = (id: string, role: UserRole): string => {
  const payload: JwtPayload = { id, role };
  const options: SignOptions = {
    algorithm: JWT_ALGORITHM,
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
    expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
  };
  return jwt.sign(payload, env.JWT_SECRET, options);
};

export const verifyToken = (token: string): JwtPayload => {
  const decoded = jwt.verify(token, env.JWT_SECRET, {
    algorithms: [JWT_ALGORITHM],
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
  });

  if (
    typeof decoded === 'string' ||
    typeof decoded.id !== 'string' ||
    !USER_ROLES.includes(decoded.role as UserRole)
  ) {
    throw new Error('Invalid token payload');
  }

  return { id: decoded.id, role: decoded.role as UserRole };
};
