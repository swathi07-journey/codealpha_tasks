import AsyncStorage from '@react-native-async-storage/async-storage';

const API_KEY = process.env.EXPO_PUBLIC_PINECONE_API_KEY || '';
const HOST = 'https://seed-agi-memory-er2s9yc.svc.aped-4627-b74a.pinecone.io';
const NAMESPACE = 'fittrack_users';

export interface UserProfile {
  email: string;
  name: string;
  age: number;
  weight: number;
  height: number;
  goal: string;
  activity: string;
  onboarded: number;
  sex?: string;
  goal_rate?: number;
}

const DEFAULT_PROFILE: UserProfile = {
  email: '',
  name: '',
  age: 0,
  weight: 0,
  height: 0,
  goal: 'lose_weight',
  activity: 'moderate',
  onboarded: 0,
  sex: 'male',
  goal_rate: 0.5,
};

// Extremely simple hash to sanitize email into a valid ASCII vector ID
const hashEmail = (email: string) => {
  return btoa(email.toLowerCase().trim()).replace(/=/g, '');
};

export const getUserProfile = async (email: string): Promise<UserProfile> => {
  try {
    const id = hashEmail(email);
    const response = await fetch(`${HOST}/vectors/fetch?ids=${id}&namespace=${NAMESPACE}`, {
      method: 'GET',
      headers: {
        'Api-Key': API_KEY,
        'Accept': 'application/json',
      },
    });

    const data = await response.json();
    if (data && data.vectors && data.vectors[id]) {
      return data.vectors[id].metadata as UserProfile;
    }
    
    // Return default if not found
    return { ...DEFAULT_PROFILE, email: email.toLowerCase().trim() };
  } catch (error) {
    console.error('[Pinecone] Fetch Error:', error);
    return { ...DEFAULT_PROFILE, email: email.toLowerCase().trim() };
  }
};

export const saveUserProfile = async (profile: UserProfile): Promise<boolean> => {
  try {
    const id = hashEmail(profile.email);
    // 384 dimensional dummy vector. Pinecone requires at least one non-zero value.
    const dummyVector = new Array(384).fill(0);
    dummyVector[0] = 1;
    
    const response = await fetch(`${HOST}/vectors/upsert`, {
      method: 'POST',
      headers: {
        'Api-Key': API_KEY,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({
        vectors: [{
          id: id,
          values: dummyVector,
          metadata: profile as any
        }],
        namespace: NAMESPACE
      }),
    });

    if (!response.ok) {
      console.error('[Pinecone] Upsert Error HTTP:', response.status);
      return false;
    }

    return true;
  } catch (error) {
    console.error('[Pinecone] Upsert Error:', error);
    return false;
  }
};

// Session Management
export const setCurrentUserSession = async (email: string | null) => {
  try {
    if (email) {
      await AsyncStorage.setItem('@fittrack_user_email', email);
    } else {
      await AsyncStorage.removeItem('@fittrack_user_email');
    }
  } catch (e) {
    console.error('Failed to set session', e);
  }
};

export const getCurrentUserSession = async (): Promise<string | null> => {
  try {
    return await AsyncStorage.getItem('@fittrack_user_email');
  } catch (e) {
    console.error('Failed to get session', e);
    return null;
  }
};
