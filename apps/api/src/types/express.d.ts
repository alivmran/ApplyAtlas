declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email: string;
        planTier: 'FREE' | 'PRO';
      };
    }
  }
}

export {};
