import { Request, Response, NextFunction } from 'express';

type Schema = {
  body?: any;
  query?: any;
  params?: any;
};

export const validate = (schema: Schema) =>
  (req: Request, _res: Response, next: NextFunction) => {
    try {
      if (schema.body) req.body = schema.body.parse(req.body);
      if (schema.query) req.query = schema.query.parse(req.query);
      if (schema.params) req.params = schema.params.parse(req.params);
      next();
    } catch (e) { next(e); }
  };
