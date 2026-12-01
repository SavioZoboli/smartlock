// src/middlewares/auth.middleware.ts
import { Request, Response, NextFunction } from 'express';
import { verificarToken } from '../utils/jwt.utils';

export function authMiddleware(req: Request, res: Response, next: NextFunction): void {
  const token = req.cookies?.token;
  if (!token) {
    res.status(401).json({ message: 'Não autenticado' });
    return;
  }

  try {
    req.user = verificarToken(token);
    next();
  } catch {
    // Cobre token expirado, assinatura inválida, malformado, etc.
    res.status(401).json({ message: 'Sessão inválida ou expirada' });
  }
}

export function authOrSignupMiddleware(req: Request, res: Response, next: NextFunction): void {
  const cookieToken = req.cookies?.token;
  if (cookieToken) {
    try {
      req.user = verificarToken(cookieToken);
      next();
      return;
    } catch {
      // Se o cookie estiver expirado/inválido, tenta o signupToken no header Authorization
    }
  }

  const authHeader = req.headers.authorization;
  const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined;

  if (!bearerToken) {
    res.status(401).json({ message: 'Não autenticado' });
    return;
  }

  try {
    req.user = verificarToken(bearerToken);
    next();
  } catch {
    res.status(401).json({ message: 'Sessão inválida ou expirada' });
  }
}

export function handleAdmin(req:Request,res:Response,next:NextFunction){
  if(!req.user || !req.user.is_admin){
    return res.status(401).json({message:"Sem permissão para a operação informada"})
  }
  next();
}