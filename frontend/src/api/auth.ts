import client from './client';

export interface User {
  id: string;
  email: string;
  name: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export const register = async (email: string, password: string, name: string): Promise<AuthResponse> => {
  const response = await client.post('/auth/register', { email, password, name });
  return response.data;
};

export const login = async (email: string, password: string): Promise<AuthResponse> => {
  const response = await client.post('/auth/login', { email, password });
  return response.data;
};
