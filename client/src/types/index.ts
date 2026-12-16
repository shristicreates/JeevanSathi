export type UserRole = 'member' | 'moderator' | 'admin';
export type Gender = 'male' | 'female';
export type MaritalStatus =
  | 'never_married'
  | 'divorced'
  | 'widowed'
  | 'awaiting_divorce';
export type ProfileCreatedBy =
  | 'self'
  | 'parent'
  | 'sibling'
  | 'relative'
  | 'friend';
export type VerificationStatus =
  | 'unverified'
  | 'pending'
  | 'verified'
  | 'rejected';
export type PhotoVisibility = 'everyone' | 'matches_only' | 'on_request';

export interface ProfilePhoto {
  id: string;
  url: string | null;
  isPrimary: boolean;
  isLocked: boolean;
  visibility: PhotoVisibility;
}

export interface PartnerPreference {
  ageMin?: number | null;
  ageMax?: number | null;
  heightMinCm?: number | null;
  heightMaxCm?: number | null;
  religions?: string[];
  communities?: string[];
  motherTongues?: string[];
  preferredLocations?: string[];
  preferredEducation?: string[];
  preferredOccupation?: string[];
  maritalStatuses?: string[];
  otherPreferences?: string | null;
}

export interface PrivacySetting {
  profileVisibility: 'everyone' | 'registered_members' | 'matches_only' | 'hidden';
  photoVisibility: PhotoVisibility;
  contactVisibility: 'hidden' | 'accepted_matches' | 'premium_matches';
  allowMessagesFrom: 'accepted_interests' | 'premium_members' | 'everyone';
  showLastActive: boolean;
  showIncome: boolean;
}

export interface MemberProfile {
  id: string;
  userId: string;
  profileCode: string;
  isDemo: boolean;
  isFeatured: boolean;
  isVerified: boolean;
  verificationStatus: VerificationStatus;
  createdBy: ProfileCreatedBy;
  fullName: string;
  gender: Gender;
  age: number;
  maritalStatus: MaritalStatus;
  religion: string;
  community?: string | null;
  heightCm?: number | null;
  motherTongue?: string | null;
  country: string;
  state?: string | null;
  city?: string | null;
  aboutMe?: string | null;
  highestEducation?: string | null;
  collegeUniversity?: string | null;
  occupation?: string | null;
  companyName?: string | null;
  annualIncome?: string | null;
  fatherOccupation?: string | null;
  motherOccupation?: string | null;
  familyType?: string | null;
  familyValues?: string | null;
  siblingsCount?: number | null;
  familyLocation?: string | null;
  diet?: string | null;
  smoking?: string | null;
  drinking?: string | null;
  hobbies?: string[];
  completionPct: number;
  profileViews: number;
  lastActiveAt?: string | null;
  contact?: {
    email?: string;
    phone?: string | null;
    emailVerified: boolean;
    phoneVerified: boolean;
  } | null;
  photos: ProfilePhoto[];
  partnerPreference?: PartnerPreference | null;
  compatibilityScore?: number;
  isShortlisted?: boolean;
  interestStatus?: 'none' | 'pending' | 'accepted' | 'rejected' | 'withdrawn';
}

export interface MembershipPlan {
  id: string;
  slug: 'free' | 'premium' | 'elite' | string;
  name: string;
  tagline: string;
  priceNpr: number;
  priceUsd: number;
  durationDays: number;
  dailyInterestLimit: number;
  canDirectMessage: boolean;
  canViewContacts: boolean;
  priorityListing: boolean;
  features: string[];
}

export interface SuccessStory {
  id: string;
  coupleNames: string;
  location: string;
  story: string;
  photoUrl: string;
  marriedDate: string;
  isDemo: boolean;
  consentObtained: boolean;
}

export interface AuthUserContext {
  id: string;
  email: string;
  phone?: string | null;
  role: UserRole;
  emailVerified: boolean;
  phoneVerified: boolean;
  privacySetting?: PrivacySetting | null;
  profile?: MemberProfile | null;
  partnerPreference?: PartnerPreference | null;
  activeSubscription?: {
    id: string;
    status: string;
    startsAt: string;
    endsAt?: string | null;
    plan: MembershipPlan;
  } | null;
}

export interface InterestItem {
  id: string;
  senderId: string;
  receiverId: string;
  status: 'pending' | 'accepted' | 'rejected' | 'withdrawn';
  message?: string | null;
  createdAt: string;
  respondedAt?: string | null;
  otherProfile: MemberProfile;
}

export interface ConversationItem {
  id: string;
  otherUser: {
    id: string;
    fullName: string;
    profileCode: string;
    city?: string | null;
    country: string;
    photoUrl?: string | null;
    isVerified: boolean;
    lastActiveAt?: string | null;
  };
  lastMessage?: {
    content: string;
    createdAt: string;
    senderId: string;
  } | null;
  unreadCount: number;
  canSendMessage: boolean;
  lockReason?: string | null;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  receiverId: string;
  content: string;
  readAt?: string | null;
  createdAt: string;
}
