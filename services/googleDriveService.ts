
import { DriveAccount } from '../types';

export const googleDriveService = {
  connect: async (): Promise<DriveAccount> => {
    console.log('Simulating Google Drive connection...');
    await new Promise(res => setTimeout(res, 1500));
    // In a real app, this would use the Google Identity Services library
    return {
      email: 'user@example.com',
      name: 'Test User',
      picture: 'https://lh3.googleusercontent.com/a/ACg8ocJ8...=s96-c'
    };
  },
};
