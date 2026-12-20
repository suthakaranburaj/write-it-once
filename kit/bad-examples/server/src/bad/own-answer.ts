// expect: no-restricted-syntax
import type { Request, Response } from 'express';

export function sayHello(_request: Request, response: Response): void {
  response.status(200).json({ hello: 'world' });
}
